import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js'

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase n’est pas configuré. Ajoutez les variables du fichier .env.local.')
  }
}

function mapWish(row) {
  return {
    id: row.id,
    text: row.message,
    color: row.ornament_color,
    slot: row.slot,
    authorId: row.author_id,
    authorName: row.author_name,
    isAnonymous: row.is_anonymous,
    createdAt: row.created_at,
    voiceMessage: row.voiceMessage || null,
  }
}

const VOICE_BUCKET = 'wish-audios'
const MAX_VOICE_BYTES = 3 * 1024 * 1024
const MAX_VOICE_DURATION_MS = 30_000
const VOICE_MIME_EXTENSIONS = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
}

function normalizeVoiceMimeType(value = '') {
  const mimeType = String(value).split(';')[0].trim().toLowerCase()
  if (!VOICE_MIME_EXTENSIONS[mimeType]) throw new Error('Format audio non pris en charge par le stockage.')
  return mimeType
}

function isVoiceFeatureNotInstalled(error) {
  return error?.code === '42P01' || error?.code === 'PGRST205'
    || /wish_voice_messages.*(does not exist|not found|schema cache)/i.test(error?.message || '')
}

function createSlug() {
  const bytes = new Uint8Array(6)
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes)
  } else {
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256)
  }
  const suffix = Array.from(bytes, byte => byte.toString(36).padStart(2, '0')).join('').slice(0, 10)
  return `sapin-${suffix}`
}

export async function getCurrentUser() {
  requireSupabase()
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session?.user ?? null
}

export async function ensureAnonymousSession() {
  requireSupabase()
  const currentUser = await getCurrentUser()
  if (currentUser) return currentUser

  const { data, error } = await supabase.auth.signInAnonymously()
  if (error) {
    throw new Error(
      'Impossible de créer une session visiteur. Vérifiez que « Anonymous Sign-Ins » est activé dans Supabase Auth. ' + error.message,
    )
  }
  if (!data.user) throw new Error('Supabase n’a pas renvoyé de session utilisateur.')
  return data.user
}


/**
 * Lie l’adresse e-mail à la session anonyme existante.
 * L'identifiant Supabase reste identique : le propriétaire conserve donc ses sapins.
 */
export async function linkAnonymousUserEmail(email) {
  requireSupabase()
  const cleanEmail = String(email || '').trim().toLowerCase()
  if (!cleanEmail) throw new Error('Saisissez une adresse e-mail valide.')

  const user = await getCurrentUser()
  if (!user) throw new Error('Aucune session active. Rechargez la page puis réessayez.')
  if (!user.is_anonymous) throw new Error('Cette session possède déjà un compte permanent.')

  // Redirige vers la racine : l'application restaure le dernier sapin depuis localStorage.
  const callbackUrl = new URL('/', window.location.origin)
  callbackUrl.searchParams.set('account-confirmed', '1')

  const { data, error } = await supabase.auth.updateUser(
    { email: cleanEmail },
    { emailRedirectTo: callbackUrl.toString() },
  )

  if (error) {
    if (error.code === 'email_exists' || error.message?.toLowerCase().includes('already been registered')) {
      throw new Error('Cette adresse e-mail est déjà associée à un compte. Utilisez une autre adresse pour protéger ce sapin.')
    }
    throw error
  }

  return data.user
}


/** Connexion d'un propriétaire qui retrouve son sapin depuis son lien partagé. */
export async function signInWithEmailPassword(email, password) {
  requireSupabase()
  const cleanEmail = String(email || '').trim().toLowerCase()
  if (!cleanEmail || !password) throw new Error('Saisissez votre adresse e-mail et votre mot de passe.')

  const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
  if (error) throw new Error('Connexion impossible. Vérifiez votre adresse e-mail et votre mot de passe.')
  if (!data.user || data.user.is_anonymous) throw new Error('Ce compte ne possède pas encore une identité permanente.')
  return data.user
}

/** Définit le mot de passe après confirmation de l'adresse e-mail. */
export async function setCurrentUserPassword(password) {
  requireSupabase()
  const cleanPassword = String(password || '')
  if (cleanPassword.length < 10) throw new Error('Choisissez un mot de passe d’au moins 10 caractères.')

  const user = await getCurrentUser()
  if (!user) throw new Error('Votre session a expiré. Reconnectez-vous avant de continuer.')
  if (user.is_anonymous) throw new Error('Confirmez d’abord votre adresse e-mail depuis le lien reçu.')

  const { data, error } = await supabase.auth.updateUser({ password: cleanPassword })
  if (error) throw error

  // Supabase précise que le JWT peut encore porter is_anonymous=true après liaison.
  const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession()
  if (refreshError) throw refreshError
  return refreshed.session?.user || data.user
}

export async function createTree({ name = 'Mon sapin des vœux', settings = {} } = {}) {
  const user = await ensureAnonymousSession()

  // A collision is extremely unlikely, but retrying keeps creation robust.
  let lastError
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data, error } = await supabase
      .from('trees')
      .insert({
        owner_id: user.id,
        name: name.trim().slice(0, 60) || 'Mon sapin des vœux',
        slug: createSlug(),
        settings,
        is_public: true,
        accepts_wishes: true,
      })
      .select('id, owner_id, name, slug, settings, is_public, accepts_wishes, created_at')
      .single()

    if (!error) return { tree: data, user }
    lastError = error
    if (error.code !== '23505') break
  }
  throw lastError || new Error('La création du sapin a échoué.')
}

export async function getTreeBySlug(slug) {
  requireSupabase()
  const { data, error } = await supabase
    .from('trees')
    .select('id, owner_id, name, slug, settings, is_public, accepts_wishes, created_at')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function listTreeWishes(treeId) {
  requireSupabase()
  const { data, error } = await supabase
    .from('wishes')
    .select('id, tree_id, author_id, author_name, message, ornament_color, slot, is_anonymous, created_at')
    .eq('tree_id', treeId)
    .order('created_at', { ascending: true })
  if (error) throw error

  const rows = data || []
  if (!rows.length) return []

  const { data: voiceRows, error: voiceError } = await supabase
    .from('wish_voice_messages')
    .select('id, wish_id, tree_id, author_id, mime_type, duration_ms, file_size_bytes, created_at')
    .eq('tree_id', treeId)

  // L'application reste utilisable avant l'exécution de la migration audio.
  // L'enregistrement vocal lui-même affichera alors une erreur explicite.
  if (voiceError && !isVoiceFeatureNotInstalled(voiceError)) throw voiceError

  const voiceByWish = new Map((voiceRows || []).map(row => [row.wish_id, {
    id: row.id,
    wishId: row.wish_id,
    treeId: row.tree_id,
    authorId: row.author_id,
    mimeType: row.mime_type,
    durationMs: row.duration_ms,
    fileSizeBytes: row.file_size_bytes,
    createdAt: row.created_at,
  }]))

  return rows.map(row => mapWish({ ...row, voiceMessage: voiceByWish.get(row.id) || null }))
}

export async function addTreeWish(treeId, { text, color = 0, authorName = '', isAnonymous = true }) {
  const user = await ensureAnonymousSession()
  const cleanMessage = String(text || '').trim().slice(0, 120)
  if (!cleanMessage) throw new Error('Le vœu ne peut pas être vide.')

  const { data, error } = await supabase
    .from('wishes')
    .insert({
      tree_id: treeId,
      author_id: user.id,
      author_name: isAnonymous ? null : String(authorName || '').trim().slice(0, 50) || null,
      message: cleanMessage,
      ornament_color: Math.max(0, Math.min(5, Number.parseInt(color, 10) || 0)),
      is_anonymous: Boolean(isAnonymous),
    })
    .select('id, tree_id, author_id, author_name, message, ornament_color, slot, is_anonymous, created_at')
    .single()

  if (error) {
    if (error.message?.includes('SAPIN_FULL')) throw new Error('Ce sapin a déjà reçu ses 16 vœux.')
    if (error.message?.includes('WISHES_CLOSED')) throw new Error('Le propriétaire n’accepte plus de nouveaux vœux.')
    throw error
  }
  return { wish: mapWish(data), user }
}

export async function uploadWishVoiceMessage(treeId, wishId, recording) {
  requireSupabase()
  if (!recording?.blob) throw new Error('Aucun enregistrement vocal à envoyer.')
  if (recording.blob.size < 1) throw new Error('L’enregistrement vocal est vide.')
  if (recording.blob.size > MAX_VOICE_BYTES) throw new Error('Le message vocal dépasse la limite de 3 Mo.')
  const durationMs = Math.round(Number(recording.durationMs) || 0)
  if (durationMs < 500 || durationMs > MAX_VOICE_DURATION_MS) throw new Error('La durée du message doit être comprise entre 0,5 et 30 secondes.')

  const user = await ensureAnonymousSession()
  const { data: wish, error: wishError } = await supabase
    .from('wishes')
    .select('id, tree_id, author_id')
    .eq('id', wishId)
    .maybeSingle()
  if (wishError) throw wishError
  if (!wish || wish.tree_id !== treeId) throw new Error('Le vœu associé à ce message est introuvable.')
  if (wish.author_id !== user.id) throw new Error('Seul l’auteur du vœu peut lui joindre un message vocal.')

  const mimeType = normalizeVoiceMimeType(recording.mimeType || recording.blob.type || 'audio/webm')
  const extension = VOICE_MIME_EXTENSIONS[mimeType]
  const storagePath = `${treeId}/${wishId}/${user.id}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from(VOICE_BUCKET)
    .upload(storagePath, recording.blob, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: false,
    })
  if (uploadError) {
    if (/bucket not found/i.test(uploadError.message || '')) {
      throw new Error('Le stockage des messages vocaux n’est pas encore configuré. Exécutez la migration SQL des messages vocaux dans Supabase.')
    }
    throw uploadError
  }

  const { data, error } = await supabase
    .from('wish_voice_messages')
    .insert({
      wish_id: wishId,
      tree_id: treeId,
      author_id: user.id,
      storage_path: storagePath,
      mime_type: mimeType,
      duration_ms: durationMs,
      file_size_bytes: recording.blob.size,
    })
    .select('id, wish_id, tree_id, author_id, mime_type, duration_ms, file_size_bytes, created_at')
    .single()

  if (error) {
    await supabase.storage.from(VOICE_BUCKET).remove([storagePath])
    if (isVoiceFeatureNotInstalled(error)) {
      throw new Error('La base de données audio n’est pas encore installée. Exécutez la migration supabase/migrations/20261223_wish_voice_messages.sql.')
    }
    if (error.code === '23505') throw new Error('Ce vœu possède déjà un message vocal.')
    throw error
  }

  return {
    id: data.id,
    wishId: data.wish_id,
    treeId: data.tree_id,
    authorId: data.author_id,
    mimeType: data.mime_type,
    durationMs: data.duration_ms,
    fileSizeBytes: data.file_size_bytes,
    createdAt: data.created_at,
  }
}

export async function getWishVoiceAudioUrl(wishId, expiresIn = 900) {
  requireSupabase()
  await ensureAnonymousSession()
  const { data: voiceMessage, error } = await supabase
    .from('wish_voice_messages')
    .select('storage_path')
    .eq('wish_id', wishId)
    .maybeSingle()
  if (error) {
    if (isVoiceFeatureNotInstalled(error)) throw new Error('La fonctionnalité vocale n’est pas encore installée sur ce projet.')
    throw error
  }
  if (!voiceMessage?.storage_path) throw new Error('Ce vœu ne contient pas de message vocal.')

  const { data, error: urlError } = await supabase.storage
    .from(VOICE_BUCKET)
    .createSignedUrl(voiceMessage.storage_path, Math.max(60, Math.min(3600, expiresIn)))
  if (urlError) throw urlError
  return data.signedUrl
}

export async function deleteTreeWish(wishId) {
  requireSupabase()
  const { data: voiceMessage, error: voiceError } = await supabase
    .from('wish_voice_messages')
    .select('storage_path')
    .eq('wish_id', wishId)
    .maybeSingle()
  if (voiceError && !isVoiceFeatureNotInstalled(voiceError)) throw voiceError

  if (voiceMessage?.storage_path) {
    const { error: storageError } = await supabase.storage.from(VOICE_BUCKET).remove([voiceMessage.storage_path])
    if (storageError) throw new Error(`Impossible de supprimer le message vocal associé : ${storageError.message}`)
  }

  const { error, count } = await supabase
    .from('wishes')
    .delete({ count: 'exact' })
    .eq('id', wishId)
  if (error) throw error
  if (count === 0) throw new Error('Ce vœu ne peut pas être supprimé avec cette session.')
}

export function subscribeToTreeWishes(treeId, onChange) {
  requireSupabase()
  return supabase
    .channel(`tree-wishes-${treeId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'wishes', filter: `tree_id=eq.${treeId}` },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'wish_voice_messages', filter: `tree_id=eq.${treeId}` },
      onChange,
    )
    .subscribe()
}

export async function removeRealtimeChannel(channel) {
  if (supabase && channel) await supabase.removeChannel(channel)
}


/** Liste les sapins appartenant à la session courante, avec le nombre de vœux. */
export async function listOwnedTrees() {
  requireSupabase()
  const user = await getCurrentUser()
  if (!user) return { user: null, trees: [] }

  const { data, error } = await supabase
    .from('trees')
    .select('id, owner_id, name, slug, settings, is_public, accepts_wishes, max_wishes, created_at, updated_at')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error

  const trees = await Promise.all((data || []).map(async tree => {
    const { count, error: countError } = await supabase
      .from('wishes')
      .select('id', { count: 'exact', head: true })
      .eq('tree_id', tree.id)
    if (countError) throw countError
    return { ...tree, wish_count: count || 0 }
  }))

  return { user, trees }
}



/** Liste les sapins publics récents pour la galerie communautaire.
 * Les vœux ne sont pas chargés ici : seul leur nombre est calculé pour chaque carte.
 */
export async function listPublicTrees({ limit = 36 } = {}) {
  requireSupabase()
  const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 36))
  const { data, error } = await supabase
    .from('trees')
    .select('id, name, slug, is_public, accepts_wishes, max_wishes, created_at')
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .limit(safeLimit)

  if (error) throw error
  const trees = data || []
  if (!trees.length) return []

  const treeIds = trees.map(tree => tree.id)
  const { data: wishRows, error: wishesError } = await supabase
    .from('wishes')
    .select('tree_id')
    .in('tree_id', treeIds)
    .limit(safeLimit * 16)

  if (wishesError) throw wishesError
  const counts = (wishRows || []).reduce((accumulator, row) => {
    accumulator[row.tree_id] = (accumulator[row.tree_id] || 0) + 1
    return accumulator
  }, {})

  return trees.map(tree => ({ ...tree, wish_count: counts[tree.id] || 0 }))
}

/** Modifie les paramètres autorisés d'un sapin appartenant à l'utilisateur courant. */
export async function updateOwnedTree(treeId, changes = {}) {
  requireSupabase()
  const user = await getCurrentUser()
  if (!user) throw new Error('Connectez-vous pour modifier ce sapin.')

  const updates = {}
  if (Object.hasOwn(changes, 'name')) {
    const name = String(changes.name || '').trim().slice(0, 60)
    if (!name) throw new Error('Le nom du sapin ne peut pas être vide.')
    updates.name = name
  }
  if (Object.hasOwn(changes, 'is_public')) updates.is_public = Boolean(changes.is_public)
  if (Object.hasOwn(changes, 'accepts_wishes')) updates.accepts_wishes = Boolean(changes.accepts_wishes)
  if (Object.hasOwn(changes, 'settings')) updates.settings = changes.settings || {}
  if (!Object.keys(updates).length) throw new Error('Aucune modification à enregistrer.')

  const { data, error } = await supabase
    .from('trees')
    .update(updates)
    .eq('id', treeId)
    .eq('owner_id', user.id)
    .select('id, owner_id, name, slug, settings, is_public, accepts_wishes, max_wishes, created_at, updated_at')
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('Modification refusée : ce sapin ne vous appartient pas.')
  return data
}

/** Supprime un sapin appartenant à la session courante (les vœux associés sont supprimés en cascade). */
export async function deleteOwnedTree(treeId) {
  requireSupabase()
  const user = await getCurrentUser()
  if (!user) throw new Error('Connectez-vous pour supprimer ce sapin.')

  const { data: voiceRows, error: voiceError } = await supabase
    .from('wish_voice_messages')
    .select('storage_path')
    .eq('tree_id', treeId)
  if (voiceError && !isVoiceFeatureNotInstalled(voiceError)) throw voiceError
  const voicePaths = (voiceRows || []).map(row => row.storage_path).filter(Boolean)
  if (voicePaths.length) {
    const { error: storageError } = await supabase.storage.from(VOICE_BUCKET).remove(voicePaths)
    if (storageError) throw new Error(`Impossible de supprimer les messages vocaux du sapin : ${storageError.message}`)
  }

  const { data, error } = await supabase
    .from('trees')
    .delete()
    .eq('id', treeId)
    .eq('owner_id', user.id)
    .select('id')
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('Suppression refusée : ce sapin ne vous appartient pas ou a déjà été supprimé.')
  return data.id
}

const REACTION_TYPES = new Set(['heart', 'star', 'snowflake'])

/**
 * Charge le résumé des réactions pour les vœux d'un sapin.
 * Un utilisateur ne peut avoir qu'une réaction active par vœu.
 */
export async function listWishReactions(treeId, wishIds = []) {
  requireSupabase()
  const ids = [...new Set((wishIds || []).filter(Boolean))]
  if (!treeId || !ids.length) return {}

  const { data, error } = await supabase
    .from('wish_reactions')
    .select('wish_id, user_id, reaction_type')
    .eq('tree_id', treeId)
    .in('wish_id', ids)

  if (error) throw error
  const user = await getCurrentUser()
  const summary = {}

  for (const row of data || []) {
    if (!summary[row.wish_id]) {
      summary[row.wish_id] = { heart: 0, star: 0, snowflake: 0, mine: null }
    }
    if (REACTION_TYPES.has(row.reaction_type)) {
      summary[row.wish_id][row.reaction_type] += 1
      if (user?.id && row.user_id === user.id) summary[row.wish_id].mine = row.reaction_type
    }
  }

  return summary
}

/** Ajoute, remplace ou retire la réaction courante sur un vœu. */
export async function toggleWishReaction(treeId, wishId, reactionType) {
  requireSupabase()
  if (!REACTION_TYPES.has(reactionType)) throw new Error('Cette réaction n’est pas disponible.')
  const user = await ensureAnonymousSession()

  const { data: existing, error: lookupError } = await supabase
    .from('wish_reactions')
    .select('id, reaction_type')
    .eq('wish_id', wishId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (lookupError) throw lookupError

  if (existing?.reaction_type === reactionType) {
    const { error } = await supabase
      .from('wish_reactions')
      .delete()
      .eq('id', existing.id)
      .eq('user_id', user.id)
    if (error) throw error
    return { user, active: null }
  }

  const { data, error } = await supabase
    .from('wish_reactions')
    .upsert({
      tree_id: treeId,
      wish_id: wishId,
      user_id: user.id,
      reaction_type: reactionType,
    }, { onConflict: 'wish_id,user_id' })
    .select('wish_id, user_id, reaction_type')
    .single()

  if (error) throw error
  return { user, active: data.reaction_type }
}

/** Récupère les dernières notifications du compte actuellement connecté. */
export async function listUserNotifications({ limit = 20 } = {}) {
  requireSupabase()
  const user = await getCurrentUser()
  if (!user) return []

  const safeLimit = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 20))
  const { data, error } = await supabase
    .from('notifications')
    .select('id, recipient_id, event_type, message, tree_id, tree_name, tree_slug, wish_id, is_read, created_at')
    .eq('recipient_id', user.id)
    .order('created_at', { ascending: false })
    .limit(safeLimit)

  if (error) throw error
  return data || []
}

export async function markNotificationRead(notificationId) {
  requireSupabase()
  const user = await getCurrentUser()
  if (!user) throw new Error('Connectez-vous pour consulter vos notifications.')

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('recipient_id', user.id)
  if (error) throw error
}

export async function markAllNotificationsRead() {
  requireSupabase()
  const user = await getCurrentUser()
  if (!user) return

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_id', user.id)
    .eq('is_read', false)
  if (error) throw error
}

export function subscribeToTreeReactions(treeId, onChange) {
  requireSupabase()
  return supabase
    .channel(`tree-reactions-${treeId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'wish_reactions', filter: `tree_id=eq.${treeId}` },
      onChange,
    )
    .subscribe()
}

export function subscribeToUserNotifications(userId, onChange) {
  requireSupabase()
  return supabase
    .channel(`user-notifications-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${userId}` },
      onChange,
    )
    .subscribe()
}


const WISH_REPORT_REASONS = new Set(['inappropriate', 'spam', 'harassment', 'personal_information', 'other'])
const WISH_REPORT_STATUSES = new Set(['reviewed', 'dismissed', 'actioned'])

/** Signale un vœu. Le serveur vérifie le lien vœu/sapin, l'auteur et la limite de fréquence. */
export async function createWishReport(treeId, wishId, { reason, details = '' } = {}) {
  requireSupabase()
  if (!WISH_REPORT_REASONS.has(reason)) throw new Error('Choisissez un motif de signalement valide.')

  const user = await ensureAnonymousSession()
  const cleanDetails = String(details || '').trim().slice(0, 300)
  const { data, error } = await supabase
    .from('wish_reports')
    .insert({
      tree_id: treeId,
      wish_id: wishId,
      reporter_id: user.id,
      reason,
      details: cleanDetails || null,
    })
    .select('id, tree_id, wish_id, reporter_id, reason, details, reported_message, status, created_at')
    .single()

  if (error) {
    if (error.code === '23505') throw new Error('Vous avez déjà signalé ce vœu.')
    if (error.message?.includes('SELF_REPORT_NOT_ALLOWED')) throw new Error('Vous ne pouvez pas signaler votre propre vœu.')
    if (error.message?.includes('REPORT_RATE_LIMIT')) throw new Error('Vous avez effectué trop de signalements récemment. Réessayez un peu plus tard.')
    if (error.message?.includes('REPORT_TREE_NOT_ACCESSIBLE')) throw new Error('Ce sapin n’est plus accessible au signalement.')
    if (error.message?.includes('REPORT_WISH_NOT_FOUND')) throw new Error('Ce vœu n’est plus disponible.')
    if (error.code === '42P01' || error.code === 'PGRST205') {
      throw new Error('La modération n’est pas encore installée. Exécutez la migration 20261224_wish_moderation.sql dans Supabase.')
    }
    throw error
  }

  return { report: data, user }
}

/** Charge les signalements des sapins appartenant à l'utilisateur courant (RLS côté base). */
export async function listOwnedTreeReports(treeIds = []) {
  requireSupabase()
  const ids = [...new Set((treeIds || []).filter(Boolean))]
  if (!ids.length) return []

  const { data: reportRows, error } = await supabase
    .from('wish_reports')
    .select('id, tree_id, wish_id, reporter_id, reason, details, reported_message, status, moderation_note, created_at, reviewed_at, reviewed_by')
    .in('tree_id', ids)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      throw new Error('La modération n’est pas encore installée. Exécutez la migration 20261224_wish_moderation.sql dans Supabase.')
    }
    throw error
  }
  if (!reportRows?.length) return []

  const { data: treeRows, error: treeError } = await supabase
    .from('trees')
    .select('id, name, slug')
    .in('id', ids)
  if (treeError) throw treeError

  const treeById = new Map((treeRows || []).map(tree => [tree.id, tree]))
  return reportRows.map(report => ({
    ...report,
    treeName: treeById.get(report.tree_id)?.name || 'Sapin',
    treeSlug: treeById.get(report.tree_id)?.slug || null,
  }))
}

/** Le propriétaire peut clôturer ou ignorer un signalement sur l'un de ses sapins. */
export async function updateWishReportStatus(reportId, status, moderationNote = '') {
  requireSupabase()
  if (!WISH_REPORT_STATUSES.has(status)) throw new Error('Statut de modération invalide.')
  const user = await getCurrentUser()
  if (!user) throw new Error('Connectez-vous pour modérer ce signalement.')

  const { data, error } = await supabase
    .from('wish_reports')
    .update({ status, moderation_note: String(moderationNote || '').trim().slice(0, 300) || null })
    .eq('id', reportId)
    .select('id, tree_id, wish_id, status, moderation_note, reviewed_at, reviewed_by')
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('Modération refusée : ce signalement ne concerne pas l’un de vos sapins.')
  return data
}

/** Les propriétaires reçoivent les nouveaux signalements en temps réel. */
export function subscribeToWishReports(onChange) {
  requireSupabase()
  return supabase
    .channel('owned-wish-reports')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'wish_reports' }, onChange)
    .subscribe()
}
