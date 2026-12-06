'use client'

/**
 * PhotoUploader — hands files to UploadContext after pre-checks.
 *
 * Upload flow:
 *   1. Storage-limit check (client-side)
 *   2. Duplicate-filename check (Supabase)
 *   3. Duplicate resolution modal (interactive)
 *   4. enqueueFiles() → UploadContext runs the actual fetch loop
 *      The context persists across navigation so uploads continue even when
 *      the user leaves this page.
 *
 * Retry flow:
 *   - fileRegistry keeps File objects alive by filename key
 *   - retryFailed() calls enqueueFiles with only the failed files
 *   - Already-done files are never re-uploaded
 */

import { useState, useCallback, useRef, useEffect, startTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Upload, X, AlertCircle, RefreshCw, Loader2 } from 'lucide-react'
import { cn, formatFileSize } from '@/lib/utils'
import toast from 'react-hot-toast'
import { useUpload } from '@/contexts/UploadContext'
import type { UploadedPhoto } from '@/contexts/UploadContext'

// Accept files with no MIME type if the extension looks like an image/video.
// This covers HEIC on Windows, HEIF on older Android, and some RAW formats.
const ACCEPTED_EXTS = /\.(jpe?g|png|webp|gif|heic|heif|tiff?|avif|bmp|mp4|mov|m4v|webm)$/i

// Tiles shown while uploading; the rest of a big batch is counted only.
const PREVIEW_LIMIT = 20

/**
 * A small preview of a photo. Showing the original file as an <img> made the
 * browser decode up to 20 full-size photos at once (tens of MB each), which
 * kept the disk busy and froze the page before any progress appeared.
 * Returns '' when the browser cannot read the format (e.g. HEIC in Chrome).
 */
async function makeThumb(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) return ''
  try {
    const bitmap = await createImageBitmap(file, { resizeWidth: 160, resizeQuality: 'low' })
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0)
    bitmap.close()
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.7))
    return blob ? URL.createObjectURL(blob) : ''
  } catch {
    return ''
  }
}

interface LocalFile {
  id: string          // local UI id
  filename: string
  /** Small preview (blob URL), '' until made or when the format can't be previewed. */
  previewUrl: string
  /** Shown as a tile in the grid (the first PREVIEW_LIMIT files of a batch). */
  tile: boolean
  status: 'pending' | 'uploading' | 'done' | 'error'
  error?: string
}

interface Props {
  galleryId: string
  photographerId: string
  sectionId?: string | null
  galleryTitle?: string
  onUploadComplete: (photos: UploadedPhoto[]) => void
  onStorageLimitReached?: () => void
  canUploadFile?: (fileSizeBytes: number) => boolean
  maxStorageBytes?: number | null
  storageUsedBytes?: number
}

export default function PhotoUploader({
  galleryId,
  photographerId,
  sectionId,
  galleryTitle = 'Galerie',
  onUploadComplete,
  onStorageLimitReached,
  canUploadFile,
  maxStorageBytes,
  storageUsedBytes = 0,
}: Props) {
  const [localFiles, setLocalFiles] = useState<LocalFile[]>([])
  const [isDragging, setIsDragging] = useState(false)
  // Files being checked (storage, duplicates) before their upload starts.
  // Shown right away so dropping photos never looks like nothing happened.
  const [preparing, setPreparing] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const mountedRef = useRef(true)
  // Keeps File objects alive for retry — key is filename, last write wins for dupes
  const fileRegistry = useRef<Map<string, File>>(new Map())
  const { enqueueFiles } = useUpload()

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      localFiles.forEach(f => { if (f.previewUrl) URL.revokeObjectURL(f.previewUrl) })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [currentDuplicate, setCurrentDuplicate] = useState<{
    file: File
    existingId: string
    existingUrl: string
  } | null>(null)

  const uploadFiles = useCallback(async (imageFiles: File[]) => {
    if (imageFiles.length === 0) return
    setPreparing(imageFiles.length)
    try {
      await prepareAndUpload(imageFiles)
    } finally {
      if (mountedRef.current) setPreparing(0)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [galleryId, galleryTitle, sectionId, enqueueFiles, onUploadComplete, canUploadFile, maxStorageBytes, storageUsedBytes, onStorageLimitReached, photographerId])

  const prepareAndUpload = async (imageFiles: File[]) => {

    // ── 1. Storage limit check ───────────────────────────────────────────────
    const allowed: File[] = []
    const rejected: File[] = []
    let runningUsed = storageUsedBytes
    for (const file of imageFiles) {
      if (canUploadFile) {
        const fits = maxStorageBytes == null
          ? true
          : (runningUsed + file.size) <= maxStorageBytes
        if (fits) { allowed.push(file); runningUsed += file.size }
        else rejected.push(file)
      } else {
        allowed.push(file)
      }
    }
    if (rejected.length > 0) {
      toast.error(`${rejected.length} ${rejected.length === 1 ? 'Datei' : 'Dateien'} übersprungen — Speicherlimit erreicht.`, { duration: 5000 })
      if (onStorageLimitReached) onStorageLimitReached()
    }
    if (allowed.length === 0) return

    // ── 2. Duplicate filename check ──────────────────────────────────────────
    // Batch into chunks of 100 to avoid URL-length limits (8KB) with large selections
    const supabase = createClient()
    const filenames = allowed.map(f => f.name)
    const CHUNK = 100
    const chunks: string[][] = []
    for (let i = 0; i < filenames.length; i += CHUNK) chunks.push(filenames.slice(i, i + CHUNK))

    const chunkResults = await Promise.all(
      chunks.map(c =>
        supabase.from('photos').select('id, filename, storage_url')
          .eq('gallery_id', galleryId).in('filename', c)
      )
    )
    const allExisting = chunkResults.flatMap(r => r.data ?? [])
    const existingMap = new Map(allExisting.map(p => [p.filename, p]))
    const duplicates = allowed.filter(f => existingMap.has(f.name))
    const nonDuplicates = allowed.filter(f => !existingMap.has(f.name))

    // ── 3. Duplicate resolution (interactive, blocks until user decides) ─────
    const replaceMap = new Map<string, { id: string; storage_url: string }>()
    const filesToUpload: File[] = [...nonDuplicates]

    let replaceAll = false
    for (const dupFile of duplicates) {
      const existing = existingMap.get(dupFile.name)!
      let decision: 'keep' | 'replace' | 'cancel' | 'skip-all' | 'replace-all' | 'abort'
      if (replaceAll) {
        decision = 'replace'
      } else {
        decision = await new Promise<'keep' | 'replace' | 'cancel' | 'skip-all' | 'replace-all' | 'abort'>((resolve) => {
          setCurrentDuplicate({ file: dupFile, existingId: existing.id, existingUrl: existing.storage_url })
          ;(window as unknown as Record<string, unknown>).__duplicateResolve = resolve
        })
        setCurrentDuplicate(null)
      }
      if (decision === 'abort') return
      if (decision === 'skip-all') break
      if (decision === 'replace-all') { replaceAll = true; decision = 'replace' }
      if (decision === 'cancel') continue
      filesToUpload.push(dupFile)
      if (decision === 'replace') {
        replaceMap.set(dupFile.name, { id: existing.id, storage_url: existing.storage_url })
      }
    }
    if (filesToUpload.length === 0) return

    // ── 4. Get current photo count for display_order ─────────────────────────
    const { count } = await supabase
      .from('photos').select('*', { count: 'exact', head: true }).eq('gallery_id', galleryId)
    const initialOrder = count || 0

    // ── 5. Add local tiles (previews are made after the upload starts) ──────
    const newLocalFiles: LocalFile[] = filesToUpload.map((file, i) => ({
      id: `${Date.now()}-${Math.random()}`,
      filename: file.name,
      previewUrl: '',
      tile: i < PREVIEW_LIMIT,
      status: 'pending',
    }))
    if (mountedRef.current) setLocalFiles(prev => [...prev, ...newLocalFiles])

    // ── 6. Register File objects for retry ──────────────────────────────────
    filesToUpload.forEach(f => fileRegistry.current.set(f.name, f))

    const uploadedPhotos: UploadedPhoto[] = []

    // ── 7. Hand off to context (persists across navigation) ──────────────────
    enqueueFiles(filesToUpload, {
      galleryId,
      photographerId,
      sectionId,
      galleryTitle,
      initialOrder,
      replaceMap,

      onFileDone: (filename, photo) => {
        uploadedPhotos.push(photo)
        if (mountedRef.current) {
          // startTransition marks thumbnail updates as non-urgent so React
          // can defer them when the main thread is busy with other work.
          startTransition(() => {
            setLocalFiles(prev => prev.map(f =>
              f.filename === filename ? { ...f, status: 'done' } : f
            ))
          })
        }
      },

      onFileError: (filename, error) => {
        console.error('[upload] error:', filename, error)
        if (mountedRef.current) {
          startTransition(() => {
            setLocalFiles(prev => prev.map(f =>
              f.filename === filename ? { ...f, status: 'error', error } : f
            ))
          })
        }
      },

      onAllDone: (photos) => {
        if (photos.length > 0) {
          try { onUploadComplete(photos) } catch {}
          if (mountedRef.current) {
            toast.success(`${photos.length} ${photos.length === 1 ? 'Foto' : 'Fotos'} hochgeladen`)
          }
        }
      },
    })

    // ── 8. Small previews, one at a time, so they never compete with the
    //       upload for disk and memory all at once ───────────────────────────
    for (let i = 0; i < newLocalFiles.length && i < PREVIEW_LIMIT; i++) {
      const url = await makeThumb(filesToUpload[i])
      if (!url) continue
      if (!mountedRef.current) { URL.revokeObjectURL(url); return }
      const id = newLocalFiles[i].id
      setLocalFiles(prev => prev.map(f => f.id === id ? { ...f, previewUrl: url } : f))
    }
  }

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const imageFiles = Array.from(newFiles).filter(f =>
      f.type.startsWith('image/') ||
      f.type.startsWith('video/') ||
      // Accept files whose browser MIME type is empty (HEIC on Windows, some RAW)
      // if the file extension matches known image/video formats.
      (!f.type && ACCEPTED_EXTS.test(f.name))
    )
    if (imageFiles.length === 0) {
      toast.error('Nur Bild- oder Videodateien erlaubt (JPG, PNG, WEBP, HEIC, MP4, MOV)')
      return
    }
    uploadFiles(imageFiles).catch(err => {
      console.error('[PhotoUploader] uploadFiles error:', err)
      toast.error('Upload fehlgeschlagen. Bitte erneut versuchen.')
    })
  }, [uploadFiles])

  // ── Retry failed uploads ──────────────────────────────────────────────────
  // Re-enqueues only the files with status='error'. Files that already
  // succeeded are not touched. A fresh initialOrder query ensures display_order
  // doesn't collide with photos inserted during the original run.
  const retryFailed = useCallback(async () => {
    const failedNames = localFiles
      .filter(f => f.status === 'error')
      .map(f => f.filename)
    if (failedNames.length === 0) return

    const filesToRetry = failedNames
      .map(name => fileRegistry.current.get(name))
      .filter((f): f is File => f !== undefined)
    if (filesToRetry.length === 0) {
      toast.error('Originaldateien nicht mehr verfügbar — bitte erneut auswählen.')
      return
    }

    // Reset only the failing thumbnails back to pending
    if (mountedRef.current) {
      setLocalFiles(prev => prev.map(f =>
        f.status === 'error' ? { ...f, status: 'pending', error: undefined } : f
      ))
    }

    // Get fresh count for display_order continuity
    const supabase = createClient()
    const { count } = await supabase
      .from('photos').select('*', { count: 'exact', head: true }).eq('gallery_id', galleryId)

    enqueueFiles(filesToRetry, {
      galleryId,
      photographerId,
      sectionId,
      galleryTitle,
      initialOrder: count ?? 0,
      onFileDone: (filename, photo) => {
        if (mountedRef.current) {
          setLocalFiles(prev => prev.map(f =>
            f.filename === filename ? { ...f, status: 'done', error: undefined } : f
          ))
        }
        try { onUploadComplete([photo]) } catch {}
      },
      onFileError: (filename, error) => {
        if (mountedRef.current) {
          setLocalFiles(prev => prev.map(f =>
            f.filename === filename ? { ...f, status: 'error', error } : f
          ))
        }
      },
    })
  }, [localFiles, galleryId, photographerId, sectionId, galleryTitle, enqueueFiles, onUploadComplete])

  const resolveDuplicate = (decision: 'keep' | 'replace' | 'cancel' | 'skip-all' | 'replace-all' | 'abort') => {
    const resolve = (window as unknown as Record<string, unknown>).__duplicateResolve as ((d: typeof decision) => void) | undefined
    if (resolve) resolve(decision)
    delete (window as unknown as Record<string, unknown>).__duplicateResolve
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files)
  }, [addFiles])

  const removeLocalFile = (id: string) => {
    setLocalFiles(prev => {
      const f = prev.find(f => f.id === id)
      if (f?.previewUrl) URL.revokeObjectURL(f.previewUrl)
      return prev.filter(f => f.id !== id)
    })
  }

  const maxBytes = maxStorageBytes ?? null
  const storagePercent = maxBytes && maxBytes > 0
    ? Math.min(100, Math.round((storageUsedBytes / maxBytes) * 100)) : null
  const storageNearLimit = storagePercent !== null && storagePercent >= 80
  const storageFull = storagePercent !== null && storagePercent >= 100

  const isUploading = localFiles.some(f => f.status === 'pending' || f.status === 'uploading')
  const doneCount = localFiles.filter(f => f.status === 'done').length
  const failedCount = localFiles.filter(f => f.status === 'error').length
  const allSettled = !isUploading && localFiles.length > 0

  return (
    <div className="space-y-4">
      {/* ── Duplicate file modal ── */}
      {currentDuplicate && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-6 pt-6 pb-3">
              <div className="w-11 h-11 rounded-full bg-amber-50 flex items-center justify-center mb-4">
                <AlertCircle className="w-5 h-5 text-amber-500" />
              </div>
              <h3 className="text-[16px] font-bold text-[#111110] mb-1" style={{ letterSpacing: '-0.02em' }}>Datei existiert bereits</h3>
              <p className="text-[13px] text-[#7A7670] mb-1">
                <span className="font-semibold text-[#111110]">{currentDuplicate.file.name}</span> ist bereits in dieser Galerie vorhanden.
              </p>
              <p className="text-[12px] text-[#B0ACA6]">Was möchtest du tun?</p>
            </div>
            <div className="flex flex-col gap-2 px-6 py-4">
              <button onClick={() => resolveDuplicate('keep')} className="w-full py-2.5 rounded-xl text-[13px] font-bold text-white" style={{ background: '#111110' }}>Beide behalten</button>
              <button onClick={() => resolveDuplicate('replace')} className="w-full py-2.5 rounded-xl text-[13px] font-semibold" style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A' }}>Ersetzen (alte löschen)</button>
              <button onClick={() => resolveDuplicate('cancel')} className="w-full py-2.5 rounded-xl text-[13px] font-medium" style={{ background: '#F5F4F1', color: '#7A7670' }}>Überspringen</button>
              <div className="flex gap-2 pt-1">
                <button onClick={() => resolveDuplicate('replace-all')} className="flex-1 py-2 rounded-xl text-[12px] font-medium" style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A' }}>Alle ersetzen</button>
                <button onClick={() => resolveDuplicate('skip-all')} className="flex-1 py-2 rounded-xl text-[12px] font-medium" style={{ background: '#F5F4F1', color: '#7A7670', border: '1px solid #E8E4DC' }}>Alle überspringen</button>
              </div>
              <button onClick={() => resolveDuplicate('abort')} className="w-full py-2 rounded-xl text-[12px] font-medium" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' }}>Abbrechen</button>
            </div>
          </div>
        </div>
      )}

      {/* Storage usage bar */}
      {maxBytes != null && maxBytes > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className={cn('font-medium', storageNearLimit ? 'text-[#E84C1A]' : 'text-[#6B6B6B]')}>
              Speicher: {formatFileSize(storageUsedBytes)} / {formatFileSize(maxBytes)}
            </span>
            <span className={cn('font-medium', storageNearLimit ? 'text-[#E84C1A]' : 'text-[#6B6B6B]')}>{storagePercent}%</span>
          </div>
          <div className="h-1.5 bg-[#E8E8E4] rounded-full overflow-hidden">
            <div className={cn('h-full rounded-full transition-all duration-300', storageNearLimit ? 'bg-[#E84C1A]' : 'bg-[#C8A882]')} style={{ width: `${storagePercent}%` }} />
          </div>
        </div>
      )}

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onClick={() => !storageFull && inputRef.current?.click()}
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center transition-all',
          storageFull ? 'border-[#E84C1A]/40 bg-[#E84C1A]/5 cursor-not-allowed opacity-60'
            : isDragging ? 'border-[#C8A882] bg-[#C8A882]/5 cursor-pointer'
            : 'border-[#E8E8E4] dark:border-[#333] hover:border-[#C8A882]/50 cursor-pointer'
        )}
      >
        <input ref={inputRef} type="file" multiple accept="image/*,video/*" className="hidden" disabled={storageFull}
          onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = '' }} />
        <Upload className={cn('w-8 h-8 mx-auto mb-3', isDragging ? 'text-[#C8A882]' : storageFull ? 'text-[#E84C1A]' : 'text-[#6B6B6B]')} />
        <p className="text-sm font-medium text-[#1A1A1A] mb-1">
          {storageFull ? 'Speicherlimit erreicht' : isDragging ? 'Dateien hier ablegen' : 'Fotos & Videos hierher ziehen oder klicken'}
        </p>
        <p className="text-xs text-[#6B6B6B]">
          {storageFull ? 'Upgrade erforderlich, um weitere Fotos hochzuladen' : 'JPG, PNG, WEBP · Originalqualität · Upload startet automatisch'}
        </p>
      </div>

      {/* Checks before the upload starts (storage, duplicates) */}
      {preparing > 0 && (
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-[12.5px] font-medium"
          style={{ background: 'rgba(200,168,130,0.10)', border: '1px solid rgba(200,168,130,0.30)', color: 'var(--text-primary, #1A1A1A)' }}
          role="status" aria-live="polite">
          <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" style={{ color: '#C8A882' }} />
          {preparing} {preparing === 1 ? 'Foto wird' : 'Fotos werden'} vorbereitet…
        </div>
      )}

      {/* Local preview thumbnails */}
      {localFiles.length > 0 && (
        <div className="space-y-3">
          {/* Progress bar while uploading */}
          {isUploading && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-[#6B6B6B]">
                <span>Wird hochgeladen… ({doneCount}/{localFiles.length})</span>
                {failedCount > 0 && (
                  <span className="text-red-500 font-medium">{failedCount} Fehler</span>
                )}
              </div>
              <div className="h-1.5 bg-[#E8E8E4] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C8A882] transition-all duration-300 rounded-full"
                  style={{ width: `${Math.round((doneCount / localFiles.length) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Retry button — shown when all files settled and at least one failed */}
          {allSettled && failedCount > 0 && (
            <div className="flex items-center justify-between px-3 py-2 rounded-xl"
              style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.18)' }}>
              <span className="text-[12px] font-medium" style={{ color: '#DC2626' }}>
                {failedCount} {failedCount === 1 ? 'Foto fehlgeschlagen' : 'Fotos fehlgeschlagen'}
              </span>
              <button
                onClick={retryFailed}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold text-white transition-all active:scale-95"
                style={{ background: '#DC2626' }}
              >
                <RefreshCw className="w-3 h-3" />
                Erneut versuchen
              </button>
            </div>
          )}

          <div className="grid grid-cols-10 sm:grid-cols-12 md:grid-cols-14 lg:grid-cols-16 gap-1">
            {localFiles.filter(f => f.tile).map(f => (
              <div key={f.id} className="relative aspect-square overflow-hidden rounded group" style={{ borderRadius: 3, background: 'var(--bg-hover, #E8E8E4)' }} title={f.filename}>
                {f.previewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.previewUrl}
                    alt={f.filename}
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Pending / uploading overlay */}
                {(f.status === 'pending' || f.status === 'uploading') && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full border border-white/30 border-t-white animate-spin" />
                  </div>
                )}

                {/* Done */}
                {f.status === 'done' && (
                  <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-green-500 rounded-full flex items-center justify-center shadow">
                    <svg className="w-2 h-2 text-white" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                )}

                {/* Error — red overlay + tooltip with exact reason on hover */}
                {f.status === 'error' && (
                  <div
                    className="absolute inset-0 bg-red-500/60 flex items-end justify-center pb-1"
                    title={f.error ?? 'Upload fehlgeschlagen'}
                  >
                    <AlertCircle className="w-3 h-3 text-white mb-0.5" />
                    {/* Tooltip bubble — shown on hover via group */}
                    {f.error && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10 pointer-events-none">
                        <div className="px-2 py-1 rounded-lg text-[10px] leading-tight text-white max-w-[140px] text-center break-words"
                          style={{ background: 'rgba(0,0,0,0.85)' }}>
                          {f.error}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Remove (only when not in-flight) */}
                {(f.status === 'done' || f.status === 'error') && (
                  <button
                    onClick={e => { e.stopPropagation(); removeLocalFile(f.id) }}
                    className="absolute top-0.5 left-0.5 w-3 h-3 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <X className="w-2 h-2 text-white" />
                  </button>
                )}
              </div>
            ))}
            {/* Show overflow count when batch > PREVIEW_LIMIT */}
            {localFiles.length > localFiles.filter(f => f.previewUrl).length && (
              <div className="relative aspect-square rounded-lg flex flex-col items-center justify-center gap-1"
                style={{ background: 'var(--bg-hover)', border: '1px solid var(--border-color)' }}>
                <span className="text-[18px] font-black" style={{ color: 'var(--text-primary)' }}>
                  +{localFiles.length - localFiles.filter(f => f.previewUrl).length}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>weitere</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
