'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { AnimatePresence, motion } from 'framer-motion';
import Board from './Board';
import SaveModal from './SaveModal';
import Spinner from './Spinner';
import { isConfigured, supabase } from '@/lib/supabase';
import { getUserOrPrompt } from '@/lib/auth';
import { PALETTE, SIZE, Ev, encode, decode, exportPng } from '@/lib/pixels';
import { History, Stroke } from '@/lib/history';
import { WORDS } from '@/lib/words';
import { useRoom, Game } from '@/store/room';

const TURN_MS = 60000;
type Status = 'connecting' | 'ready' | 'error';

export default function Room({ code, join = false }: { code: string; join?: boolean }) {
  const players = useRoom((s) => s.players); const chat = useRoom((s) => s.chat);
  const scores = useRoom((s) => s.scores); const game = useRoom((s) => s.game);
  const [status, setStatus] = useState<Status>(isConfigured ? 'connecting' : 'error');
  const [err, setErr] = useState(isConfigured ? '' : 'Supabase env vars are missing. Fill in .env.local and restart `npm run dev`.');
  const [me, setMe] = useState<{ id: string; name: string } | null>(null);
  const [color, setColor] = useState(1);
  const [text, setText] = useState('');
  const [myWord, setMyWord] = useState('');
  const [typing, setTyping] = useState<string[]>([]);
  const [reacts, setReacts] = useState<{ id: number; e: string; x: number }[]>([]);
  const [now, setNow] = useState(Date.now());
  const [can, setCan] = useState({ u: false, r: false });
  const [snap, setSnap] = useState<{ p: Uint8Array; e: Ev[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [gone, setGone] = useState(false);

  const ch = useRef<RealtimeChannel | null>(null);
  const meRef = useRef<{ id: string; name: string } | null>(null);
  const queue = useRef<Ev[]>([]);
  const stroke = useRef<Stroke>([]); const hist = useRef(new History());
  const word = useRef(''); const lastCur = useRef(0); const lastTyp = useRef(0); const rid = useRef(0);
  const chatEnd = useRef<HTMLDivElement>(null);
  const actions = useRef({ undo: () => {}, redo: () => {} });

  const send = (event: string, payload: object) => { ch.current?.send({ type: 'broadcast', event, payload }); };
  const isHost = () => Object.keys(ch.current?.presenceState() ?? {}).sort()[0] === meRef.current?.id;
  const syncCan = () => setCan({ u: hist.current.undoS.length > 0, r: hist.current.redoS.length > 0 });
  const allowed = () => { const g = useRoom.getState().game; return !g || g.drawer === meRef.current?.id; };

  function addReact(e: string) { const id = ++rid.current; setReacts((r) => [...r, { id, e, x: Math.random() * 80 }]); setTimeout(() => setReacts((r) => r.filter((v) => v.id !== id)), 1800); }

  function applyGame(m: any) {
    const s = useRoom.getState(); const myId = meRef.current?.id; if (!myId) return;
    if (m.t === 'turn') {
      s.clear(); hist.current.clear(); syncCan(); word.current = ''; setMyWord('');
      s.setGame({ n: m.n, drawer: m.drawer, endsAt: m.endsAt, wordLen: 0, solved: [] });
      s.addChat('', `${s.players[m.drawer] ?? '?'} is drawing`, 'sys');
      if (m.drawer === myId) {
        const w = WORDS[Math.floor(Math.random() * WORDS.length)]; word.current = w; setMyWord(w);
        useRoom.getState().setGame({ ...useRoom.getState().game!, wordLen: w.length }); send('game', { t: 'len', len: w.length });
      }
    } else if (m.t === 'len' && s.game) s.setGame({ ...s.game, wordLen: m.len });
    else if (m.t === 'correct' && s.game && !s.game.solved.includes(m.id)) {
      s.addScore(m.id, m.pts); s.addScore(s.game.drawer, 20);
      s.setGame({ ...s.game, solved: [...s.game.solved, m.id] }); s.addChat('', `${m.name} guessed it! +${m.pts}`, 'ok');
    } else if (m.t === 'end') {
      const top = Object.entries(useRoom.getState().scores).sort((a, b) => b[1] - a[1])[0];
      s.setGame(null); s.addChat('', top ? `🏆 ${s.players[top[0]] ?? '?'} wins with ${top[1]} points!` : 'Game over', 'sys');
    }
  }
  function nextTurn(g: Game | null) {
    const ids = Object.keys(useRoom.getState().players).sort(); const n = g ? g.n + 1 : 0;
    const msg = n >= ids.length * 2 ? { t: 'end' } : { t: 'turn', n, drawer: ids[n % ids.length], endsAt: Date.now() + TURN_MS };
    send('game', msg); applyGame(msg);
  }

  useEffect(() => {
    if (!isConfigured) return;
    let pid = sessionStorage.getItem('pr_pid'); if (!pid) { pid = crypto.randomUUID().slice(0, 8); sessionStorage.setItem('pr_pid', pid); }
    const name = (localStorage.getItem('pr_name') || `Guest-${pid.slice(0, 3)}`).slice(0, 20);
    const m = { id: pid, name }; meRef.current = m; setMe(m);
    useRoom.getState().reset();

    let t0 = Infinity;
    const c = supabase.channel(`room:${code}`, { config: { presence: { key: pid }, broadcast: { self: false } } });
    ch.current = c;
    c.on('broadcast', { event: 'px' }, ({ payload }) => useRoom.getState().setPixels(payload.l))
      .on('broadcast', { event: 'cur' }, ({ payload }) => useRoom.getState().setCursor(payload.id, payload.x, payload.y))
      .on('broadcast', { event: 'chat' }, ({ payload }) => { if (payload.id === pid) return; /* already shown locally */ useRoom.getState().addChat(payload.name, String(payload.text).slice(0, 200)); })
      .on('broadcast', { event: 'typing' }, ({ payload }) => { setTyping((a) => [...new Set([...a, payload.name])]); setTimeout(() => setTyping((a) => a.filter((n) => n !== payload.name)), 2000); })
      .on('broadcast', { event: 'react' }, ({ payload }) => addReact(String(payload.e).slice(0, 4)))
      .on('broadcast', { event: 'game' }, ({ payload }) => applyGame(payload))
      .on('broadcast', { event: 'sync' }, ({ payload }) => {
        const st = useRoom.getState(); st.load(decode(payload.pixels)); if (payload.game) st.setGame(payload.game); if (payload.scores) useRoom.setState({ scores: payload.scores });
      })
      .on('broadcast', { event: 'guess' }, ({ payload }) => {
        const g = useRoom.getState().game;
        if (!g || g.drawer !== pid || !word.current) return;
        if (String(payload.text).trim().toLowerCase() === word.current && !g.solved.includes(payload.id)) {
          const msg = { t: 'correct', id: payload.id, name: payload.name, pts: Math.max(10, Math.ceil((g.endsAt - Date.now()) / 1000)) };
          send('game', msg); applyGame(msg);
        } else { send('chat', payload); useRoom.getState().addChat(payload.name, payload.text); }
      })
      .on('presence', { event: 'sync' }, () => {
        const st = c.presenceState() as Record<string, { name: string }[]>; const names: Record<string, string> = {};
        for (const k in st) names[k] = st[k][0]?.name ?? k; useRoom.getState().setPlayers(names);
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        if (key === pid) return;
        if (Date.now() - t0 > 1500) useRoom.getState().addChat('', `${(newPresences[0] as any)?.name ?? key} joined the room`, 'sys');
        if (isHost()) { const st = useRoom.getState(); send('sync', { pixels: encode(st.pixels), game: st.game, scores: st.scores }); }
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        if (key === pid) return;
        useRoom.getState().addChat('', `${(leftPresences[0] as any)?.name ?? key} left the room`, 'sys');
        setTimeout(() => { const g = useRoom.getState().game; if (g && g.drawer === key && isHost()) nextTurn(g); }, 400); // drawer left -> skip turn
      })
      .subscribe(async (st, e) => {
        if (st === 'SUBSCRIBED') {
          await c.track({ name }); t0 = Date.now(); setStatus('ready');
          if (join) setTimeout(() => {
            if (ch.current === c && Object.keys(c.presenceState()).filter((k) => k !== pid).length === 0) { setGone(true); setStatus('error'); setErr(`Room "${code}" doesn't exist or is empty. Check the code, or create a new room.`); }
          }, 1500);
        }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { setStatus('error'); setErr(e?.message ?? 'Could not connect to Supabase Realtime. Check your URL/key.'); }
      });

    const t1 = setInterval(() => { if (queue.current.length) { send('px', { l: queue.current }); queue.current = []; } }, 80);
    const t2 = setInterval(() => {
      setNow(Date.now());
      const st = useRoom.getState(), g = st.game, n = Object.keys(st.players).length;
      if (g && isHost()) {
        if (n < 2) { const msg = { t: 'end' }; send('game', msg); applyGame(msg); }
        else if (Date.now() > g.endsAt || g.solved.length >= n - 1) nextTurn(g);
      }
    }, 1000);
    return () => { clearInterval(t1); clearInterval(t2); supabase.removeChannel(c); ch.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'end' }); }, [chat.length]);

  const paint = (x: number, y: number, c: number) => {
    const st = useRoom.getState(), prev = st.pixels[y * SIZE + x]; if (prev === c) return;
    st.setPixels([[x, y, c]]); stroke.current.push([x, y, prev, c]); queue.current.push([x, y, c]);
  };
  const endStroke = () => { hist.current.push(stroke.current); stroke.current = []; syncCan(); };
  const doUndo = () => {
    if (!allowed()) return; const s = hist.current.undo(); if (!s) return;
    const l: Ev[] = [...s].reverse().map(([x, y, p]) => [x, y, p]); useRoom.getState().setPixels(l); queue.current.push(...l); syncCan();
  };
  const doRedo = () => {
    if (!allowed()) return; const s = hist.current.redo(); if (!s) return;
    const l: Ev[] = s.map(([x, y, , n]) => [x, y, n]); useRoom.getState().setPixels(l); queue.current.push(...l); syncCan();
  };
  actions.current = { undo: doUndo, redo: doRedo };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { e.preventDefault(); actions.current.undo(); }
      else if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); actions.current.redo(); }
      else if (!e.ctrlKey && !e.metaKey && k === 'e') setColor(0);
      else if (/^[1-9]$/.test(k)) setColor(Number(k));
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);

  const cursor = (x: number, y: number) => {
    if (Date.now() - lastCur.current < 80 || !meRef.current) return; lastCur.current = Date.now();
    send('cur', { id: meRef.current.id, x, y });
  };
  const submit = () => {
    const msg = text.trim().slice(0, 200); const m = meRef.current; if (!msg || !m || status !== 'ready') return; setText('');
    const g = useRoom.getState().game;
    if (g && g.drawer !== m.id && !g.solved.includes(m.id)) { send('guess', { id: m.id, name: m.name, text: msg }); useRoom.getState().addChat(m.name, msg); return; }
    useRoom.getState().addChat(m.name, msg); send('chat', { id: m.id, name: m.name, text: msg });
  };
  const openSave = async () => {
    setSaving(true); const u = await getUserOrPrompt(); setSaving(false); if (!u) return;
    const st = useRoom.getState(); setSnap({ p: new Uint8Array(st.pixels), e: [...st.events] });
  };

  const canDraw = status === 'ready' && (!game || game.drawer === me?.id);
  const count = Object.keys(players).length;
  const left = game ? Math.max(0, Math.ceil((game.endsAt - now) / 1000)) : 0;
  const board = Object.entries(players).map(([id, name]) => ({ id, name, score: scores[id] ?? 0 })).sort((a, b) => b.score - a.score);

  return (
    <div className="grid h-[calc(100vh-57px)] gap-3 p-3 md:grid-cols-[1fr_320px]">
      <section className="flex min-h-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/" className="btn">← Leave</Link>
          <button className="btn" title="Copy invite link" onClick={() => navigator.clipboard?.writeText(location.href)}>Room {code} 📋 copy invite</button>
          <button className="btn" onClick={doUndo} disabled={!can.u}>Undo</button>
          <button className="btn" onClick={doRedo} disabled={!can.r}>Redo</button>
          <button className="btn" onClick={() => exportPng(useRoom.getState().pixels, `room-${code}`)}>Export PNG</button>
          <button className="btn" onClick={openSave} disabled={saving}>{saving ? 'Checking…' : 'Save to gallery'}</button>
          {!game && <button className="btn bg-brand" disabled={status !== 'ready' || count < 2} title={count < 2 ? 'Need at least 2 players' : ''} onClick={() => nextTurn(null)}>Start game{count < 2 ? ' (need 2+)' : ''}</button>}
          {game && <span className="ms-auto font-mono">⏱ {left}s · {game.drawer === me?.id ? `Your word: ${myWord}` : '_ '.repeat(game.wordLen)}</span>}
        </div>
        <div className="flex gap-1" role="radiogroup" aria-label="Palette">
          {PALETTE.map((c, i) => <button key={i} role="radio" aria-checked={color === i} aria-label={`Color ${i + 1}`} onClick={() => setColor(i)} className={`h-7 w-7 rounded border-2 ${color === i ? 'scale-110 border-brand' : 'border-white/20'}`} style={{ background: c }} />)}
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg bg-[#14141f]">
          <Board color={color} canDraw={canDraw} onPaint={paint} onStrokeEnd={endStroke} onCursor={cursor} />
          {status !== 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 text-center">
              {status === 'connecting' ? <Spinner label="Connecting to room…" /> : <><p className="text-red-300">⚠ {err}</p>{gone ? <Link href="/" className="btn">← Back to home</Link> : <button className="btn" onClick={() => location.reload()}>Retry</button>}</>}
            </div>
          )}
          {game && game.drawer !== me?.id && <div className="pointer-events-none absolute left-2 top-2 rounded bg-black/60 px-2 py-1 text-xs">✏️ {players[game.drawer] ?? '?'} is drawing — guess in chat!</div>}
          <AnimatePresence>{reacts.map((r) => <motion.span key={r.id} initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -220, opacity: 0, scale: 1.6 }} exit={{ opacity: 0 }} transition={{ duration: 1.7 }} className="pointer-events-none absolute bottom-4 text-3xl" style={{ left: `${r.x + 5}%` }}>{r.e}</motion.span>)}</AnimatePresence>
        </div>
        <p className="text-xs text-white/50">Space/right-drag to pan · wheel to zoom · arrow keys + Enter to draw with keyboard · 1-9 colors · E erase</p>
      </section>
      <aside className="flex min-h-0 flex-col gap-2 rounded-lg bg-white/5 p-3">
        <h2 className="text-sm font-semibold">Players ({count})</h2>
        <ul className="max-h-32 overflow-auto text-sm">{board.map((p) => <li key={p.id} className="flex justify-between"><span>{game?.drawer === p.id ? '✏️ ' : ''}{p.name}{p.id === me?.id ? ' (you)' : ''}</span><b>{p.score}</b></li>)}</ul>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-auto rounded bg-black/30 p-2 text-sm" aria-live="polite">
          {chat.length === 0 && <p className="text-white/40">No messages yet.</p>}
          {chat.map((c) => <p key={c.id} className={c.kind === 'ok' ? 'text-green-400' : c.kind === 'sys' ? 'text-amber-300' : ''}>{c.name && <b>{c.name}: </b>}{c.text}</p>)}
          <div ref={chatEnd} />
        </div>
        <p className="h-4 text-xs text-white/50">{typing.length ? `${typing.join(', ')} typing…` : ''}</p>
        <div className="flex gap-1">{['😂', '🔥', '👏', '❤️', '🎉'].map((e) => <button key={e} disabled={status !== 'ready'} className="rounded bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => { addReact(e); send('react', { e }); }}>{e}</button>)}</div>
        <div className="flex gap-1">
          <input className="input min-w-0 flex-1" value={text} maxLength={200} disabled={status !== 'ready'} placeholder={game && game.drawer !== me?.id ? 'Guess the drawing…' : 'Say something…'}
            onChange={(e) => { setText(e.target.value); if (Date.now() - lastTyp.current > 1000 && me) { lastTyp.current = Date.now(); send('typing', { name: me.name }); } }}
            onKeyDown={(e) => e.key === 'Enter' && submit()} />
          <button className="btn bg-brand" disabled={status !== 'ready'} onClick={submit}>Send</button>
        </div>
      </aside>
      {snap && <SaveModal snap={snap} onClose={() => setSnap(null)} />}
    </div>
  );
}
