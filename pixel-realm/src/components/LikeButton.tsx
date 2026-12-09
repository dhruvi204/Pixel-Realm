'use client';
import { useState } from 'react';
import { ensureUser, supabase } from '@/lib/supabase';
export default function LikeButton({ id, likes }: { id: string; likes: number }) {
  const [n, setN] = useState(likes); const [busy, setBusy] = useState(false);
  return (
    <button className="btn" disabled={busy} aria-label="Like" onClick={async () => {
      setBusy(true); const old = n; setN(old + 1); // optimistic
      try { await ensureUser(); const { data, error } = await supabase.rpc('toggle_like', { aid: id }); if (error) throw error; setN(data as number); } catch { setN(old); }
      setBusy(false);
    }}>❤️ {n}</button>
  );
}
