import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export const AdBanner: React.FC = () => {
  return (
    <View style={styles.container}>
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>AdMob Banner (Web Preview)</Text>
      </View>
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
