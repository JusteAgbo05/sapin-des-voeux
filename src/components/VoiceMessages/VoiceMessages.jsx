import { useEffect, useRef, useState } from 'react'
import { getWishVoiceAudioUrl } from '../../services/treeService.js'
import './VoiceMessages.css'

const MAX_RECORDING_MS = 30_000

function formatTime(milliseconds = 0) {
  const seconds = Math.floor(Math.max(0, milliseconds) / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(1, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function chooseRecordingMimeType() {
  if (typeof MediaRecorder === 'undefined') return ''
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ]
  return candidates.find(type => MediaRecorder.isTypeSupported?.(type)) || ''
}

export function VoiceRecorder({ value, onChange, onRecordingState, disabled = false }) {
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const [error, setError] = useState('')
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const startedAtRef = useRef(0)
  const intervalRef = useRef(null)
  const stoppingRef = useRef(false)

  useEffect(() => {
    if (!value?.blob) {
      setPreviewUrl('')
      return undefined
    }
    const objectUrl = URL.createObjectURL(value.blob)
    setPreviewUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [value?.blob])

  useEffect(() => () => {
    onRecordingState?.(false)
    if (intervalRef.current) window.clearInterval(intervalRef.current)
    if (recorderRef.current?.state === 'recording') {
      try { recorderRef.current.stop() } catch { /* Enregistrement déjà arrêté. */ }
    }
    streamRef.current?.getTracks().forEach(track => track.stop())
  }, [])

  const releaseStream = () => {
    if (intervalRef.current) window.clearInterval(intervalRef.current)
    intervalRef.current = null
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
  }

  const stopRecording = () => {
    if (stoppingRef.current) return
    const recorder = recorderRef.current
    if (!recorder || recorder.state !== 'recording') return
    stoppingRef.current = true
    if (intervalRef.current) window.clearInterval(intervalRef.current)
    intervalRef.current = null
    try { recorder.stop() } catch {
      releaseStream()
      setRecording(false)
      onRecordingState?.(false)
      stoppingRef.current = false
    }
  }

  const startRecording = async () => {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Cet appareil ou ce navigateur ne permet pas l’enregistrement audio. Essayez avec un navigateur récent en HTTPS.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      streamRef.current = stream
      const mimeType = chooseRecordingMimeType()
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 64_000,
      })
      recorderRef.current = recorder
      chunksRef.current = []
      stoppingRef.current = false
      startedAtRef.current = Date.now()
      setElapsed(0)

      recorder.ondataavailable = event => {
        if (event.data?.size) chunksRef.current.push(event.data)
      }
      recorder.onerror = () => {
        setError('Un problème est survenu pendant l’enregistrement. Réessayez.')
        releaseStream()
        setRecording(false)
        onRecordingState?.(false)
        stoppingRef.current = false
      }
      recorder.onstop = () => {
        const durationMs = Math.min(MAX_RECORDING_MS, Date.now() - startedAtRef.current)
        const blobType = recorder.mimeType || chunksRef.current[0]?.type || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: blobType })
        releaseStream()
        setRecording(false)
        // Réinitialise aussi l'état du formulaire parent : sans ce callback,
        // le bouton « Accrocher mon vœu » reste désactivé après le premier vocal.
        onRecordingState?.(false)
        stoppingRef.current = false
        setElapsed(durationMs)
        if (!blob.size) {
          setError('Aucun son n’a été capturé. Vérifiez le microphone puis réessayez.')
          return
        }
        if (blob.size > 3 * 1024 * 1024) {
          setError('Le fichier audio dépasse la limite de 3 Mo. Faites un enregistrement plus court.')
          return
        }
        onChange({ blob, durationMs, mimeType: blob.type })
      }

      recorder.start(250)
      setRecording(true)
      onRecordingState?.(true)
      intervalRef.current = window.setInterval(() => {
        const duration = Date.now() - startedAtRef.current
        setElapsed(Math.min(duration, MAX_RECORDING_MS))
        if (duration >= MAX_RECORDING_MS) stopRecording()
      }, 200)
    } catch (captureError) {
      releaseStream()
      setRecording(false)
      onRecordingState?.(false)
      setError(captureError?.name === 'NotAllowedError'
        ? 'L’accès au microphone a été refusé. Autorisez le microphone dans votre navigateur.'
        : 'Impossible d’accéder au microphone. Vérifiez qu’il est disponible et réessayez.')
    }
  }

  const clearRecording = () => {
    if (recording) stopRecording()
    onChange(null)
    setElapsed(0)
    setError('')
  }

  return (
    <div className={`voice-recorder ${recording ? 'is-recording' : ''}`}>
      <div className="voice-recorder-heading">
        <span className="voice-recorder-icon" aria-hidden="true">♫</span>
        <span><strong>Ajouter un message vocal</strong><small>Facultatif · 30 secondes maximum</small></span>
        <span className="voice-recorder-time" aria-live="polite">{formatTime(elapsed)} / 0:30</span>
      </div>

      {!value && !recording && (
        <button className="voice-record-button" type="button" onClick={() => void startRecording()} disabled={disabled}>
          <span className="voice-record-dot" /> Enregistrer mon message
        </button>
      )}
      {recording && (
        <div className="voice-recording-controls">
          <span className="voice-recording-pulse"><i /><i /><i /><i /><i /></span>
          <span>Enregistrement en cours…</span>
          <button type="button" onClick={stopRecording}>Arrêter</button>
        </div>
      )}
      {value?.blob && previewUrl && (
        <div className="voice-preview">
          <audio controls preload="metadata" src={previewUrl}>Votre navigateur ne prend pas en charge la lecture audio.</audio>
          <div className="voice-preview-actions">
            <span>Message prêt à être accroché · {formatTime(value.durationMs)}</span>
            <button type="button" onClick={clearRecording} disabled={disabled}>Supprimer</button>
          </div>
        </div>
      )}
      {disabled && !value && <p className="voice-recorder-hint">Les messages vocaux sont disponibles sur les sapins enregistrés en ligne.</p>}
      {error && <p className="voice-recorder-error" role="alert">{error}</p>}
      <p className="voice-recorder-hint">Votre navigateur demandera l’autorisation d’utiliser le microphone. L’enregistrement est envoyé avec votre vœu.</p>
    </div>
  )
}

export function WishVoicePlayer({ voiceMessage, compact = false }) {
  const [audioUrl, setAudioUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!voiceMessage) return null

  const loadAudio = async () => {
    if (audioUrl) return
    setLoading(true)
    setError('')
    try {
      const url = await getWishVoiceAudioUrl(voiceMessage.wishId)
      setAudioUrl(url)
    } catch (loadError) {
      setError(loadError.message || 'Impossible de charger ce message vocal.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`wish-voice-player ${compact ? 'wish-voice-player--compact' : ''}`}>
      <button type="button" className="wish-voice-load-button" onClick={() => void loadAudio()} disabled={loading}>
        <span aria-hidden="true">♫</span>{loading ? 'Préparation…' : audioUrl ? 'Message vocal prêt' : 'Écouter le message vocal'}
        {voiceMessage.durationMs ? <small>{formatTime(voiceMessage.durationMs)}</small> : null}
      </button>
      {audioUrl && <audio className="wish-voice-audio" controls preload="none" src={audioUrl}>Votre navigateur ne prend pas en charge la lecture audio.</audio>}
      {error && <span className="wish-voice-error" role="alert">{error}</span>}
    </div>
  )
}
