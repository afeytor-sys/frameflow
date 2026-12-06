'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Pencil, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { useLocale } from '@/hooks/useLocale'

interface Props {
  projectId: string
  title: string
  /** Used to refresh the cached public gallery, which falls back to the project name. */
  clientToken?: string | null
  customSlug?: string | null
}

const UI = {
  de: { edit: 'Projektname bearbeiten', save: 'Speichern', cancel: 'Abbrechen', saved: 'Projektname gespeichert', empty: 'Der Name darf nicht leer sein', failed: 'Speichern fehlgeschlagen' },
  en: { edit: 'Edit project name', save: 'Save', cancel: 'Cancel', saved: 'Project name saved', empty: 'The name cannot be empty', failed: 'Saving failed' },
}

/** Project name with a pencil to rename it in place (Enter saves, Esc cancels). */
export default function ProjectTitleEditor({ projectId, title, clientToken, customSlug }: Props) {
  const ui = UI[useLocale()]
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [current, setCurrent] = useState(title)
  const [draft, setDraft] = useState(title)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  const start = () => {
    setDraft(current)
    setEditing(true)
    requestAnimationFrame(() => inputRef.current?.select())
  }

  const cancel = () => {
    setDraft(current)
    setEditing(false)
  }

  const save = async () => {
    const next = draft.trim().replace(/\s+/g, ' ')
    if (!next) { toast.error(ui.empty); return }
    if (next === current) { setEditing(false); return }
    setSaving(true)
    const { error } = await createClient().from('projects').update({ title: next }).eq('id', projectId)
    setSaving(false)
    if (error) { toast.error(ui.failed); return }
    setCurrent(next)
    setEditing(false)
    toast.success(ui.saved)
    router.refresh()
    // Public galleries show the project name when a gallery has no title of its
    // own, so refresh their cached pages under every address they have.
    const revalidate = (token?: string | null, slug?: string | null) => {
      if (!token && !slug) return
      fetch('/api/galleries/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientToken: token, customSlug: slug }),
      }).catch(() => {})
    }
    revalidate(clientToken, customSlug)
    const { data: galleries } = await createClient().from('galleries').select('share_token, custom_slug').eq('project_id', projectId)
    galleries?.forEach(g => revalidate(g.share_token, g.custom_slug))
  }

  const iconBtn = 'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-opacity hover:opacity-80'

  if (editing) {
    return (
      <div className="flex items-center gap-1.5 min-w-0 flex-1" style={{ maxWidth: 520 }}>
        <input
          ref={inputRef}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); save() }
            if (e.key === 'Escape') { e.preventDefault(); cancel() }
          }}
          maxLength={120}
          disabled={saving}
          aria-label={ui.edit}
          className="font-display text-[20px] font-black leading-tight min-w-0 flex-1 rounded-lg px-2 py-1 outline-none"
          style={{ color: 'var(--text-primary)', letterSpacing: '-0.03em', background: 'var(--bg-hover)', border: '1px solid var(--accent)' }}
        />
        <button onClick={save} disabled={saving} title={ui.save} aria-label={ui.save} className={iconBtn} style={{ background: 'var(--accent)', color: '#fff' }}>
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
        </button>
        <button onClick={cancel} disabled={saving} title={ui.cancel} aria-label={ui.cancel} className={iconBtn} style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)', border: '1px solid var(--border-color)' }}>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <h1
        className="font-display text-[22px] font-black leading-tight"
        style={{ color: 'var(--text-primary)', letterSpacing: '-0.03em' }}
      >
        {current}
      </h1>
      <button onClick={start} title={ui.edit} aria-label={ui.edit} className={iconBtn} style={{ color: 'var(--text-muted)' }}>
        <Pencil className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
