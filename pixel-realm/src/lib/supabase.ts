import { createClient } from '@supabase/supabase-js';
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'anon',
  { auth: { persistSession: typeof window !== 'undefined' }, realtime: { params: { eventsPerSecond: 30 } } }
);
/** Returns the signed-in user, creating an anonymous guest session if needed. */
export async function ensureUser() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user;
  const r = await supabase.auth.signInAnonymously();
  if (r.error || !r.data.user) throw r.error ?? new Error('auth failed');
  return r.data.user;
}
