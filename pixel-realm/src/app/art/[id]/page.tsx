import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabase } from '@/lib/supabase';
import Replay from '@/components/Replay';
import LikeButton from '@/components/LikeButton';
import ReportButton from '@/components/ReportButton';

export const revalidate = 60; // ISR
const get = async (id: string) => (await supabase.from('artworks').select('*').eq('id', id).maybeSingle()).data;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const a = await get(params.id);
  return a ? { title: `${a.title} · Pixel Realm`, description: `Pixel art "${a.title}" with ${a.likes} likes` } : {};
}
export default async function Art({ params }: { params: { id: string } }) {
  const a = await get(params.id); if (!a) notFound();
  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="mb-3 text-2xl font-bold">{a.title}</h1>
      <Replay pixels={a.pixels} events={a.events ?? []} title={a.title} />
      <div className="mt-4 flex justify-center gap-2"><LikeButton id={a.id} likes={a.likes} /><ReportButton id={a.id} /></div>
    </main>
  );
}
