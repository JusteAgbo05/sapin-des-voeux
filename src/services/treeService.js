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
  }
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
  return (data || []).map(mapWish)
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

export async function deleteTreeWish(wishId) {
  requireSupabase()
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
