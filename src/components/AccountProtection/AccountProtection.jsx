import { useEffect, useState } from 'react'
import {
  linkAnonymousUserEmail,
  setCurrentUserPassword,
  signInWithEmailPassword,
} from '../../services/treeService.js'

const PENDING_EMAIL_KEY = 'sapin-des-voeux-pending-owner-email'

function readPendingEmail() {
  try { return localStorage.getItem(PENDING_EMAIL_KEY) || '' } catch { return '' }
}

function clearPendingEmail() {
  try { localStorage.removeItem(PENDING_EMAIL_KEY) } catch { /* Stockage facultatif. */ }
}

export default function AccountProtection({ user, tree, onUserChange }) {
  const [step, setStep] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('account-confirmed') === '1') return 'password'
    return readPendingEmail() ? 'pending' : 'email'
  })
  const [email, setEmail] = useState(readPendingEmail)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('info')

  const isOwner = Boolean(user && tree && user.id === tree.owner_id)
  const isAnonymous = Boolean(user?.is_anonymous)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('account-confirmed') === '1' && user && !user.is_anonymous) {
      setStep('password')
      setEmail(user.email || readPendingEmail())
      setMessage('Adresse confirmée. Choisissez maintenant un mot de passe pour sécuriser votre accès.')
      setMessageType('success')
    }
  }, [user])

  const handleEmailSubmit = async event => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const updatedUser = await linkAnonymousUserEmail(email)
      try { localStorage.setItem(PENDING_EMAIL_KEY, email.trim().toLowerCase()) } catch { /* L'email reste dans l'état du composant. */ }
      setEmail(email.trim().toLowerCase())
      onUserChange?.(updatedUser)
      if (updatedUser && !updatedUser.is_anonymous) {
        setStep('password')
        setMessage('Votre adresse est liée. Choisissez un mot de passe pour terminer la protection du compte.')
        setMessageType('success')
      } else {
        setStep('pending')
        setMessage(`Un e-mail de confirmation a été envoyé à ${email.trim()}. Ouvrez le lien reçu pour continuer.`)
        setMessageType('success')
      }
    } catch (error) {
      setMessage(error.message || 'Impossible de lancer la protection du sapin.')
      setMessageType('error')
    } finally {
      setBusy(false)
    }
  }

  const handlePasswordSubmit = async event => {
    event.preventDefault()
    if (password.length < 10) {
      setMessage('Le mot de passe doit contenir au moins 10 caractères.')
      setMessageType('error')
      return
    }
    if (password !== passwordConfirm) {
      setMessage('Les deux mots de passe ne correspondent pas.')
      setMessageType('error')
      return
    }

    setBusy(true)
    setMessage('')
    try {
      const updatedUser = await setCurrentUserPassword(password)
      onUserChange?.(updatedUser)
      clearPendingEmail()
      setPassword('')
      setPasswordConfirm('')
      setStep('secured')
      setMessage('Votre sapin est associé à un compte permanent. Vous pourrez vous reconnecter depuis un autre appareil avec votre adresse e-mail et votre mot de passe.')
      setMessageType('success')
      const url = new URL(window.location.href)
      url.searchParams.delete('account-confirmed')
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
    } catch (error) {
      setMessage(error.message || 'Impossible d’enregistrer le mot de passe.')
      setMessageType('error')
    } finally {
      setBusy(false)
    }
  }

  const handleLoginSubmit = async event => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const signedInUser = await signInWithEmailPassword(loginEmail, loginPassword)
      onUserChange?.(signedInUser)
      setLoginPassword('')
      if (signedInUser.id === tree.owner_id) {
        setMessage('Vous êtes reconnecté au compte propriétaire de ce sapin.')
        setMessageType('success')
      } else {
        setMessage('Vous êtes connecté, mais ce compte ne possède pas ce sapin. Vous pouvez consulter les vœux comme visiteur.')
        setMessageType('info')
      }
    } catch (error) {
      setMessage(error.message || 'Connexion impossible.')
      setMessageType('error')
    } finally {
      setBusy(false)
    }
  }

  if (!isOwner) {
    return (
      <section className="owner-account-card" aria-labelledby="owner-account-title">
        <div className="owner-account-heading">
          <span className="owner-account-icon" aria-hidden="true">↗</span>
          <div><small>Vous avez créé ce sapin ?</small><h2 id="owner-account-title">Retrouver mon accès</h2></div>
          <span className="owner-account-badge owner-account-badge--soft">Propriétaire</span>
        </div>
        <p>Si ce sapin vous appartient, connectez-vous avec l’adresse e-mail et le mot de passe que vous avez associés à votre compte.</p>
        {step !== 'login' ? (
          <button type="button" className="owner-account-outline-button" onClick={() => { setStep('login'); setMessage('') }}>Je suis le propriétaire · Me connecter</button>
        ) : (
          <form className="owner-account-form" onSubmit={handleLoginSubmit}>
            <label htmlFor="owner-login-email">Adresse e-mail</label>
            <input id="owner-login-email" type="email" autoComplete="username" required value={loginEmail} onChange={event => setLoginEmail(event.target.value)} placeholder="vous@exemple.com" />
            <label htmlFor="owner-login-password">Mot de passe</label>
            <input id="owner-login-password" type="password" autoComplete="current-password" required value={loginPassword} onChange={event => setLoginPassword(event.target.value)} placeholder="Votre mot de passe" />
            <button className="button-primary" type="submit" disabled={busy || !loginEmail.trim() || !loginPassword}>{busy ? 'Connexion…' : 'Me connecter'}</button>
            <button type="button" className="owner-account-text-button" onClick={() => { setStep('email'); setMessage('') }}>Retour</button>
          </form>
        )}
        {message && <p className={`owner-account-message owner-account-message--${messageType}`} role="status">{message}</p>}
      </section>
    )
  }

  if (!isAnonymous && step !== 'password') {
    return (
      <section className="owner-account-card owner-account-card--secured" aria-labelledby="owner-account-title">
        <div className="owner-account-heading">
          <span className="owner-account-icon" aria-hidden="true">✓</span>
          <div><small>Protection du propriétaire</small><h2 id="owner-account-title">Votre sapin est sécurisé</h2></div>
          <span className="owner-account-badge">Protégé</span>
        </div>
        <p>Ce sapin est associé à <strong>{user.email || 'votre compte permanent'}</strong>. Conservez vos identifiants pour le retrouver sur un autre appareil.</p>
      </section>
    )
  }

  return (
    <section className="owner-account-card" aria-labelledby="owner-account-title">
      <div className="owner-account-heading">
        <span className="owner-account-icon" aria-hidden="true">✦</span>
        <div><small>Ne perdez pas votre création</small><h2 id="owner-account-title">Protéger mon sapin</h2></div>
        <span className="owner-account-badge owner-account-badge--soft">{step === 'pending' ? 'Confirmation' : 'Conseillé'}</span>
      </div>

      {step === 'pending' && isAnonymous && (
        <div className="owner-account-state">
          <p>Nous avons envoyé un lien à <strong>{email || readPendingEmail()}</strong>. Confirmez votre adresse depuis votre boîte e-mail ; vous reviendrez ici pour choisir un mot de passe.</p>
          <button type="button" className="owner-account-text-button" onClick={() => { setStep('email'); setMessage('') }}>Utiliser une autre adresse</button>
        </div>
      )}

      {step === 'email' && isAnonymous && (
        <>
          <p>Votre sapin est actuellement lié à ce navigateur. Ajoutez une adresse e-mail pour conserver le même sapin et le retrouver plus tard sur vos autres appareils.</p>
          <form className="owner-account-form" onSubmit={handleEmailSubmit}>
            <label htmlFor="owner-account-email">Votre adresse e-mail</label>
            <input id="owner-account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="vous@exemple.com" />
            <button className="button-primary" type="submit" disabled={busy || !email.trim()}>{busy ? 'Envoi en cours…' : 'Recevoir le lien de confirmation'}</button>
          </form>
        </>
      )}

      {step === 'password' && !isAnonymous && (
        <>
          <p>Adresse confirmée : <strong>{user.email || email}</strong>. Définissez un mot de passe pour pouvoir vous reconnecter à votre sapin.</p>
          <form className="owner-account-form" onSubmit={handlePasswordSubmit}>
            <label htmlFor="owner-account-password">Mot de passe (10 caractères minimum)</label>
            <input id="owner-account-password" type="password" autoComplete="new-password" minLength={10} required value={password} onChange={event => setPassword(event.target.value)} placeholder="Choisissez un mot de passe" />
            <label htmlFor="owner-account-password-confirm">Confirmer le mot de passe</label>
            <input id="owner-account-password-confirm" type="password" autoComplete="new-password" minLength={10} required value={passwordConfirm} onChange={event => setPasswordConfirm(event.target.value)} placeholder="Répétez votre mot de passe" />
            <button className="button-primary" type="submit" disabled={busy || password.length < 10 || !passwordConfirm}>{busy ? 'Sécurisation…' : 'Sécuriser mon accès'}</button>
          </form>
        </>
      )}

      {message && <p className={`owner-account-message owner-account-message--${messageType}`} role="status">{message}</p>}
      <p className="owner-account-footnote">La liaison conserve l’identifiant actuel du propriétaire : vos vœux et votre lien de partage ne changent pas.</p>
    </section>
  )
}
