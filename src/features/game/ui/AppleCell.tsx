import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AppleCellProps {
  value: number;
  size: number;
  cleared: boolean;
  selected: boolean;
  lightColors: boolean;
}

export const AppleCell: React.FC<AppleCellProps> = React.memo(
  ({ value, size, cleared, selected, lightColors }) => {
    if (cleared) {
      return <View testID="apple-cleared" style={{ width: size, height: size }} />;
    }

    const appleSize = Math.max(18, size - 2);
    const fontSize = Math.max(11, Math.floor(appleSize * 0.58));

    const bodyColor = selected
      ? '#FFE066'
      : lightColors
      ? '#FF9A9A'
      : '#FF3B1F';

    const borderColor = selected
      ? '#F59E0B'
      : lightColors
      ? '#E57373'
      : '#C62828';

    const textColor = selected ? '#4E342E' : '#FFFFFF';
    const stemWidth = Math.max(2, size * 0.08);
    const stemHeight = Math.max(4, size * 0.14);
    const leafSize = Math.max(5, size * 0.18);

    return (
      <View
        testID={selected ? 'apple-selected' : 'apple-idle'}
        style={[styles.cell, { width: size, height: size }]}
      >
        <View style={styles.topRow}>
          <View style={[styles.stem, { width: stemWidth, height: stemHeight }]} />
          <View
            style={[
              styles.leaf,
              {
                width: leafSize,
                height: leafSize * 0.65,
                borderTopLeftRadius: leafSize,
                borderBottomRightRadius: leafSize,
              },
            ]}
          />
        </View>
        <View
          style={[
            styles.appleBody,
            {
              width: appleSize,
              height: appleSize * 0.86,
              borderRadius: appleSize * 0.43,
              backgroundColor: bodyColor,
              borderColor,
            },
          ]}
        >
          <View
            style={[
              styles.shine,
              {
                width: Math.max(3, appleSize * 0.18),
                height: Math.max(3, appleSize * 0.12),
                top: Math.max(2, appleSize * 0.12),
                left: Math.max(3, appleSize * 0.18),
              },
            ]}
          />
          <Text style={[styles.number, { fontSize, color: textColor }]} allowFontScaling={false}>
            {value}
          </Text>
        </View>
      </View>
    );
  }
);

AppleCell.displayName = 'AppleCell';

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: -2,
    zIndex: 1,
  },
  stem: {
    backgroundColor: '#6D4C41',
    borderRadius: 2,
  },
  leaf: {
    backgroundColor: '#66BB6A',
    marginLeft: 1,
    marginBottom: 1,
  },
  appleBody: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 1,
    elevation: 2,
  },
  shine: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 4,
  },
  number: {
    fontWeight: '800',
    includeFontPadding: false,
    textAlign: 'center',
  },
});
