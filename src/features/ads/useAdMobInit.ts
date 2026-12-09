import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import mobileAds from 'react-native-google-mobile-ads';

export function useAdMobInit(): boolean {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function initAds() {
      try {
        if (Platform.OS === 'ios') {
          await requestTrackingPermissionsAsync();
        }
        await mobileAds().initialize();
        if (mounted) {
          setInitialized(true);
        }
      } catch {
        // Native module may be unavailable in Expo Go; keep app functional
      }
    }

    void initAds();
    return () => {
      mounted = false;
    };
  }, []);

  return initialized;
}
