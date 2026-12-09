import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

export function getBannerAdUnitId(): string | null {
  if (__DEV__) {
    return TestIds.ADAPTIVE_BANNER;
  }

  const id =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER_ID
      : process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID;

  return id && id.trim().length > 0 ? id.trim() : null;
}
