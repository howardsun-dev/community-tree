import { describe, expect, it } from 'vitest';
import { isWilting, seasonFor } from './season';

describe('seasonFor', () => {
  it.each([
    ['2026-01-15', 'winter'],
    ['2026-02-28', 'winter'],
    ['2026-03-01', 'spring'],
    ['2026-05-31', 'spring'],
    ['2026-06-01', 'summer'],
    ['2026-08-31', 'summer'],
    ['2026-09-01', 'autumn'],
    ['2026-11-30', 'autumn'],
    ['2026-12-01', 'winter'],
  ])('%s is %s', (day, season) => {
    expect(seasonFor(day)).toBe(season);
  });
});

describe('isWilting', () => {
  const base = {
    yesterdayWater: 5,
    todayWater: 0,
    totalWater: 50,
    dailyGoal: 20,
  };

  it('wilts when yesterday missed the goal', () => {
    expect(isWilting(base)).toBe(true);
  });

  it('does not wilt when yesterday met the goal', () => {
    expect(isWilting({ ...base, yesterdayWater: 20 })).toBe(false);
  });

  it('recovers once today reaches the goal', () => {
    expect(isWilting({ ...base, todayWater: 19, totalWater: 69 })).toBe(true);
    expect(isWilting({ ...base, todayWater: 20, totalWater: 70 })).toBe(false);
  });

  it('never wilts a brand-new tree', () => {
    expect(
      isWilting({
        yesterdayWater: 0,
        todayWater: 3,
        totalWater: 3,
        dailyGoal: 20,
      })
    ).toBe(false);
  });
});
