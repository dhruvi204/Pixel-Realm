import { createClient } from '@supabase/supabase-js';
export const isConfigured = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'anon',
  { auth: { persistSession: typeof window !== 'undefined' }, realtime: { params: { eventsPerSecond: 60 } } }
);
