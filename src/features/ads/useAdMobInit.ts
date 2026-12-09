import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
} from 'react-native-google-mobile-ads';

export interface AdMobConsentState {
  canRequestAds: boolean;
  isPrivacyOptionsRequired: boolean;
  showPrivacyOptions: () => Promise<void>;
}

export function useAdMobInit(): AdMobConsentState {
  const [canRequestAds, setCanRequestAds] = useState(false);
  const [isPrivacyOptionsRequired, setIsPrivacyOptionsRequired] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    async function initAds() {
      try {
        const consentInfo = await AdsConsent.gatherConsent();
        if (!mounted) return;

        setIsPrivacyOptionsRequired(
          consentInfo.privacyOptionsRequirementStatus ===
            AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
        );

        if (Platform.OS === 'ios') {
          await requestTrackingPermissionsAsync();
        }

        if (consentInfo.canRequestAds) {
          if (!initializedRef.current) {
            initializedRef.current = true;
            await mobileAds().initialize();
          }
          if (mounted) {
            setCanRequestAds(true);
          }
        }
      } catch {
        // Native module or consent form may be unavailable in Expo Go; keep gameplay functional
      }
    }

    void initAds();
    return () => {
      mounted = false;
    };
  }, []);

  const showPrivacyOptions = useCallback(async () => {
    try {
      const updated = await AdsConsent.showPrivacyOptionsForm();
      setIsPrivacyOptionsRequired(
        updated.privacyOptionsRequirementStatus ===
          AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
      );
      setCanRequestAds(updated.canRequestAds);
    } catch {
      // Ignore if privacy options form is unavailable
    }
  }, []);

  return {
    canRequestAds,
    isPrivacyOptionsRequired,
    showPrivacyOptions,
  };
}
