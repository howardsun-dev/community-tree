// Seasons and wilting: pure helpers shared by the server and the client.

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type LeafPalette = {
  leaf: string;
  leafLight: string;
  /** Small accents in the canopy: blossoms, fruit, falling leaves or snow. */
  accent: string;
};

// Northern-hemisphere seasons by month, using the game's UTC day (YYYY-MM-DD).
export const seasonFor = (day: string): Season => {
  const month = Number(day.slice(5, 7)); // 1–12
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
};

export const SEASON_LABEL: Record<Season, string> = {
  spring: '🌸 Spring',
  summer: '☀️ Summer',
  autumn: '🍂 Autumn',
  winter: '❄️ Winter',
};

export const SEASON_PALETTE: Record<Season, LeafPalette> = {
  spring: { leaf: '#4caf50', leafLight: '#8bd17c', accent: '#f7a8c4' },
  summer: { leaf: '#2e7d32', leafLight: '#43a047', accent: '#e53935' },
  autumn: { leaf: '#d9822b', leafLight: '#f2b134', accent: '#b5401f' },
  winter: { leaf: '#2f6b5a', leafLight: '#5f8f80', accent: '#ffffff' },
};

// Dry, faded leaves for a thirsty tree.
export const WILTED_PALETTE: LeafPalette = {
  leaf: '#9a8f4a',
  leafLight: '#b5a86a',
  accent: '#8a6d3b',
};

/**
 * The tree wilts when the community missed yesterday's goal. It perks back up
 * as soon as today's goal is reached. A brand-new tree (no water before today)
 * never wilts, so a fresh install doesn't start out sad.
 */
export const isWilting = ({
  yesterdayWater,
  todayWater,
  totalWater,
  dailyGoal,
}: {
  yesterdayWater: number;
  todayWater: number;
  totalWater: number;
  dailyGoal: number;
}) => {
  const hadWaterBeforeToday = totalWater - todayWater > 0;
  return (
    hadWaterBeforeToday && yesterdayWater < dailyGoal && todayWater < dailyGoal
  );
};
