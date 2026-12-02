import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import InvoicesClient from './InvoicesClient'
import { getAuthUser } from '@/lib/supabase/auth'

export const metadata = { title: 'Rechnungen' }

export default async function InvoicesPage() {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) redirect('/login')

  const { data: photographer } = await supabase
    .from('photographers')
    .select('id, plan, full_name, studio_name, email, company_name, address_street, address_zip, address_city, address_country, phone, website, tax_number, tax_status, bank_account_holder, bank_name, bank_iban, bank_bic, invoice_prefix, invoice_start_number, last_invoice_number')
    .eq('id', user.id)
    .single()

  const { data: invoices } = await supabase
    .from('invoices')
    .select('*, items:invoice_items(id, position, description, quantity, unit_price, total), project:projects(title, client:clients(full_name, email))')
    .eq('photographer_id', user.id)
    .order('created_at', { ascending: false })

  const { data: projects } = await supabase
    .from('projects')
    .select('id, title, client:clients(full_name)')
    .eq('photographer_id', user.id)
    .not('status', 'eq', 'cancelled')
    .order('created_at', { ascending: false })

  return (
    <InvoicesClient
      invoices={invoices || []}
      projects={projects || []}
      photographerId={user.id}
      photographer={photographer}
    />
  )
}
