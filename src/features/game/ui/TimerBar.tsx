import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GAME_DURATION_SECONDS } from '../../../domain/fruitBox';
import type { ThemeColors } from '../../../theme/colors';

interface TimerBarProps {
  timeLeft: number;
  theme: ThemeColors;
  compact?: boolean;
}

export const TimerBar: React.FC<TimerBarProps> = ({ timeLeft, theme, compact = false }) => {
  const ratio = Math.max(0, Math.min(1, timeLeft / GAME_DURATION_SECONDS));
  const barColor =
    ratio > 0.25 ? '#5CC85C' : ratio > 0.125 ? '#FB8C00' : '#E53935';

  return (
    <View testID="timer-bar" style={[styles.container, compact && styles.compact]}>
      <View
        style={[
          styles.track,
          { backgroundColor: theme.timerTrackBg, borderColor: theme.timerTrackBorder },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${ratio * 100}%`,
              backgroundColor: barColor,
            },
          ]}
        />
      </View>
      <Text style={[styles.label, { color: theme.timerLabel }]}>{timeLeft}s</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 10,
  },
  compact: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  track: {
    flex: 1,
    height: 12,
    backgroundColor: '#E8F7E6',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#66BB6A',
  },
  fill: {
    height: '100%',
    borderRadius: 6,
  },
  label: {
    width: 40,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '800',
    color: '#2E7D32',
    fontVariant: ['tabular-nums'],
  },
});
