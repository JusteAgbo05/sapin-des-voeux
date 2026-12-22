import { useEffect, useRef, useState } from 'react'
import Tree, { SLOTS, COLORS, ORNAMENT_STYLES } from './Tree.jsx'
import * as music from './music.js'
import { createWishImage, saveImage } from './saveImage.js'

const STORAGE_KEY = 'voeux'
const OPTIONS_KEY = 'voeux-options'
const MAX_WISH_LENGTH = 120
const MIN_SPLASH_DURATION_MS = 3200
const colorNames = ['Rouge', 'Bleu', 'Or', 'Vert']

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `wish-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function normalizeWishes(stored) {
  if (!Array.isArray(stored)) return []

  const usedSlots = new Set()
  const usedIds = new Set()
  const normalized = []

  for (const item of stored) {
    if (!item || typeof item.text !== 'string') continue
    const text = item.text.trim().slice(0, MAX_WISH_LENGTH)
    if (!text || normalized.length >= SLOTS.length) continue

    let slot = Number.isInteger(item.slot) && item.slot >= 0 && item.slot < SLOTS.length
      ? item.slot
      : -1
    if (slot < 0 || usedSlots.has(slot)) {
      slot = SLOTS.findIndex((_, candidate) => !usedSlots.has(candidate))
    }
    if (slot < 0) continue

    const id = typeof item.id === 'string' && item.id && !usedIds.has(item.id) ? item.id : makeId()
    usedSlots.add(slot)
    usedIds.add(id)
    normalized.push({
      id,
      text,
      color: Number.isInteger(item.color) ? ((item.color % COLORS.length) + COLORS.length) % COLORS.length : 0,
      slot,
    })
  }

  return normalized
}

function loadWishes() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return normalizeWishes(stored)
  } catch {
    return []
  }
}

function loadOptions() {
  try {
    const stored = JSON.parse(localStorage.getItem(OPTIONS_KEY) || '{}')
    return {
      ornamentStyle: ORNAMENT_STYLES.some(style => style.value === stored.ornamentStyle) ? stored.ornamentStyle : 'sphere',
      lit: stored.lit === true,
    }
  } catch {
    return { ornamentStyle: 'sphere', lit: false }
  }
}

function readSharedTree() {
  try {
    const encoded = new URLSearchParams(window.location.hash.slice(1)).get('sapin')
    if (!encoded) return null

    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0))
    const data = JSON.parse(new TextDecoder().decode(bytes))
    if (data?.v !== 1 || !Array.isArray(data.w)) return null

    return {
      wishes: normalizeWishes(data.w.map(item => ({ text: item?.t, color: item?.c, slot: item?.s }))),
      ornamentStyle: ORNAMENT_STYLES.some(style => style.value === data.o) ? data.o : 'sphere',
      lit: data.l === true,
    }
  } catch {
    return null
  }
}

function makeShareUrl(wishes, ornamentStyle, lit) {
  const payload = {
    v: 1,
    o: ornamentStyle,
    l: lit,
    w: wishes.map(({ text, color, slot }) => ({ t: text, c: color, s: slot })),
  }
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  return `${window.location.origin}${window.location.pathname}${window.location.search}#sapin=${encoded}`
}

export default function App() {
  const [sharedTree] = useState(readSharedTree)
  const [savedOptions] = useState(loadOptions)
  const [splashFinished, setSplashFinished] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [splashDurationElapsed, setSplashDurationElapsed] = useState(false)
  const [entered, setEntered] = useState(Boolean(sharedTree))
  const [lit, setLit] = useState(() => sharedTree?.lit ?? savedOptions.lit)
  const [sound, setSound] = useState(false)
  const [wishes, setWishes] = useState(() => sharedTree?.wishes ?? loadWishes())
  const [text, setText] = useState('')
  const [selectedColor, setSelectedColor] = useState(0)
  const [ornamentStyle, setOrnamentStyle] = useState(() => sharedTree?.ornamentStyle ?? savedOptions.ornamentStyle)
  const [picked, setPicked] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [exporting, setExporting] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [actionStatus, setActionStatus] = useState('')
  const [shareUrlFallback, setShareUrlFallback] = useState('')
  const canvas = useRef(null)
  const full = wishes.length >= SLOTS.length
  const splashCanClose = sceneReady && splashDurationElapsed

  useEffect(() => {
    const timeout = window.setTimeout(() => setSplashDurationElapsed(true), MIN_SPLASH_DURATION_MS)
    return () => window.clearTimeout(timeout)
  }, [])

  useEffect(() => {
    if (sharedTree) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes))
    } catch {
      setActionStatus('Le navigateur ne permet pas de sauvegarder les vœux sur cet appareil.')
    }
  }, [sharedTree, wishes])

  useEffect(() => {
    if (sharedTree) return
    try {
      localStorage.setItem(OPTIONS_KEY, JSON.stringify({ ornamentStyle, lit }))
    } catch {
      setActionStatus('Les préférences ne peuvent pas être sauvegardées sur cet appareil.')
    }
  }, [lit, ornamentStyle, sharedTree])

  useEffect(() => () => music.stop(), [])

  useEffect(() => {
    if (picked && !wishes.some(wish => wish.id === picked.id)) setPicked(null)
  }, [picked, wishes])

  const toggleSound = async on => {
    if (!on) {
      music.stop()
      setSound(false)
      return
    }

    try {
      await music.start()
      setSound(true)
      setAnnouncement('Ambiance musicale activée')
    } catch {
      setSound(false)
      setActionStatus('La musique ne peut pas être lancée sur cet appareil.')
    }
  }

  const enter = withMusic => {
    setEntered(true)
    setLit(true)
    setAnnouncement('Bienvenue. Vous pouvez accrocher votre premier vœu.')
    setActionStatus('')
    if (withMusic) void toggleSound(true)
  }

  const addWish = event => {
    event.preventDefault()
    const cleanText = text.trim().slice(0, MAX_WISH_LENGTH)
    if (!cleanText || full) return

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

  const removeWish = () => {
    if (!picked) return
    setAnnouncement(`Vœu décroché : ${picked.text}`)
    setWishes(current => current.filter(wish => wish.id !== picked.id))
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

    const shareText = `Découvrez mon sapin des vœux : ${wishes.length} souhait${wishes.length === 1 ? '' : 's'} lumineux. Le lien donne accès aux vœux qu’il contient.`
    const shareUrl = makeShareUrl(wishes, ornamentStyle, lit)
    setShareUrlFallback('')

    try {
      const artwork = await createWishImage(canvas.current, wishes.length)
      if (artwork && typeof File !== 'undefined' && navigator.share) {
        const blob = await new Promise(resolve => artwork.toBlob(resolve, 'image/png'))
        if (blob) {
          const file = new File([blob], 'mon-sapin-des-voeux.png', { type: 'image/png' })
          if (navigator.canShare?.({ files: [file] })) {
            try {
              await navigator.share({ title: 'Le sapin des vœux', text: shareText, files: [file], url: shareUrl })
              setActionStatus('Votre sapin et son lien ont été partagés. Les vœux sont visibles par les destinataires du lien.')
              return
            } catch (error) {
              if (error?.name === 'AbortError') throw error
            }
          }
        }
      }

      if (navigator.share) {
        await navigator.share({ title: 'Le sapin des vœux', text: shareText, url: shareUrl })
        setActionStatus('Merci d’avoir partagé le sapin. Les vœux sont visibles par les destinataires du lien.')
      } else if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`)
          setActionStatus('Lien copié. Les vœux qu’il contient seront visibles par toute personne qui le reçoit.')
        } catch {
          setShareUrlFallback(shareUrl)
          setActionStatus('La copie automatique a échoué. Sélectionnez le lien affiché pour le copier.')
        }
      } else {
        setShareUrlFallback(shareUrl)
        setActionStatus('Copiez le lien affiché ci-dessous pour partager votre sapin.')
      }
    } catch (error) {
      if (error?.name === 'AbortError') {
        setActionStatus('Partage annulé.')
      } else {
        setActionStatus('Le partage n’a pas abouti. Vous pouvez enregistrer votre image à la place.')
      }
    } finally {
      setSharing(false)
    }
  }

  return (
    <main id="main-content" className={entered ? 'app-shell app-shell--entered' : 'app-shell app-shell--intro'}>
      <a className="skip-link" href="#page-controls">Aller au contenu principal</a>

      <Tree
        lit={lit}
        wishes={wishes}
        picked={picked}
        ornamentStyle={ornamentStyle}
        onReady={() => setSceneReady(true)}
        onPick={wish => {
          setPicked(wish)
          setAnnouncement(`Vœu sélectionné : ${wish.text}`)
        }}
        canvasRef={canvas}
      />

      {!splashFinished && (
        <section
          className={splashCanClose ? 'opening-splash opening-splash--ready' : 'opening-splash'}
          aria-labelledby="splash-title"
          onAnimationEnd={event => event.target === event.currentTarget && splashCanClose && setSplashFinished(true)}
        >
          <button className="splash-skip" type="button" onClick={() => setSplashFinished(true)}>
            Passer <span aria-hidden="true">↗</span>
          </button>
          <div className="splash-content">
            <p className="splash-kicker">Christmas Dev Challenge · Bénin · 2026</p>
            <div className="splash-spinner" role="status" aria-label="Préparation du sapin">
              <span className="spinner-orbit"><i /><b /></span>
              <span className="spinner-orbit spinner-orbit--reverse"><i /><b /></span>
              <span className="spinner-core" aria-hidden="true">✦</span>
            </div>
            <h2 id="splash-title">Le sapin <em>prend vie.</em></h2>
            <p className="splash-copy">Préparation de vos lumières et de vos vœux…</p>
          </div>
        </section>
      )}

      <header className="masthead">
        <p className="eyebrow">Christmas Dev Challenge · 2026</p>
        <h1>Le sapin <em>des vœux</em></h1>
        <p className="tagline">Une lumière pour chaque souhait.</p>
      </header>

      <div className="wish-meter" aria-live="polite" aria-label={`${wishes.length} vœux accrochés sur ${SLOTS.length}`}>
        <output>{String(wishes.length).padStart(2, '0')}</output>
        <span className="meter-divider">/</span>
        <span className="meter-total">{String(SLOTS.length).padStart(2, '0')}</span>
        <span className="meter-label">vœux accrochés</span>
      </div>

      {!entered ? (
        <section id="page-controls" className="entry-screen" aria-labelledby="entry-title">
          <p className="entry-eyebrow">Christmas Dev Challenge · Bénin</p>
          <h2 id="entry-title">Un vœu. Une lumière.</h2>
          <p className="entry-copy">Accroche un vœu. Fais grandir le sapin.</p>
          <div className="entry-actions">
            <button className="primary" type="button" onClick={() => enter(true)}>
              Entrer avec musique <span aria-hidden="true">♫</span>
            </button>
            <button className="secondary" type="button" onClick={() => enter(false)}>
              Entrer sans musique <span aria-hidden="true">↗</span>
            </button>
          </div>
          <p className="entry-note">Le son reste désactivable à tout moment.</p>
        </section>
      ) : (
        <section id="page-controls" className="controls" aria-label="Ajouter et gérer vos vœux">
          <div className="controls-heading">
            <div>
              <p className="controls-kicker">Le rituel des vœux</p>
              <h2>Faites briller votre souhait.</h2>
            </div>
            <p className="interaction-hint"><span aria-hidden="true">✧</span> Faites glisser le sapin · Touchez une boule pour découvrir son vœu</p>
          </div>

          <form className="wish-form" onSubmit={addWish}>
            <label className="sr-only" htmlFor="wish-input">Votre vœu</label>
            <input
              value={text}
              onChange={event => setText(event.target.value)}
              maxLength={MAX_WISH_LENGTH}
              id="wish-input"
              aria-describedby="wish-length"
              placeholder={full ? 'Le sapin est complet, merci !' : 'Écrivez un vœu à accrocher'}
              autoComplete="off"
            />
            <button className="primary" type="submit" disabled={full || !text.trim()}>
              Accrocher <span aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="wish-editor">
            <label className="select-control">
              <span>Couleur</span>
              <select value={selectedColor} onChange={event => setSelectedColor(Number(event.target.value))}>
                {COLORS.map((_, index) => <option key={colorNames[index]} value={index}>{colorNames[index]}</option>)}
              </select>
            </label>
            <label className="select-control">
              <span>Ornement</span>
              <select value={ornamentStyle} onChange={event => setOrnamentStyle(event.target.value)}>
                {ORNAMENT_STYLES.map(style => <option key={style.value} value={style.value}>{style.label}</option>)}
              </select>
            </label>
            <button className="light-toggle" type="button" aria-pressed={lit} onClick={() => setLit(value => !value)}>
              <span className="light-toggle-icon" aria-hidden="true">✦</span>
              {lit ? 'Lumières allumées' : 'Lumières éteintes'}
            </button>
          </div>

          <div className="wish-line">
            <p className="wish" aria-live="polite">
              {picked ? `« ${picked.text} »` : wishes.length ? 'Touchez une boule pour lire son vœu.' : 'Votre premier vœu deviendra une boule.'}
            </p>
            <span id="wish-length" className="char-count">{text.length}/{MAX_WISH_LENGTH}</span>
          </div>

          <div className="actions">
            {picked && <button className="text-action" type="button" onClick={removeWish}>Décrocher ce vœu</button>}
            <button className="text-action" type="button" aria-pressed={sound} onClick={() => void toggleSound(!sound)}>
              {sound ? '♫ Couper la musique' : '♫ Mettre la musique'}
            </button>
            <button className="text-action" type="button" disabled={exporting} onClick={() => void exportImage()}>
              {exporting ? 'Préparation…' : 'Enregistrer l’image'}
            </button>
            <button className="text-action" type="button" disabled={sharing} onClick={() => void shareTree()}>
              {sharing ? 'Partage…' : 'Partager le sapin'}
            </button>
          </div>

          {actionStatus && <p className="action-status" role="status">{actionStatus}</p>}
          {shareUrlFallback && <input className="share-link-output" aria-label="Lien partageable du sapin" readOnly value={shareUrlFallback} onFocus={event => event.target.select()} />}
          <p className="sr-only" role="status" aria-live="polite">{announcement}</p>

          <nav className="wish-keyboard-shortcuts" aria-label="Liste des vœux accrochés">
            {wishes.map(wish => (
              <button key={wish.id} type="button" className="sr-only" onClick={() => setPicked(wish)}>
                Lire le vœu : {wish.text}
              </button>
            ))}
          </nav>
        </section>
      )}
    </main>
  )
}
