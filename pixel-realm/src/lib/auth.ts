import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export const useAuth = create<{ user: User | null; open: boolean; setUser: (u: User | null) => void; setOpen: (o: boolean) => void }>((set) => ({
  user: null, open: false, setUser: (user) => set({ user }), setOpen: (open) => set({ open }),
}));

/** Returns the signed-in user. If nobody is signed in, tries guest login (if enabled) or opens the sign-in modal and returns null. */
export async function getUserOrPrompt(): Promise<User | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user;
  if (process.env.NEXT_PUBLIC_ALLOW_GUEST === 'true') {
    const r = await supabase.auth.signInAnonymously();
    if (!r.error && r.data.user) return r.data.user;
  }
  useAuth.getState().setOpen(true);
  return null;
}
