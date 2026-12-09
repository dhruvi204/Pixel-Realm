'use client';
import { useState } from 'react';
import { ensureUser, supabase } from '@/lib/supabase';
import { useT } from '@/lib/i18n';
export default function ReportButton({ id }: { id: string }) {
  const t = useT(); const [done, setDone] = useState(false);
  return <button className="btn" disabled={done} onClick={async () => {
    const reason = prompt('Reason?')?.slice(0, 200); if (!reason) return;
    const u = await ensureUser(); await supabase.from('reports').insert({ artwork_id: id, reporter: u.id, reason }); setDone(true);
  }}>🚩 {t('report')}</button>;
}
