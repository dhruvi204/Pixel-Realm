'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { decode, svgUri } from '@/lib/pixels';
import { useT } from '@/lib/i18n';
import LikeButton from '@/components/LikeButton';

const PAGE = 12;
export default function Gallery() {
  const t = useT(); const [q, setQ] = useState(''); const [dq, setDq] = useState(''); const [sort, setSort] = useState<'created_at' | 'likes'>('created_at');
  useEffect(() => { const id = setTimeout(() => setDq(q), 300); return () => clearTimeout(id); }, [q]); // debounce
  const { data, fetchNextPage, hasNextPage, isFetching } = useInfiniteQuery({
    queryKey: ['art', dq, sort], initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      let r = supabase.from('artworks').select('id,title,pixels,likes').order(sort, { ascending: false }).range(pageParam, pageParam + PAGE - 1);
      if (dq) r = r.ilike('title', `%${dq.replace(/[%_]/g, '')}%`);
      const { data, error } = await r; if (error) throw error; return data;
    },
    getNextPageParam: (last, all) => (last.length === PAGE ? all.length * PAGE : undefined),
  });
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting && hasNextPage && !isFetching) fetchNextPage(); }); io.observe(el); return () => io.disconnect();
  }, [hasNextPage, isFetching, fetchNextPage]);
  const items = data?.pages.flat() ?? [];
  return (
    <main className="mx-auto max-w-5xl p-4">
      <div className="mb-4 flex gap-2">
        <input className="input flex-1" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn" onClick={() => setSort(sort === 'likes' ? 'created_at' : 'likes')}>{sort === 'likes' ? t('top') : t('newest')}</button>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((a) => (
          <div key={a.id} className="rounded-lg bg-white/5 p-2">
            <Link href={`/art/${a.id}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={svgUri(decode(a.pixels))} alt={a.title} loading="lazy" className="w-full rounded" style={{ imageRendering: 'pixelated' }} /></Link>
            <div className="mt-2 flex items-center justify-between text-sm"><span className="truncate">{a.title}</span><LikeButton id={a.id} likes={a.likes} /></div>
          </div>
        ))}
      </div>
      <div ref={sentinel} className="h-10 text-center text-white/40">{isFetching ? '…' : !items.length ? 'No artworks yet' : ''}</div>
    </main>
  );
}
