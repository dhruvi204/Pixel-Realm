import { create } from 'zustand';
import { SIZE, Ev } from '@/lib/pixels';

export type Player = { name: string; x: number; y: number };
export type Chat = { id: number; name: string; text: string; kind?: 'sys' | 'ok' };
export type Game = { n: number; drawer: string; endsAt: number; wordLen: number; solved: string[] };
let cid = 0;

interface S {
  pixels: Uint8Array; events: Ev[]; rev: number;
  players: Record<string, Player>; chat: Chat[]; scores: Record<string, number>; game: Game | null;
  setPixel: (x: number, y: number, c: number) => void;
  clear: () => void; load: (p: Uint8Array) => void;
  setPlayers: (p: Record<string, string>) => void;
  setCursor: (id: string, name: string, x: number, y: number) => void;
  addChat: (name: string, text: string, kind?: Chat['kind']) => void;
  setGame: (g: Game | null) => void;
  addScore: (id: string, pts: number) => void;
}
export const useRoom = create<S>((set, get) => ({
  pixels: new Uint8Array(SIZE * SIZE), events: [], rev: 0, players: {}, chat: [], scores: {}, game: null,
  setPixel: (x, y, c) => {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    const s = get(); s.pixels[y * SIZE + x] = c;
    if (s.events.length < 60000) s.events.push([x, y, c]);
    set({ rev: s.rev + 1 });
  },
  clear: () => { get().pixels.fill(0); set({ events: [], rev: get().rev + 1 }); },
  load: (p) => set({ pixels: p, rev: get().rev + 1 }),
  setPlayers: (names) => set((s) => {
    const players: Record<string, Player> = {};
    for (const id in names) players[id] = { name: names[id], x: s.players[id]?.x ?? -1, y: s.players[id]?.y ?? -1 };
    return { players, rev: s.rev + 1 };
  }),
  setCursor: (id, name, x, y) => set((s) => ({ players: { ...s.players, [id]: { name, x, y } }, rev: s.rev + 1 })),
  addChat: (name, text, kind) => set((s) => ({ chat: [...s.chat.slice(-99), { id: ++cid, name, text, kind }] })),
  setGame: (game) => set({ game }),
  addScore: (id, pts) => set((s) => ({ scores: { ...s.scores, [id]: (s.scores[id] ?? 0) + pts } })),
}));
