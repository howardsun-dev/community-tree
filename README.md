# 🌳 Community Tree

A daily habit game for Reddit, built with Devvit Web, React and Hono.
Every habit a community member completes waters a shared tree. With enough water,
the tree grows from a seed into a blossoming tree.

## How it plays

- Pick the habits you did today: **Move, Read, Hydrate, Focus, Sleep**, or up to 3 of your own.
- Each habit can water the tree once per day (resets at midnight UTC).
- The community has a daily goal of 20 waterings.
- Your first watering each day keeps your 🔥 streak going. Miss a full day and it starts over.
  The longest streaks show on the leaderboard.
- If the community missed yesterday's goal, the tree 🥀 wilts (faded, droopy leaves and a banner)
  until today's goal is reached. A brand-new tree never wilts.
- Leaf colors follow the season by month (UTC, northern hemisphere): 🌸 spring with pink blossoms,
  ☀️ summer greens, 🍂 autumn orange with fallen leaves, ❄️ winter with snow.
- A fresh tree post appears in the subreddit every day at midnight UTC.
- Tree stages: Seed (0) → Sprout (10) → Sapling (30) → Young tree (75) → Big tree (150) → Blossoming tree (300).
  You can change these numbers in `src/shared/api.ts`.

## Run it

Requires Node 24+ (see `.nvmrc`) and a Reddit account.

```bash
npm install
npm run login     # devvit login
npm run dev       # devvit playtest in r/community_tree_hs_dev, with live reload
```

The playtest subreddit is set by `dev.subreddit` in `devvit.json` (currently
`community_tree_hs_dev`). Change it there to test in a different subreddit you moderate.

In the test subreddit, open the subreddit's `...` menu and choose
**Create Community Tree post** (installing the app also creates one automatically).

### Daily posts

A scheduled task (`daily-tree-post` in `devvit.json`) creates a fresh tree post every day
at 00:00 UTC, right after the daily reset. It records each day's post in Redis, so the
install trigger and the scheduler never create two automatic posts for the same day.
Moderators can still create extra posts from the subreddit menu. To change the time, edit the
`cron` value (standard five-part cron, in UTC).

## Tests

```bash
npm run test:unit   # Vitest: watering, streaks, the midnight UTC reset, seasons and wilting
npm run test:types  # TypeScript
npm run lint        # ESLint
npm run build       # Vite build
```

Unit tests live next to the code (`*.test.ts`) and run against an in-memory Redis
(`src/server/test/fakeRedis.ts`) with a faked clock, so they need no Reddit account.
GitHub Actions (`.github/workflows/ci.yaml`) runs all four checks on every push to `main`
and on every pull request.

> **Windows:** `npm run lint` fails in Command Prompt and PowerShell because the script wraps
> its glob in single quotes, which only Unix shells understand. Run it from Git Bash or WSL,
> or call ESLint directly: `npx eslint "src/**/*.{ts,tsx}"`.

## Where things live

| File | What it does |
| --- | --- |
| `src/shared/api.ts` | Default habits, tree stages, daily goal, shared types |
| `src/shared/season.ts` | Seasons, leaf palettes and the wilting rule |
| `src/server/core/garden.ts` | Game logic: watering, streaks, custom habits (Redis) |
| `src/server/routes/api.ts` | API endpoints the game calls |
| `src/server/core/post.ts` | Creates tree posts, including the once-a-day automatic post |
| `src/server/routes/scheduler.ts` | Daily post task called by the Devvit scheduler |
| `src/client/Tree.tsx` | The tree, drawn with SVG shapes |
| `src/client/game.tsx` | The full game screen |
| `src/client/splash.tsx` | The preview card shown in the feed |
| `src/server/core/garden.test.ts`, `src/shared/season.test.ts` | Unit tests |
| `devvit.json` | App config: post entry points, menu item, daily scheduler task, dev subreddit |

## Ideas if you have time left

1. **AI nudge:** a short daily motivational message (needs Devvit HTTP fetch approval, so treat it as a stretch goal).

Already shipped: the daily post scheduler, wilting, and seasonal leaf colors.
