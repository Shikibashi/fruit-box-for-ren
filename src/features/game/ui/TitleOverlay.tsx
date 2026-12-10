import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getStrings } from '../../../i18n/strings';
import type { ThemeColors } from '../../../theme/colors';

interface TitleOverlayProps {
  highScore: number;
  theme: ThemeColors;
  isPrivacyOptionsRequired?: boolean;
  onShowPrivacyOptions?: () => void;
  onOpenLeaderboard: () => void;
  onPlay: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  highScore,
  theme,
  isPrivacyOptionsRequired = false,
  onShowPrivacyOptions,
  onOpenLeaderboard,
  onPlay,
}) => {
  const t = getStrings();
  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.titleBg }]} contentContainerStyle={styles.scrollContent}>
      <View style={styles.titleRow}>
        <Text style={[styles.titleWord, { color: theme.accentOrange }]}>Ren&apos;s </Text>
        <Text style={[styles.titleWord, { color: theme.accentGreen }]}>Apple Game</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Play Ren's Apple Game"
        testID="play-button"
        style={({ pressed }) => [styles.appleButtonWrap, pressed && styles.appleButtonPressed]}
        onPress={onPlay}
      >
        <View style={styles.appleTopRow}>
          <View style={styles.appleStem} />
          <View style={styles.appleLeaf} />
        </View>
        <View style={styles.appleBody}>
          <View style={styles.appleShine} />
          <Text style={styles.playText}>{t.play}</Text>
        </View>
      </Pressable>

      <Text style={[styles.subtitle, { color: theme.textPrimary }]}>{t.subtitle}</Text>

      {highScore > 0 && (
        <View
          style={[
            styles.bestBadge,
            { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
          ]}
        >
          <Text style={[styles.bestText, { color: theme.accentGreen }]}>
            {t.bestScore}: {highScore}
          </Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open Leaderboard"
        style={({ pressed }) => [
          styles.leaderboardButton,
          { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
          pressed && styles.privacyButtonPressed,
        ]}
        onPress={onOpenLeaderboard}
      >
        <Text style={[styles.leaderboardText, { color: theme.textPrimary }]}>
          {t.leaderboard}
        </Text>
      </Pressable>

      {isPrivacyOptionsRequired && onShowPrivacyOptions && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Privacy Options"
          style={({ pressed }) => [styles.privacyButton, pressed && styles.privacyButtonPressed]}
          onPress={onShowPrivacyOptions}
        >
          <Text style={styles.privacyText}>{t.privacyOptions}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#EEF9EA',
    zIndex: 20,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  titleWord: {
    fontSize: 34,
    fontWeight: '900',
    textShadowColor: '#FFFFFF',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  titleTen: {
    color: '#FF7A00',
  },
  titleOrchard: {
    color: '#00B84C',
  },
  appleButtonWrap: {
    alignItems: 'center',
    marginBottom: 24,
  },
  appleButtonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.92,
  },
  appleTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: -6,
    zIndex: 2,
  },
  appleStem: {
    width: 7,
    height: 18,
    backgroundColor: '#795548',
    borderRadius: 3,
  },
  appleLeaf: {
    width: 24,
    height: 14,
    backgroundColor: '#66BB6A',
    borderTopLeftRadius: 16,
    borderBottomRightRadius: 16,
    marginLeft: 2,
    marginBottom: 4,
  },
  appleBody: {
    width: 132,
    height: 116,
    borderRadius: 58,
    backgroundColor: '#FF3B1F',
    borderWidth: 3,
    borderColor: '#D32F2F',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  appleShine: {
    position: 'absolute',
    top: 16,
    left: 24,
    width: 24,
    height: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  playText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    textAlign: 'center',
    marginBottom: 14,
  },
  bestBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#66BB6A',
  },
  bestText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#009E3D',
  },
  privacyButton: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  leaderboardButton: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#66BB6A',
  },
  leaderboardText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2E7D32',
  },
  privacyButtonPressed: {
    opacity: 0.7,
  },
  privacyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2E7D32',
    textDecorationLine: 'underline',
  },
});
