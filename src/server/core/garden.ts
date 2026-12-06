import { redis } from '@devvit/web/server';
import {
  DAILY_GOAL,
  DEFAULT_HABITS,
  MAX_CUSTOM_HABITS,
  MAX_HABIT_LENGTH,
  TREE_STAGES,
  type GameState,
} from '../../shared/api';
import { isWilting } from '../../shared/season';

// ---- Redis keys ---------------------------------------------------------
// One tree per subreddit install (Devvit Redis is already scoped to the install).
const TOTAL_WATER = 'tree:water';
const dayWater = (day: string) => `day:${day}:water`;
const userWatered = (user: string, day: string) => `user:${user}:watered:${day}`;
const userProfile = (user: string) => `user:${user}:profile`;
const STREAKS = 'leaderboard:streaks';

const TWO_DAYS = 60 * 60 * 48;

// ---- Helpers --------------------------------------------------------------
export const todayUTC = (date = new Date()) => date.toISOString().slice(0, 10);

const yesterdayUTC = () => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return todayUTC(d);
};

export const stageFor = (water: number) => {
  let index = 0;
  TREE_STAGES.forEach((stage, i) => {
    if (water >= stage.water) index = i;
  });
  return index;
};

export const cleanHabit = (raw: string) =>
  raw.replace(/\s+/g, ' ').trim().slice(0, MAX_HABIT_LENGTH);

const getCustomHabits = async (user: string): Promise<string[]> => {
  const json = await redis.hGet(userProfile(user), 'customHabits');
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((h) => typeof h === 'string') : [];
  } catch {
    return [];
  }
};

// A streak only counts if the player watered today or yesterday.
const currentStreak = (profile: Record<string, string>) => {
  const last = profile.lastDay;
  if (last === todayUTC() || last === yesterdayUTC()) {
    return Number(profile.streak ?? 0);
  }
  return 0;
};

// ---- Public functions used by the API routes --------------------------------
export const getState = async (user: string): Promise<GameState> => {
  const today = todayUTC();
  const [total, todayCount, yesterdayCount, watered, profile, custom, top] = await Promise.all([
    redis.get(TOTAL_WATER),
    redis.get(dayWater(today)),
    redis.get(dayWater(yesterdayUTC())),
    redis.hKeys(userWatered(user, today)),
    redis.hGetAll(userProfile(user)),
    getCustomHabits(user),
    redis.zRange(STREAKS, 0, 4, { reverse: true, by: 'rank' }),
  ]);

  const totalWater = Number(total ?? 0);
  const todayWater = Number(todayCount ?? 0);
  const yesterdayWater = Number(yesterdayCount ?? 0);
  return {
    username: user,
    today,
    totalWater,
    todayWater,
    yesterdayWater,
    dailyGoal: DAILY_GOAL,
    wilting: isWilting({ yesterdayWater, todayWater, totalWater, dailyGoal: DAILY_GOAL }),
    stageIndex: stageFor(totalWater),
    customHabits: custom,
    wateredToday: watered,
    streak: currentStreak(profile),
    topGardeners: top.map((t) => ({ username: t.member, streak: t.score })),
  };
};

export const waterTree = async (user: string, rawHabit: string) => {
  const habit = cleanHabit(rawHabit);
  const custom = await getCustomHabits(user);
  const allowed = [...DEFAULT_HABITS, ...custom];
  if (!allowed.includes(habit)) {
    throw new Error('That habit is not on your list.');
  }

  const today = todayUTC();
  const key = userWatered(user, today);

  // hSetNX returns 0 if this habit was already logged today, so no double-watering.
  const isNew = await redis.hSetNX(key, habit, '1');
  if (isNew === 0) {
    throw new Error(`You already watered with "${habit}" today.`);
  }
  await redis.expire(key, TWO_DAYS);

  // First watering of the day updates the player's streak.
  const profile = await redis.hGetAll(userProfile(user));
  if (profile.lastDay !== today) {
    const streak = profile.lastDay === yesterdayUTC() ? Number(profile.streak ?? 0) + 1 : 1;
    await redis.hSet(userProfile(user), { streak: String(streak), lastDay: today });
    await redis.zAdd(STREAKS, { member: user, score: streak });
  }

  await Promise.all([redis.incrBy(TOTAL_WATER, 1), redis.incrBy(dayWater(today), 1)]);
  return getState(user);
};

export const addCustomHabit = async (user: string, rawHabit: string) => {
  const habit = cleanHabit(rawHabit);
  if (!habit) throw new Error('Type a habit first.');

  const custom = await getCustomHabits(user);
  const all = [...DEFAULT_HABITS, ...custom].map((h) => h.toLowerCase());
  if (all.includes(habit.toLowerCase())) throw new Error('You already have that habit.');
  if (custom.length >= MAX_CUSTOM_HABITS) {
    throw new Error(`You can add up to ${MAX_CUSTOM_HABITS} of your own habits.`);
  }

  await redis.hSet(userProfile(user), { customHabits: JSON.stringify([...custom, habit]) });
  return getState(user);
};

export const removeCustomHabit = async (user: string, rawHabit: string) => {
  const habit = cleanHabit(rawHabit);
  const custom = await getCustomHabits(user);
  await redis.hSet(userProfile(user), {
    customHabits: JSON.stringify(custom.filter((h) => h !== habit)),
  });
  return getState(user);
};
