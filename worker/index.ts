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

function htmlResponse(html: string): Response {
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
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
<h2>Leaderboard</h2>
<p>If you choose to save a score to the global leaderboard, the display name you enter and your numeric score are stored on Cloudflare KV.</p>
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/privacy') {
      return htmlResponse(PRIVACY_HTML);
    }
    if (url.pathname === '/support') {
      return htmlResponse(SUPPORT_HTML);
    }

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
