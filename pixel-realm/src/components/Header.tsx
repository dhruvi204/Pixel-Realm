'use client';
import Link from 'next/link';
import { useLang, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export default function Header() {
  const t = useT(); const { lang, set } = useLang();
  const oauth = (provider: 'google' | 'github') => supabase.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin } });
  return (
    <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
      <Link href="/" className="text-lg font-bold">🎨 {t('title')}</Link>
      <nav className="flex items-center gap-2 text-sm">
        <Link href="/gallery" className="rounded px-2 py-1 hover:bg-white/10">{t('gallery')}</Link>
        <button onClick={() => oauth('google')} className="rounded px-2 py-1 hover:bg-white/10">Google</button>
        <button onClick={() => oauth('github')} className="rounded px-2 py-1 hover:bg-white/10">GitHub</button>
        <button aria-label="Language" onClick={() => set(lang === 'en' ? 'ar' : 'en')} className="rounded bg-white/10 px-2 py-1">{lang === 'en' ? 'عربي' : 'EN'}</button>
      </nav>
    </header>
  );
}
