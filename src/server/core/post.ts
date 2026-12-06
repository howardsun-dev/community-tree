import { reddit, redis } from '@devvit/web/server';
import { todayUTC } from './garden';

// day (YYYY-MM-DD, UTC) -> post id of that day's automatic tree post
const DAILY_POSTS = 'posts:daily';
const PENDING = 'pending';

export const createPost = async (day = todayUTC()) => {
  return await reddit.submitCustomPost({
    title: `🌱 Water the Community Tree: ${day}`,
  });
};

export type DailyPostResult = { postId: string; created: boolean };

/**
 * Creates today's tree post at most once per UTC day.
 * The scheduler and the install trigger can both call this safely: whoever
 * claims the day first creates the post, everyone else gets the existing id.
 */
export const createDailyPost = async (
  day = todayUTC()
): Promise<DailyPostResult> => {
  const claimed = await redis.hSetNX(DAILY_POSTS, day, PENDING);
  if (claimed === 0) {
    const existing = await redis.hGet(DAILY_POSTS, day);
    if (existing && existing !== PENDING)
      return { postId: existing, created: false };
    throw new Error(`Today's post (${day}) is already being created.`);
  }

  try {
    const post = await createPost(day);
    await redis.hSet(DAILY_POSTS, { [day]: post.id });
    return { postId: post.id, created: true };
  } catch (error) {
    // Release the claim so a retry (or a moderator) can try again.
    await redis.hDel(DAILY_POSTS, [day]);
    throw error;
  }
};
