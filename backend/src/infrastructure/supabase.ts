import { createClient } from '@supabase/supabase-js'
import { env } from '../config/env'

const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }

/** Service-role client. Bypasses RLS: every query MUST be scoped in code (tenant, ownership). Never sign in with it. */
export const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, options)

/** Fresh anon client per auth operation, so sessions never leak between requests. */
export const anonClient = () => createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, options)
