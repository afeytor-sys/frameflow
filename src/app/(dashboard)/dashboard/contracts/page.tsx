import { createClient } from '@/lib/supabase/server'
import ContractsClient from './ContractsClient'
import { getAuthUser } from '@/lib/supabase/auth'

export default async function ContractsPage() {
  const supabase = await createClient()
  const user = await getAuthUser()

  const [
    { data: projects },
    { data: userTemplatesRaw, error: tplError },
  ] = await Promise.all([
    supabase
      .from('projects')
      .select('id, title, client_id, clients(full_name)')
      .eq('photographer_id', user!.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('contract_templates')
      .select('id, name, description, content')
      .eq('photographer_id', user!.id)
      .order('created_at', { ascending: false }),
  ])

  // If contract_templates table doesn't exist yet (migration pending), use empty array
  const userTemplates = tplError ? [] : userTemplatesRaw

  const projectIds = projects?.map((p) => p.id) ?? []

  const { data: contracts } = projectIds.length > 0
    ? await supabase
        .from('contracts')
        .select(`
          id, project_id, title, status, created_at, content,
          signed_by_name, signed_at, signature_data,
          photographer_signed_by_name, photographer_signed_at, photographer_signature_data
        `)
        .in('project_id', projectIds)
        .order('created_at', { ascending: false })
    : { data: [] }

  // Normalize clients shape (Supabase may return array or object)
  const normalizedProjects = (projects ?? []).map((p) => ({
    ...p,
    clients: Array.isArray(p.clients) ? (p.clients[0] ?? null) : p.clients,
  }))

  return (
    <div>
      <ContractsClient
        contracts={contracts ?? []}
        projects={normalizedProjects}
        userTemplates={userTemplates ?? []}
      />
    </div>
  )
}
