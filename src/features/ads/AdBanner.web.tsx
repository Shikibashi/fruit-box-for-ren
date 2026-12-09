import React from 'react';
import { StyleSheet, View } from 'react-native';

interface AdBannerProps {
  visible: boolean;
  canRequestAds: boolean;
}

export const AdBanner: React.FC<AdBannerProps> = () => {
  return <View style={styles.container} />;
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 60,
    backgroundColor: '#00C24E',
  },
});
