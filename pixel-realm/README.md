# Pixel Realm
Next.js 14 + TypeScript + Tailwind + Zustand + TanStack Query + Supabase (Postgres, Realtime, Auth).

## Setup
1. `npm install`
2. Supabase → SQL Editor → run `supabase/schema.sql`
3. `cp .env.example .env.local` and fill URL + anon key (Project Settings → API)
4. Supabase → Authentication → Providers → **Email**: enabled by default. For instant sign-up with no confirmation mail, turn **Confirm email** OFF.
5. `npm run dev` → http://localhost:3000

Playing in rooms needs NO account. Saving/liking/reporting needs sign-in (email + password).
Optional: Anonymous guests → enable "Anonymous sign-ins" in Supabase and set NEXT_PUBLIC_ALLOW_GUEST=true.
Optional: Google/GitHub → configure providers in Supabase and set NEXT_PUBLIC_ENABLE_OAUTH=true.

Dev mode is slower than production: for a fast check run `npm run build && npm start`.

## Permission errors ("permission denied for table artworks")
Run `supabase/fix_permissions.sql` once in the Supabase SQL Editor.
