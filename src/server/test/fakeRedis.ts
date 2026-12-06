// A tiny in-memory stand-in for Devvit Redis, covering only the commands the
// game uses. Good enough for unit tests; not a full Redis implementation.

type ZMember = { member: string; score: number };

export const createFakeRedis = () => {
  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const zsets = new Map<string, Map<string, number>>();
  const ttls = new Map<string, number>();

  const hash = (key: string) => {
    let h = hashes.get(key);
    if (!h) hashes.set(key, (h = new Map()));
    return h;
  };
  const zset = (key: string) => {
    let z = zsets.get(key);
    if (!z) zsets.set(key, (z = new Map()));
    return z;
  };

  return {
    /** Seconds-until-expiry recorded by `expire`, for assertions. */
    ttls,
    reset() {
      strings.clear();
      hashes.clear();
      zsets.clear();
      ttls.clear();
    },
    async get(key: string) {
      return strings.get(key);
    },
    async set(key: string, value: string) {
      strings.set(key, value);
      return 'OK';
    },
    async incrBy(key: string, by: number) {
      const next = Number(strings.get(key) ?? 0) + by;
      strings.set(key, String(next));
      return next;
    },
    async expire(key: string, seconds: number) {
      ttls.set(key, seconds);
    },
    async hGet(key: string, field: string) {
      return hashes.get(key)?.get(field);
    },
    async hGetAll(key: string) {
      return Object.fromEntries(hashes.get(key) ?? []);
    },
    async hKeys(key: string) {
      return [...(hashes.get(key)?.keys() ?? [])];
    },
    async hSet(key: string, values: Record<string, string>) {
      const h = hash(key);
      let added = 0;
      for (const [field, value] of Object.entries(values)) {
        if (!h.has(field)) added++;
        h.set(field, value);
      }
      return added;
    },
    async hSetNX(key: string, field: string, value: string) {
      const h = hash(key);
      if (h.has(field)) return 0;
      h.set(field, value);
      return 1;
    },
    async hDel(key: string, fields: string[]) {
      const h = hashes.get(key);
      let removed = 0;
      for (const f of fields) if (h?.delete(f)) removed++;
      return removed;
    },
    async zAdd(key: string, ...members: ZMember[]) {
      const z = zset(key);
      for (const { member, score } of members) z.set(member, score);
      return members.length;
    },
    async zRange(
      key: string,
      start: number,
      stop: number,
      options?: { reverse?: boolean; by: 'rank' | 'score' | 'lex' }
    ) {
      const sorted = [...(zsets.get(key) ?? [])]
        .map(([member, score]) => ({ member, score }))
        .sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));
      if (options?.reverse) sorted.reverse();
      return sorted.slice(start, stop + 1);
    },
  };
};

export type FakeRedis = ReturnType<typeof createFakeRedis>;
