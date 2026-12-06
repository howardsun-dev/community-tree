// Types shared between the client (webview) and the server.

export const DEFAULT_HABITS = ['Move', 'Read', 'Hydrate', 'Focus', 'Sleep'] as const;

// Each player can add up to this many of their own habits.
export const MAX_CUSTOM_HABITS = 3;
export const MAX_HABIT_LENGTH = 24;

// How much community water the tree needs to reach each stage.
export const TREE_STAGES = [
  { name: 'Seed', water: 0 },
  { name: 'Sprout', water: 10 },
  { name: 'Sapling', water: 30 },
  { name: 'Young tree', water: 75 },
  { name: 'Big tree', water: 150 },
  { name: 'Blossoming tree', water: 300 },
] as const;

// How many waterings the community aims for each day.
export const DAILY_GOAL = 20;

export type Gardener = {
  username: string;
  streak: number;
};

export type GameState = {
  username: string;
  today: string; // YYYY-MM-DD (UTC)
  totalWater: number;
  todayWater: number;
  yesterdayWater: number;
  dailyGoal: number;
  wilting: boolean; // yesterday's goal was missed and today's isn't met yet
  stageIndex: number;
  customHabits: string[];
  wateredToday: string[]; // habits this player already did today
  streak: number;
  topGardeners: Gardener[];
};

export type WaterRequest = { habit: string };
export type AddHabitRequest = { habit: string };
export type RemoveHabitRequest = { habit: string };

export type ErrorResponse = { status: 'error'; message: string };
