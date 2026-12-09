'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getUserOrPrompt } from '@/lib/auth';
export default function ReportButton({ id }: { id: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  return <button className="btn" disabled={state !== 'idle'} onClick={async () => {
    const reason = window.prompt('Why are you reporting this artwork?')?.trim().slice(0, 200); if (!reason) return;
    setState('busy'); const u = await getUserOrPrompt(); if (!u) return setState('idle');
    await supabase.from('reports').insert({ artwork_id: id, reporter: u.id, reason }); setState('done');
  }}>{state === 'done' ? '✓ Reported' : state === 'busy' ? '…' : '🚩 Report'}</button>;
}
