import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

const FALLBACK_IOS_BANNER = TestIds.ADAPTIVE_BANNER;
const FALLBACK_ANDROID_BANNER = TestIds.ADAPTIVE_BANNER;

export function getBannerAdUnitId(): string {
  if (__DEV__) {
    return TestIds.ADAPTIVE_BANNER;
  }

  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER_ID || FALLBACK_IOS_BANNER;
  }

  return process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID || FALLBACK_ANDROID_BANNER;
}
