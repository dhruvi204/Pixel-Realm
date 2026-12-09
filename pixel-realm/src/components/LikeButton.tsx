'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getUserOrPrompt } from '@/lib/auth';
export default function LikeButton({ id, likes }: { id: string; likes: number }) {
  const [n, setN] = useState(likes); const [busy, setBusy] = useState(false);
  return (
    <button className="btn !px-2 !py-1" disabled={busy} aria-label="Like" onClick={async () => {
      setBusy(true);
      try {
        if (!(await getUserOrPrompt())) return;
        const old = n; setN(old + 1); // optimistic
        const { data, error } = await supabase.rpc('toggle_like', { aid: id });
        if (error) setN(old); else setN(data as number);
      } finally { setBusy(false); }
    }}>{busy ? '…' : '❤️'} {n}</button>
  );
}
