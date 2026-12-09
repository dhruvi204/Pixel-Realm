'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [qc] = useState(() => new QueryClient());
  const { lang, set } = useLang();
  useEffect(() => { const l = localStorage.getItem('pr_lang'); if (l === 'ar' || l === 'en') set(l); }, [set]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; }, [lang]);
  useEffect(() => { if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {}); }, []);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}
