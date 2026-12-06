import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DEFAULT_HABITS, MAX_CUSTOM_HABITS, MAX_HABIT_LENGTH, TREE_STAGES } from '../shared/api';
import { SEASON_LABEL, seasonFor } from '../shared/season';
import { Tree } from './Tree';
import { useGarden } from './hooks/useGarden';

const HABIT_EMOJI: Record<string, string> = {
  Move: '🏃',
  Read: '📚',
  Hydrate: '💧',
  Focus: '🎯',
  Sleep: '😴',
};

export const App = () => {
  const { state, message, busy, water, addHabit, removeHabit } = useGarden();
  const [splashing, setSplashing] = useState(false);
  const [newHabit, setNewHabit] = useState('');

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-50 text-gray-600 dark:bg-gray-900 dark:text-gray-300">
        {message ?? 'Loading the garden…'}
      </div>
    );
  }

  const stage = TREE_STAGES[state.stageIndex]!;
  const next = TREE_STAGES[state.stageIndex + 1];
  const progress = next ? (state.totalWater - stage.water) / (next.water - stage.water) : 1;
  const season = seasonFor(state.today);
  const goalPct = Math.min(100, Math.round((state.todayWater / state.dailyGoal) * 100));

  const onWater = async (habit: string) => {
    const ok = await water(habit);
    if (ok) {
      setSplashing(true);
      setTimeout(() => setSplashing(false), 900);
    }
  };

  const onAdd = async () => {
    if (await addHabit(newHabit)) setNewHabit('');
  };

  const habits = [...DEFAULT_HABITS, ...state.customHabits];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 to-green-50 p-4 text-gray-900 dark:from-gray-900 dark:to-gray-800 dark:text-gray-100">
      <div className="mx-auto flex max-w-md flex-col items-center gap-3">
        <header className="text-center">
          <h1 className="text-2xl font-bold">🌳 Community Tree</h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Every habit you do waters the tree for everyone.
          </p>
        </header>

        <Tree
          stage={state.stageIndex}
          progress={progress}
          splashing={splashing}
          season={season}
          wilting={state.wilting}
        />

        {state.wilting && (
          <p className="w-full rounded-xl bg-amber-100 px-3 py-2 text-center text-sm text-amber-900 dark:bg-amber-900/60 dark:text-amber-100">
            🥀 The tree is wilting: yesterday's goal was missed ({state.yesterdayWater}/{state.dailyGoal}).
            Reach today's goal to perk it back up!
          </p>
        )}

        <div className="w-full text-center">
          <p className="font-semibold">
            {stage.name} · {state.totalWater} 💧 total
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">{SEASON_LABEL[season]}</p>
          {next && (
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {next.water - state.totalWater} more to become a {next.name.toLowerCase()}
            </p>
          )}
        </div>

        {/* Today's community goal */}
        <div className="w-full">
          <div className="mb-1 flex justify-between text-xs">
            <span>Today's goal</span>
            <span>
              {state.todayWater}/{state.dailyGoal}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/70 dark:bg-gray-700">
            <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${goalPct}%` }} />
          </div>
        </div>

        {/* Habit buttons */}
        <section className="w-full">
          <h2 className="mb-2 text-sm font-semibold">
            What did you do today? {state.streak > 0 && <span>🔥 {state.streak}-day streak</span>}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {habits.map((habit) => {
              const done = state.wateredToday.includes(habit);
              const isCustom = state.customHabits.includes(habit);
              return (
                <div key={habit} className="relative">
                  <button
                    disabled={done || busy}
                    onClick={() => onWater(habit)}
                    className={`w-full rounded-xl px-3 py-2 text-left text-sm font-medium shadow-sm transition ${
                      done
                        ? 'bg-green-200 text-green-900 dark:bg-green-900 dark:text-green-100'
                        : 'bg-white hover:bg-sky-50 dark:bg-gray-700 dark:hover:bg-gray-600'
                    }`}
                  >
                    {HABIT_EMOJI[habit] ?? '✨'} {habit} {done && '✓'}
                  </button>
                  {isCustom && !done && (
                    <button
                      aria-label={`Remove ${habit}`}
                      onClick={() => removeHabit(habit)}
                      className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-gray-300 text-xs leading-none dark:bg-gray-600"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {state.customHabits.length < MAX_CUSTOM_HABITS && (
            <div className="mt-2 flex gap-2">
              <input
                value={newHabit}
                maxLength={MAX_HABIT_LENGTH}
                onChange={(e) => setNewHabit(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onAdd()}
                placeholder="Add your own habit…"
                className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700"
              />
              <button
                onClick={onAdd}
                disabled={busy || !newHabit.trim()}
                className="rounded-xl bg-green-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Add
              </button>
            </div>
          )}
        </section>

        {message && <p className="text-sm text-red-600 dark:text-red-400">{message}</p>}

        {/* Leaderboard */}
        <section className="w-full rounded-xl bg-white/70 p-3 dark:bg-gray-700/60">
          <h2 className="mb-1 text-sm font-semibold">🏆 Top gardeners (streaks)</h2>
          {state.topGardeners.length === 0 ? (
            <p className="text-xs text-gray-600 dark:text-gray-300">Be the first to water the tree!</p>
          ) : (
            <ol className="text-sm">
              {state.topGardeners.map((g, i) => (
                <li key={g.username} className="flex justify-between">
                  <span>
                    {i + 1}. u/{g.username}
                  </span>
                  <span>🔥 {g.streak}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
