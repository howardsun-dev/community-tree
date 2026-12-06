import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { seasonFor } from '../shared/season';
import { Tree } from './Tree';

// The small preview shown in the Reddit feed. Tapping opens the full game.
export const Splash = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gradient-to-b from-sky-100 to-green-50 p-4 dark:from-gray-900 dark:to-gray-800">
    <div className="w-40">
      <Tree stage={3} progress={0.4} season={seasonFor(new Date().toISOString().slice(0, 10))} />
    </div>
    <h1 className="text-center text-xl font-bold text-gray-900 dark:text-white">
      Hey {context.username ?? 'gardener'} 🌱 the tree is thirsty!
    </h1>
    <p className="text-center text-sm text-gray-600 dark:text-gray-300">
      Do a habit, water the tree, and grow it together.
    </p>
    <button
      className="h-10 rounded-full bg-green-600 px-5 font-semibold text-white transition-colors hover:bg-green-700"
      onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
    >
      💧 Water the tree
    </button>
  </div>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
