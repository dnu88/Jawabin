import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Supabase puts the result of an email link in the hash and clears it once read,
// so remember what kind of link opened the page before the client starts.
const hash = typeof window === 'undefined' ? '' : window.location.hash
export const openedRecovery = /(^#|&)type=recovery(&|$)/.test(hash)
export const openedBadLink = /(^#|&)error_code=/.test(hash)

// Without these variables the app runs in demo mode: no login, mock data only.
export const supabase = url && key ? createClient(url, key) : null
