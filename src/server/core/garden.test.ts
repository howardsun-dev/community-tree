import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DAILY_GOAL,
  MAX_CUSTOM_HABITS,
  MAX_HABIT_LENGTH,
  TREE_STAGES,
} from '../../shared/api';
import { createFakeRedis } from '../test/fakeRedis';

const fake = vi.hoisted(() => ({ redis: undefined as unknown }));
vi.mock('@devvit/web/server', () => ({
  get redis() {
    return fake.redis;
  },
}));

const redis = createFakeRedis();
fake.redis = redis;

const {
  addCustomHabit,
  cleanHabit,
  getState,
  removeCustomHabit,
  stageFor,
  todayUTC,
  waterTree,
} = await import('./garden');

/** Move the clock to a UTC time, e.g. at('2026-12-06T23:59:59Z'). */
const at = (iso: string) => vi.setSystemTime(new Date(iso));

beforeEach(() => {
  redis.reset();
  vi.useFakeTimers({ toFake: ['Date'] });
  at('2026-12-06T12:00:00Z');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('helpers', () => {
  it('todayUTC uses the UTC date, not local time', () => {
    expect(todayUTC(new Date('2026-12-06T23:59:59.999Z'))).toBe('2026-12-06');
    expect(todayUTC(new Date('2026-12-07T00:00:00.000Z'))).toBe('2026-12-07');
    // 8 PM in New York on Dec 6 is already Dec 7 in UTC.
    expect(todayUTC(new Date('2026-12-06T20:00:00-05:00'))).toBe('2026-12-07');
  });

  it('stageFor picks the highest stage the water has reached', () => {
    expect(stageFor(0)).toBe(0);
    TREE_STAGES.forEach((stage, i) => {
      expect(stageFor(stage.water)).toBe(i);
      if (stage.water > 0) expect(stageFor(stage.water - 1)).toBe(i - 1);
    });
    expect(stageFor(1_000_000)).toBe(TREE_STAGES.length - 1);
  });

  it('cleanHabit collapses whitespace and caps the length', () => {
    expect(cleanHabit('  Go   for a\n walk  ')).toBe('Go for a walk');
    expect(cleanHabit('x'.repeat(100))).toHaveLength(MAX_HABIT_LENGTH);
  });
});

describe('watering', () => {
  it('adds one water to the tree and to today', async () => {
    const state = await waterTree('alice', 'Move');
    expect(state.totalWater).toBe(1);
    expect(state.todayWater).toBe(1);
    expect(state.wateredToday).toEqual(['Move']);
    expect(state.dailyGoal).toBe(DAILY_GOAL);
  });

  it('lets each habit water only once per day', async () => {
    await waterTree('alice', 'Move');
    await expect(waterTree('alice', 'Move')).rejects.toThrow(
      'already watered with "Move"'
    );
    const state = await getState('alice');
    expect(state.totalWater).toBe(1);
  });

  it('lets different habits and different players all water', async () => {
    await waterTree('alice', 'Move');
    await waterTree('alice', 'Read');
    await waterTree('bob', 'Move');
    const alice = await getState('alice');
    const bob = await getState('bob');
    expect(alice.totalWater).toBe(3);
    expect(alice.todayWater).toBe(3);
    expect(alice.wateredToday.sort()).toEqual(['Move', 'Read']);
    expect(bob.wateredToday).toEqual(['Move']);
  });

  it('cleans the habit name before matching it', async () => {
    const state = await waterTree('alice', '  Hydrate ');
    expect(state.wateredToday).toEqual(['Hydrate']);
  });

  it('rejects habits that are not on the player list', async () => {
    await expect(waterTree('alice', 'Juggle')).rejects.toThrow(
      'not on your list'
    );
    expect((await getState('alice')).totalWater).toBe(0);
  });

  it('accepts the player’s own custom habits', async () => {
    await addCustomHabit('alice', 'Juggle');
    const state = await waterTree('alice', 'Juggle');
    expect(state.totalWater).toBe(1);
  });

  it('grows the tree through its stages', async () => {
    const habits = ['Move', 'Read', 'Hydrate', 'Focus', 'Sleep'];
    for (let i = 0; i < 2; i++) {
      for (const habit of habits) await waterTree(`player${i}`, habit);
    }
    const state = await getState('player0');
    expect(state.totalWater).toBe(10);
    expect(state.stageIndex).toBe(1); // Sprout
  });

  it('expires the per-day watered list after two days', async () => {
    await waterTree('alice', 'Move');
    expect(redis.ttls.get('user:alice:watered:2026-12-06')).toBe(60 * 60 * 48);
  });
});

describe('midnight UTC reset', () => {
  it('lets the same habit water again right after midnight UTC', async () => {
    at('2026-12-06T23:59:59Z');
    await waterTree('alice', 'Move');
    await expect(waterTree('alice', 'Move')).rejects.toThrow();

    at('2026-12-07T00:00:00Z');
    const state = await waterTree('alice', 'Move');
    expect(state.today).toBe('2026-12-07');
    expect(state.wateredToday).toEqual(['Move']);
  });

  it('starts the daily goal from zero but keeps the total', async () => {
    at('2026-12-06T22:00:00Z');
    await waterTree('alice', 'Move');
    await waterTree('alice', 'Read');

    at('2026-12-07T00:00:01Z');
    const before = await getState('alice');
    expect(before.todayWater).toBe(0);
    expect(before.wateredToday).toEqual([]);
    expect(before.totalWater).toBe(2);

    const after = await waterTree('alice', 'Move');
    expect(after.todayWater).toBe(1);
    expect(after.totalWater).toBe(3);
  });

  it('follows UTC even when the player’s evening is the next UTC day', async () => {
    at('2026-12-06T20:00:00-05:00'); // 01:00 UTC on Dec 7
    const state = await waterTree('alice', 'Move');
    expect(state.today).toBe('2026-12-07');
  });
});

describe('streaks', () => {
  it('starts at 1 on the first watering and only counts once per day', async () => {
    await waterTree('alice', 'Move');
    const state = await waterTree('alice', 'Read');
    expect(state.streak).toBe(1);
  });

  it('grows by one for each consecutive day', async () => {
    at('2026-12-06T09:00:00Z');
    await waterTree('alice', 'Move');
    at('2026-12-07T09:00:00Z');
    await waterTree('alice', 'Move');
    at('2026-12-08T09:00:00Z');
    const state = await waterTree('alice', 'Move');
    expect(state.streak).toBe(3);
  });

  it('counts back-to-back days across midnight UTC', async () => {
    at('2026-12-06T23:59:59Z');
    await waterTree('alice', 'Move');
    at('2026-12-07T00:00:00Z');
    const state = await waterTree('alice', 'Move');
    expect(state.streak).toBe(2);
  });

  it('stays visible the day after, before the player waters', async () => {
    at('2026-12-06T09:00:00Z');
    await waterTree('alice', 'Move');
    at('2026-12-07T23:00:00Z');
    expect((await getState('alice')).streak).toBe(1);
  });

  it('shows 0 once a full day is missed', async () => {
    at('2026-12-06T09:00:00Z');
    await waterTree('alice', 'Move');
    at('2026-12-08T00:00:00Z');
    expect((await getState('alice')).streak).toBe(0);
  });

  it('restarts at 1 after a missed day', async () => {
    at('2026-12-05T09:00:00Z');
    await waterTree('alice', 'Move');
    at('2026-12-06T09:00:00Z');
    await waterTree('alice', 'Move');
    at('2026-12-08T09:00:00Z');
    const state = await waterTree('alice', 'Move');
    expect(state.streak).toBe(1);
  });

  it('counts across month and year boundaries', async () => {
    at('2026-12-31T12:00:00Z');
    await waterTree('alice', 'Move');
    at('2027-01-01T12:00:00Z');
    const state = await waterTree('alice', 'Move');
    expect(state.streak).toBe(2);
  });

  it('ranks the top gardeners by streak', async () => {
    at('2026-12-05T09:00:00Z');
    await waterTree('alice', 'Move');
    at('2026-12-06T09:00:00Z');
    await waterTree('alice', 'Move');
    await waterTree('bob', 'Move');
    const state = await getState('bob');
    expect(state.topGardeners).toEqual([
      { username: 'alice', streak: 2 },
      { username: 'bob', streak: 1 },
    ]);
  });
});

describe('custom habits', () => {
  it('adds and removes a habit', async () => {
    expect((await addCustomHabit('alice', 'Stretch')).customHabits).toEqual([
      'Stretch',
    ]);
    expect((await removeCustomHabit('alice', 'Stretch')).customHabits).toEqual(
      []
    );
  });

  it('rejects empty and duplicate habits', async () => {
    await expect(addCustomHabit('alice', '   ')).rejects.toThrow(
      'Type a habit first'
    );
    await expect(addCustomHabit('alice', 'move')).rejects.toThrow(
      'already have'
    );
    await addCustomHabit('alice', 'Stretch');
    await expect(addCustomHabit('alice', 'STRETCH')).rejects.toThrow(
      'already have'
    );
  });

  it(`caps custom habits at ${MAX_CUSTOM_HABITS}`, async () => {
    for (let i = 0; i < MAX_CUSTOM_HABITS; i++)
      await addCustomHabit('alice', `Habit ${i}`);
    await expect(addCustomHabit('alice', 'One more')).rejects.toThrow(
      `up to ${MAX_CUSTOM_HABITS}`
    );
  });

  it('ignores a corrupted custom habit list', async () => {
    await redis.hSet('user:alice:profile', { customHabits: '{not json' });
    expect((await getState('alice')).customHabits).toEqual([]);
  });
});
