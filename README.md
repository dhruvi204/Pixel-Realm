# Pixel Realm

A multiplayer collaborative pixel-art canvas and draw-and-guess game,
with a public artwork gallery and time-lapse replays.

Pixel Realm lets players create or join shared rooms, draw together on a
64×64 canvas, compete in a Skribbl-style guessing game, and publish
finished artwork to a community gallery.

## Features

### Collaborative pixel canvas

-   Shared 64×64 canvas with a 16-colour palette.
-   Real-time pixel updates, player cursors, presence, chat, typing
    indicators, and emoji reactions.
-   Pen, flood-fill, colour picker, and clear tools.
-   Brush sizes 1--3, zoom, pan, and grid lines.
-   Per-player undo and redo.
-   Keyboard drawing mode and shortcuts.

### Multiplayer rooms

-   Create rooms with unique six-character codes.
-   Join by room code or browse public open rooms.
-   Optional private rooms and shareable invite links.
-   Live player list and join/leave notifications.
-   Rooms expire automatically after becoming empty.

### Draw-and-guess game

-   Players take turns drawing a secret word while others guess in chat.
-   Choose 1--3 rounds and 30, 60, or 90-second turns.
-   Progressive letter hints, scoring, leaderboard, and final results.
-   Five-second breaks between turns.
-   Sound effects with a mute option.

### Artwork gallery

-   Save artwork to a public gallery (sign-in required).
-   Browse with search and newest/top sorting.
-   Artwork pages include time-lapse replay, PNG export, likes, and
    reporting.
-   Personal artwork page with delete controls.
-   Admin moderation tools for reports and artwork visibility.
-   Dynamic Open Graph images and page metadata.

### Accounts and platform

-   Email/password sign-up and sign-in.
-   Playing does not require an account; saving, liking, and reporting
    do.
-   Progressive Web App manifest and production service worker.
-   Reconnection handling and an offline pixel queue.

## Tech stack

  Area                   Technology
  ---------------------- ------------------------------------------
  Framework              Next.js 14 (App Router), React 18
  Language               TypeScript 5
  Styling                Tailwind CSS 3
  Client state           Zustand 4
  Server state           TanStack Query 5
  Backend                Supabase (Postgres, Auth, Realtime, RPC)
  Canvas                 HTML Canvas 2D
  Animation              Framer Motion 11
  Forms and validation   React Hook Form, Zod
  Testing                Vitest 2
  Hosting                Vercel + Supabase

## Project structure

``` text
pixel-realm/
├── .github/workflows/       # CI workflow
├── public/                  # PWA manifest, icon, service worker
├── supabase/
│   ├── schema.sql           # Main database schema and policies
│   ├── fix_permissions.sql  # Optional permission fixes
│   └── migration_v2.sql     # Rooms, room functions, moderation policies
├── src/
│   ├── app/                 # Next.js routes and pages
│   ├── components/          # Room, Board, Replay, auth, gallery UI
│   ├── lib/                 # Supabase, pixels, auth, room and utility logic
│   └── store/               # Zustand room store
├── tests/                   # Unit tests
├── .env.example             # Environment variable template
└── package.json
```

## Getting started

### Prerequisites

-   Node.js 20 or later
-   npm
-   A Supabase project
-   Git (recommended)

### 1. Install dependencies

``` bash
npm install
```

### 2. Set up Supabase

1.  Create a Supabase project.
2.  Open the Supabase **SQL Editor**.
3.  Run `supabase/schema.sql`.
4.  Run `supabase/migration_v2.sql`.
5.  If you are upgrading an older project and encounter table permission
    errors, also run `supabase/fix_permissions.sql`.

The application uses Supabase for authentication, database access, and
Realtime communication.

### 3. Configure environment variables

Copy the example environment file:

``` bash
cp .env.example .env.local
```

Add your Supabase project URL and anon/public key from **Project
Settings → API**:

``` dotenv
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional: enable only when the corresponding Supabase providers are configured.
NEXT_PUBLIC_ALLOW_GUEST=false
NEXT_PUBLIC_ENABLE_OAUTH=false
```

Do not put a Supabase service-role key in client-side environment
variables.

### 4. Configure authentication

In the Supabase dashboard, configure the authentication providers you
intend to use.

For local development, you may turn off email confirmation if you want
sign-ups to be immediately usable. If enabling guest sign-in or OAuth,
configure the matching Supabase provider and set the corresponding
environment flag.

### 5. Start the development server

``` bash
npm run dev
```

Open <http://localhost:3000>.

For multiplayer testing, open the application in two or more browser
windows and join the same room.

## Available scripts

  Command            Description
  ------------------ ------------------------------
  `npm run dev`      Start the development server
  `npm run build`    Create a production build
  `npm start`        Run the production server
  `npm test`         Run unit tests with Vitest
  `npm run lint`     Run ESLint
  `npm run format`   Format files with Prettier

For a production-mode local check:

``` bash
npm run build
npm start
```

## How it works

### Realtime collaboration

Each room uses a Supabase Realtime channel named `room:<CODE>`.

-   **Broadcast** sends pixel changes, cursor positions, chat,
    reactions, and game events to other connected clients.
-   **Presence** tracks the players currently in a room.
-   Pixel changes are applied locally first and batched before being
    broadcast.
-   The canvas is stored as a typed array in the Zustand store. A
    revision counter tells the canvas renderer when it needs to redraw.

Drawing events are broadcast rather than written to Postgres one by one.
Artwork is persisted when a player saves it to the gallery.

### Game flow

A room host coordinates the game state:

``` text
Start
  → Player turn
  → Five-second break
  → Next player turn
  → Results
```

The drawer's client selects and holds the secret word, checks guesses,
and sends game updates. Correct guesses earn points for the guesser and
the drawer.

### Gallery persistence

Saved artworks are stored in Supabase. Each artwork includes its pixel
data and drawing events, which are used to reconstruct the image and
play its time-lapse. Row Level Security policies control access to
artwork, likes, reports, and administrative actions.

## Database overview

The Supabase schema includes these main tables:

  -----------------------------------------------------------------------
  Table                               Purpose
  ----------------------------------- -----------------------------------
  `artworks`                          Saved pixel data, replay events,
                                      ownership, and visibility

  `likes`                             One like per user per artwork

  `reports`                           User-submitted artwork reports

  `admins`                            Admin user membership

  `rooms`                             Room codes, activity heartbeat,
                                      player count, and room settings
  -----------------------------------------------------------------------

Important database functions include `toggle_like`, `create_room`,
`room_exists`, `touch_room`, `close_room`, `list_rooms`, and
`cleanup_rooms`.

## Deployment

The documented deployment target is Vercel for the Next.js application
and Supabase for backend services.

1.  Push the project to a Git repository.
2.  Import the repository into Vercel.
3.  Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
    to the Vercel project environment.
4.  Add your production application URL to Supabase Auth redirect URLs
    if using OAuth.
5.  Deploy the application.

Make sure the Supabase schema and migrations have been applied to the
production project before testing the deployed application.

## Testing and continuous integration

Unit tests cover pixel encoding/decoding, line drawing, and undo/redo
history.

The GitHub Actions workflow runs:

``` bash
npm install
npm run lint
npm test
npx tsc --noEmit
```

## Security notes

The project includes Row Level Security policies, database constraints,
client-side validation, and security headers. The Supabase anon key is
intended for browser use when the database is correctly protected by
RLS.

Known limitations in the documented implementation:

-   A Content Security Policy header is not yet configured.
-   Room Realtime channels are public to users who know the room code;
    broadcast senders are not authenticated.
-   Game state and scoring are client-authoritative, so a modified
    client could cheat.
-   The `close_room` function can be called by anyone who knows a room
    code.
-   Broadcast payloads do not have application-level server-side rate
    limits beyond Supabase limits.

Do not treat client-side validation or an obscure room code as a
security boundary.

## Current scope and future work

The documented build does not include GIF export, an infinite canvas, a
minimap, IndexedDB-based offline sync, or automated end-to-end browser
tests.

Potential next steps include:

-   Move room state and game authority to a server-side realtime
    service.
-   Add private Realtime channel authorization and signed room tokens.
-   Add server-side scoring and secret-word handling.
-   Improve conflict handling for concurrent edits.
-   Add chunked canvas storage, layers, and a minimap.
-   Add GIF export and stronger offline persistence.
-   Improve gallery pagination, search, moderation, and observability.
-   Add end-to-end multiplayer tests.

## Troubleshooting

  ----------------------------------------------------------------------------
  Problem                                  Suggested fix
  ---------------------------------------- -----------------------------------
  `permission denied for table artworks`   Run `supabase/fix_permissions.sql`
                                           if applicable, and verify the
                                           schema and grants.

  Room creation fails                      Confirm `supabase/migration_v2.sql`
                                           has been applied.

  Anonymous sign-in is disabled            Use email sign-in, or enable
                                           Supabase anonymous sign-ins and set
                                           `NEXT_PUBLIC_ALLOW_GUEST=true`.

  Google OAuth reports an unsupported      Configure Google in Supabase, or
  provider                                 leave
                                           `NEXT_PUBLIC_ENABLE_OAUTH=false`.

  Sign-in reports an unconfirmed account   Confirm the email, or adjust email
                                           confirmation settings in Supabase.

  A room is closed or cannot be found      Check the room code; inactive rooms
                                           expire automatically.

  Development server is slow               Test with
                                           `npm run build && npm start`.

  Environment changes are not applied      Restart the development server
                                           after editing `.env.local`.
  ----------------------------------------------------------------------------

## Contributing

Contributions and suggestions are welcome.

1.  Create a branch for your change.
2.  Keep TypeScript types and validation in sync with the
    implementation.
3.  Run linting and tests before submitting a pull request.
4.  Describe user-facing changes and any required Supabase schema
    updates.
