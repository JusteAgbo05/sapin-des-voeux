import { useCallback, useEffect, useRef, useState } from 'react'
import Tree, { SLOTS, COLORS } from './Tree.jsx'
import * as music from './music.js'
import { createWishImage, saveImage } from './saveImage.js'
import ChristmasIntro from './components/ChristmasIntro/ChristmasIntro.jsx'
import ChristmasCountdown from './components/ChristmasCountdown/ChristmasCountdown.jsx'
import AccountProtection from './components/AccountProtection/AccountProtection.jsx'
import { VoiceRecorder, WishVoicePlayer } from './components/VoiceMessages/VoiceMessages.jsx'
import { DEFAULT_TREE_SETTINGS, normalizeTreeSettings, TREE_CUSTOMIZATION_OPTIONS } from './treeCustomization.js'
import { GIFT_REWARDS, getGiftProgress } from './giftRewards.js'
import { isSupabaseConfigured, supabase } from './lib/supabaseClient.js'
import {
  addTreeWish,
  createTree,
  createWishReport,
  listOwnedTreeReports,
  updateWishReportStatus,
  subscribeToWishReports,
  deleteOwnedTree,
  deleteTreeWish,
  getCurrentUser,
  getTreeBySlug,
  listOwnedTrees,
  listPublicTrees,
  listTreeWishes,
  listWishReactions,
  toggleWishReaction,
  uploadWishVoiceMessage,
  listUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  removeRealtimeChannel,
  subscribeToTreeWishes,
  subscribeToTreeReactions,
  subscribeToUserNotifications,
  updateOwnedTree,
} from './services/treeService.js'

const STORAGE_KEY = 'voeux'
const MAX_WISH_LENGTH = 120
const INTRO_SESSION_KEY = 'sapin-des-voeux-intro-seen'
const CURRENT_TREE_KEY = 'sapin-des-voeux-current-tree'
const COLOR_NAMES = ['Rouge rubis', 'Bleu glacier', 'Or champagne', 'Vert sapin', 'Violet', 'Argent']
const REACTION_OPTIONS = [
  { type: 'heart', symbol: '♥', label: 'Cœur' },
  { type: 'star', symbol: '✦', label: 'Étoile' },
  { type: 'snowflake', symbol: '❄', label: 'Flocon' },
]

function loadWishes() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(stored)) return []
    const usedSlots = new Set()
    const normalized = []

    for (const [index, item] of stored.entries()) {
      if (!item || typeof item.text !== 'string') continue
      const text = item.text.trim().slice(0, MAX_WISH_LENGTH)
      if (!text || normalized.length >= SLOTS.length) continue

      let slot = Number.isInteger(item.slot) && item.slot >= 0 && item.slot < SLOTS.length ? item.slot : -1
      if (slot < 0 || usedSlots.has(slot)) slot = SLOTS.findIndex((_, candidate) => !usedSlots.has(candidate))
      if (slot < 0) continue

      usedSlots.add(slot)
      normalized.push({
        id: item.id ?? `wish-${Date.now()}-${index}`,
        text,
        color: Number.isInteger(item.color) ? ((item.color % COLORS.length) + COLORS.length) % COLORS.length : 0,
        slot,
      })
    }
    return normalized
  } catch {
    return []
  }
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `wish-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 48 58" role="presentation">
        <path d="M24 3 28 13 35 18 29 20 39 30 30 29 40 40 27 37 32 48 24 44 16 48 21 37 8 40 18 29 9 30 19 20 13 18 21 13Z" />
        <path d="M24 44v10M17 54h14" />
        <path d="M24 3v-2" />
      </svg>
    </span>
  )
}

function Icon({ name }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    refresh: <><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.7 9A7 7 0 0 1 18.2 6L20 8M4 16l1.8 2A7 7 0 0 0 18.3 15"/></>,
    palette: <><path d="M12 3a9 9 0 1 0 0 18h1.2a1.8 1.8 0 0 0 1.3-3.1 1.7 1.7 0 0 1 1.2-2.9H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="11" cy="6.7" r="1"/><circle cx="16" cy="8" r="1"/></>,
    gift: <><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M2 9h20V6H2zM12 6v15M12 6c-5 0-5-5-2-5 2.5 0 2 5 2 5Zm0 0c5 0 5-5 2-5-2.5 0-2 5-2 5Z"/></>,
    share: <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4"/></>,
    music: <><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></>,
    star: <path d="m12 2 2.8 6.5L22 11l-7.2 2.5L12 21l-2.8-7.5L2 11l7.2-2.5L12 2Z"/>,
    camera: <><path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></>,
    arrow: <><path d="M5 12h14M13 5l7 7-7 7"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    sparkle: <><path d="m12 2 1.8 7.2L21 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z"/><path d="m19 2 .8 2.2L22 5l-2.2.8L19 8l-.8-2.2L16 5l2.2-.8Z"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></>,
    user: <><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
    external: <><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    heart: <path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"/>,
    flag: <><path d="M5 21V4"/><path d="M5 4c5-3 9 3 14 0v10c-5 3-9-3-14 0"/></>,
  }
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.star}</svg>
}

export default function App() {
  const [activeView, setActiveView] = useState(() => new URLSearchParams(window.location.search).get('account-confirmed') === '1' ? 'share' : 'home')
  const [introVisible, setIntroVisible] = useState(() => {
    try { return sessionStorage.getItem(INTRO_SESSION_KEY) !== 'true' } catch { return true }
  })
  const [platformEntering, setPlatformEntering] = useState(false)
  const [sound, setSound] = useState(false)
  const [lit, setLit] = useState(true)
  const [wishes, setWishes] = useState(loadWishes)
  const [currentTree, setCurrentTree] = useState(null)
  const [backendUser, setBackendUser] = useState(null)
  const [backendState, setBackendState] = useState(isSupabaseConfigured ? 'loading' : 'local')
  const [text, setText] = useState('')
  const [selectedColor, setSelectedColor] = useState(DEFAULT_TREE_SETTINGS.defaultColor)
  const [treeSettingsDraft, setTreeSettingsDraft] = useState({ ...DEFAULT_TREE_SETTINGS })
  const [treeSettingsSaving, setTreeSettingsSaving] = useState(false)
  const [picked, setPicked] = useState(null)
  const [revealIndex, setRevealIndex] = useState(0)
  const [revealPlaying, setRevealPlaying] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [exporting, setExporting] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [actionStatus, setActionStatus] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [ownedTrees, setOwnedTrees] = useState([])
  const [publicTrees, setPublicTrees] = useState([])
  const [galleryLoading, setGalleryLoading] = useState(false)
  const [galleryError, setGalleryError] = useState('')
  const [gallerySearch, setGallerySearch] = useState('')
  const [gallerySort, setGallerySort] = useState('recent')
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState('')
  const [dashboardBusy, setDashboardBusy] = useState(false)
  const [editingTreeId, setEditingTreeId] = useState(null)
  const [editingTreeName, setEditingTreeName] = useState('')
  const [wishReactionSummaries, setWishReactionSummaries] = useState({})
  const [reactionPending, setReactionPending] = useState({})
  const [voiceDraft, setVoiceDraft] = useState(null)
  const [voiceRecording, setVoiceRecording] = useState(false)
  const [voiceUploading, setVoiceUploading] = useState(false)
  const [voicePending, setVoicePending] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsBusy, setNotificationsBusy] = useState(false)
  const [wishReportTarget, setWishReportTarget] = useState(null)
  const [wishReportReason, setWishReportReason] = useState('inappropriate')
  const [wishReportDetails, setWishReportDetails] = useState('')
  const [wishReportBusy, setWishReportBusy] = useState(false)
  const [wishReportError, setWishReportError] = useState('')
  const [moderationReports, setModerationReports] = useState([])
  const [moderationLoading, setModerationLoading] = useState(false)
  const [moderationError, setModerationError] = useState('')
  const [moderationBusyId, setModerationBusyId] = useState(null)
  const [activeGiftReward, setActiveGiftReward] = useState(null)
  const [openedGiftIds, setOpenedGiftIds] = useState([])
  const canvas = useRef(null)
  const full = wishes.length >= SLOTS.length

  const revealWishes = [...wishes].sort((first, second) => {
    const firstSlot = Number.isInteger(first.slot) ? first.slot : Number.MAX_SAFE_INTEGER
    const secondSlot = Number.isInteger(second.slot) ? second.slot : Number.MAX_SAFE_INTEGER
    return firstSlot - secondSlot
  })
  const activeRevealWish = revealWishes[revealIndex] || null
  const giftProgress = getGiftProgress(wishes.length)
  const giftStorageKey = `sapin-des-voeux-opened-gifts:${currentTree?.id || 'local'}`

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(giftStorageKey) || '[]')
      setOpenedGiftIds(Array.isArray(stored) ? stored.filter(id => GIFT_REWARDS.some(reward => reward.id === id)) : [])
    } catch {
      setOpenedGiftIds([])
    }
  }, [giftStorageKey])

  const openGiftReward = reward => {
    if (!reward) return
    setActiveGiftReward(reward)
    setOpenedGiftIds(current => {
      const next = current.includes(reward.id) ? current : [...current, reward.id]
      try { localStorage.setItem(giftStorageKey, JSON.stringify(next)) } catch { /* La découverte reste disponible pendant la session. */ }
      return next
    })
  }

  const reportLockedGift = ({ requiredWishes, currentWishes }) => {
    const remaining = Math.max(0, requiredWishes - currentWishes)
    setActionStatus(remaining === 1
      ? 'Encore un vœu à accrocher pour déverrouiller ce cadeau.'
      : `Encore ${remaining} vœux à accrocher pour déverrouiller ce cadeau.`)
  }

  useEffect(() => {
    if (!activeGiftReward) return undefined
    const closeOnEscape = event => {
      if (event.key === 'Escape') setActiveGiftReward(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [activeGiftReward])

  const enterPlatform = useCallback(() => {
    try { sessionStorage.setItem(INTRO_SESSION_KEY, 'true') } catch { /* Le parcours reste accessible si le stockage est indisponible. */ }
    setPlatformEntering(true)
    setIntroVisible(false)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes))
    } catch {
      setActionStatus('Le navigateur ne permet pas de sauvegarder les vœux sur cet appareil.')
    }
  }, [wishes])

  // Lorsque Supabase est configuré, un lien /sapin/:slug charge le sapin partagé.
  // Sans identifiant dans l'URL, on restaure le dernier sapin créé sur cet appareil.
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let cancelled = false

    const initializeBackend = async () => {
      try {
        setWishes([])
        const pathMatch = window.location.pathname.match(/^\/sapin\/([a-z0-9-]+)\/?$/i)
        const pathSlug = pathMatch?.[1] || null
        const savedSlug = (() => {
          try { return localStorage.getItem(CURRENT_TREE_KEY) } catch { return null }
        })()
        const slug = pathSlug || savedSlug
        const user = await getCurrentUser()
        if (cancelled) return
        setBackendUser(user)

        if (!slug) {
          setWishes([])
          setBackendState('ready')
          return
        }

        const tree = await getTreeBySlug(slug)
        if (cancelled) return
        if (!tree) {
          setWishes([])
          setBackendState('error')
          setActionStatus('Ce lien de sapin est introuvable ou n’est plus public.')
          return
        }

        setCurrentTree(tree)
        if (!pathSlug) {
          const restoredUrl = new URL(window.location.href)
          restoredUrl.pathname = `/sapin/${tree.slug}`
          window.history.replaceState({}, '', `${restoredUrl.pathname}${restoredUrl.search}${restoredUrl.hash}`)
        }
        const remoteWishes = await listTreeWishes(tree.id)
        if (cancelled) return
        setWishes(remoteWishes)
        setBackendState('online')
      } catch (error) {
        if (cancelled) return
        setBackendState('error')
        setActionStatus(`Connexion à Supabase impossible : ${error.message}`)
      }
    }

    void initializeBackend()
    return () => { cancelled = true }
  }, [])

  // Les préférences de décoration sont stockées dans le champ JSONB settings du sapin.
  // À chaque changement de sapin, on recharge son style et sa couleur par défaut.
  useEffect(() => {
    setVoiceDraft(null)
    setVoicePending(null)
    setVoiceRecording(false)
  }, [currentTree?.id])

  useEffect(() => {
    if (!currentTree?.id) return
    const settings = normalizeTreeSettings(currentTree.settings)
    setTreeSettingsDraft(settings)
    setLit(settings.lit)
    setSelectedColor(settings.defaultColor)
  }, [currentTree?.id])

  // Synchronise l'état React lorsque Supabase confirme une adresse ou actualise une session.
  useEffect(() => {
    if (!supabase) return undefined
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setBackendUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  // Charge l'espace personnel uniquement lorsqu'il est ouvert. RLS garantit que
  // la requête ne renvoie que les sapins possédés par la session courante.
  useEffect(() => {
    if (activeView !== 'account') return undefined
    if (!isSupabaseConfigured) {
      setOwnedTrees([])
      setDashboardLoading(false)
      return undefined
    }

    let active = true
    setDashboardLoading(true)
    setDashboardError('')
    listOwnedTrees()
      .then(async ({ user, trees }) => {
        if (!active) return
        setBackendUser(user)
        setOwnedTrees(trees)
        setModerationLoading(true)
        setModerationError('')
        try {
          const reports = await listOwnedTreeReports(trees.map(tree => tree.id))
          if (active) setModerationReports(reports)
        } catch (error) {
          if (active) setModerationError(error.message || 'Impossible de charger les signalements.')
        } finally {
          if (active) setModerationLoading(false)
        }
      })
      .catch(error => {
        if (active) setDashboardError(error.message || 'Impossible de charger vos sapins.')
      })
      .finally(() => {
        if (active) setDashboardLoading(false)
      })

    return () => { active = false }
  }, [activeView, backendUser?.id])

  const ownedTreeIdsKey = ownedTrees.map(tree => tree.id).filter(Boolean).sort().join('|')

  // Les nouveaux signalements arrivent dans l'espace personnel du propriétaire en temps réel.
  useEffect(() => {
    if (!isSupabaseConfigured || activeView !== 'account' || !ownedTreeIdsKey) return undefined
    let active = true
    const refreshReports = async () => {
      try {
        const reports = await listOwnedTreeReports(ownedTreeIdsKey.split('|'))
        if (active) setModerationReports(reports)
      } catch (error) {
        if (active) setModerationError(error.message || 'Actualisation des signalements impossible.')
      }
    }
    const channel = subscribeToWishReports(() => { void refreshReports() })
    return () => {
      active = false
      void removeRealtimeChannel(channel)
    }
  }, [activeView, ownedTreeIdsKey])

  // Galerie communautaire : Supabase ne renvoie que les sapins publics (RLS).
  useEffect(() => {
    if (activeView !== 'gallery') return undefined
    if (!isSupabaseConfigured) {
      setPublicTrees([])
      setGalleryLoading(false)
      setGalleryError('La galerie communautaire nécessite la connexion à Supabase.')
      return undefined
    }

    let active = true
    setGalleryLoading(true)
    setGalleryError('')
    listPublicTrees({ limit: 36 })
      .then(trees => { if (active) setPublicTrees(trees) })
      .catch(error => { if (active) setGalleryError(error.message || 'Impossible de charger la galerie.') })
      .finally(() => { if (active) setGalleryLoading(false) })

    return () => { active = false }
  }, [activeView])

  // Les nouveaux vœux sont synchronisés entre les visiteurs du même sapin.
  useEffect(() => {
    if (!isSupabaseConfigured || !currentTree?.id) return undefined
    let active = true
    const channel = subscribeToTreeWishes(currentTree.id, async () => {
      try {
        const latestWishes = await listTreeWishes(currentTree.id)
        if (active) setWishes(latestWishes)
      } catch (error) {
        if (active) setActionStatus(`Actualisation des vœux impossible : ${error.message}`)
      }
    })

    return () => {
      active = false
      void removeRealtimeChannel(channel)
    }
  }, [currentTree?.id])

  // Charge les réactions associées aux vœux visibles sur le sapin courant.
  const currentWishIdsKey = wishes.map(wish => wish.id).filter(Boolean).join('|')
  useEffect(() => {
    if (!isSupabaseConfigured || !currentTree?.id || !currentWishIdsKey) {
      setWishReactionSummaries({})
      return undefined
    }

    let active = true
    listWishReactions(currentTree.id, currentWishIdsKey.split('|'))
      .then(summary => { if (active) setWishReactionSummaries(summary) })
      .catch(error => { if (active) setActionStatus(`Chargement des réactions impossible : ${error.message}`) })

    return () => { active = false }
  }, [currentTree?.id, currentWishIdsKey, backendUser?.id])

  // Les réactions sont actualisées en temps réel sur le sapin affiché.
  useEffect(() => {
    if (!isSupabaseConfigured || !currentTree?.id || !currentWishIdsKey) return undefined
    let active = true
    const channel = subscribeToTreeReactions(currentTree.id, async () => {
      try {
        const summary = await listWishReactions(currentTree.id, currentWishIdsKey.split('|'))
        if (active) setWishReactionSummaries(summary)
      } catch (error) {
        if (active) setActionStatus(`Actualisation des réactions impossible : ${error.message}`)
      }
    })

    return () => {
      active = false
      void removeRealtimeChannel(channel)
    }
  }, [currentTree?.id, currentWishIdsKey, backendUser?.id])

  // Notifications privées du compte : un nouvel événement est également reçu en temps réel.
  useEffect(() => {
    if (!isSupabaseConfigured || !backendUser?.id) {
      setNotifications([])
      setNotificationsLoading(false)
      return undefined
    }

    let active = true
    const loadNotifications = async () => {
      try {
        const rows = await listUserNotifications({ limit: 20 })
        if (active) setNotifications(rows)
      } catch (error) {
        if (active) setActionStatus(`Chargement des notifications impossible : ${error.message}`)
      } finally {
        if (active) setNotificationsLoading(false)
      }
    }

    setNotificationsLoading(true)
    void loadNotifications()
    const channel = subscribeToUserNotifications(backendUser.id, () => { void loadNotifications() })

    return () => {
      active = false
      void removeRealtimeChannel(channel)
    }
  }, [backendUser?.id])

  // La révélation suit l'ordre des emplacements sur le sapin et met en lumière
  // la décoration active dans la scène 3D.
  useEffect(() => {
    if (activeView !== 'reveal') return
    setPicked(activeRevealWish)
  }, [activeView, revealIndex, wishes])

  // Défilement cinématique : chaque souhait reste affiché quelques secondes.
  // L'utilisateur peut interrompre la lecture à tout moment, notamment pour écouter un vocal.
  useEffect(() => {
    if (activeView !== 'reveal' || !revealPlaying || revealWishes.length <= 1) return undefined
    const timer = window.setTimeout(() => {
      if (revealIndex >= revealWishes.length - 1) {
        setRevealPlaying(false)
      } else {
        setRevealIndex(index => Math.min(index + 1, revealWishes.length - 1))
      }
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [activeView, revealPlaying, revealIndex, revealWishes.length])

  useEffect(() => () => music.stop(), [])

  useEffect(() => {
    if (!wishReportTarget || wishReportBusy) return undefined
    const closeOnEscape = event => {
      if (event.key === 'Escape') setWishReportTarget(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [wishReportTarget, wishReportBusy])

  useEffect(() => {
    if (picked && !wishes.some(wish => wish.id === picked.id)) setPicked(null)
  }, [picked, wishes])

  const navigate = view => {
    setActiveView(view)
    setMobileMenuOpen(false)
    setActionStatus('')
  }

  const startWishReveal = () => {
    if (!revealWishes.length) return
    setRevealIndex(0)
    setPicked(revealWishes[0])
    setRevealPlaying(revealWishes.length > 1)
    setMobileMenuOpen(false)
    setActionStatus('')
    setActiveView('reveal')
  }

  const leaveWishReveal = () => {
    setRevealPlaying(false)
    navigate('wishes')
  }

  const moveReveal = direction => {
    setRevealPlaying(false)
    setRevealIndex(index => Math.max(0, Math.min(revealWishes.length - 1, index + direction)))
  }

  const toggleRevealPlayback = () => {
    if (revealWishes.length <= 1) return
    if (!revealPlaying && revealIndex >= revealWishes.length - 1) {
      setRevealIndex(0)
      setRevealPlaying(true)
      return
    }
    setRevealPlaying(value => !value)
  }

  const ensureCurrentTree = async () => {
    if (!isSupabaseConfigured) return null
    if (currentTree) return currentTree
    if (/^\/sapin\//i.test(window.location.pathname)) {
      throw new Error('Le sapin demandé n’a pas pu être chargé. Vérifiez le lien avant de réessayer.')
    }

    const { tree, user } = await createTree({ name: 'Mon sapin des vœux', settings: { ...DEFAULT_TREE_SETTINGS } })
    setCurrentTree(tree)
    setBackendUser(user)
    setWishes([])
    setBackendState('online')
    try { localStorage.setItem(CURRENT_TREE_KEY, tree.slug) } catch { /* Le lien reste disponible dans l’URL. */ }
    window.history.pushState({}, '', `/sapin/${tree.slug}`)
    return tree
  }

  const openStudio = async () => {
    try {
      if (isSupabaseConfigured) await ensureCurrentTree()
      navigate('studio')
    } catch (error) {
      setBackendState('error')
      setActionStatus(error.message)
    }
  }

  const openShare = async () => {
    try {
      if (isSupabaseConfigured) await ensureCurrentTree()
      navigate('share')
    } catch (error) {
      setBackendState('error')
      setActionStatus(error.message)
    }
  }

  const canCustomizeCurrentTree = !isSupabaseConfigured || Boolean(
    currentTree?.id && backendUser?.id && backendUser.id === currentTree.owner_id,
  )

  const changeTreeSetting = (key, value) => {
    if (key === 'defaultColor') setSelectedColor(value)
    if (key === 'lit') setLit(Boolean(value))
    setTreeSettingsDraft(current => normalizeTreeSettings({ ...current, [key]: value }))
  }

  const resetTreeSettings = () => {
    setTreeSettingsDraft({ ...DEFAULT_TREE_SETTINGS })
    setLit(DEFAULT_TREE_SETTINGS.lit)
    setSelectedColor(DEFAULT_TREE_SETTINGS.defaultColor)
    setActionStatus('Le style d’origine est rétabli dans l’aperçu. Enregistrez pour le conserver.')
  }

  const saveTreeCustomization = async () => {
    if (treeSettingsSaving) return
    const settings = normalizeTreeSettings({ ...treeSettingsDraft, lit, defaultColor: selectedColor })

    if (!isSupabaseConfigured) {
      try { localStorage.setItem('sapin-des-voeux-design', JSON.stringify(settings)) } catch { /* Le style reste appliqué à cet aperçu. */ }
      setTreeSettingsDraft(settings)
      setActionStatus('Votre style est appliqué à cet aperçu local.')
      return
    }

    if (!currentTree?.id || !canCustomizeCurrentTree) {
      setActionStatus('Seul le propriétaire peut enregistrer le style de ce sapin.')
      return
    }

    setTreeSettingsSaving(true)
    try {
      const updated = await updateOwnedTree(currentTree.id, { settings })
      setCurrentTree(current => current?.id === updated.id ? { ...current, ...updated } : current)
      setTreeSettingsDraft(settings)
      setActionStatus('Votre sapin a adopté son nouveau style. Les changements sont enregistrés !')
      setAnnouncement('Personnalisation du sapin enregistrée.')
    } catch (error) {
      setActionStatus(error.message || 'Impossible d’enregistrer la personnalisation.')
    } finally {
      setTreeSettingsSaving(false)
    }
  }

  const refreshOwnedTrees = async () => {
    if (!isSupabaseConfigured) return
    const result = await listOwnedTrees()
    setBackendUser(result.user)
    setOwnedTrees(result.trees)
  }

  const createTreeFromDashboard = async () => {
    setDashboardBusy(true)
    setDashboardError('')
    try {
      const { tree, user } = await createTree({ name: 'Mon sapin des vœux', settings: { ...DEFAULT_TREE_SETTINGS } })
      setCurrentTree(tree)
      setBackendUser(user)
      setWishes([])
      setPicked(null)
      setBackendState('online')
      try { localStorage.setItem(CURRENT_TREE_KEY, tree.slug) } catch { /* Le lien reste disponible dans l'URL. */ }
      window.history.pushState({}, '', `/sapin/${tree.slug}`)
      await refreshOwnedTrees()
      navigate('studio')
      setActionStatus('Votre nouveau sapin est prêt à être personnalisé.')
    } catch (error) {
      setDashboardError(error.message || 'Impossible de créer un nouveau sapin.')
    } finally {
      setDashboardBusy(false)
    }
  }

  const openOwnedTree = async tree => {
    setDashboardBusy(true)
    setDashboardError('')
    try {
      const user = await getCurrentUser()
      if (!user || user.id !== tree.owner_id) throw new Error('Cette création n’est pas associée à votre session.')
      const latestTree = await getTreeBySlug(tree.slug)
      if (!latestTree) throw new Error('Ce sapin est introuvable ou n’est plus accessible.')
      const latestWishes = await listTreeWishes(latestTree.id)
      setBackendUser(user)
      setCurrentTree(latestTree)
      setWishes(latestWishes)
      setPicked(null)
      setBackendState('online')
      try { localStorage.setItem(CURRENT_TREE_KEY, latestTree.slug) } catch { /* Le lien reste disponible dans l'URL. */ }
      window.history.pushState({}, '', `/sapin/${latestTree.slug}`)
      navigate('home')
      setActionStatus('Votre sapin a été chargé.')
    } catch (error) {
      setDashboardError(error.message || 'Impossible d’ouvrir ce sapin.')
    } finally {
      setDashboardBusy(false)
    }
  }

  const refreshGallery = async () => {
    if (!isSupabaseConfigured || galleryLoading) return
    setGalleryLoading(true)
    setGalleryError('')
    try {
      const trees = await listPublicTrees({ limit: 36 })
      setPublicTrees(trees)
    } catch (error) {
      setGalleryError(error.message || 'Impossible d’actualiser la galerie.')
    } finally {
      setGalleryLoading(false)
    }
  }

  const openPublicTree = async tree => {
    setGalleryError('')
    try {
      const latestTree = await getTreeBySlug(tree.slug)
      if (!latestTree || latestTree.is_public !== true) {
        throw new Error('Ce sapin n’est plus disponible dans la galerie publique.')
      }
      const latestWishes = await listTreeWishes(latestTree.id)
      const user = await getCurrentUser()
      setBackendUser(user)
      setCurrentTree(latestTree)
      setWishes(latestWishes)
      setPicked(null)
      setBackendState('online')
      try { localStorage.setItem(CURRENT_TREE_KEY, latestTree.slug) } catch { /* Le lien reste accessible dans l'URL. */ }
      window.history.pushState({}, '', `/sapin/${latestTree.slug}`)
      navigate('home')
      setActionStatus(`Vous découvrez « ${latestTree.name} ».`)
    } catch (error) {
      setGalleryError(error.message || 'Impossible d’ouvrir ce sapin.')
    }
  }

  const saveTreeName = async tree => {
    setDashboardBusy(true)
    setDashboardError('')
    try {
      const updated = await updateOwnedTree(tree.id, { name: editingTreeName })
      setOwnedTrees(current => current.map(item => item.id === updated.id ? { ...item, ...updated } : item))
      if (currentTree?.id === updated.id) setCurrentTree(current => ({ ...current, ...updated }))
      setEditingTreeId(null)
      setEditingTreeName('')
    } catch (error) {
      setDashboardError(error.message || 'Impossible de renommer ce sapin.')
    } finally {
      setDashboardBusy(false)
    }
  }

  const toggleTreeSetting = async (tree, field) => {
    setDashboardBusy(true)
    setDashboardError('')
    try {
      const updated = await updateOwnedTree(tree.id, { [field]: !tree[field] })
      setOwnedTrees(current => current.map(item => item.id === updated.id ? { ...item, ...updated } : item))
      if (currentTree?.id === updated.id) setCurrentTree(current => ({ ...current, ...updated }))
    } catch (error) {
      setDashboardError(error.message || 'Impossible de modifier les paramètres de ce sapin.')
    } finally {
      setDashboardBusy(false)
    }
  }

  const removeOwnedTree = async tree => {
    const accepted = window.confirm(`Supprimer « ${tree.name} » et tous les vœux qui y sont accrochés ? Cette action est définitive.`)
    if (!accepted) return
    setDashboardBusy(true)
    setDashboardError('')
    try {
      await deleteOwnedTree(tree.id)
      setOwnedTrees(current => current.filter(item => item.id !== tree.id))
      if (currentTree?.id === tree.id) {
        setCurrentTree(null)
        setWishes([])
        setPicked(null)
        try { localStorage.removeItem(CURRENT_TREE_KEY) } catch { /* Stockage facultatif. */ }
        window.history.replaceState({}, '', '/')
        setBackendState('ready')
      }
      setActionStatus('Le sapin et ses vœux ont été supprimés.')
    } catch (error) {
      setDashboardError(error.message || 'Impossible de supprimer ce sapin.')
    } finally {
      setDashboardBusy(false)
    }
  }

  const copyTreeLink = async tree => {
    const url = `${window.location.origin}/sapin/${tree.slug}`
    try {
      await navigator.clipboard.writeText(url)
      setActionStatus('Le lien du sapin a été copié.')
    } catch {
      setActionStatus(url)
    }
  }

  const canRemoveWish = wish => (
    !isSupabaseConfigured
    || Boolean(backendUser && (backendUser.id === currentTree?.owner_id || backendUser.id === wish.authorId))
  )

  const handleWishReaction = async (wish, reactionType) => {
    if (!isSupabaseConfigured || !currentTree?.id) {
      setActionStatus('Les réactions sont disponibles lorsque le sapin est connecté à Supabase.')
      return
    }
    setReactionPending(current => ({ ...current, [wish.id]: true }))
    try {
      const result = await toggleWishReaction(currentTree.id, wish.id, reactionType)
      setBackendUser(result.user)
      const summary = await listWishReactions(currentTree.id, wishes.map(item => item.id))
      setWishReactionSummaries(summary)
      setAnnouncement(result.active ? `Réaction ${reactionType} ajoutée.` : 'Votre réaction a été retirée.')
    } catch (error) {
      setActionStatus(error.message || 'Impossible d’enregistrer votre réaction.')
    } finally {
      setReactionPending(current => ({ ...current, [wish.id]: false }))
    }
  }

  const openWishReportDialog = wish => {
    setWishReportTarget(wish)
    setWishReportReason('inappropriate')
    setWishReportDetails('')
    setWishReportError('')
  }

  const submitWishReport = async event => {
    event.preventDefault()
    if (!wishReportTarget || !currentTree?.id || wishReportBusy) return
    setWishReportBusy(true)
    setWishReportError('')
    try {
      const result = await createWishReport(currentTree.id, wishReportTarget.id, {
        reason: wishReportReason,
        details: wishReportDetails,
      })
      setBackendUser(result.user)
      setWishReportTarget(null)
      setWishReportDetails('')
      setActionStatus('Merci. Votre signalement a été transmis au propriétaire du sapin.')
      setAnnouncement('Signalement transmis au propriétaire du sapin.')
    } catch (error) {
      setWishReportError(error.message || 'Impossible de transmettre ce signalement.')
    } finally {
      setWishReportBusy(false)
    }
  }

  const moderateWishReport = async (report, action) => {
    if (!report || moderationBusyId) return
    if (action === 'remove' && !window.confirm('Retirer définitivement ce vœu du sapin ? Le signalement restera conservé dans votre historique de modération.')) return
    setModerationBusyId(report.id)
    setModerationError('')
    try {
      if (action === 'remove' && report.wish_id) {
        await deleteTreeWish(report.wish_id)
      }
      const status = action === 'remove' ? 'actioned' : action
      await updateWishReportStatus(report.id, status)
      const reports = await listOwnedTreeReports(ownedTrees.map(tree => tree.id))
      setModerationReports(reports)
      if (action === 'remove' && currentTree?.id === report.tree_id) {
        const latestWishes = await listTreeWishes(report.tree_id)
        setWishes(latestWishes)
        setPicked(current => current && latestWishes.some(wish => wish.id === current.id) ? current : null)
      }
      setActionStatus(action === 'remove' ? 'Le vœu a été retiré et le signalement archivé.' : action === 'dismissed' ? 'Le signalement a été classé sans suite.' : 'Le signalement a été marqué comme examiné.')
    } catch (error) {
      setModerationError(error.message || 'Impossible de traiter ce signalement.')
    } finally {
      setModerationBusyId(null)
    }
  }

  const handleOpenNotification = async notification => {
    setNotificationsOpen(false)
    try {
      if (!notification.is_read) {
        await markNotificationRead(notification.id)
        setNotifications(current => current.map(item => item.id === notification.id ? { ...item, is_read: true } : item))
      }
      if (!notification.tree_slug) return
      const tree = await getTreeBySlug(notification.tree_slug)
      if (!tree) throw new Error('Ce sapin n’est plus accessible.')
      const latestWishes = await listTreeWishes(tree.id)
      const user = await getCurrentUser()
      setBackendUser(user)
      setCurrentTree(tree)
      setWishes(latestWishes)
      setPicked(notification.wish_id ? latestWishes.find(item => item.id === notification.wish_id) || null : null)
      setBackendState('online')
      try { localStorage.setItem(CURRENT_TREE_KEY, tree.slug) } catch { /* L’URL reste le lien de référence. */ }
      window.history.pushState({}, '', `/sapin/${tree.slug}`)
      navigate(notification.event_type === 'wish_reported' ? 'account' : 'wishes')
    } catch (error) {
      setActionStatus(error.message || 'Impossible d’ouvrir cette notification.')
    }
  }

  const handleMarkAllNotificationsRead = async () => {
    const hasUnread = notifications.some(notification => !notification.is_read)
    if (!hasUnread || notificationsBusy) return
    setNotificationsBusy(true)
    try {
      await markAllNotificationsRead()
      setNotifications(current => current.map(notification => ({ ...notification, is_read: true })))
    } catch (error) {
      setActionStatus(error.message || 'Impossible de marquer les notifications comme lues.')
    } finally {
      setNotificationsBusy(false)
    }
  }

  const toggleSound = async () => {
    if (!sound) {
      try {
        await music.start()
        setSound(true)
        setAnnouncement('Ambiance musicale activée')
      } catch {
        setActionStatus('La musique ne peut pas être lancée sur cet appareil.')
      }
    } else {
      music.stop()
      setSound(false)
      setAnnouncement('Ambiance musicale désactivée')
    }
  }

  const handleVoiceDraftChange = recording => {
    setVoiceDraft(recording)
    if (!recording) setVoicePending(null)
  }

  const retryPendingVoiceUpload = async () => {
    if (!voicePending || !voiceDraft || voiceUploading) return
    setVoiceUploading(true)
    try {
      const voiceMessage = await uploadWishVoiceMessage(voicePending.treeId, voicePending.wishId, voiceDraft)
      const updatedWish = wishes.find(item => item.id === voicePending.wishId)
      setWishes(current => current.map(item => item.id === voicePending.wishId ? { ...item, voiceMessage } : item))
      if (updatedWish) setPicked({ ...updatedWish, voiceMessage })
      setVoiceDraft(null)
      setVoicePending(null)
      setActionStatus('Votre message vocal est maintenant attaché à votre décoration.')
      setAnnouncement('Message vocal ajouté au vœu.')
    } catch (error) {
      setActionStatus(error.message || 'Impossible de joindre le message vocal. Réessayez.')
    } finally {
      setVoiceUploading(false)
    }
  }

  const addWish = async event => {
    event.preventDefault()
    const cleanText = text.trim().slice(0, MAX_WISH_LENGTH)
    if (!cleanText || full || voiceRecording || voiceUploading || voicePending) return

    if (isSupabaseConfigured) {
      try {
        const tree = await ensureCurrentTree()
        const { wish, user } = await addTreeWish(tree.id, { text: cleanText, color: selectedColor })
        setBackendUser(user)
        setWishes(current => current.some(item => item.id === wish.id) ? current : [...current, wish])
        setPicked(wish)
        setText('')
        setActionStatus('')
        setAnnouncement(`Votre vœu a été accroché : ${wish.text}`)

        if (voiceDraft?.blob) {
          setVoiceUploading(true)
          try {
            const voiceMessage = await uploadWishVoiceMessage(tree.id, wish.id, voiceDraft)
            const wishWithVoice = { ...wish, voiceMessage }
            setWishes(current => current.map(item => item.id === wish.id ? wishWithVoice : item))
            setPicked(wishWithVoice)
            setVoiceDraft(null)
            setActionStatus('Votre vœu et votre message vocal ont été accrochés au sapin.')
            setAnnouncement('Votre message vocal accompagne maintenant votre vœu.')
          } catch (voiceError) {
            setVoicePending({ treeId: tree.id, wishId: wish.id })
            setActionStatus(`Votre vœu est bien accroché, mais le message vocal n’a pas pu être envoyé. Vous pouvez réessayer depuis le vœu sélectionné. ${voiceError.message || ''}`)
          } finally {
            setVoiceUploading(false)
          }
        }
      } catch (error) {
        setActionStatus(error.message || 'Impossible d’accrocher ce vœu.')
      }
      return
    }

    const occupied = new Set(wishes.map(wish => wish.slot).filter(Number.isInteger))
    const slot = SLOTS.findIndex((_, index) => !occupied.has(index))
    if (slot < 0) return
    const wish = { id: makeId(), text: cleanText, color: selectedColor, slot }
    setWishes(current => current.length < SLOTS.length ? [...current, wish] : current)
    setPicked(wish)
    setText('')
    setActionStatus('')
    setAnnouncement(`Votre vœu a été accroché : ${wish.text}`)
  }

  const removeWish = async wishToRemove => {
    const target = wishToRemove || picked
    if (!target) return
    if (!canRemoveWish(target)) {
      setActionStatus('Seul l’auteur de ce vœu ou le propriétaire du sapin peut le retirer.')
      return
    }

    if (isSupabaseConfigured && currentTree) {
      try {
        await deleteTreeWish(target.id)
      } catch (error) {
        setActionStatus(error.message || 'Impossible de retirer ce vœu.')
        return
      }
    }

    setAnnouncement(`Vœu décroché : ${target.text}`)
    setWishes(current => current.filter(wish => wish.id !== target.id))
    if (voicePending?.wishId === target.id) { setVoicePending(null); setVoiceDraft(null) }
    setPicked(null)
    setActionStatus('Ce vœu a été retiré du sapin.')
  }

  const exportImage = async () => {
    if (exporting || !canvas.current) return
    setExporting(true)
    setActionStatus('Préparation de votre image…')
    setAnnouncement('Préparation de votre image')
    try {
      const success = await saveImage(canvas.current, wishes.length)
      const message = success ? 'Votre sapin a été enregistré en PNG.' : 'Impossible de créer l’image. Réessayez dans quelques instants.'
      setActionStatus(message)
      setAnnouncement(message)
    } catch {
      setActionStatus('Une erreur est survenue pendant la création de l’image.')
    } finally {
      setExporting(false)
    }
  }

  const shareTree = async () => {
    if (sharing || !canvas.current) return
    setSharing(true)
    setActionStatus('Préparation du partage…')
    const shareText = `J’ai accroché ${wishes.length} vœu${wishes.length === 1 ? '' : 'x'} au Sapin des vœux. Et toi, quel est ton souhait ?`
    const shareUrl = currentTree ? `${window.location.origin}/sapin/${currentTree.slug}` : window.location.href
    try {
      const artwork = await createWishImage(canvas.current, wishes.length)
      if (artwork && typeof File !== 'undefined' && navigator.share) {
        const blob = await new Promise(resolve => artwork.toBlob(resolve, 'image/png'))
        if (blob) {
          const file = new File([blob], 'mon-sapin-des-voeux.png', { type: 'image/png' })
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ title: 'Le sapin des vœux', text: shareText, files: [file] })
            setActionStatus('Votre sapin a été partagé.')
            return
          }
        }
      }
      if (navigator.share) {
        await navigator.share({ title: 'Le sapin des vœux', text: shareText, url: shareUrl })
        setActionStatus('Merci d’avoir partagé le Sapin des vœux !')
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`)
        setActionStatus('Le message et le lien ont été copiés. Vous pouvez les partager.')
      } else {
        const saved = await saveImage(canvas.current, wishes.length)
        setActionStatus(saved ? 'Votre image a été téléchargée.' : 'Le partage n’est pas disponible sur ce navigateur.')
      }
    } catch (error) {
      setActionStatus(error?.name === 'AbortError' ? 'Partage annulé.' : 'Le partage n’a pas abouti. Réessayez ou enregistrez votre image.')
    } finally {
      setSharing(false)
    }
  }

  const navItems = [
    ['home', 'Accueil', 'home'],
    ['studio', 'Personnaliser', 'palette'],
    ['wishes', 'Mes vœux', 'gift'],
    ['gallery', 'Galerie', 'star'],
    ['share', 'Partager', 'share'],
    ['account', 'Mon espace', 'user'],
  ]

  const renderTree = className => (
    <div className={`tree-frame ${className || ''}`}>
      <Tree
        lit={lit}
        settings={treeSettingsDraft}
        wishes={wishes}
        wishCount={wishes.length}
        openedGiftIds={openedGiftIds}
        onGiftOpen={openGiftReward}
        onGiftLocked={reportLockedGift}
        picked={picked}
        onPick={wish => {
          setPicked(wish)
          if (activeView === 'reveal') {
            const targetIndex = revealWishes.findIndex(item => item.id === wish.id)
            if (targetIndex >= 0) {
              setRevealPlaying(false)
              setRevealIndex(targetIndex)
            }
          }
          setAnnouncement(`Vœu sélectionné : ${wish.text}`)
        }}
        canvasRef={canvas}
      />
    </div>
  )

  const visiblePublicTrees = publicTrees
    .filter(tree => tree.name.toLocaleLowerCase('fr').includes(gallerySearch.trim().toLocaleLowerCase('fr')))
    .sort((first, second) => gallerySort === 'popular'
      ? (second.wish_count || 0) - (first.wish_count || 0)
      : new Date(second.created_at).getTime() - new Date(first.created_at).getTime())


  return (
    <>
      {introVisible ? (
        <ChristmasIntro sound={sound} onToggleSound={() => void toggleSound()} onEnter={enterPlatform} />
      ) : (
        <main className={`app-shell${platformEntering ? ' is-entering' : ''}`} id="main-content">
      <div className="ambient-sky" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>
      <a className="skip-link" href="#page-content">Aller au contenu principal</a>

      <div className="site-chrome">
        <ChristmasCountdown variant="platform" />
        <header className="site-header">
        <button className="brand" type="button" onClick={() => navigate('home')} aria-label="Le sapin des vœux, accueil">
          <BrandMark />
          <span className="brand-name">Le sapin <em>des vœux</em></span>
        </button>

        <button className="mobile-menu-toggle" type="button" aria-expanded={mobileMenuOpen} aria-controls="primary-navigation" aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMobileMenuOpen(value => !value)}>
          <span className="menu-bars" aria-hidden="true">{mobileMenuOpen ? '×' : '☰'}</span>
        </button>

        <nav id="primary-navigation" className={`main-nav ${mobileMenuOpen ? 'is-open' : ''}`} aria-label="Navigation principale">
          {navItems.map(([view, label, icon]) => (
            <button key={view} type="button" className={`nav-link ${activeView === view ? 'is-active' : ''}`} onClick={() => view === 'share' ? void openShare() : navigate(view)} aria-current={activeView === view ? 'page' : undefined}>
              <Icon name={icon} /><span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="header-tools">
          {isSupabaseConfigured && <span className={`backend-indicator backend-indicator--${backendState}`} title={backendState === 'online' ? 'Synchronisation en ligne' : backendState === 'ready' ? 'Backend prêt : créez votre sapin' : backendState === 'loading' ? 'Connexion au backend…' : 'Connexion backend à vérifier'}>{backendState === 'online' ? 'En ligne' : backendState === 'ready' ? 'Prêt' : backendState === 'loading' ? 'Connexion…' : 'Hors ligne'}</span>}
          {isSupabaseConfigured && (
            <div className="notification-wrap">
              <button
                className={`notification-toggle ${notificationsOpen ? 'is-open' : ''}`}
                type="button"
                onClick={() => setNotificationsOpen(value => !value)}
                aria-label={`Notifications${notifications.some(item => !item.is_read) ? `, ${notifications.filter(item => !item.is_read).length} non lue(s)` : ''}`}
                aria-expanded={notificationsOpen}
                aria-controls="notification-panel"
              >
                <Icon name="bell" />
                {notifications.some(item => !item.is_read) && <span className="notification-badge">{Math.min(99, notifications.filter(item => !item.is_read).length)}</span>}
              </button>
              {notificationsOpen && (
                <section className="notification-panel" id="notification-panel" aria-label="Centre de notifications">
                  <div className="notification-panel-header">
                    <div><small>Votre activité</small><strong>Notifications</strong></div>
                    <button type="button" onClick={() => void handleMarkAllNotificationsRead()} disabled={notificationsBusy || !notifications.some(item => !item.is_read)}>Tout lire</button>
                  </div>
                  {notificationsLoading ? (
                    <p className="notification-empty">Chargement de vos notifications…</p>
                  ) : notifications.length ? (
                    <div className="notification-list">
                      {notifications.map(notification => (
                        <button type="button" key={notification.id} className={`notification-item ${notification.is_read ? '' : 'is-unread'}`} onClick={() => void handleOpenNotification(notification)}>
                          <span className="notification-item-icon"><Icon name={notification.event_type === 'wish_reacted' ? 'heart' : notification.event_type === 'voice_added' ? 'music' : notification.event_type === 'wish_reported' ? 'flag' : 'gift'} /></span>
                          <span className="notification-item-copy"><strong>{notification.event_type === 'wish_reacted' ? 'Une réaction à votre vœu' : notification.event_type === 'voice_added' ? 'Un message vocal' : notification.event_type === 'wish_reported' ? 'Un vœu a été signalé' : 'Un nouveau vœu'}</strong><span>{notification.message}</span><small>{notification.tree_name} · {new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(notification.created_at))}</small></span>
                          {!notification.is_read && <i className="notification-unread-dot" aria-label="Non lue" />}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="notification-empty"><span>✧</span><strong>Tout est calme sous les étoiles.</strong><p>Les nouveaux vœux et les réactions apparaîtront ici.</p></div>
                  )}
                </section>
              )}
            </div>
          )}
          <button className={`sound-toggle ${sound ? 'is-on' : ''}`} type="button" onClick={() => void toggleSound()} aria-pressed={sound}>
            <Icon name="music" /><span>{sound ? 'Musique : ON' : 'Musique : OFF'}</span><i aria-hidden="true" />
          </button>
          <div className="header-count" aria-live="polite"><strong>{String(wishes.length).padStart(2, '0')}</strong><span>/ {SLOTS.length}</span><small>vœux accrochés</small></div>
        </div>
        </header>
      </div>

      <div className="ambient-glow ambient-glow--one" aria-hidden="true" />
      <div className="ambient-glow ambient-glow--two" aria-hidden="true" />

      <div id="page-content" className="page-content">
        {activeView === 'home' && (
          <section className="home-page" aria-labelledby="home-title">
            <div className="home-copy">
              <p className="eyebrow"><span className="eyebrow-star">✦</span> Christmas Dev Challenge · 2026 · Bénin</p>
              <h1 id="home-title">Cette année,<br /><em>faisons briller</em><br />nos vœux.</h1>
              <div className="gold-swish" aria-hidden="true"><span /></div>
              <p className="home-description">Accrochez un souhait à notre sapin de Noël et partagez la magie des fêtes avec vos proches.</p>
              <div className="hero-actions">
                <button className="button-primary" type="button" onClick={() => void openStudio()}>Créer mon sapin <Icon name="arrow" /></button>
                <button className="button-secondary" type="button" onClick={() => navigate('wishes')}><Icon name="gift" /> Découvrir les vœux</button>
              </div>
              <p className="home-signature">Chaque décoration raconte une histoire.<br />Chaque vœu fait grandir la magie.</p>
            </div>

            <div className="home-scene-wrap">
              <div className="scene-caption"><span className="scene-caption-dot" /> Votre sapin prend vie</div>
              {renderTree('tree-frame--hero')}
              <div className="scene-ground-glow" aria-hidden="true" />
              <div className="scene-note"><Icon name="star" /><span>Un vœu. Une lumière.<br />Une magie à partager.</span></div>
            </div>

            <div className="feature-ribbon" aria-label="Fonctionnalités">
              <div className="feature-item"><Icon name="palette" /><span><strong>Personnalisez</strong><small>Votre sapin unique</small></span></div>
              <div className="feature-item"><Icon name="gift" /><span><strong>Accrochez</strong><small>Vos plus beaux vœux</small></span></div>
              <div className="feature-item"><Icon name="share" /><span><strong>Partagez</strong><small>La magie avec vos proches</small></span></div>
              <div className="feature-item"><Icon name="star" /><span><strong>Immersion 3D</strong><small>Une expérience à vivre</small></span></div>
            </div>
          </section>
        )}

        {activeView === 'studio' && (
          <section className="studio-page" aria-labelledby="studio-title">
            <div className="page-heading">
              <div><p className="eyebrow">L'atelier de Noël</p><h1 id="studio-title">Imaginez votre <em>sapin idéal.</em></h1><p>Choisissez vos couleurs, faites briller les lumières et accrochez votre premier souhait.</p></div>
              <button className="quiet-link" type="button" onClick={() => navigate('home')}>← Retour à l'accueil</button>
            </div>

            <div className="studio-layout">
              <aside className="studio-sidebar catalog-panel" aria-label="Options de personnalisation">
                <div className="panel-heading"><span className="panel-icon"><Icon name="palette" /></span><div><small>Votre univers</small><h2>Personnalisation</h2></div></div>
                {!canCustomizeCurrentTree && isSupabaseConfigured && (
                  <div className="customization-readonly"><Icon name="lock" /><span>Vous découvrez ce sapin. Seul son propriétaire peut modifier son apparence.</span></div>
                )}

                <div className="catalog-section">
                  <p className="section-label">Silhouette du sapin</p>
                  <div className="design-choice-grid design-choice-grid--three">
                    {TREE_CUSTOMIZATION_OPTIONS.silhouette.map(option => (
                      <button key={option.id} type="button" className={`design-choice ${treeSettingsDraft.silhouette === option.id ? 'is-selected' : ''}`} onClick={() => changeTreeSetting('silhouette', option.id)} disabled={!canCustomizeCurrentTree} aria-pressed={treeSettingsDraft.silhouette === option.id}>
                        <span className="design-choice-symbol">{option.icon}</span><strong>{option.label}</strong><small>{option.description}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="catalog-divider" />
                <div className="catalog-section">
                  <p className="section-label">Univers décoratif</p>
                  <div className="design-theme-grid">
                    {TREE_CUSTOMIZATION_OPTIONS.theme.map(option => (
                      <button key={option.id} type="button" className={`design-theme-choice ${treeSettingsDraft.theme === option.id ? 'is-selected' : ''}`} onClick={() => changeTreeSetting('theme', option.id)} disabled={!canCustomizeCurrentTree} aria-pressed={treeSettingsDraft.theme === option.id}>
                        <span className="theme-swatches">{option.colors.map(color => <i key={color} style={{ background: color }} />)}</span>
                        <strong>{option.label}</strong><small>{option.description}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="catalog-divider" />
                <div className="catalog-section">
                  <p className="section-label">Décoration du sommet</p>
                  <div className="topper-options">
                    {TREE_CUSTOMIZATION_OPTIONS.topper.map(option => (
                      <button key={option.id} type="button" className={`topper-choice ${treeSettingsDraft.topper === option.id ? 'is-selected' : ''}`} onClick={() => changeTreeSetting('topper', option.id)} disabled={!canCustomizeCurrentTree} aria-pressed={treeSettingsDraft.topper === option.id}>
                        <span>{option.symbol}</span><small>{option.label}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="catalog-divider" />
                <div className="catalog-section">
                  <p className="section-label">Guirlandes lumineuses</p>
                  <div className="garland-options">
                    {TREE_CUSTOMIZATION_OPTIONS.garland.map(option => (
                      <button key={option.id} type="button" className={`garland-choice ${treeSettingsDraft.garland === option.id ? 'is-selected' : ''}`} onClick={() => changeTreeSetting('garland', option.id)} disabled={!canCustomizeCurrentTree} aria-pressed={treeSettingsDraft.garland === option.id}>
                        <span className={`garland-sample garland-sample--${option.id}`} aria-hidden="true"><i /><i /><i /></span>
                        <span><strong>{option.label}</strong><small>{option.description}</small></span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="catalog-divider" />
                <div className="catalog-section">
                  <p className="section-label">Couleur de votre vœu</p>
                  <div className="ornament-swatches">
                    {COLORS.map((color, index) => (
                      <button key={color[0]} type="button" className={`ornament-choice ${selectedColor === index ? 'is-selected' : ''}`} onClick={() => changeTreeSetting('defaultColor', index)} aria-pressed={selectedColor === index}>
                        <span className="ornament-ball" style={{ '--swatch': color[0], '--swatch-light': color[1] }} />
                        <small>{COLOR_NAMES[index] || `Couleur ${index + 1}`}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="catalog-divider" />
                <div className="catalog-section">
                  <p className="section-label">Éclairage du sapin</p>
                  <button type="button" className={`lighting-option ${lit ? 'is-selected' : ''}`} onClick={() => changeTreeSetting('lit', !lit)} disabled={!canCustomizeCurrentTree} aria-pressed={lit}>
                    <span className="lighting-preview"><span /><span /><span /></span>
                    <span><strong>{lit ? 'Lumières allumées' : 'Lumières éteintes'}</strong><small>Guirlandes et sommet</small></span>
                    <i className="toggle-indicator" aria-hidden="true" />
                  </button>
                </div>

                {canCustomizeCurrentTree && (
                  <div className="design-save-actions">
                    <button type="button" className="button-primary button-full" onClick={() => void saveTreeCustomization()} disabled={treeSettingsSaving}>
                      {treeSettingsSaving ? 'Enregistrement…' : 'Enregistrer mon style'} <Icon name="check" />
                    </button>
                    <button type="button" className="design-reset-button" onClick={resetTreeSettings} disabled={treeSettingsSaving}>Réinitialiser</button>
                  </div>
                )}
                <div className="catalog-tip"><Icon name="sparkle" /><p>Votre aperçu se met à jour immédiatement. Enregistrez pour retrouver ce style sur tous vos appareils.</p></div>
              </aside>

              <div className="studio-stage-card">
                <div className="stage-card-top"><span><i /> Aperçu en direct</span><span>3D interactif</span></div>
                {renderTree('tree-frame--studio')}
                <div className="stage-card-bottom"><span>Faites glisser pour explorer</span><span className="stage-dot-separator">·</span><span>Sélectionnez une boule ou un cadeau pour découvrir une surprise</span></div>
                <div className="gift-milestone-panel" aria-label="Cadeaux à débloquer">
                  <div className="gift-milestone-heading"><span>Les surprises de Nicolas</span><small>{giftProgress.filter(item => item.unlocked).length} / {GIFT_REWARDS.length} cadeaux débloqués</small></div>
                  <div className="gift-milestone-list">
                    {giftProgress.map(reward => (
                      <button key={reward.id} type="button" className={`gift-milestone ${reward.unlocked ? 'is-unlocked' : 'is-locked'} ${openedGiftIds.includes(reward.id) ? 'is-opened' : ''}`} onClick={() => reward.unlocked ? openGiftReward(reward) : reportLockedGift({ requiredWishes: reward.requiredWishes, currentWishes: wishes.length })} aria-label={reward.unlocked ? `Découvrir ${reward.title}` : `${reward.title}, déverrouillé à ${reward.requiredWishes} vœux`}>
                        <span className="gift-milestone-symbol">{reward.unlocked ? reward.symbol : '🔒'}</span>
                        <span className="gift-milestone-copy"><strong>{reward.title}</strong><small>{reward.unlocked ? (openedGiftIds.includes(reward.id) ? 'Surprise découverte' : 'Surprise disponible') : `${reward.requiredWishes} vœux nécessaires`}</small></span>
                        <span className="gift-milestone-status">{reward.unlocked ? 'Ouvrir' : `${reward.requiredWishes} / 16`}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <aside className="studio-sidebar wish-panel" aria-label="Ajouter un vœu">
                <div className="panel-heading"><span className="panel-icon"><Icon name="gift" /></span><div><small>Le cœur de l'expérience</small><h2>Votre souhait</h2></div></div>
                <p className="panel-intro">Quel souhait aimeriez-vous voir briller cette année ?</p>
                <form className="studio-wish-form" onSubmit={addWish}>
                  <label htmlFor="studio-wish">Votre message</label>
                  <textarea id="studio-wish" value={text} onChange={event => setText(event.target.value)} maxLength={MAX_WISH_LENGTH} placeholder="Un peu de bonheur, de paix et de belles surprises…" rows="4" />
                  <div className="form-meta"><span>Un message sincère, tout simplement.</span><span>{text.length}/{MAX_WISH_LENGTH}</span></div>
                  <VoiceRecorder
                    value={voiceDraft}
                    onChange={handleVoiceDraftChange}
                    onRecordingState={setVoiceRecording}
                    disabled={!isSupabaseConfigured || full || currentTree?.accepts_wishes === false || voiceUploading || Boolean(voicePending)}
                  />
                  <button className="button-primary button-full" type="submit" disabled={full || !text.trim() || voiceRecording || voiceUploading || Boolean(voicePending)}>
                    {voiceUploading ? 'Envoi du message vocal…' : voicePending ? 'Réessayez le message vocal' : 'Accrocher mon vœu'} <Icon name="arrow" />
                  </button>
                </form>
                <div className="selected-wish-card">
                  <small>Vœu sélectionné</small>
                  <p>{picked ? `« ${picked.text} »` : 'Touchez une décoration sur le sapin pour découvrir son message.'}</p>
                  {picked?.voiceMessage && <WishVoicePlayer voiceMessage={picked.voiceMessage} compact />}
                  {picked && voicePending?.wishId === picked.id && (
                    <div className="voice-pending-note">
                      <span>Votre vœu est accroché. Le message vocal reste prêt à être envoyé.</span>
                      <div className="voice-pending-actions">
                        <button type="button" onClick={() => void retryPendingVoiceUpload()} disabled={voiceUploading}>{voiceUploading ? 'Envoi…' : 'Réessayer l’envoi'}</button>
                        <button type="button" className="voice-pending-cancel" onClick={() => handleVoiceDraftChange(null)} disabled={voiceUploading}>Retirer le vocal</button>
                      </div>
                    </div>
                  )}
                  {picked && canRemoveWish(picked) && <button type="button" className="remove-wish-button" onClick={() => void removeWish()}>Décrocher ce vœu <Icon name="trash" /></button>}
                </div>
                <div className="panel-footer-actions">
                  <button type="button" onClick={() => void exportImage()} disabled={exporting}><Icon name="camera" /> {exporting ? 'Préparation…' : 'Enregistrer'}</button>
                  <button type="button" onClick={() => void openShare()}><Icon name="share" /> Partager</button>
                </div>
                {full && <p className="limit-note">Votre sapin est complet : les 16 vœux ont trouvé leur place.</p>}
              </aside>
            </div>
          </section>
        )}

        {activeView === 'wishes' && (
          <section className="wishes-page" aria-labelledby="wishes-title">
            <div className="page-heading">
              <div><p className="eyebrow">Un jardin de souhaits</p><h1 id="wishes-title">Les vœux qui font <em>briller le sapin.</em></h1><p>Chaque boule garde un petit morceau d'espoir. Découvrez les souhaits déjà accrochés.</p></div>
              <div className="wishes-heading-actions">
                <button className="button-secondary" type="button" onClick={startWishReveal} disabled={!wishes.length}><Icon name="sparkle" /> Révéler les vœux</button>
                <button className="button-primary" type="button" onClick={() => void openStudio()}>Ajouter mon vœu <Icon name="arrow" /></button>
              </div>
            </div>
            <div className="wishes-layout">
              <div className="wishes-list-panel">
                <div className="list-header"><div><small>Notre collection</small><h2>{wishes.length} / {SLOTS.length} vœux accrochés</h2></div><span className="list-sparkle">✦</span></div>
                {wishes.length ? (
                  <div className="wishes-grid">
                    {wishes.map((wish, index) => (
                      <article key={wish.id} className={`wish-card ${picked?.id === wish.id ? 'is-active' : ''}`}>
                        <button type="button" className="wish-card-main" onClick={() => setPicked(wish)} aria-pressed={picked?.id === wish.id}>
                          <span className="wish-card-ball" style={{ '--swatch': COLORS[wish.color % COLORS.length][0], '--swatch-light': COLORS[wish.color % COLORS.length][1] }} />
                          <span className="wish-card-content"><small>Vœu n°{String(index + 1).padStart(2, '0')}</small><strong>« {wish.text} »</strong></span>
                        </button>
                        {wish.voiceMessage && <WishVoicePlayer voiceMessage={wish.voiceMessage} />}
                        {isSupabaseConfigured && (
                          <div className="wish-reactions" aria-label={`Réactions au vœu ${wish.text}`}>
                            {REACTION_OPTIONS.map(reaction => {
                              const summary = wishReactionSummaries[wish.id] || {}
                              const selected = summary.mine === reaction.type
                              return (
                                <button
                                  key={reaction.type}
                                  type="button"
                                  className={`wish-reaction ${selected ? 'is-selected' : ''}`}
                                  onClick={() => void handleWishReaction(wish, reaction.type)}
                                  disabled={Boolean(reactionPending[wish.id])}
                                  aria-pressed={selected}
                                  aria-label={`${reaction.label} : ${summary[reaction.type] || 0} réaction(s)`}
                                  title={`${reaction.label} · ${summary[reaction.type] || 0}`}
                                >
                                  <span aria-hidden="true">{reaction.symbol}</span><small>{summary[reaction.type] || 0}</small>
                                </button>
                              )
                            })}
                          </div>
                        )}
                        {isSupabaseConfigured && currentTree?.is_public && backendUser?.id !== wish.authorId && (
                          <button type="button" className="wish-card-report" onClick={() => openWishReportDialog(wish)} aria-label={`Signaler le vœu ${wish.text}`}>
                            <Icon name="flag" /><span>Signaler</span>
                          </button>
                        )}
                        {canRemoveWish(wish) && <button type="button" className="wish-card-remove" onClick={() => void removeWish(wish)} aria-label={`Décrocher le vœu ${wish.text}`}><Icon name="trash" /></button>}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-wishes"><span className="empty-star">✧</span><h3>Le sapin attend son premier vœu.</h3><p>Un mot doux, un souhait pour demain ou une pensée pour quelqu'un : chaque message trouvera sa place.</p><button type="button" className="button-primary" onClick={() => void openStudio()}>Accrocher le premier vœu <Icon name="arrow" /></button></div>
                )}
              </div>
              <div className="wishes-tree-panel"><div className="panel-heading"><span className="panel-icon"><Icon name="star" /></span><div><small>Votre création</small><h2>Le sapin illuminé</h2></div></div>{renderTree('tree-frame--compact')}<p>Faites glisser le sapin et touchez une boule pour sélectionner son vœu.</p></div>
            </div>
          </section>
        )}

        {activeView === 'reveal' && (
          <section className="reveal-page" aria-labelledby="reveal-title">
            <div className="reveal-heading">
              <div>
                <p className="eyebrow">Un instant à savourer</p>
                <h1 id="reveal-title">La magie de vos <em>vœux.</em></h1>
                <p>Chaque lumière garde un message. Prenez le temps de les découvrir, un à un.</p>
              </div>
              <button type="button" className="quiet-link" onClick={leaveWishReveal}>← Retour à mes vœux</button>
            </div>

            {!revealWishes.length ? (
              <div className="reveal-empty-state">
                <span className="reveal-empty-star">✧</span>
                <h2>Le sapin attend ses premières lumières.</h2>
                <p>Accrochez quelques souhaits avant de lancer leur révélation.</p>
                <button type="button" className="button-primary" onClick={() => void openStudio()}>Accrocher un vœu <Icon name="arrow" /></button>
              </div>
            ) : activeRevealWish && (
              <div className="reveal-layout">
                <div className="reveal-scene-card">
                  <div className="reveal-scene-top">
                    <span><i /> Le sapin s'illumine</span>
                    <strong>{String(revealIndex + 1).padStart(2, '0')} <span>/ {String(revealWishes.length).padStart(2, '0')}</span></strong>
                  </div>
                  <div className="reveal-scene-glow" aria-hidden="true" />
                  {renderTree('tree-frame--reveal')}
                  <div className="reveal-progress" aria-label={`Vœu ${revealIndex + 1} sur ${revealWishes.length}`}>
                    {revealWishes.map((wish, index) => (
                      <button
                        key={wish.id}
                        type="button"
                        className={`reveal-progress-dot ${index === revealIndex ? 'is-current' : ''} ${index < revealIndex ? 'is-revealed' : ''}`}
                        onClick={() => { setRevealPlaying(false); setRevealIndex(index) }}
                        aria-label={`Afficher le vœu ${index + 1}`}
                        aria-current={index === revealIndex ? 'step' : undefined}
                      />
                    ))}
                  </div>
                  <div className="reveal-scene-bottom"><span>Faites glisser le sapin pour l'explorer</span><span>Une lumière pour chaque souhait</span></div>
                </div>

                <article className="reveal-message-card" key={activeRevealWish.id} aria-live="polite">
                  <div className="reveal-message-orbit" aria-hidden="true"><span>✦</span><i /><i /><i /></div>
                  <div className="reveal-message-meta">
                    <span>Un souhait à découvrir</span>
                    <strong>VŒU {String(revealIndex + 1).padStart(2, '0')}</strong>
                  </div>
                  <div className="reveal-ornament-wrap">
                    <span className="reveal-ornament" style={{ '--reveal-color': COLORS[((activeRevealWish.color % COLORS.length) + COLORS.length) % COLORS.length][0], '--reveal-highlight': COLORS[((activeRevealWish.color % COLORS.length) + COLORS.length) % COLORS.length][1] }} />
                  </div>
                  <p className="reveal-card-eyebrow">Un message déposé sur le sapin</p>
                  <h2>« {activeRevealWish.text} »</h2>
                  <div className="reveal-author"><span>Avec affection,</span><strong>{activeRevealWish.isAnonymous ? 'Un proche' : (activeRevealWish.authorName || 'Un invité')}</strong></div>

                  {activeRevealWish.voiceMessage && (
                    <div className="reveal-voice-block">
                      <span className="reveal-voice-label"><Icon name="music" /> Une voix accompagne ce souhait</span>
                      <WishVoicePlayer voiceMessage={activeRevealWish.voiceMessage} compact />
                    </div>
                  )}

                  <div className="reveal-controls">
                    <button type="button" className="reveal-step-button" onClick={() => moveReveal(-1)} disabled={revealIndex === 0} aria-label="Vœu précédent">←</button>
                    <button type="button" className="reveal-play-button" onClick={toggleRevealPlayback} disabled={revealWishes.length <= 1}>
                      <span aria-hidden="true">{revealPlaying ? 'Ⅱ' : '▶'}</span>
                      {revealPlaying ? 'Mettre en pause' : revealIndex === revealWishes.length - 1 ? 'Recommencer' : 'Lecture automatique'}
                    </button>
                    <button type="button" className="reveal-step-button" onClick={() => moveReveal(1)} disabled={revealIndex === revealWishes.length - 1} aria-label="Vœu suivant">→</button>
                  </div>
                  <p className="reveal-hint">{revealPlaying ? 'Les souhaits se dévoilent doucement. Vous pouvez mettre la lecture en pause à tout moment.' : revealIndex === revealWishes.length - 1 ? 'Vous avez découvert tous les souhaits de ce sapin.' : `${revealWishes.length - revealIndex - 1} souhait${revealWishes.length - revealIndex - 1 > 1 ? 's' : ''} reste${revealWishes.length - revealIndex - 1 > 1 ? 'nt' : ''} à découvrir.`}</p>
                </article>
              </div>
            )}
          </section>
        )}

        {activeView === 'gallery' && (
          <section className="gallery-page" aria-labelledby="gallery-title">
            <div className="page-heading gallery-heading">
              <div>
                <p className="eyebrow">La magie se partage</p>
                <h1 id="gallery-title">La galerie <em>des sapins.</em></h1>
                <p>Découvrez les créations publiques de la communauté, explorez leurs décorations et laissez vos propres vœux illuminer les sapins.</p>
              </div>
              <button type="button" className="button-primary" onClick={() => void openStudio()}><Icon name="star" /> Créer mon sapin</button>
            </div>

            <div className="gallery-toolbar">
              <label className="gallery-search">
                <Icon name="search" />
                <span className="sr-only">Rechercher un sapin</span>
                <input type="search" value={gallerySearch} onChange={event => setGallerySearch(event.target.value)} placeholder="Rechercher un sapin…" />
              </label>
              <label className="gallery-sort">
                <span>Trier par</span>
                <select value={gallerySort} onChange={event => setGallerySort(event.target.value)}>
                  <option value="recent">Plus récents</option>
                  <option value="popular">Les plus décorés</option>
                </select>
              </label>
              <span className="gallery-result-count">{visiblePublicTrees.length} sapin{visiblePublicTrees.length > 1 ? 's' : ''}</span>
              <button type="button" className="gallery-refresh-button" onClick={() => void refreshGallery()} disabled={galleryLoading} aria-label="Actualiser la galerie"><Icon name="refresh" /><span>Actualiser</span></button>
            </div>

            {galleryError && <div className="gallery-message gallery-message--error" role="alert">{galleryError}</div>}
            {galleryLoading ? (
              <div className="gallery-loading"><span className="account-loading-orbit" />Exploration des sapins…</div>
            ) : visiblePublicTrees.length ? (
              <div className="gallery-grid">
                {visiblePublicTrees.map((tree, index) => (
                  <article className="gallery-card" key={tree.id}>
                    <div className={`gallery-art gallery-art--${index % 4}`} aria-hidden="true">
                      <span className="gallery-art-moon" />
                      <span className="gallery-art-star">✦</span>
                      <span className="gallery-art-tree"><i /><i /><i /><i /></span>
                      <span className="gallery-art-trunk" />
                      <span className="gallery-art-lights">✧　·　✧　·　✧</span>
                      <span className="gallery-art-gifts">▰ ▰ ▰</span>
                      <span className="gallery-art-caption">Le sapin des vœux</span>
                    </div>
                    <div className="gallery-card-body">
                      <div className="gallery-card-title-row">
                        <h2>{tree.name}</h2>
                        <span className="gallery-public-badge">Public</span>
                      </div>
                      <p className="gallery-card-date">Créé le {new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(tree.created_at))}</p>
                      <div className="gallery-card-meta">
                        <span><Icon name="gift" /> {tree.wish_count || 0} / {tree.max_wishes || SLOTS.length} vœux</span>
                        <span className={tree.accepts_wishes ? 'gallery-open' : 'gallery-closed'}>{tree.accepts_wishes ? 'Contributions ouvertes' : 'Complet ou fermé'}</span>
                      </div>
                      <button type="button" className="gallery-open-button" onClick={() => void openPublicTree(tree)}>Découvrir ce sapin <Icon name="arrow" /></button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="gallery-empty">
                <span className="gallery-empty-icon"><Icon name="star" /></span>
                <h2>{gallerySearch ? 'Aucun sapin trouvé.' : 'La galerie attend ses premières lumières.'}</h2>
                <p>{gallerySearch ? 'Essayez un autre nom ou effacez votre recherche.' : 'Les sapins rendus publics apparaîtront ici. Créez le vôtre et invitez vos proches à y accrocher leurs souhaits.'}</p>
                {!gallerySearch && <button type="button" className="button-primary" onClick={() => void openStudio()}>Créer le premier sapin <Icon name="arrow" /></button>}
              </div>
            )}
          </section>
        )}

        {activeView === 'account' && (
          <section className="account-page" aria-labelledby="account-title">
            <div className="page-heading account-page-heading">
              <div>
                <p className="eyebrow">Votre petit coin de magie</p>
                <h1 id="account-title">Mon <em>espace personnel.</em></h1>
                <p>Retrouvez vos sapins, gérez vos créations et gardez un œil sur les vœux reçus.</p>
              </div>
              {isSupabaseConfigured && <button type="button" className="button-primary" onClick={() => void createTreeFromDashboard()} disabled={dashboardBusy}><Icon name="star" /> {dashboardBusy ? 'Préparation…' : 'Créer un nouveau sapin'}</button>}
            </div>

            {!isSupabaseConfigured ? (
              <div className="account-empty-state">
                <span className="account-empty-icon"><Icon name="user" /></span>
                <h2>Votre espace vous attend.</h2>
                <p>Configurez Supabase pour retrouver vos créations et les gérer depuis cet espace.</p>
              </div>
            ) : dashboardLoading ? (
              <div className="account-loading"><span className="account-loading-orbit" />Chargement de vos sapins…</div>
            ) : (
              <>
                <div className="account-summary-grid">
                  <article className="account-summary-card"><span className="account-summary-icon"><Icon name="star" /></span><div><strong>{ownedTrees.length}</strong><small>Sapins créés</small></div></article>
                  <article className="account-summary-card"><span className="account-summary-icon"><Icon name="gift" /></span><div><strong>{ownedTrees.reduce((total, tree) => total + (tree.wish_count || 0), 0)}</strong><small>Vœux reçus</small></div></article>
                  <article className="account-summary-card"><span className="account-summary-icon"><Icon name="share" /></span><div><strong>{ownedTrees.filter(tree => tree.is_public).length}</strong><small>Sapins publics</small></div></article>
                </div>

                {dashboardError && <p className="account-error" role="alert">{dashboardError}</p>}

                {ownedTrees.length ? (
                  <div className="account-trees-section">
                    <div className="account-section-heading"><div><small>Votre collection</small><h2>Vos sapins</h2></div><span>{ownedTrees.length} création{ownedTrees.length > 1 ? 's' : ''}</span></div>
                    <div className="account-trees-grid">
                      {ownedTrees.map(tree => (
                        <article className={`account-tree-card ${currentTree?.id === tree.id ? 'is-current' : ''}`} key={tree.id}>
                          <div className="account-tree-art"><span className="account-tree-star">✦</span><span className="account-tree-mark" /><span className="account-tree-base" /><span className="account-tree-gifts">▰ ▰ ▰</span><span className="account-tree-lights">✧ · ✧ · ✧</span></div>
                          <div className="account-tree-body">
                            <div className="account-tree-title-row">
                              {editingTreeId === tree.id ? (
                                <form className="account-rename-form" onSubmit={event => { event.preventDefault(); void saveTreeName(tree) }}>
                                  <input aria-label="Nouveau nom du sapin" value={editingTreeName} onChange={event => setEditingTreeName(event.target.value)} maxLength={60} autoFocus />
                                  <button type="submit" disabled={dashboardBusy || !editingTreeName.trim()}>Enregistrer</button>
                                  <button type="button" onClick={() => setEditingTreeId(null)}>Annuler</button>
                                </form>
                              ) : (
                                <><h3>{tree.name}</h3>{currentTree?.id === tree.id && <span className="account-current-badge">Actif</span>}</>
                              )}
                            </div>
                            <p className="account-tree-date">Créé le {new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(tree.created_at))}</p>
                            <div className="account-tree-metrics"><span><Icon name="gift" /> {tree.wish_count || 0} / {tree.max_wishes || SLOTS.length} vœux</span><span className={tree.is_public ? 'is-public' : 'is-private'}>{tree.is_public ? 'Public' : 'Privé'}</span></div>
                            <div className="account-tree-controls">
                              <button type="button" onClick={() => void openOwnedTree(tree)} disabled={dashboardBusy}><Icon name="external" /> Ouvrir</button>
                              <button type="button" onClick={() => void copyTreeLink(tree)}><Icon name="share" /> Copier le lien</button>
                              <button type="button" onClick={() => { setEditingTreeId(tree.id); setEditingTreeName(tree.name) }}><Icon name="edit" /> Renommer</button>
                              <button type="button" onClick={() => void toggleTreeSetting(tree, 'accepts_wishes')} disabled={dashboardBusy}>{tree.accepts_wishes ? 'Fermer les vœux' : 'Accepter les vœux'}</button>
                              <button type="button" onClick={() => void toggleTreeSetting(tree, 'is_public')} disabled={dashboardBusy}>{tree.is_public ? 'Rendre privé' : 'Rendre public'}</button>
                              <button type="button" className="is-danger" onClick={() => void removeOwnedTree(tree)} disabled={dashboardBusy}><Icon name="trash" /> Supprimer</button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="account-empty-state">
                    <span className="account-empty-icon"><Icon name="star" /></span>
                    <h2>Votre premier sapin vous attend.</h2>
                    <p>Créez votre sapin, accrochez vos premiers vœux et invitez vos proches à le décorer avec vous.</p>
                    <button type="button" className="button-primary" onClick={() => void createTreeFromDashboard()} disabled={dashboardBusy}>Créer mon premier sapin <Icon name="arrow" /></button>
                  </div>
                )}

                {(() => {
                  const accountTree = (currentTree && currentTree.owner_id === backendUser?.id ? currentTree : null) || ownedTrees[0] || null
                  return accountTree && backendUser?.id === accountTree.owner_id ? (
                    <div className="account-protection-wrap">
                      <div className="account-section-heading"><div><small>Ne perdez pas vos créations</small><h2>Protection du compte</h2></div></div>
                      <AccountProtection user={backendUser} tree={accountTree} onUserChange={setBackendUser} />
                    </div>
                  ) : null
                })()}

                {ownedTrees.length > 0 && (
                  <section className="moderation-section" aria-labelledby="moderation-title">
                    <div className="account-section-heading moderation-heading">
                      <div><small>Veiller à la bienveillance</small><h2 id="moderation-title">Signalements à examiner</h2></div>
                      <span className="moderation-count">{moderationReports.filter(report => report.status === 'open').length} en attente</span>
                    </div>
                    <p className="moderation-intro">Les signalements concernant vos sapins sont privés : seuls vous et la personne qui a signalé le vœu pouvez consulter le suivi.</p>
                    {moderationError && <p className="moderation-error" role="alert">{moderationError}</p>}
                    {moderationLoading ? (
                      <p className="moderation-empty">Chargement des signalements…</p>
                    ) : moderationReports.length ? (
                      <div className="moderation-list">
                        {moderationReports.map(report => (
                          <article className="moderation-card" key={report.id}>
                            <div className="moderation-card-top">
                              <div><span className="moderation-tree-name">{report.treeName}</span><time dateTime={report.created_at}>{new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(report.created_at))}</time></div>
                              <span className={`moderation-status moderation-status--${report.status}`}>{report.status === 'open' ? 'À examiner' : report.status === 'reviewed' ? 'Examiné' : report.status === 'dismissed' ? 'Classé sans suite' : 'Vœu retiré'}</span>
                            </div>
                            <div className="moderation-reason">Motif : <strong>{report.reason === 'inappropriate' ? 'Contenu inapproprié' : report.reason === 'spam' ? 'Spam ou publicité' : report.reason === 'harassment' ? 'Harcèlement ou attaque' : report.reason === 'personal_information' ? 'Informations personnelles' : 'Autre motif'}</strong></div>
                            <blockquote className="moderation-quote">« {report.reported_message} »</blockquote>
                            {report.details && <p className="moderation-details">Précision : {report.details}</p>}
                            {report.moderation_note && <p className="moderation-details">Note de modération : {report.moderation_note}</p>}
                            {report.status === 'open' || report.status === 'reviewed' ? (
                              <div className="moderation-actions">
                                <button type="button" onClick={() => void moderateWishReport(report, 'reviewed')} disabled={moderationBusyId === report.id}>Marquer examiné</button>
                                <button type="button" onClick={() => void moderateWishReport(report, 'dismissed')} disabled={moderationBusyId === report.id}>Classer sans suite</button>
                                {report.wish_id && <button type="button" className="is-danger" onClick={() => void moderateWishReport(report, 'remove')} disabled={moderationBusyId === report.id}>Retirer le vœu</button>}
                              </div>
                            ) : (
                              <p className="moderation-closed-note">Ce signalement a été traité.</p>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="moderation-empty"><span>✦</span><strong>Aucun signalement pour le moment.</strong><p>Si un visiteur signale un vœu sur l'un de vos sapins, vous le retrouverez ici.</p></div>
                    )}
                  </section>
                )}
              </>
            )}
          </section>
        )}

        {activeView === 'share' && (
          <section className="share-page" aria-labelledby="share-title">
            <div className="share-copy">
              <p className="eyebrow">La magie est plus belle ensemble</p>
              <h1 id="share-title">Votre sapin mérite<br /><em>d'être partagé.</em></h1>
              <p>Invitez vos proches à découvrir votre création. Envoyez-leur le lien de votre sapin et faites grandir la magie, un souhait à la fois.</p>
              <div className="share-stat-row"><div><strong>{String(wishes.length).padStart(2, '0')}</strong><span>vœux accrochés</span></div><div><strong>{SLOTS.length - wishes.length}</strong><span>places restantes</span></div></div>
              {currentTree && <div className="share-link-card"><small>Lien de votre sapin</small><code>{`${window.location.origin}/sapin/${currentTree.slug}`}</code><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(`${window.location.origin}/sapin/${currentTree.slug}`); setActionStatus('Le lien de votre sapin a été copié.') } catch { setActionStatus('Copie impossible sur ce navigateur.') } }}>Copier le lien</button></div>}
              <div className="share-actions">
                <button type="button" className="button-primary" onClick={() => void shareTree()} disabled={sharing}><Icon name="share" /> {sharing ? 'Préparation du partage…' : 'Partager mon sapin'}</button>
                <button type="button" className="button-secondary" onClick={() => void exportImage()} disabled={exporting}><Icon name="camera" /> {exporting ? 'Préparation…' : 'Enregistrer en image'}</button>
              </div>
              {isSupabaseConfigured && currentTree && <AccountProtection user={backendUser} tree={currentTree} onUserChange={setBackendUser} />}
              <div className="share-note"><Icon name="check" /><span>Le partage utilise les options disponibles sur votre navigateur.</span></div>
              {actionStatus && <p className="action-status" role="status">{actionStatus}</p>}
            </div>
            <div className="share-preview-card"><div className="share-preview-top"><span><i /> Aperçu de votre sapin</span><span>Christmas 2026</span></div>{renderTree('tree-frame--share')}<div className="share-preview-bottom"><span>Le sapin des vœux</span><em>Une lumière pour chaque souhait.</em></div></div>
          </section>
        )}
      </div>

      <footer className="site-footer"><span>Christmas Dev Challenge 2026 · Bénin</span><span className="footer-separator">✦</span><span>Un vœu. Une lumière. Une magie à partager.</span></footer>
      {actionStatus && activeView !== 'share' && <div className="toast-status" role="status">{actionStatus}</div>}
      {wishReportTarget && (
        <div className="wish-report-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && !wishReportBusy && setWishReportTarget(null)}>
          <section className="wish-report-dialog" role="dialog" aria-modal="true" aria-labelledby="wish-report-title">
            <button className="wish-report-close" type="button" onClick={() => setWishReportTarget(null)} disabled={wishReportBusy} aria-label="Fermer le formulaire de signalement">×</button>
            <span className="wish-report-kicker"><Icon name="flag" /> Préserver la bienveillance</span>
            <h2 id="wish-report-title">Signaler ce vœu</h2>
            <p className="wish-report-preview">« {wishReportTarget.text} »</p>
            <form onSubmit={submitWishReport} className="wish-report-form">
              <label htmlFor="wish-report-reason">Pourquoi signalez-vous ce message ?</label>
              <select id="wish-report-reason" value={wishReportReason} onChange={event => setWishReportReason(event.target.value)} disabled={wishReportBusy}>
                <option value="inappropriate">Contenu inapproprié</option>
                <option value="spam">Spam ou publicité</option>
                <option value="harassment">Harcèlement ou attaque</option>
                <option value="personal_information">Informations personnelles</option>
                <option value="other">Autre motif</option>
              </select>
              <label htmlFor="wish-report-details">Précisions (facultatif)</label>
              <textarea id="wish-report-details" value={wishReportDetails} onChange={event => setWishReportDetails(event.target.value.slice(0, 300))} maxLength={300} rows={3} placeholder="Expliquez brièvement le problème…" disabled={wishReportBusy} />
              <small className="wish-report-counter">{wishReportDetails.length}/300 caractères · Le signalement reste confidentiel.</small>
              {wishReportError && <p className="wish-report-error" role="alert">{wishReportError}</p>}
              <div className="wish-report-actions">
                <button type="button" className="button-secondary" onClick={() => setWishReportTarget(null)} disabled={wishReportBusy}>Annuler</button>
                <button type="submit" className="button-primary" disabled={wishReportBusy}>{wishReportBusy ? 'Envoi…' : 'Envoyer le signalement'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {activeGiftReward && (
        <div className="gift-reward-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setActiveGiftReward(null)}>
          <section className="gift-reward-dialog" role="dialog" aria-modal="true" aria-labelledby="gift-reward-title">
            <button className="gift-reward-close" type="button" onClick={() => setActiveGiftReward(null)} aria-label="Fermer la surprise">×</button>
            <span className="gift-reward-kicker">Une surprise de Nicolas</span>
            <span className="gift-reward-emblem" style={{ '--gift-accent': activeGiftReward.accent }}>{activeGiftReward.symbol}</span>
            <p className="gift-reward-subtitle">{activeGiftReward.subtitle}</p>
            <h2 id="gift-reward-title">{activeGiftReward.title}</h2>
            <p className="gift-reward-message">{activeGiftReward.message}</p>
            <div className="gift-reward-divider"><span>✦</span></div>
            <button className="button-primary gift-reward-action" type="button" onClick={() => setActiveGiftReward(null)}>Merci pour cette magie</button>
          </section>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
        </main>
      )}
    </>
  )
}
