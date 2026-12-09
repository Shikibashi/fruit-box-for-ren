import { useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import type { GamePhase } from '../../store/gameStore';

const KEY_COMPLETED_ROUNDS = 'fruitbox:completedRounds';
const KEY_REVIEW_REQUESTED = 'fruitbox:reviewRequested';
const ROUNDS_BEFORE_REVIEW = 3;

export function useStoreReview(phase: GamePhase): void {
  const prevPhaseRef = useRef<GamePhase>(phase);

  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = phase;

    if (prevPhase !== 'playing' || phase !== 'gameover') return;

    async function maybeRequestReview() {
      try {
        const requested = await AsyncStorage.getItem(KEY_REVIEW_REQUESTED);
        if (requested === 'true') return;

        const rawCount = await AsyncStorage.getItem(KEY_COMPLETED_ROUNDS);
        const count = (rawCount ? parseInt(rawCount, 10) || 0 : 0) + 1;
        await AsyncStorage.setItem(KEY_COMPLETED_ROUNDS, String(count));

        if (count >= ROUNDS_BEFORE_REVIEW && (await StoreReview.hasAction())) {
          await AsyncStorage.setItem(KEY_REVIEW_REQUESTED, 'true');
          await StoreReview.requestReview();
        }
      } catch {
        // Ignore review prompt errors
      }
    }

    void maybeRequestReview();
  }, [phase]);
}
