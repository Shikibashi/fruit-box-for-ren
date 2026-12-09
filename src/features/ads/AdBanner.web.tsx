import React from 'react';
import { StyleSheet, View } from 'react-native';

interface AdBannerProps {
  visible: boolean;
  canRequestAds: boolean;
  backgroundColor?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({ backgroundColor = '#00C24E' }) => {
  return <View style={[styles.container, { backgroundColor }]} />;
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 60,
    backgroundColor: '#00C24E',
  },
});
