# Pixel Realm
Next.js 14 + TypeScript + Tailwind + Zustand + TanStack Query + Supabase (Auth, Postgres, Realtime).

## Run
1. `npm install`
2. Run `supabase/schema.sql` in the Supabase SQL editor; enable Anonymous sign-ins (and Google/GitHub if wanted).
3. `cp .env.example .env.local` and fill the values.
4. `npm run dev` → http://localhost:3000 (open two tabs to test multiplayer)

Scripts: `npm test`, `npm run lint`, `npm run build`.

## Notes
- Realtime uses Supabase Broadcast + Presence (no DB writes while drawing). Pixels are batched every 60 ms.
- Late joiners get the canvas from the host (lowest presence key).
- Draw-and-guess: the drawer's client holds the secret word and validates guesses, so it is never broadcast.
- Make yourself admin: `insert into admins values ('<your user id>');`
