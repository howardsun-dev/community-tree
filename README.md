# 🌳 Community Tree

A daily habit game for Reddit, built with Devvit Web, React and Hono.
Every habit a community member completes waters a shared tree. With enough water,
the tree grows from a seed into a blossoming tree.

## How it plays

- Pick the habits you did today: **Move, Read, Hydrate, Focus, Sleep**, or up to 3 of your own.
- Each habit can water the tree once per day (resets at midnight UTC).
- The community has a daily goal of 20 waterings.
- Your first watering each day keeps your 🔥 streak going. The longest streaks show on the leaderboard.
- If the community missed yesterday's goal, the tree 🥀 wilts (faded, droopy leaves) until today's goal is reached.
- Leaf colors follow the season by month (UTC): 🌸 spring, ☀️ summer, 🍂 autumn, ❄️ winter with snow.
- Tree stages: Seed (0) → Sprout (10) → Sapling (30) → Young tree (75) → Big tree (150) → Blossoming tree (300).
  You can change these numbers in `src/shared/api.ts`.

## Run it

Requires Node 22.2+ (the template recommends 24) and a Reddit account.

```bash
npm install
npm run login     # devvit login
npm run dev       # devvit playtest: opens a test subreddit with live reload
```

In your test subreddit, open the subreddit's `...` menu and choose
**Create Community Tree post** (installing the app also creates one automatically).

### Daily posts

A scheduled task (`daily-tree-post` in `devvit.json`) creates a fresh tree post every day
at 00:00 UTC, right after the daily reset. It records each day's post in Redis, so the
install trigger and the scheduler never create two automatic posts for the same day.
Moderators can still create extra posts from the subreddit menu.

## Tests

```bash
npm run test:unit   # Vitest: watering, streaks and the midnight UTC reset
npm run test:types  # TypeScript
npm run lint
```

Unit tests live next to the code (`*.test.ts`) and run against an in-memory Redis
(`src/server/test/fakeRedis.ts`), so they need no Reddit account. CI runs all of them on every
push and pull request.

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

## Ideas if you have time left

1. **Daily post scheduler:** create a new post automatically each day (Devvit scheduler + `devvit.json` cron).
2. **Wilting:** if yesterday's goal was missed, show droopy leaves.
3. **Seasons:** change leaf colors by month.
4. **AI nudge:** a short daily motivational message (needs Devvit HTTP fetch approval, so treat it as a stretch goal).
