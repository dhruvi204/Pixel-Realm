import { ImageResponse } from 'next/og';
import { supabase } from '@/lib/supabase';
import { decode, svgUri } from '@/lib/pixels';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export default async function Image({ params }: { params: { id: string } }) {
  const { data } = await supabase.from('artworks').select('title,pixels').eq('id', params.id).maybeSingle();
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#0b0b14', color: '#fff', alignItems: 'center', justifyContent: 'center', gap: 48 }}>
        {data && /* eslint-disable-next-line @next/next/no-img-element */ <img src={svgUri(decode(data.pixels))} width={480} height={480} alt="" />}
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 64, fontWeight: 800 }}><span>{data?.title ?? 'Pixel Realm'}</span><span style={{ fontSize: 28, color: '#a78bfa' }}>🎨 Pixel Realm</span></div>
      </div>
    ),
    size
  );
}
