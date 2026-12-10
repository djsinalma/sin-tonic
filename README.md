# SIN & TONIC

**The Underground Pub Quiz.** A multiplayer trivia game about Berlin nightlife, club culture and electronic music
history, played on phones. Third game of the Sin Alma games platform (next to sinlash and Never Have I Ever Sinned), same stack and look.

## How it plays

- 1 to 12 players join a 4-letter room (code or QR) on their own phones and pick one of the 12 Sin Alma avatars.
- Standard game: 5 rounds × 5 questions. Warm-Up (easy) → Underground Knowledge (medium) → Genre Classics (medium/hard,
  techno/house/trance/Track ID) → Legendary Status (hard/expert) → The Final Drop (mixed, double points).
- The host can change rounds (1–8), questions per round (3–10), categories, difficulty (ramp up, mixed or one level),
  question timer and scoring mode (Classic, Chill = no speed bonus, Flat = 100 per right answer).
- Formats: multiple choice, true or false, guess the year, Who Am I? (clues revealed one by one), Track ID
  (supports an audio clip URL per question) and Closest Wins (numeric guess, closest player gets full points).
- Scoring (server side, editable in /admin): easy 100, medium 200, hard 300, expert 400; speed bonus up to +100;
  +50 for every 3 right answers in a row; final round ×2; Closest Wins: 2nd closest 50 %, 3rd 25 %. No negative points.
- After each question: correct answer, pick distribution, % correct, fastest player, liner-notes fact and the leaderboard.
  After each round: round scores and a recap. Final: rankings, per-round scores and awards.

## How it works

- **Cloudflare Worker** (`src/worker.ts`) serves the app from `public/` and routes the API.
- **Room** Durable Object (`src/room.ts`), one per room code: players, phases, alarm timers, answers and all scoring.
  Correct answers never reach the phones before the reveal. Rooms delete themselves 3 hours after the last activity.
- **Content** Durable Object (`src/content.ts`): one global SQLite database for categories, questions and settings.
  Seeded once from `src/seed.ts` (8 categories, 193 questions). Later changes to the live database go into `contentUpdates()`.
- Round templates and the host's custom setup: `src/rounds.ts`.
- **Presentation Mode**: open `/?present` (or "Presentation Mode" on the home screen, or the TV chip in the
  lobby, which opens `/?present=CODE`) on a TV, beamer or laptop. The screen joins the room as a spectator
  (`{ t: "present" }` on the room socket, `view(null)` on the server) and hosts the quiz in a 16:9 layout: code + QR,
  every question with options and Who-Am-I clues, Track ID audio, the reveal with who picked what, liner notes and
  the leaderboard. It never sees an answer before the reveal, never counts as a player and can open a new room
  itself; the first phone that joins becomes the host. Press F for fullscreen.
- **Admin dashboard** at `/admin`, protected by the `ADMIN_TOKEN` secret: questions (all formats), categories, scoring and timers.
- Home background: `node scripts/scene.mjs` → `public/img/home-scene.svg`. Logo: `python3 scripts/logo/make-logo.py scripts/logo/Bungee-Regular.ttf public/img/sintonic-logo.svg` (Bungee, SIL OFL).

## Develop

```sh
npm install
echo 'ADMIN_TOKEN=dev-admin' > .dev.vars
npm run dev                 # http://localhost:8787 and /admin
npm run simulate            # plays full quizzes (1, 3, 4 players) against the dev server and checks every point
```

## Deploy

Cloudflare dashboard > Workers & Pages > Create > Import a repository > pick this repo (build command empty,
deploy command `npx wrangler deploy`). Then Settings > Variables and Secrets > add secret `ADMIN_TOKEN`.
Every push to the production branch redeploys. Free plan is enough (SQLite Durable Objects are included).

## Shop embed

Add a game block to the `page.games` template in the Shopify theme and paste the worker URL.
The app reads `?share=<shop page>` so invite links point to the shop.

## Releasing

Bump `BUILD` in `src/build.ts`, `public/app.js` and the `?v=` in `public/index.html` and `public/style.css` (same value) on every
release that changes the client or the room state. Open tabs reload themselves, old rooms reset to their lobby.
