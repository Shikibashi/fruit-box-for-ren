interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  date: string;
}

interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  LEADERBOARD_KV: {
    get: (key: string) => Promise<string | null>;
    put: (key: string, value: string) => Promise<void>;
  };
}

const KV_KEY = 'top_scores';
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

async function readEntries(kv: Env['LEADERBOARD_KV']): Promise<LeaderboardEntry[]> {
  const raw = await kv.get(KV_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/leaderboard') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      if (request.method === 'GET') {
        const entries = await readEntries(env.LEADERBOARD_KV);
        return jsonResponse({ entries });
      }

      if (request.method === 'POST') {
        try {
          const body = (await request.json()) as { name?: unknown; score?: unknown };
          const score = typeof body.score === 'number' ? Math.floor(body.score) : 0;
          if (!Number.isFinite(score) || score < 1 || score > 170) {
            return jsonResponse({ error: 'Invalid score' }, 400);
          }

          const rawName = typeof body.name === 'string' ? body.name.trim() : '';
          const name = rawName.slice(0, 16) || 'Ren';

          const entry: LeaderboardEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name,
            score,
            date: new Date().toISOString().slice(0, 10),
          };

          const existing = await readEntries(env.LEADERBOARD_KV);
          const next = [...existing, entry]
            .sort((a, b) => b.score - a.score)
            .slice(0, 20);

          await env.LEADERBOARD_KV.put(KV_KEY, JSON.stringify(next));
          return jsonResponse({ entries: next });
        } catch {
          return jsonResponse({ error: 'Invalid request body' }, 400);
        }
      }

      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    return env.ASSETS.fetch(request);
  },
};
