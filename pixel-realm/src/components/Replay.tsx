'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Ev, PALETTE, SIZE, decode, exportPng } from '@/lib/pixels';
import { useT } from '@/lib/i18n';

export default function Replay({ pixels, events, title }: { pixels: string; events: Ev[]; title: string }) {
  const t = useT(); const cv = useRef<HTMLCanvasElement>(null);
  const final = useMemo(() => decode(pixels), [pixels]);
  const [n, setN] = useState(events.length); const [play, setPlay] = useState(false);

  useEffect(() => {
    const ctx = cv.current!.getContext('2d')!; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE, SIZE);
    if (!events.length) { final.forEach((v, i) => { if (v) { ctx.fillStyle = PALETTE[v]; ctx.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1); } }); return; }
    for (let i = 0; i < n; i++) { const [x, y, c] = events[i]; ctx.fillStyle = PALETTE[c]; ctx.fillRect(x, y, 1, 1); }
  }, [n, events, final]);

  useEffect(() => {
    if (!play) return;
    const step = Math.max(1, Math.ceil(events.length / 200));
    const id = setInterval(() => setN((v) => { if (v >= events.length) { setPlay(false); return v; } return Math.min(events.length, v + step); }), 40);
    return () => clearInterval(id);
  }, [play, events.length]);

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas ref={cv} width={SIZE} height={SIZE} className="w-full max-w-lg rounded-lg bg-white" style={{ imageRendering: 'pixelated' }} aria-label={title} />
      {events.length > 0 && (
        <div className="flex w-full max-w-lg items-center gap-2">
          <button className="btn" onClick={() => { if (n >= events.length) setN(0); setPlay((p) => !p); }}>{play ? '⏸' : '▶'} {t('replay')}</button>
          <input type="range" min={0} max={events.length} value={n} onChange={(e) => { setPlay(false); setN(Number(e.target.value)); }} className="flex-1" aria-label="Scrubber" />
        </div>
      )}
      <button className="btn" onClick={() => exportPng(final, title.replace(/\W+/g, '-'))}>{useT()('export')}</button>
    </div>
  );
}
