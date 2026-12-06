import { useCallback, useEffect, useState } from 'react';
import type { ErrorResponse, GameState } from '../../shared/api';

const call = async (path: string, body?: object): Promise<GameState> => {
  const res = await fetch(
    `/api/${path}`,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { method: 'GET' }
  );
  const data = (await res.json()) as GameState | ErrorResponse;
  if (!res.ok || 'status' in data) {
    throw new Error('message' in data ? data.message : `HTTP ${res.status}`);
  }
  return data;
};

export const useGarden = () => {
  const [state, setState] = useState<GameState | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    call('state')
      .then(setState)
      .catch((e: Error) => setMessage(e.message));
  }, []);

  const run = useCallback(async (path: string, body: object) => {
    setBusy(true);
    setMessage(null);
    try {
      setState(await call(path, body));
      return true;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong');
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return {
    state,
    message,
    busy,
    water: (habit: string) => run('water', { habit }),
    addHabit: (habit: string) => run('habits/add', { habit }),
    removeHabit: (habit: string) => run('habits/remove', { habit }),
  } as const;
};
