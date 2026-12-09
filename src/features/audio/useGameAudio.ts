import { useCallback, useEffect } from 'react';
import { useAudioPlayer } from 'expo-audio';
import type { GamePhase } from '../../store/gameStore';

const bgmSource = require('../../../assets/bgm.wav');
const popSource = require('../../../assets/pop.wav');

export function useGameAudio(phase: GamePhase, bgmEnabled: boolean) {
  const bgmPlayer = useAudioPlayer(bgmSource);
  const popPlayer = useAudioPlayer(popSource);

  useEffect(() => {
    try {
      bgmPlayer.loop = true;
      bgmPlayer.volume = 0.45;
      if (phase === 'playing' && bgmEnabled) {
        bgmPlayer.play();
      } else {
        bgmPlayer.pause();
      }
    } catch {
      // Ignore autoplay / audio context errors before user interaction
    }
  }, [bgmPlayer, phase, bgmEnabled]);

  const playPop = useCallback(() => {
    if (!bgmEnabled) return;
    try {
      void popPlayer.seekTo(0);
      popPlayer.play();
    } catch {
      // Ignore audio playback errors
    }
  }, [popPlayer, bgmEnabled]);

  return { playPop };
}
