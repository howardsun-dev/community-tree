import { reddit } from '@devvit/web/server';
import { todayUTC } from './garden';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: `🌱 Water the Community Tree: ${todayUTC()}`,
  });
};
