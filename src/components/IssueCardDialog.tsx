import { useCallback, useRef, useState } from 'react'
import Webcam from 'react-webcam'
import { Camera, RefreshCw, CreditCard, Download, X, BadgeCheck, UploadCloud } from 'lucide-react'
import { api, ApiError } from '../api/client'
import { useCitizenPhoto } from '../hooks/useCitizenPhoto'
import IDCardFront from './id-card/IDCardFront'
import IDCardBack from './id-card/IDCardBack'
import type { Citizen, IdCard } from '../types'

const errText = (err: unknown, fallback: string) =>
  err instanceof ApiError ? [err.message, ...err.errors].join(' — ') : fallback

/**
 * Issue-card flow for an existing citizen: submit (or replace) their photo, issue the card,
 * then view and download it. Replaces the old one-click issue that gave no chance to attach
 * a photo and no way to see the resulting card.
 */
export default function IssueCardDialog({
  citizen, onClose, onIssued,
}: {
  citizen: Citizen
  onClose: () => void
  onIssued: () => void
}) {
  const existingPhoto = useCitizenPhoto(citizen.id, !!citizen.photoPath)
  const [newPhoto, setNewPhoto] = useState<string>('') // data URL of a freshly submitted photo
  const [cameraMode, setCameraMode] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [card, setCard] = useState<IdCard | null>(null)
  const [downloading, setDownloading] = useState(false)
  const webcamRef = useRef<Webcam>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const photoSrc = newPhoto || existingPhoto || ''
  const hasPhoto = !!photoSrc

  const capture = useCallback(() => {
    const img = webcamRef.current?.getScreenshot()
    if (img) { setNewPhoto(img); setCameraMode(false) }
  }, [])

  const onFile = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setNewPhoto(String(reader.result))
    reader.readAsDataURL(file)
  }

  const issue = async () => {
    setBusy(true)
    setError('')
    try {
      // Upload a freshly submitted photo first so the issued card carries it.
      if (newPhoto) {
        setProgress('Uploading photo…')
        const blob = await (await fetch(newPhoto)).blob()
        await api.citizens.uploadPhoto(citizen.id, blob)
      }
      setProgress('Issuing card…')
      const issued = await api.idCards.issue(citizen.id)
      setCard(issued)
      onIssued()
    } catch (err) {
      setError(errText(err, 'Card issue failed'))
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  const downloadPdf = async () => {
    if (!card) return
    setDownloading(true)
    try {
      const blob = await api.idCards.downloadPdf(card.cardId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${card.cardId}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(errText(err, 'Download failed'))
    } finally {
      setDownloading(false)
    }
  }

  const cardInfo = card && {
    cardId: card.cardId,
    dateCreated: card.dateCreated,
    expiryDate: card.expiryDate,
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white">
          <div>
            <h2 className="font-bold text-slate-900">{card ? 'Card Issued' : 'Issue Card'}</h2>
            <p className="text-xs text-slate-500">{citizen.firstName} {citizen.lastName} · {citizen.nin}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 px-3.5 py-2.5 rounded-xl">{error}</p>
          )}

          {/* Issued: show the card + download */}
          {card && cardInfo ? (
            <div className="space-y-5">
              <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 px-3.5 py-2.5 rounded-xl flex items-center gap-2">
                <BadgeCheck size={16} /> Card <strong className="font-mono">{card.cardId}</strong> issued.
              </p>
              <div className="flex gap-4 flex-wrap justify-center p-5 rounded-2xl bg-slate-50 border border-slate-100">
                <IDCardFront citizen={{ ...citizen, nin: citizen.nin }} card={cardInfo} photoSrc={photoSrc} />
                <IDCardBack card={{ cardId: card.cardId }} nin={citizen.nin} />
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={onClose} className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer">
                  Done
                </button>
                <button onClick={downloadPdf} disabled={downloading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer">
                  <Download size={16} /> {downloading ? 'Preparing…' : 'Download PDF'}
                </button>
              </div>
            </div>
          ) : (
            /* Pre-issue: submit a photo, then issue */
            <div className="space-y-5">
              <p className="text-xs text-slate-500">
                Submit the citizen's passport photo, then issue the card. A portrait (head-and-shoulders) photo is required.
              </p>
              <div className="flex flex-col items-center gap-4">
                {cameraMode ? (
                  <div className="relative">
                    <div className="absolute inset-0 border-4 border-blue-500 rounded-2xl pointer-events-none z-10" />
                    <Webcam
                      ref={webcamRef}
                      screenshotFormat="image/jpeg"
                      videoConstraints={{ width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }}
                      screenshotQuality={0.92}
                      className="w-56 h-64 object-cover rounded-2xl"
                    />
                  </div>
                ) : photoSrc ? (
                  <img src={photoSrc} className="w-44 h-52 object-cover rounded-2xl ring-4 ring-blue-500/30 shadow-lg" alt="Citizen" />
                ) : (
                  <div className="w-44 h-52 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-2">
                    <Camera size={36} className="text-slate-300" />
                    <p className="text-xs text-slate-400 font-medium">No photo yet</p>
                  </div>
                )}

                <input ref={fileRef} type="file" accept="image/*" className="hidden"
                  onChange={e => onFile(e.target.files?.[0])} />

                <div className="flex gap-3 flex-wrap justify-center">
                  {cameraMode ? (
                    <button onClick={capture}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 cursor-pointer">
                      <Camera size={16} /> Capture
                    </button>
                  ) : (
                    <button onClick={() => setCameraMode(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 cursor-pointer">
                      <Camera size={16} /> {photoSrc ? 'Retake' : 'Open Camera'}
                    </button>
                  )}
                  <button onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-600 text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer">
                    <UploadCloud size={16} /> Upload
                  </button>
                  {newPhoto && (
                    <button onClick={() => { setNewPhoto(''); setCameraMode(false) }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-600 text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer">
                      <RefreshCw size={16} /> Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button onClick={onClose} disabled={busy}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer">
                  Cancel
                </button>
                <div className="flex items-center gap-3">
                  {progress && <span className="text-xs text-slate-500">{progress}</span>}
                  <button onClick={issue} disabled={busy || !hasPhoto}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer">
                    <CreditCard size={16} /> {busy ? 'Working…' : 'Issue Card'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
