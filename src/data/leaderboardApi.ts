import { Platform } from 'react-native';
import type { LeaderboardEntry } from './storage';

const API_URL =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  window.location.hostname.includes('plumblines.uk')
    ? '/api/leaderboard'
    : 'https://plumblines.uk/api/leaderboard';

export async function fetchLiveLeaderboard(): Promise<LeaderboardEntry[] | null> {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) return null;
    const data = (await res.json()) as { entries?: unknown };
    return Array.isArray(data.entries) ? (data.entries as LeaderboardEntry[]) : null;
  } catch {
    return null;
  }
}

export async function postLiveScore(
  name: string,
  score: number
): Promise<LeaderboardEntry[] | null> {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, score }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { entries?: unknown };
    return Array.isArray(data.entries) ? (data.entries as LeaderboardEntry[]) : null;
  } catch {
    return null;
  }
}
