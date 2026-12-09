import { create } from 'zustand';
import { SIZE, Ev } from '@/lib/pixels';

export type Chat = { id: number; name: string; text: string; kind?: 'sys' | 'ok' };
export type Game = { n: number; drawer: string; endsAt: number; wordLen: number; solved: string[] };
let cid = 0;

interface S {
  pixels: Uint8Array; events: Ev[]; rev: number;
  cursors: Record<string, { x: number; y: number }>; // mutated in place (no React re-render)
  players: Record<string, string>; chat: Chat[]; scores: Record<string, number>; game: Game | null;
  setPixels: (l: Ev[]) => void; clear: () => void; load: (p: Uint8Array) => void; bump: () => void;
  setPlayers: (p: Record<string, string>) => void; setCursor: (id: string, x: number, y: number) => void;
  addChat: (name: string, text: string, kind?: Chat['kind']) => void;
  setGame: (g: Game | null) => void; addScore: (id: string, pts: number) => void; reset: () => void;
}
export const useRoom = create<S>((set, get) => ({
  pixels: new Uint8Array(SIZE * SIZE), events: [], rev: 0, cursors: {}, players: {}, chat: [], scores: {}, game: null,
  setPixels: (l) => {
    const s = get();
    for (const [x, y, c] of l) { if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue; s.pixels[y * SIZE + x] = c; if (s.events.length < 60000) s.events.push([x, y, c]); }
    set({ rev: s.rev + 1 });
  },
  clear: () => { get().pixels.fill(0); set({ events: [], rev: get().rev + 1 }); },
  load: (p) => set({ pixels: p, rev: get().rev + 1 }),
  bump: () => set({ rev: get().rev + 1 }),
  setPlayers: (players) => { const cur = get().cursors; for (const id in cur) if (!(id in players)) delete cur[id]; set({ players, rev: get().rev + 1 }); },
  setCursor: (id, x, y) => { get().cursors[id] = { x, y }; set({ rev: get().rev + 1 }); },
  addChat: (name, text, kind) => set((s) => ({ chat: [...s.chat.slice(-99), { id: ++cid, name, text, kind }] })),
  setGame: (game) => set({ game }),
  addScore: (id, pts) => set((s) => ({ scores: { ...s.scores, [id]: (s.scores[id] ?? 0) + pts } })),
  reset: () => { get().pixels.fill(0); set({ events: [], cursors: {}, players: {}, chat: [], scores: {}, game: null, rev: get().rev + 1 }); },
}));
