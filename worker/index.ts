export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  date: string;
}

export interface KVListResult {
  keys: Array<{ name: string; metadata?: LeaderboardEntry }>;
}

export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  LEADERBOARD_KV: {
    get: (key: string) => Promise<string | null>;
    put: (
      key: string,
      value: string,
      options?: { expirationTtl?: number; metadata?: LeaderboardEntry }
    ) => Promise<void>;
    list: (options?: { prefix?: string; limit?: number }) => Promise<KVListResult>;
  };
  APP_ADS_TXT?: string;
}

const ENTRY_PREFIX = 'entry:';
const RATE_LIMIT_PREFIX = 'rl:';
const RATE_LIMIT_MS = 15_000;

const BLOCKED_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'cunt',
  'dick',
  'pussy',
  'nigger',
  'nigga',
  'faggot',
  'slut',
  'whore',
];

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

function htmlResponse(html: string): Response {
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

export function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Player';
  const stripped = raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);

  if (!stripped) return 'Player';

  const lower = stripped.toLowerCase();
  if (BLOCKED_WORDS.some((w) => lower.includes(w))) {
    return 'Player';
  }
  return stripped;
}

const PRIVACY_HTML = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacy Policy — Ren's Apple Game</title>
<style>body{font-family:-apple-system,system-ui,sans-serif;max-width:680px;margin:40px auto;padding:0 20px;line-height:1.6;color:#222}h1{color:#009E3D}</style></head>
<body>
<h1>Privacy Policy — Ren's Apple Game</h1>
<p><strong>Effective Date:</strong> December 9, 2026</p>
<p>Ren's Apple Game is a number-matching puzzle game. We respect your privacy and collect only the minimum data needed to run the game and display ads.</p>
<h2>Local Storage</h2>
<p>Your personal best score, color preference, audio setting, and orientation preference are stored locally on your device.</p>
<h2>Advertising (Mobile App)</h2>
<p>The iOS and Android apps use Google AdMob to display banner advertisements outside of active gameplay. Where required, Google's User Messaging Platform (UMP) asks for your consent, and iOS App Tracking Transparency (ATT) asks for permission before using your device advertising identifier (IDFA). You can play the game even if you decline tracking.</p>
<h2>Leaderboard &amp; Abuse Prevention</h2>
<p>If you choose to save a score to the global leaderboard, the display name you enter and your numeric score are stored in Cloudflare KV. To prevent spam, your IP address is temporarily stored in Cloudflare KV for 60 seconds strictly for rate limiting. To report an inappropriate leaderboard name or request removal, please visit <a href="/support">Support</a>.</p>
<h2>Contact</h2>
<p>Questions? Visit <a href="/support">Support</a>.</p>
</body></html>`;

const SUPPORT_HTML = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Support — Ren's Apple Game</title>
<style>body{font-family:-apple-system,system-ui,sans-serif;max-width:680px;margin:40px auto;padding:0 20px;line-height:1.6;color:#222}h1{color:#009E3D}</style></head>
<body>
<h1>Support — Ren's Apple Game</h1>
<h2>How to Play</h2>
<p>Drag a rectangle around apples whose numbers add up to <strong>10</strong>. You earn 1 point per cleared apple. Each round lasts <strong>120 seconds</strong>.</p>
<h2>Need Help?</h2>
<p>Report bugs or request help on <a href="https://github.com/Shikibashi/fruit-box-for-ren/issues">GitHub Issues</a>.</p>
</body></html>`;

async function readTopEntries(kv: Env['LEADERBOARD_KV']): Promise<LeaderboardEntry[]> {
  const list = await kv.list({ prefix: ENTRY_PREFIX, limit: 20 });
  const entries: LeaderboardEntry[] = [];
  for (const key of list.keys) {
    if (key.metadata && typeof key.metadata.score === 'number') {
      entries.push(key.metadata);
    }
  }
  return entries.sort((a, b) => b.score - a.score).slice(0, 20);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/privacy') {
      return htmlResponse(PRIVACY_HTML);
    }
    if (url.pathname === '/support') {
      return htmlResponse(SUPPORT_HTML);
    }
    if (url.pathname === '/app-ads.txt') {
      const body =
        env.APP_ADS_TXT?.trim() ||
        '# Replace with your Google AdMob publisher line:\n# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0\n';
      return new Response(body, {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    if (url.pathname === '/api/leaderboard') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      if (request.method === 'GET') {
        const entries = await readTopEntries(env.LEADERBOARD_KV);
        return jsonResponse({ entries });
      }

      if (request.method === 'POST') {
        try {
          const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
          const rlKey = `${RATE_LIMIT_PREFIX}${ip}`;
          const lastRaw = await env.LEADERBOARD_KV.get(rlKey);
          const now = Date.now();
          if (lastRaw && now - Number(lastRaw) < RATE_LIMIT_MS) {
            return jsonResponse({ error: 'Rate limit exceeded. Try again shortly.' }, 429);
          }

          const body = (await request.json()) as { name?: unknown; score?: unknown };
          if (
            typeof body.score !== 'number' ||
            !Number.isInteger(body.score) ||
            body.score < 1 ||
            body.score > 170
          ) {
            return jsonResponse({ error: 'Invalid score' }, 400);
          }

          const name = sanitizeName(body.name);
          const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
          const entry: LeaderboardEntry = {
            id,
            name,
            score: body.score,
            date: new Date(now).toISOString().slice(0, 10),
          };

          const invertedScore = String(170 - body.score).padStart(3, '0');
          await Promise.all([
            env.LEADERBOARD_KV.put(`${ENTRY_PREFIX}${invertedScore}:${id}`, '1', {
              metadata: entry,
            }),
            env.LEADERBOARD_KV.put(rlKey, String(now), { expirationTtl: 60 }),
          ]);

          const entries = await readTopEntries(env.LEADERBOARD_KV);
          return jsonResponse({ entries });
        } catch {
          return jsonResponse({ error: 'Invalid request body' }, 400);
        }
      }

      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    return env.ASSETS.fetch(request);
  },
};
