import { cache } from 'react'
import { createClient } from './server'

/**
 * The logged-in user for server components, checked once per request.
 *
 * Uses getClaims(), which verifies the session JWT locally against the
 * project's public ES256 key (cached JWKS) instead of calling the Supabase
 * Auth server like getUser() does. The layout and the page share the
 * result through React's cache().
 */
export const getAuthUser = cache(async (): Promise<{ id: string; email: string | null } | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims?.sub) return null
  return { id: data.claims.sub, email: (data.claims.email as string | undefined) ?? null }
})
