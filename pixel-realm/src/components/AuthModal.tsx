'use client';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

const schema = z.object({ email: z.string().trim().email('Enter a valid email'), password: z.string().min(6, 'At least 6 characters') });
type F = z.infer<typeof schema>;

export default function AuthModal() {
  const { open, setOpen } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in'); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema) });
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [setOpen]);
  if (!open) return null;

  const submit = handleSubmit(async (v) => {
    setBusy(true); setMsg('');
    const r = mode === 'in' ? await supabase.auth.signInWithPassword(v) : await supabase.auth.signUp(v);
    setBusy(false);
    if (r.error) return setMsg(r.error.message);
    if (!r.data.session) return setMsg('Account created. Check your email to confirm it, then sign in.');
    setOpen(false);
  });
  const oauth = (provider: 'google' | 'github') => supabase.auth.signInWithOAuth({ provider, options: { redirectTo: location.href } }).then((r) => r.error && setMsg(r.error.message));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Sign in" className="w-full max-w-sm rounded-xl bg-[#171726] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-1 text-xl font-bold">{mode === 'in' ? 'Sign in' : 'Create account'}</h2>
        <p className="mb-4 text-sm text-white/60">You need an account to save and like artworks. Playing in rooms doesn’t need one.</p>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <input autoFocus type="email" placeholder="Email" className="input" {...register('email')} />
          {errors.email && <small className="text-red-400">{errors.email.message}</small>}
          <input type="password" placeholder="Password" className="input" {...register('password')} />
          {errors.password && <small className="text-red-400">{errors.password.message}</small>}
          {msg && <p className="rounded bg-amber-500/10 p-2 text-sm text-amber-300">{msg}</p>}
          <button className="btn bg-brand" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Sign up'}</button>
        </form>
        {process.env.NEXT_PUBLIC_ENABLE_OAUTH === 'true' && (
          <div className="mt-3 flex gap-2"><button className="btn flex-1" onClick={() => oauth('google')}>Google</button><button className="btn flex-1" onClick={() => oauth('github')}>GitHub</button></div>
        )}
        <button className="mt-3 text-sm text-white/60 underline" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>
          {mode === 'in' ? 'No account? Sign up' : 'Have an account? Sign in'}
        </button>
      </div>
    </div>
  );
}
