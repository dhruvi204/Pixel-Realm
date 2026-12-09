'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useT } from '@/lib/i18n';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(20, 'Max 20 characters'),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]*$/, 'Letters and numbers only').max(8),
});
type F = z.infer<typeof schema>;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join('');

export default function Home() {
  const t = useT(); const router = useRouter(); const [busy, setBusy] = useState(false);
  const { register, handleSubmit, getValues, trigger, setError, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: { name: '', code: '' } });
  const saveName = () => localStorage.setItem('pr_name', getValues('name').trim());
  const create = async () => { if (!(await trigger('name'))) return; setBusy(true); saveName(); router.push(`/room/${newCode()}`); };
  const join = handleSubmit((v) => {
    if (v.code.length < 4) return setError('code', { message: 'Enter the room code (4–8 characters)' });
    setBusy(true); saveName(); router.push(`/room/${v.code}?j=1`);
  });
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-4 py-14 text-center">
      <h1 className="text-4xl font-extrabold">{t('title')}</h1>
      <p className="text-white/60">{t('tagline')}</p>
      <div className="flex flex-col gap-2 text-start">
        <input className="input" placeholder={t('name')} {...register('name')} />
        {errors.name && <small className="text-red-400">{errors.name.message}</small>}
      </div>
      <button type="button" className="btn bg-brand py-3 text-lg" disabled={busy} onClick={create}>{busy ? 'Opening…' : 'Create a new room'}</button>
      <div className="flex items-center gap-3 text-sm text-white/40"><hr className="flex-1 border-white/10" />or join a friend<hr className="flex-1 border-white/10" /></div>
      <form onSubmit={join} className="flex flex-col gap-2 text-start">
        <div className="flex gap-2">
          <input className="input flex-1 uppercase tracking-widest" placeholder="ROOM CODE" maxLength={8} {...register('code')} />
          <button type="submit" className="btn" disabled={busy}>{t('join')}</button>
        </div>
        {errors.code && <small className="text-red-400">{errors.code.message}</small>}
      </form>
    </main>
  );
}
