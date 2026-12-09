/// <reference types="jest" />
import worker, { Env, LeaderboardEntry } from '../index';

function createMockEnv(): Env {
  const store = new Map<string, { value: string; metadata?: LeaderboardEntry }>();
  return {
    ASSETS: {
      fetch: async () => new Response('Not found', { status: 404 }),
    },
    LEADERBOARD_KV: {
      get: async (key: string) => store.get(key)?.value ?? null,
      put: async (key: string, value: string, options?: { metadata?: LeaderboardEntry }) => {
        store.set(key, { value, metadata: options?.metadata });
      },
      list: async (options?: { prefix?: string }) => {
        const prefix = options?.prefix ?? '';
        const keys: Array<{ name: string; metadata?: LeaderboardEntry }> = [];
        for (const [k, v] of store.entries()) {
          if (k.startsWith(prefix)) {
            keys.push({ name: k, metadata: v.metadata });
          }
        }
        keys.sort((a, b) => a.name.localeCompare(b.name));
        return { keys };
      },
    },
  };
}

describe('worker endpoints & leaderboard', () => {
  it('serves /privacy, /support, and /app-ads.txt with HTTP 200', async () => {
    const env = createMockEnv();
    for (const path of ['/privacy', '/support', '/app-ads.txt']) {
      const res = await worker.fetch(new Request(`https://plumblines.uk${path}`), env);
      expect(res.status).toBe(200);
    }
  });

  it('rejects out-of-range and non-integer scores', async () => {
    const env = createMockEnv();
    for (const badScore of [0, -5, 171, 12.5, '10']) {
      const res = await worker.fetch(
        new Request('https://plumblines.uk/api/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
          body: JSON.stringify({ name: 'Ren', score: badScore }),
        }),
        env
      );
      expect(res.status).toBe(400);
    }
  });

  it('sanitizes HTML, URLs, and blocked words in player names', async () => {
    const env = createMockEnv();
    const res1 = await worker.fetch(
      new Request('https://plumblines.uk/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
        body: JSON.stringify({ name: '<b>Ren</b> https://evil.com', score: 42 }),
      }),
      env
    );
    expect(res1.status).toBe(200);
    const data1 = (await res1.json()) as { entries: LeaderboardEntry[] };
    expect(data1.entries[0].name).toBe('Ren');

    const res2 = await worker.fetch(
      new Request('https://plumblines.uk/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.2' },
        body: JSON.stringify({ name: 'badfuckword', score: 50 }),
      }),
      env
    );
    expect(res2.status).toBe(200);
    const data2 = (await res2.json()) as { entries: LeaderboardEntry[] };
    expect(data2.entries[0].name).toBe('Player');
  });

  it('preserves all entries under concurrent POSTs without overwriting', async () => {
    const env = createMockEnv();
    const requests = [1, 2, 3, 4, 5].map((n) =>
      worker.fetch(
        new Request('https://plumblines.uk/api/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.0.1.${n}` },
          body: JSON.stringify({ name: `Player${n}`, score: n * 10 }),
        }),
        env
      )
    );
    await Promise.all(requests);

    const getRes = await worker.fetch(new Request('https://plumblines.uk/api/leaderboard'), env);
    const data = (await getRes.json()) as { entries: LeaderboardEntry[] };
    expect(data.entries).toHaveLength(5);
    expect(data.entries.map((e) => e.score)).toEqual([50, 40, 30, 20, 10]);
  });

  it('rate-limits rapid repeat submissions from the same IP', async () => {
    const env = createMockEnv();
    const makeReq = () =>
      worker.fetch(
        new Request('https://plumblines.uk/api/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.9.9' },
          body: JSON.stringify({ name: 'Ren', score: 30 }),
        }),
        env
      );

    expect((await makeReq()).status).toBe(200);
    expect((await makeReq()).status).toBe(429);
  });
});
