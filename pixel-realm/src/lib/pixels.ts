export const SIZE = 64;
export const PALETTE = ['#ffffff','#000000','#ef4444','#f97316','#eab308','#22c55e','#14b8a6','#3b82f6','#6366f1','#a855f7','#ec4899','#78350f','#9ca3af','#374151','#fde68a','#86efac'];
export type Ev = [number, number, number]; // x, y, colorIndex

export const encode = (p: Uint8Array) => Array.from(p, (v) => v.toString(16)).join('');
export const decode = (s: string) => {
  const p = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < p.length && i < s.length; i++) p[i] = parseInt(s[i], 16) || 0;
  return p;
};

export function toSvg(p: Uint8Array): string {
  let r = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" shape-rendering="crispEdges"><rect width="${SIZE}" height="${SIZE}" fill="#fff"/>`;
  for (let y = 0; y < SIZE; y++) {
    let x = 0;
    while (x < SIZE) {
      const c = p[y * SIZE + x]; let w = 1;
      while (x + w < SIZE && p[y * SIZE + x + w] === c) w++;
      if (c) r += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${PALETTE[c]}"/>`;
      x += w;
    }
  }
  return r + '</svg>';
}
export const svgUri = (p: Uint8Array) => 'data:image/svg+xml;base64,' + btoa(toSvg(p));

export function drawTo(ctx: CanvasRenderingContext2D, p: Uint8Array, scale = 1) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE * scale, SIZE * scale);
  for (let i = 0; i < p.length; i++) if (p[i]) { ctx.fillStyle = PALETTE[p[i]]; ctx.fillRect((i % SIZE) * scale, Math.floor(i / SIZE) * scale, scale, scale); }
}
export function exportPng(p: Uint8Array, name = 'pixel-art', scale = 10) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE * scale;
  drawTo(c.getContext('2d')!, p, scale);
  c.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
}
export function line(x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => void) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) { f(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
}
