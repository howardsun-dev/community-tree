import { Hono, type Context } from 'hono';
import { reddit } from '@devvit/web/server';
import type {
  AddHabitRequest,
  ErrorResponse,
  GameState,
  RemoveHabitRequest,
  WaterRequest,
} from '../../shared/api';
import { addCustomHabit, getState, removeCustomHabit, waterTree } from '../core/garden';

export const api = new Hono();

const fail = (c: Context, error: unknown, status: 400 | 401 = 400) =>
  c.json<ErrorResponse>(
    { status: 'error', message: error instanceof Error ? error.message : 'Something went wrong' },
    status
  );

// Logged-out viewers can see the tree but can't water it.
const requireUser = async () => {
  const username = await reddit.getCurrentUsername();
  if (!username) throw new Error('Log in to water the tree.');
  return username;
};

api.get('/state', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    return c.json<GameState>(await getState(username));
  } catch (error) {
    return fail(c, error);
  }
});

api.post('/water', async (c) => {
  try {
    const user = await requireUser();
    const { habit } = await c.req.json<WaterRequest>();
    return c.json<GameState>(await waterTree(user, habit ?? ''));
  } catch (error) {
    return fail(c, error);
  }
});

api.post('/habits/add', async (c) => {
  try {
    const user = await requireUser();
    const { habit } = await c.req.json<AddHabitRequest>();
    return c.json<GameState>(await addCustomHabit(user, habit ?? ''));
  } catch (error) {
    return fail(c, error);
  }
});

api.post('/habits/remove', async (c) => {
  try {
    const user = await requireUser();
    const { habit } = await c.req.json<RemoveHabitRequest>();
    return c.json<GameState>(await removeCustomHabit(user, habit ?? ''));
  } catch (error) {
    return fail(c, error);
  }
});
