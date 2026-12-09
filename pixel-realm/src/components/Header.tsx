'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default function Header() {
  const { user, setOpen } = useAuth();
  return (
    <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
      <Link href="/" className="text-lg font-bold">🎨 Pixel Realm</Link>
      <nav className="flex items-center gap-2 text-sm">
        <Link href="/gallery" className="btn">Gallery</Link>
        {user && !user.is_anonymous ? (
          <>
            <span className="hidden max-w-[160px] truncate text-white/60 sm:inline">{user.email}</span>
            <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
          </>
        ) : (
          <button className="btn bg-brand" onClick={() => setOpen(true)}>Sign in</button>
        )}
      </nav>
    </header>
  );
}
