import { useEffect, useRef, useState } from 'react'
import Tree, { SLOTS, COLORS } from './Tree.jsx'
import * as music from './music.js'
import { createWishImage, saveImage } from './saveImage.js'

const STORAGE_KEY = 'voeux'
const MAX_WISH_LENGTH = 120
const COLOR_NAMES = ['Rouge rubis', 'Bleu glacier', 'Or champagne', 'Vert sapin', 'Violet', 'Argent']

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
  }
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.star}</svg>
}

export default function App() {
  const [activeView, setActiveView] = useState('home')
  const [sound, setSound] = useState(false)
  const [lit, setLit] = useState(true)
  const [wishes, setWishes] = useState(loadWishes)
  const [text, setText] = useState('')
  const [selectedColor, setSelectedColor] = useState(2)
  const [picked, setPicked] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [exporting, setExporting] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [actionStatus, setActionStatus] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const canvas = useRef(null)
  const full = wishes.length >= SLOTS.length

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes))
    } catch {
      setActionStatus('Le navigateur ne permet pas de sauvegarder les vœux sur cet appareil.')
    }
  }, [wishes])

  useEffect(() => () => music.stop(), [])

  useEffect(() => {
    if (picked && !wishes.some(wish => wish.id === picked.id)) setPicked(null)
  }, [picked, wishes])

  const navigate = view => {
    setActiveView(view)
    setMobileMenuOpen(false)
    setActionStatus('')
    if (view === 'studio') setLit(true)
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

  const removeWish = wishToRemove => {
    const target = wishToRemove || picked
    if (!target) return
    setAnnouncement(`Vœu décroché : ${target.text}`)
    setWishes(current => current.filter(wish => wish.id !== target.id))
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
    const shareUrl = window.location.href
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
    ['share', 'Partager', 'share'],
  ]

  const renderTree = className => (
    <div className={`tree-frame ${className || ''}`}>
      <Tree
        lit={lit}
        wishes={wishes}
        picked={picked}
        onPick={wish => {
          setPicked(wish)
          setAnnouncement(`Vœu sélectionné : ${wish.text}`)
        }}
        canvasRef={canvas}
      />
    </div>
  )

  return (
    <main className="app-shell" id="main-content">
      <div className="ambient-sky" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>
      <a className="skip-link" href="#page-content">Aller au contenu principal</a>

      <header className="site-header">
        <button className="brand" type="button" onClick={() => navigate('home')} aria-label="Le sapin des vœux, accueil">
          <BrandMark />
          <span className="brand-name">Le sapin <em>des vœux</em></span>
        </button>

        <button className="mobile-menu-toggle" type="button" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(value => !value)}>
          <span className="menu-bars" aria-hidden="true">☰</span><span className="sr-only">Ouvrir le menu</span>
        </button>

        <nav className={`main-nav ${mobileMenuOpen ? 'is-open' : ''}`} aria-label="Navigation principale">
          {navItems.map(([view, label, icon]) => (
            <button key={view} type="button" className={`nav-link ${activeView === view ? 'is-active' : ''}`} onClick={() => navigate(view)} aria-current={activeView === view ? 'page' : undefined}>
              <Icon name={icon} /><span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="header-tools">
          <button className={`sound-toggle ${sound ? 'is-on' : ''}`} type="button" onClick={() => void toggleSound()} aria-pressed={sound}>
            <Icon name="music" /><span>{sound ? 'Musique : ON' : 'Musique : OFF'}</span><i aria-hidden="true" />
          </button>
          <div className="header-count" aria-live="polite"><strong>{String(wishes.length).padStart(2, '0')}</strong><span>/ {SLOTS.length}</span><small>vœux accrochés</small></div>
        </div>
      </header>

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
                <button className="button-primary" type="button" onClick={() => navigate('studio')}>Créer mon sapin <Icon name="arrow" /></button>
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
                <div className="catalog-section">
                  <p className="section-label">Couleurs des décorations</p>
                  <div className="ornament-swatches">
                    {COLORS.map((color, index) => (
                      <button key={color[0]} type="button" className={`ornament-choice ${selectedColor === index ? 'is-selected' : ''}`} onClick={() => setSelectedColor(index)} aria-pressed={selectedColor === index}>
                        <span className="ornament-ball" style={{ '--swatch': color[0], '--swatch-light': color[1] }} />
                        <small>{COLOR_NAMES[index] || `Couleur ${index + 1}`}</small>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="catalog-divider" />
                <div className="catalog-section">
                  <p className="section-label">Éclairage du sapin</p>
                  <button type="button" className={`lighting-option ${lit ? 'is-selected' : ''}`} onClick={() => setLit(value => !value)} aria-pressed={lit}>
                    <span className="lighting-preview"><span /><span /><span /></span>
                    <span><strong>{lit ? 'Lumières allumées' : 'Lumières éteintes'}</strong><small>Guirlandes et étoile</small></span>
                    <i className="toggle-indicator" aria-hidden="true" />
                  </button>
                </div>
                <div className="catalog-divider" />
                <div className="catalog-tip"><Icon name="sparkle" /><p>Astuce : faites glisser le sapin pour l'admirer sous tous les angles.</p></div>
              </aside>

              <div className="studio-stage-card">
                <div className="stage-card-top"><span><i /> Aperçu en direct</span><span>3D interactif</span></div>
                {renderTree('tree-frame--studio')}
                <div className="stage-card-bottom"><span>Faites glisser pour explorer</span><span className="stage-dot-separator">·</span><span>Sélectionnez une boule pour lire son vœu</span></div>
              </div>

              <aside className="studio-sidebar wish-panel" aria-label="Ajouter un vœu">
                <div className="panel-heading"><span className="panel-icon"><Icon name="gift" /></span><div><small>Le cœur de l'expérience</small><h2>Votre souhait</h2></div></div>
                <p className="panel-intro">Quel souhait aimeriez-vous voir briller cette année ?</p>
                <form className="studio-wish-form" onSubmit={addWish}>
                  <label htmlFor="studio-wish">Votre message</label>
                  <textarea id="studio-wish" value={text} onChange={event => setText(event.target.value)} maxLength={MAX_WISH_LENGTH} placeholder="Un peu de bonheur, de paix et de belles surprises…" rows="4" />
                  <div className="form-meta"><span>Un message sincère, tout simplement.</span><span>{text.length}/{MAX_WISH_LENGTH}</span></div>
                  <button className="button-primary button-full" type="submit" disabled={full || !text.trim()}>Accrocher mon vœu <Icon name="arrow" /></button>
                </form>
                <div className="selected-wish-card">
                  <small>Vœu sélectionné</small>
                  <p>{picked ? `« ${picked.text} »` : 'Touchez une décoration sur le sapin pour découvrir son message.'}</p>
                  {picked && <button type="button" className="remove-wish-button" onClick={() => removeWish()}>Décrocher ce vœu <Icon name="trash" /></button>}
                </div>
                <div className="panel-footer-actions">
                  <button type="button" onClick={() => void exportImage()} disabled={exporting}><Icon name="camera" /> {exporting ? 'Préparation…' : 'Enregistrer'}</button>
                  <button type="button" onClick={() => navigate('share')}><Icon name="share" /> Partager</button>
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
              <button className="button-primary" type="button" onClick={() => navigate('studio')}>Ajouter mon vœu <Icon name="arrow" /></button>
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
                        <button type="button" className="wish-card-remove" onClick={() => removeWish(wish)} aria-label={`Décrocher le vœu ${wish.text}`}><Icon name="trash" /></button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-wishes"><span className="empty-star">✧</span><h3>Le sapin attend son premier vœu.</h3><p>Un mot doux, un souhait pour demain ou une pensée pour quelqu'un : chaque message trouvera sa place.</p><button type="button" className="button-primary" onClick={() => navigate('studio')}>Accrocher le premier vœu <Icon name="arrow" /></button></div>
                )}
              </div>
              <div className="wishes-tree-panel"><div className="panel-heading"><span className="panel-icon"><Icon name="star" /></span><div><small>Votre création</small><h2>Le sapin illuminé</h2></div></div>{renderTree('tree-frame--compact')}<p>Faites glisser le sapin et touchez une boule pour sélectionner son vœu.</p></div>
            </div>
          </section>
        )}

        {activeView === 'share' && (
          <section className="share-page" aria-labelledby="share-title">
            <div className="share-copy">
              <p className="eyebrow">La magie est plus belle ensemble</p>
              <h1 id="share-title">Votre sapin mérite<br /><em>d'être partagé.</em></h1>
              <p>Invitez vos proches à découvrir votre création. Envoyez-leur le lien de votre sapin et faites grandir la magie, un souhait à la fois.</p>
              <div className="share-stat-row"><div><strong>{String(wishes.length).padStart(2, '0')}</strong><span>vœux accrochés</span></div><div><strong>{SLOTS.length - wishes.length}</strong><span>places restantes</span></div></div>
              <div className="share-actions">
                <button type="button" className="button-primary" onClick={() => void shareTree()} disabled={sharing}><Icon name="share" /> {sharing ? 'Préparation du partage…' : 'Partager mon sapin'}</button>
                <button type="button" className="button-secondary" onClick={() => void exportImage()} disabled={exporting}><Icon name="camera" /> {exporting ? 'Préparation…' : 'Enregistrer en image'}</button>
              </div>
              <div className="share-note"><Icon name="check" /><span>Le partage utilise les options disponibles sur votre navigateur.</span></div>
              {actionStatus && <p className="action-status" role="status">{actionStatus}</p>}
            </div>
            <div className="share-preview-card"><div className="share-preview-top"><span><i /> Aperçu de votre sapin</span><span>Christmas 2026</span></div>{renderTree('tree-frame--share')}<div className="share-preview-bottom"><span>Le sapin des vœux</span><em>Une lumière pour chaque souhait.</em></div></div>
          </section>
        )}
      </div>

      <footer className="site-footer"><span>Christmas Dev Challenge 2026 · Bénin</span><span className="footer-separator">✦</span><span>Un vœu. Une lumière. Une magie à partager.</span></footer>
      {actionStatus && activeView !== 'share' && <div className="toast-status" role="status">{actionStatus}</div>}
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    </main>
  )
}
