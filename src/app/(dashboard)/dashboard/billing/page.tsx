import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import BillingClient from './BillingClient'
import { getAuthUser } from '@/lib/supabase/auth'

export default async function BillingPage() {
  const supabase = await createClient()
  const user = await getAuthUser()
  if (!user) redirect('/login')

  const { data: photographer } = await supabase
    .from('photographers')
    .select('plan, stripe_customer_id, stripe_sub_id, stripe_sub_status, trial_ends_at, full_name, email')
    .eq('id', user.id)
    .single()

  return (
    <BillingClient
      plan={(photographer?.plan as 'free' | 'starter' | 'pro' | 'studio') || 'free'}
      hasStripeCustomer={!!photographer?.stripe_customer_id}
      trialEndsAt={photographer?.trial_ends_at ?? null}
      stripeSubStatus={photographer?.stripe_sub_status ?? null}
    />
  )
}
