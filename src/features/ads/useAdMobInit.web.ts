import { useCallback } from 'react';
import type { AdMobConsentState } from './useAdMobInit';

export function useAdMobInit(): AdMobConsentState {
  const showPrivacyOptions = useCallback(async () => {}, []);
  return {
    canRequestAds: false,
    isPrivacyOptionsRequired: false,
    showPrivacyOptions,
  };
}
