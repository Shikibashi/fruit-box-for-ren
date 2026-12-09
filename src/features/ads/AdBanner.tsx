import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { getBannerAdUnitId } from './adConfig';

interface AdBannerProps {
  visible: boolean;
  canRequestAds: boolean;
  backgroundColor?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({
  visible,
  canRequestAds,
  backgroundColor = '#00C24E',
}) => {
  const [adFailed, setAdFailed] = useState(false);

  useEffect(() => {
    if (visible) {
      setAdFailed(false);
    }
  }, [visible]);
  const unitId = getBannerAdUnitId();
  const shouldRenderAd = visible && canRequestAds && unitId !== null && !adFailed;

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {shouldRenderAd && (
        <BannerAd
          unitId={unitId}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          requestOptions={{
            requestNonPersonalizedAdsOnly: false,
          }}
          onAdFailedToLoad={() => setAdFailed(true)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00C24E',
    paddingVertical: 4,
  },
});
