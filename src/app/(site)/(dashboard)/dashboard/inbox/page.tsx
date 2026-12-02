import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import InboxClient from './InboxClient'
import { getAuthUser } from '@/lib/supabase/auth'

export const metadata = { title: 'Inbox — Fotonizer' }

export default async function InboxPage() {
  const supabase = await createClient()

  const user = await getAuthUser()
  if (!user) redirect('/login')

  // Fetch photographer email for reply-to
  const { data: photographer } = await supabase
    .from('photographers')
    .select('email')
    .eq('id', user.id)
    .single()

  // Fetch all conversations for this photographer, with their messages
  const { data: conversations } = await supabase
    .from('conversations')
    .select('id, photographer_id, lead_name, lead_email, created_at, lead_status, status_changed_at, messages(id, sender, content, created_at, opened_at, open_count)')
    .eq('photographer_id', user.id)
    .order('created_at', { ascending: false })

  // Fetch photographer's saved email templates for the reply dropdown
  const { data: emailTemplates } = await supabase
    .from('email_templates')
    .select('id, name, subject, body')
    .eq('photographer_id', user.id)
    .order('name', { ascending: true })

  return (
    <InboxClient
      conversations={conversations ?? []}
      photographerEmail={photographer?.email ?? null}
      emailTemplates={emailTemplates ?? []}
      photographerId={user.id}
    />
  )
}
