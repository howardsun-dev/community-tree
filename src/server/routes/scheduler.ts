import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import { createDailyPost } from '../core/post';

export const scheduler = new Hono();

// Runs every day at 00:00 UTC (see "scheduler" in devvit.json), right after
// the daily reset, so each day starts with a fresh tree post.
scheduler.post('/daily-post', async (c) => {
  try {
    const { postId, created } = await createDailyPost();
    const verb = created ? 'Created' : 'Already had';
    console.log(
      `${verb} daily tree post ${postId} in r/${context.subredditName}`
    );
    return c.json({ status: 'success', postId, created }, 200);
  } catch (error) {
    console.error(`Error creating daily post: ${error}`);
    return c.json(
      { status: 'error', message: 'Failed to create daily post' },
      400
    );
  }
});
