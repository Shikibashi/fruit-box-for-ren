import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { getBannerAdUnitId } from './adConfig';

export const AdBanner: React.FC = () => {
  const [adFailed, setAdFailed] = useState(false);

  if (adFailed) {
    return (
      <View style={styles.container}>
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>Ad Space</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={getBannerAdUnitId()}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: false,
        }}
        onAdFailedToLoad={() => setAdFailed(true)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#B8EBB1',
    borderTopWidth: 1.5,
    borderTopColor: '#81C784',
    paddingVertical: 4,
  },
  placeholder: {
    height: 50,
    width: '92%',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#66BB6A',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '600',
  },
});
