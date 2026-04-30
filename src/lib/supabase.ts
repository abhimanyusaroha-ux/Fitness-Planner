// Demo mode — re-exports a localStorage-backed mock client that mimics the
// Supabase JS API surface used by this app. No network calls are made.
//
// To swap back to the real Supabase, restore the previous implementation that
// calls `createClient(url, anonKey)` from `@supabase/supabase-js`.

export { supabase } from './mockClient'
