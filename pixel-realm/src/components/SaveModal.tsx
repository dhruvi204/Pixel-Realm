'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/lib/supabase';
import { getUserOrPrompt } from '@/lib/auth';
import { Ev, encode, svgUri } from '@/lib/pixels';

const schema = z.object({ title: z.string().trim().min(1, 'Give your artwork a title').max(60, 'Max 60 characters') });

export default function SaveModal({ snap, onClose }: { snap: { p: Uint8Array; e: Ev[] }; onClose: () => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<{ title: string }>({ resolver: zodResolver(schema) });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [id, setId] = useState<string | null>(null);
  const empty = !snap.p.some(Boolean);

  const submit = handleSubmit(async ({ title }) => {
    setBusy(true); setErr('');
    const u = await getUserOrPrompt(); if (!u) { setBusy(false); return onClose(); }
    const { data, error } = await supabase.from('artworks').insert({ owner: u.id, title, pixels: encode(snap.p), events: snap.e }).select('id').single();
    setBusy(false);
    if (error) return setErr(error.message);
    setId(data.id);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Save artwork" className="w-full max-w-sm rounded-xl bg-[#171726] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {id ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-3xl">🎉</p><h2 className="text-xl font-bold">Saved to gallery!</h2>
            <div className="flex gap-2"><Link href={`/art/${id}`} className="btn bg-brand">Open artwork</Link><Link href="/gallery" className="btn">Gallery</Link><button className="btn" onClick={onClose}>Keep drawing</button></div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">Save to gallery</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={svgUri(snap.p)} alt="Preview" className="mx-auto h-40 w-40 rounded border border-white/10" style={{ imageRendering: 'pixelated' }} />
            {empty ? <p className="rounded bg-amber-500/10 p-2 text-sm text-amber-300">The canvas is empty — draw something first.</p> : (
              <>
                <input autoFocus className="input" placeholder="Title" maxLength={60} {...register('title')} />
                {errors.title && <small className="text-red-400">{errors.title.message}</small>}
              </>
            )}
            {err && <p className="rounded bg-red-500/10 p-2 text-sm text-red-300">{err}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button className="btn bg-brand" disabled={busy || empty}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
