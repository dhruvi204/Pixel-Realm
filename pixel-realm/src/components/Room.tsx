'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { AnimatePresence, motion } from 'framer-motion';
import Board from './Board';
import { ensureUser, supabase } from '@/lib/supabase';
import { PALETTE, SIZE, encode, decode, exportPng } from '@/lib/pixels';
import { WORDS } from '@/lib/words';
import { useT } from '@/lib/i18n';
import { useRoom, Game } from '@/store/room';

type Stroke = [number, number, number, number][]; // x,y,prev,next
const TURN_MS = 60000;

export default function Room({ code }: { code: string }) {
  const t = useT();
  const { players, chat, scores, game } = useRoom();
  const [me, setMe] = useState<{ id: string; name: string } | null>(null);
  const [color, setColor] = useState(1);
  const [text, setText] = useState('');
  const [myWord, setMyWord] = useState('');
  const [typing, setTyping] = useState<string[]>([]);
  const [reacts, setReacts] = useState<{ id: number; e: string; x: number }[]>([]);
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState('');
  const ch = useRef<RealtimeChannel | null>(null);
  const meRef = useRef<{ id: string; name: string } | null>(null);
  const queue = useRef<[number, number, number][]>([]);
  const stroke = useRef<Stroke>([]); const undo = useRef<Stroke[]>([]); const redo = useRef<Stroke[]>([]);
  const word = useRef(''); const lastCur = useRef(0); const lastTyp = useRef(0); const rid = useRef(0);

  const send = useCallback((event: string, payload: object) => { ch.current?.send({ type: 'broadcast', event, payload }); }, []);
  const isHost = () => Object.keys(ch.current?.presenceState() ?? {}).sort()[0] === meRef.current?.id;
  const canDraw = !game || game.drawer === me?.id;

  const applyGame = useCallback((m: any) => {
    const s = useRoom.getState(); const myId = meRef.current!.id;
    if (m.t === 'turn') {
      s.clear(); undo.current = []; redo.current = []; word.current = ''; setMyWord('');
      s.setGame({ n: m.n, drawer: m.drawer, endsAt: m.endsAt, wordLen: 0, solved: [] });
      s.addChat('', `${s.players[m.drawer]?.name ?? '?'} ${t('drawing')}`, 'sys');
      if (m.drawer === myId) { const w = WORDS[Math.floor(Math.random() * WORDS.length)]; word.current = w; setMyWord(w); send('game', { t: 'len', len: w.length }); s.setGame({ ...useRoom.getState().game!, wordLen: w.length }); }
    } else if (m.t === 'len' && s.game) s.setGame({ ...s.game, wordLen: m.len });
    else if (m.t === 'correct' && s.game && !s.game.solved.includes(m.id)) {
      s.addScore(m.id, m.pts); s.addScore(s.game.drawer, 20);
      s.setGame({ ...s.game, solved: [...s.game.solved, m.id] }); s.addChat('', `${m.name} ✓ +${m.pts}`, 'ok');
    } else if (m.t === 'end') {
      const sc = useRoom.getState().scores, top = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
      s.setGame(null); s.addChat('', `🏆 ${top ? s.players[top[0]]?.name ?? '?' : '-'} (${top?.[1] ?? 0})`, 'sys');
    }
  }, [send, t]);

  useEffect(() => {
    let alive = true; const timers: ReturnType<typeof setInterval>[] = [];
    (async () => {
      const u = await ensureUser(); if (!alive) return;
      let pid = sessionStorage.getItem('pr_pid'); if (!pid) { pid = crypto.randomUUID().slice(0, 8); sessionStorage.setItem('pr_pid', pid); }
      const name = (localStorage.getItem('pr_name') || `Guest${pid.slice(0, 3)}`).slice(0, 20);
      const m = { id: pid, name }; meRef.current = m; setMe(m); void u;
      const s = useRoom.getState(); s.clear(); s.setGame(null);
      const c = supabase.channel(`room:${code}`, { config: { presence: { key: pid }, broadcast: { self: false } } });
      ch.current = c;
      c.on('broadcast', { event: 'px' }, ({ payload }) => { for (const [x, y, v] of payload.l) useRoom.getState().setPixel(x, y, v); })
        .on('broadcast', { event: 'cur' }, ({ payload }) => useRoom.getState().setCursor(payload.id, payload.name, payload.x, payload.y))
        .on('broadcast', { event: 'chat' }, ({ payload }) => { if (payload.id !== pid) useRoom.getState().addChat(payload.name, String(payload.text).slice(0, 200)); })
        .on('broadcast', { event: 'typing' }, ({ payload }) => { setTyping((a) => [...new Set([...a, payload.name])]); setTimeout(() => setTyping((a) => a.filter((n) => n !== payload.name)), 2000); })
        .on('broadcast', { event: 'react' }, ({ payload }) => addReact(payload.e))
        .on('broadcast', { event: 'game' }, ({ payload }) => applyGame(payload))
        .on('broadcast', { event: 'sync' }, ({ payload }) => { useRoom.getState().load(decode(payload.pixels)); if (payload.game) useRoom.getState().setGame(payload.game); if (payload.scores) useRoom.setState({ scores: payload.scores }); })
        .on('broadcast', { event: 'guess' }, ({ payload }) => {
          const g = useRoom.getState().game;
          if (!g || g.drawer !== pid || !word.current) return;
          if (payload.text.trim().toLowerCase() === word.current && !g.solved.includes(payload.id)) {
            const pts = Math.max(10, Math.ceil((g.endsAt - Date.now()) / 1000));
            const msg = { t: 'correct', id: payload.id, name: payload.name, pts }; send('game', msg); applyGame(msg);
          } else { send('chat', payload); useRoom.getState().addChat(payload.name, payload.text); }
        })
        .on('presence', { event: 'sync' }, () => {
          const st = c.presenceState() as Record<string, { name: string }[]>; const names: Record<string, string> = {};
          for (const k in st) names[k] = st[k][0]?.name ?? k; useRoom.getState().setPlayers(names);
        })
        .on('presence', { event: 'join' }, ({ key }) => {
          if (key !== pid && isHost()) { const st = useRoom.getState(); send('sync', { pixels: encode(st.pixels), game: st.game, scores: st.scores }); }
        })
        .subscribe(async (status) => { if (status === 'SUBSCRIBED') await c.track({ name }); });
      timers.push(setInterval(() => { if (queue.current.length) { send('px', { l: queue.current }); queue.current = []; } }, 60));
      timers.push(setInterval(() => {
        setNow(Date.now());
        const g = useRoom.getState().game;
        if (g && isHost() && (Date.now() > g.endsAt || g.solved.length >= Object.keys(useRoom.getState().players).length - 1)) nextTurn(g);
      }, 1000));
    })().catch((e) => setToast(String(e.message ?? e)));
    return () => { alive = false; timers.forEach(clearInterval); if (ch.current) supabase.removeChannel(ch.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  function nextTurn(g: Game | null) {
    const ids = Object.keys(useRoom.getState().players).sort(); const n = g ? g.n + 1 : 0;
    const msg = n >= ids.length * 2 ? { t: 'end' } : { t: 'turn', n, drawer: ids[n % ids.length], endsAt: Date.now() + TURN_MS };
    send('game', msg); applyGame(msg);
  }
  function addReact(e: string) { const id = ++rid.current; setReacts((r) => [...r, { id, e, x: Math.random() * 80 }]); setTimeout(() => setReacts((r) => r.filter((v) => v.id !== id)), 1800); }

  const paint = (x: number, y: number, c: number) => {
    const st = useRoom.getState(), prev = st.pixels[y * SIZE + x]; if (prev === c) return;
    st.setPixel(x, y, c); stroke.current.push([x, y, prev, c]); queue.current.push([x, y, c]);
  };
  const endStroke = () => { if (stroke.current.length) { undo.current.push(stroke.current); redo.current = []; stroke.current = []; } };
  const apply = (from: Stroke[], to: Stroke[], useNext: boolean) => {
    const s = from.pop(); if (!s) return;
    for (const [x, y, p, n] of useNext ? s : [...s].reverse()) { const v = useNext ? n : p; useRoom.getState().setPixel(x, y, v); queue.current.push([x, y, v]); }
    to.push(s);
  };
  const doUndo = () => apply(undo.current, redo.current, false);
  const doRedo = () => apply(redo.current, undo.current, true);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); doUndo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); doRedo(); }
      else if (e.key === 'e') setColor(0);
      else if (/^[1-9]$/.test(e.key)) setColor(Number(e.key));
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);

  const cursor = (x: number, y: number) => {
    if (Date.now() - lastCur.current < 50 || !meRef.current) return; lastCur.current = Date.now();
    send('cur', { id: meRef.current.id, name: meRef.current.name, x, y });
  };
  const submit = () => {
    const msg = text.trim().slice(0, 200); const m = meRef.current; if (!msg || !m) return; setText('');
    const g = useRoom.getState().game;
    if (g && g.drawer !== m.id && !g.solved.includes(m.id)) { send('guess', { id: m.id, name: m.name, text: msg }); useRoom.getState().addChat(m.name, msg); return; }
    useRoom.getState().addChat(m.name, msg); send('chat', { id: m.id, name: m.name, text: msg });
  };
  const save = async () => {
    const title = prompt('Title?')?.trim().slice(0, 60); if (!title) return;
    const u = await ensureUser(); const st = useRoom.getState();
    const { error } = await supabase.from('artworks').insert({ owner: u.id, title, pixels: encode(st.pixels), events: st.events });
    setToast(error ? error.message : t('saved')); setTimeout(() => setToast(''), 2500);
  };

  const left = game ? Math.max(0, Math.ceil((game.endsAt - now) / 1000)) : 0;
  const board = Object.entries(players).map(([id, p]) => ({ id, name: p.name, score: scores[id] ?? 0 })).sort((a, b) => b.score - a.score);

  return (
    <div className="grid h-[calc(100vh-57px)] gap-3 p-3 md:grid-cols-[1fr_320px]">
      <section className="flex min-h-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button className="btn" onClick={() => { navigator.clipboard?.writeText(location.href); }}>#{code} 📋</button>
          <button className="btn" onClick={doUndo}>{t('undo')}</button><button className="btn" onClick={doRedo}>{t('redo')}</button>
          <button className="btn" onClick={() => exportPng(useRoom.getState().pixels, `room-${code}`)}>{t('export')}</button>
          <button className="btn" onClick={save}>{t('save')}</button>
          {!game && <button className="btn bg-brand" onClick={() => nextTurn(null)}>{t('start')}</button>}
          {game && <span className="ms-auto font-mono">⏱ {left}s · {game.drawer === me?.id ? `${t('yourWord')}: ${myWord}` : '_ '.repeat(game.wordLen)}</span>}
          {toast && <span className="text-amber-300">{toast}</span>}
        </div>
        <div className="flex gap-1" role="radiogroup" aria-label="Palette">
          {PALETTE.map((c, i) => <button key={i} role="radio" aria-checked={color === i} aria-label={`Color ${i + 1}`} onClick={() => setColor(i)} className={`h-7 w-7 rounded border-2 ${color === i ? 'border-brand scale-110' : 'border-white/20'}`} style={{ background: c }} />)}
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg bg-[#14141f]">
          <Board color={color} canDraw={canDraw} onPaint={paint} onStrokeEnd={endStroke} onCursor={cursor} />
          <AnimatePresence>{reacts.map((r) => <motion.span key={r.id} initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -220, opacity: 0, scale: 1.6 }} exit={{ opacity: 0 }} transition={{ duration: 1.7 }} className="pointer-events-none absolute bottom-4 text-3xl" style={{ left: `${r.x + 5}%` }}>{r.e}</motion.span>)}</AnimatePresence>
        </div>
        <p className="text-xs text-white/50">{t('canvasHint')}</p>
      </section>
      <aside className="flex min-h-0 flex-col gap-2 rounded-lg bg-white/5 p-3">
        <h2 className="text-sm font-semibold">{t('players')}</h2>
        <ul className="max-h-32 overflow-auto text-sm">{board.map((p) => <li key={p.id} className="flex justify-between"><span>{game?.drawer === p.id ? '✏️ ' : ''}{p.name}{p.id === me?.id ? ' (you)' : ''}</span><b>{p.score}</b></li>)}</ul>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-auto rounded bg-black/30 p-2 text-sm" aria-live="polite">
          {chat.map((c) => <p key={c.id} className={c.kind === 'ok' ? 'text-green-400' : c.kind === 'sys' ? 'text-amber-300' : ''}>{c.name && <b>{c.name}: </b>}{c.text}</p>)}
        </div>
        <p className="h-4 text-xs text-white/50">{typing.length ? `${typing.join(', ')} …` : ''}</p>
        <div className="flex gap-1">{['😂', '🔥', '👏', '❤️', '🎉'].map((e) => <button key={e} className="rounded bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => { addReact(e); send('react', { e }); }}>{e}</button>)}</div>
        <div className="flex gap-1">
          <input className="input flex-1" value={text} maxLength={200} placeholder={game && game.drawer !== me?.id ? t('guess') : t('chat')}
            onChange={(e) => { setText(e.target.value); if (Date.now() - lastTyp.current > 1000 && me) { lastTyp.current = Date.now(); send('typing', { name: me.name }); } }}
            onKeyDown={(e) => e.key === 'Enter' && submit()} />
          <button className="btn bg-brand" onClick={submit}>{t('send')}</button>
        </div>
      </aside>
    </div>
  );
}
