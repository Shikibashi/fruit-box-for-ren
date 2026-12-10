import { useEffect, useRef } from 'react';
import { useAudioPlayer, useAudioPlayerStatus, type AudioPlayer } from 'expo-audio';
import type { GamePhase } from '../../store/gameStore';

const bgmSource = require('../../../assets/bgm.m4a');

/** Silence between BGM plays (track is ~2 min, longer than a full game). */
const BGM_GAP_MS = 3_000;

/** expo-audio players are mutable native objects; assignment is the documented API. */
function configureBgm(player: AudioPlayer) {
  player.loop = false;
  player.volume = 0.4;
}

/**
 * Background music only — no sound effects on combinations.
 * The track plays once, rests for BGM_GAP_MS, then plays again.
 */
export function useGameAudio(phase: GamePhase, soundEnabled: boolean) {
  const bgmPlayer = useAudioPlayer(bgmSource);
  const status = useAudioPlayerStatus(bgmPlayer);
  const gapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = phase === 'playing' && soundEnabled;

  const clearGap = () => {
    if (gapTimerRef.current) {
      clearTimeout(gapTimerRef.current);
      gapTimerRef.current = null;
    }
  };

  useEffect(() => {
    clearGap();
    try {
      configureBgm(bgmPlayer);
      if (active) {
        void bgmPlayer.seekTo(0);
        bgmPlayer.play();
      } else {
        bgmPlayer.pause();
      }
    } catch {
      // Ignore autoplay / audio context errors before user interaction
    }
    return clearGap;
  }, [bgmPlayer, active]);

  useEffect(() => {
    if (!status.didJustFinish || !active) return;
    clearGap();
    gapTimerRef.current = setTimeout(() => {
      gapTimerRef.current = null;
      try {
        void bgmPlayer.seekTo(0);
        bgmPlayer.play();
      } catch {
        // ignore
      }
    }, BGM_GAP_MS);
  }, [status.didJustFinish, active, bgmPlayer]);
}
