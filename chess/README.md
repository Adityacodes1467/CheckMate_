# CheckMate

A chess website built with React and Vite. Play a full game of chess against the
computer or with a friend on the same screen, and look up live Lichess
leaderboards and player profiles.

**Live demo:** _TODO: add the Vercel URL after deploying (see [Deployment](#deployment))_

---

## Problem statement

Beginners who want to practise chess usually face two problems: casual boards
(paper, simple apps) don't stop illegal moves or explain why a game ended, and
full chess platforms need an account and are overwhelming. CheckMate is a
lightweight, no-sign-up chess website that:

- enforces every rule of chess and explains check, checkmate and draws as they happen,
- offers a computer opponent at three strengths, running entirely in the browser,
- records the game in standard notation (PGN) so it can be saved and analysed elsewhere,
- connects to the real chess world through the public Lichess API: who the top
  players are right now, and how any player is rated.

## Features

**Play**
- Every rule enforced by [chess.js](https://github.com/jhlywa/chess.js): castling,
  en passant, promotion, check, checkmate, stalemate and draws
- Computer opponent with three levels (Easy, Medium, Hard); play as White or Black
- Chess clock with common time controls (1+0, 3+2, 5+0, 10+0, 15+10) and increments
- PGN export (copy or download) and import (paste or file, including games from a custom FEN)
- Move, capture, castle, check and game-over sounds generated with the Web Audio API (mutable)
- Click, drag **or use the keyboard** (Tab + Enter/Space) to move, with legal-move markers
- Move history in algebraic notation, captured pieces and material balance
- Flip board, undo and restart
- Settings (opponent, colour, level, clock, sound) are remembered between pages and visits

**Players (Lichess REST API)**
- Top 10 players for Bullet, Blitz, Rapid and Classical, chosen with `?speed=` in the URL
- Player search form with validation
- Player profile at `/players/:username`: ratings per speed, games played, win/loss/draw record
- Clear loading, empty, not-found and error (with retry) states

**Website**
- Home, Rules, About and 404 pages; responsive, mobile-first layout

## Tech stack

| Area | Technology |
|---|---|
| UI | React 19 (functional components and hooks) |
| Routing | React Router 7: nested layouts, a dynamic `:username` route, lazy-loaded pages |
| State | `useState` for each page's own state, **Context API** for the shared game settings |
| Chess rules | chess.js |
| Computer opponent | Our own negamax / alpha-beta search in a Web Worker (`src/engine/`) |
| Data | Lichess public REST API via `fetch` (no key needed) |
| Styling | Plain CSS3 with custom properties, Flexbox and Grid, mobile-first media queries |
| Build | Vite 8 |
| Tests | Jest 30, React Testing Library, user-event, jest-dom |
| Lint | oxlint |
| Hosting | Vercel (`vercel.json`) |

## Getting started

Requires Node.js 20.19+ or 22.12+ (needed by Vite 8).

```bash
npm install
npm run dev            # start the dev server at http://localhost:5173
npm test               # run all tests once
npm run test:watch     # re-run tests when files change
npm run test:coverage  # tests + coverage report in coverage/
npm run lint           # run oxlint
npm run build          # production build in dist/
npm run preview        # serve the production build locally
```

## Folder structure

```
src/
├── main.jsx                 Entry point: BrowserRouter + GameSettingsProvider + App
├── App.jsx                  Route tree (nested + dynamic routes, React.lazy pages)
├── layouts/
│   └── RootLayout.jsx       Navbar + <Suspense><Outlet/></Suspense> + Footer
├── pages/
│   ├── Home.jsx, HowToPlay.jsx, About.jsx, NotFound.jsx
│   ├── Play.jsx             The game: state, moves, clock, AI, PGN
│   └── players/
│       ├── PlayersLayout.jsx    Nested layout: header + search form + <Outlet/>
│       ├── Leaderboard.jsx      /players: top 10 by speed
│       └── PlayerProfile.jsx    /players/:username
├── components/              Reusable UI: ChessBoard, Square, Piece, modals,
│                            PlayerSearchForm, FetchStates (loading/empty/error) ...
├── context/
│   ├── gameSettings.js      Context object, useGameSettings hook, load/save
│   └── GameSettingsProvider.jsx
├── hooks/
│   ├── useFetch.js          Async request state: loading/success/empty/error + retry
│   └── useEscapeKey.js      Close modals with Esc
├── api/
│   └── lichess.js           fetch wrapper + Lichess endpoints + ApiError
├── engine/
│   ├── engine.js            Chess AI (negamax, alpha-beta, quiescence)
│   ├── aiWorker.js          Runs the AI in a background thread
│   └── createAiWorker.js    Starts the worker (swapped for a fake in tests)
├── utils/                   chessHelpers, clock, pgn, sounds, validation
├── data/initialBoard.js     Starting position for the home page diagram
└── test/                    Jest setup, test helpers and stubs
```

Tests sit next to the code they test (`*.test.js` / `*.test.jsx`).

## How it works

### Routing

```
RootLayout (Navbar + Footer)
├── /                    Home            (loaded up front)
├── /play                Play            (lazy)
├── /how-to-play         HowToPlay       (lazy)
├── /about               About           (lazy)
├── /players             PlayersLayout   (lazy, nested layout)
│   ├── (index)          Leaderboard
│   └── :username        PlayerProfile   (dynamic segment)
└── *                    NotFound
```

### State

- **Game state** (move history, selection, clock, modals) lives in `Play.jsx`.
  The move history is the single source of truth: the board, turn, captured
  pieces and result are all *derived* from it, so they can never disagree.
- **Settings** (opponent, colour, level, time control, sound) live in
  `GameSettingsContext`. It sits above the router, so the settings survive
  page changes, and it saves them to `localStorage`.

### API and async flow

`api/lichess.js` wraps `fetch`. It turns HTTP errors (404, 429, 5xx) and
network failures into an `ApiError` with a friendly message.
`hooks/useFetch.js` runs a request and reports `loading`, `success`, `empty`
or `error`. It aborts the old request (`AbortController`) when the user
switches speed or player, so an old, slow response can never overwrite newer
data.

### Performance

- **Code splitting:** every page except Home is loaded with `React.lazy` and `<Suspense>`.
  chess.js and the game UI only download when you open `/play`.
- **Memoisation:** the chess clock re-renders `Play` 10 times a second. `ChessBoard`
  and `Square` are wrapped in `React.memo`, and the board, legal moves and move
  handlers are kept stable with `useMemo` / `useCallback`, so the 64 squares
  don't re-render on every tick.
- **Web Worker:** the AI searches in a background thread, so the page never freezes.

### The computer opponent

- `engine.js`: negamax search with alpha-beta pruning, a capture-only quiescence
  search and iterative deepening. Positions are scored with material values plus
  piece-square tables. Difficulty controls search depth, time limit and how much
  randomness is added to move choice.
- `aiWorker.js`: runs the search in a Web Worker so the page stays responsive
  while the computer thinks.

## Testing

Jest + React Testing Library, run with `npm test`. The tests cover:

| Kind | Files |
|---|---|
| Unit: chess logic | `utils/chessHelpers.test.js`, `utils/clock.test.js`, `utils/pgn.test.js`, `engine/engine.test.js` |
| Unit: input validation | `utils/validation.test.js`, PGN import errors in `utils/pgn.test.js` |
| API client (mocked `fetch`) | `api/lichess.test.js` |
| Hooks and context | `hooks/useFetch.test.js`, `context/gameSettings.test.jsx` |
| Components and forms | `components/PlayerSearchForm.test.jsx`, `components/PgnModal.test.jsx` |
| API states (loading / success / empty / error / retry) | `pages/players/Leaderboard.test.jsx`, `pages/players/PlayerProfile.test.jsx` |
| Integration | `pages/Play.test.jsx` (moves, keyboard, undo, AI reply), `App.test.jsx` (routing) |

No real network requests are made in tests: `fetch` is a Jest mock, and the AI
worker is replaced by a fake (`src/test/createAiWorkerStub.js`) that the test
controls.

## Deployment

The app is set up for [Vercel](https://vercel.com):

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
   Vercel reads `vercel.json` (framework Vite, build `npm run build`, output `dist`).
3. Deploy, then paste the URL at the top of this README.

`vercel.json` sends every unknown path to `index.html`. This matters because
React Router handles URLs in the browser: without it, refreshing on `/play` or
`/players/someone` would give a 404. It also tells browsers to cache the
hashed files in `/assets` for a long time.

## Screenshots

_TODO: add screenshots to `docs/screenshots/` and link them here:_

- Home page
- Play page (desktop and mobile)
- Players leaderboard
- Player profile

## Team contributions

_TODO: fill in names and what each member built. Each member should be able to
explain their own files in the viva._

| Member | Roll no. | Responsible for | Main files |
|---|---|---|---|
| _Name 1_ | _..._ | _..._ | _..._ |
| _Name 2_ | _..._ | _..._ | _..._ |
| _Name 3_ | _..._ | _..._ | _..._ |

## Known limitations

- The Lichess API rate-limits heavy use. If that happens, the Players pages show
  a "wait a minute and try again" message.
- An in-progress game is not saved: leaving `/play` starts a new game (settings are kept).
