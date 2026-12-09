'use client';
import { useEffect, useRef } from 'react';
import { useRoom } from '@/store/room';
import { PALETTE, SIZE, line } from '@/lib/pixels';

type Props = { color: number; canDraw: boolean; onPaint: (x: number, y: number, c: number) => void; onStrokeEnd: () => void; onCursor: (x: number, y: number) => void };

export default function Board({ color, canDraw, onPaint, onStrokeEnd, onCursor }: Props) {
  const cv = useRef<HTMLCanvasElement>(null);
  const view = useRef({ ox: 0, oy: 0, s: 8 });
  const mode = useRef<null | 'draw' | 'pan'>(null);
  const last = useRef({ x: 0, y: 0 });
  const space = useRef(false);
  const kb = useRef({ x: 32, y: 32 });
  const props = useRef(color); props.current = color;
  const cb = useRef({ canDraw, onPaint, onStrokeEnd, onCursor }); cb.current = { canDraw, onPaint, onStrokeEnd, onCursor };

  useEffect(() => {
    const c = cv.current!; const ctx = c.getContext('2d')!;
    let raf = 0, seen = -1, fit = false;
    const resize = () => {
      const r = c.getBoundingClientRect(), d = devicePixelRatio || 1;
      c.width = r.width * d; c.height = r.height * d;
      if (!fit) { const s = Math.floor(Math.min(r.width, r.height) / SIZE); view.current = { s: Math.max(s, 2), ox: (r.width - s * SIZE) / 2, oy: (r.height - s * SIZE) / 2 }; fit = true; }
      seen = -1;
    };
    const ro = new ResizeObserver(resize); ro.observe(c); resize();
    const loop = () => {
      const st = useRoom.getState();
      if (st.rev !== seen) {
        seen = st.rev;
        const d = devicePixelRatio || 1, { ox, oy, s } = view.current;
        ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#14141f'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#fff'; ctx.fillRect(ox, oy, SIZE * s, SIZE * s);
        for (let i = 0; i < st.pixels.length; i++) { const v = st.pixels[i]; if (v) { ctx.fillStyle = PALETTE[v]; ctx.fillRect(ox + (i % SIZE) * s, oy + Math.floor(i / SIZE) * s, s, s); } }
        if (s >= 10) { ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.beginPath(); for (let i = 0; i <= SIZE; i++) { ctx.moveTo(ox + i * s, oy); ctx.lineTo(ox + i * s, oy + SIZE * s); ctx.moveTo(ox, oy + i * s); ctx.lineTo(ox + SIZE * s, oy + i * s); } ctx.stroke(); }
        ctx.font = '11px sans-serif';
        for (const id in st.cursors) { const p = st.cursors[id]; ctx.strokeStyle = '#7c5cff'; ctx.lineWidth = 2; ctx.strokeRect(ox + p.x * s, oy + p.y * s, s, s); ctx.fillStyle = '#a78bfa'; ctx.fillText(st.players[id] ?? '', ox + p.x * s + s + 2, oy + p.y * s); }
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.strokeRect(ox + kb.current.x * s, oy + kb.current.y * s, s, s);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const cell = (e: React.PointerEvent | React.WheelEvent) => {
    const r = cv.current!.getBoundingClientRect(), { ox, oy, s } = view.current;
    return { x: Math.floor((e.clientX - r.left - ox) / s), y: Math.floor((e.clientY - r.top - oy) / s) };
  };
  const paintAt = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) cb.current.onPaint(x, y, props.current); };
  const bump = () => useRoom.getState().bump();

  return (
    <canvas
      ref={cv} tabIndex={0} role="img" aria-label="Pixel canvas. Use arrow keys to move and Enter to paint."
      className={`h-full w-full touch-none ${canDraw ? 'cursor-crosshair' : 'cursor-not-allowed'} rounded-lg outline-none focus:ring-2 focus:ring-brand`}
      style={{ imageRendering: 'pixelated' }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        cv.current!.setPointerCapture(e.pointerId); cv.current!.focus();
        const p = cell(e); last.current = p;
        if (e.button === 1 || e.button === 2 || space.current) mode.current = 'pan';
        else if (cb.current.canDraw) { mode.current = 'draw'; paintAt(p.x, p.y); }
      }}
      onPointerMove={(e) => {
        const p = cell(e);
        if (p.x >= 0 && p.y >= 0 && p.x < SIZE && p.y < SIZE) cb.current.onCursor(p.x, p.y);
        if (mode.current === 'pan') { view.current.ox += e.movementX; view.current.oy += e.movementY; bump(); }
        else if (mode.current === 'draw') { line(last.current.x, last.current.y, p.x, p.y, paintAt); last.current = p; }
      }}
      onPointerUp={() => { if (mode.current === 'draw') cb.current.onStrokeEnd(); mode.current = null; }}
      onWheel={(e) => {
        const v = view.current, r = cv.current!.getBoundingClientRect();
        const mx = e.clientX - r.left, my = e.clientY - r.top, ns = Math.min(40, Math.max(2, v.s * (e.deltaY < 0 ? 1.15 : 0.87)));
        v.ox = mx - ((mx - v.ox) / v.s) * ns; v.oy = my - ((my - v.oy) / v.s) * ns; v.s = ns; bump();
      }}
      onKeyUp={(e) => { if (e.code === 'Space') space.current = false; }}
      onKeyDown={(e) => {
        const k = kb.current;
        if (e.code === 'Space') { space.current = true; e.preventDefault(); return; }
        const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (d[e.key]) { e.preventDefault(); k.x = Math.min(SIZE - 1, Math.max(0, k.x + d[e.key][0])); k.y = Math.min(SIZE - 1, Math.max(0, k.y + d[e.key][1])); cb.current.onCursor(k.x, k.y); bump(); }
        if (e.key === 'Enter' && cb.current.canDraw) { paintAt(k.x, k.y); cb.current.onStrokeEnd(); }
      }}
    />
  );
}
