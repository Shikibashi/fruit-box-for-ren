import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { LeaderboardEntry } from '../../../data/storage';
import { getStrings } from '../../../i18n/strings';
import type { ThemeColors } from '../../../theme/colors';

interface LeaderboardOverlayProps {
  entries: LeaderboardEntry[];
  theme: ThemeColors;
  onClose: () => void;
}

export const LeaderboardOverlay: React.FC<LeaderboardOverlayProps> = ({
  entries,
  theme,
  onClose,
}) => {
  const t = getStrings();
  return (
    <View style={styles.backdrop}>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
        ]}
      >
        <Text style={[styles.title, { color: theme.accentGreen }]}>{t.leaderboard}</Text>
        <Text style={[styles.subtitle, { color: theme.textPrimary }]}>{t.top10}</Text>

        {entries.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>{t.noScores}</Text>
          </View>
        ) : (
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {entries.map((entry, idx) => (
              <View
                key={entry.id}
                style={[
                  styles.row,
                  { backgroundColor: theme.surfaceSubtle, borderColor: theme.surfaceBorder },
                ]}
              >
                <Text style={[styles.rank, { color: theme.accentOrange }]}>#{idx + 1}</Text>
                <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
                  {entry.name}
                </Text>
                <Text style={[styles.score, { color: theme.accentRed }]}>{entry.score}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close Leaderboard"
          style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          onPress={onClose}
        >
          <Text style={styles.closeButtonText}>{t.close}</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 60, 20, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 30,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#66BB6A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#00B84C',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2E7D32',
    marginBottom: 12,
  },
  emptyBox: {
    paddingVertical: 28,
    paddingHorizontal: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#5D4037',
    textAlign: 'center',
  },
  list: {
    width: '100%',
    marginBottom: 14,
  },
  listContent: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2FBEF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  rank: {
    width: 34,
    fontSize: 14,
    fontWeight: '900',
    color: '#FF7A00',
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#2E7D32',
    marginRight: 8,
  },
  score: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FF3B1F',
    fontVariant: ['tabular-nums'],
  },
  closeButton: {
    width: '100%',
    backgroundColor: '#00C24E',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#009E3D',
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
  },
});
