import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { getStrings } from '../../../i18n/strings';
import type { ThemeColors } from '../../../theme/colors';

interface GameOverOverlayProps {
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  defaultName: string;
  theme: ThemeColors;
  onSaveScore: (name: string) => Promise<'live' | 'local' | 'error'>;
  onOpenLeaderboard: () => void;
  onPlayAgain: () => void;
}

export const GameOverOverlay: React.FC<GameOverOverlayProps> = ({
  score,
  highScore,
  isNewHighScore,
  defaultName,
  theme,
  onSaveScore,
  onOpenLeaderboard,
  onPlayAgain,
}) => {
  const t = getStrings();
  const isNewBest = isNewHighScore && score > 0;
  const [name, setName] = useState(defaultName);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'live' | 'local' | 'error'>('idle');
  const [copied, setCopied] = useState(false);

  const handleSave = async () => {
    if (saveStatus === 'saving' || saveStatus === 'live' || saveStatus === 'local' || score <= 0) {
      return;
    }
    setSaveStatus('saving');
    const result = await onSaveScore(name);
    setSaveStatus(result);
  };

  const handleShare = async () => {
    const bestSuffix = isNewBest ? ` (${t.newHighScore})` : '';
    const message = `Ren's Apple Game: ${score}${bestSuffix} — https://plumblines.uk`;

    if (Platform.OS === 'web') {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          await navigator.share({
            title: "Ren's Apple Game",
            text: message,
            url: 'https://plumblines.uk',
          });
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }

      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
        } else if (typeof document !== 'undefined') {
          const ta = document.createElement('textarea');
          ta.value = message;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Ignore clipboard errors
      }
      return;
    }

    try {
      await Share.share({ message });
    } catch {
      // Ignore cancelled share sheet
    }
  };

  return (
    <ScrollView style={styles.backdrop} contentContainerStyle={styles.scrollContent}>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
        ]}
      >
        <Text style={[styles.title, { color: theme.textSecondary }]}>{t.timesUp}</Text>
        {isNewBest && <Text style={styles.newBest}>{t.newHighScore}</Text>}

        <View style={styles.statsRow}>
          <View
            style={[
              styles.statBox,
              { backgroundColor: theme.surfaceSubtle, borderColor: theme.surfaceBorder },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.textPrimary }]}>{t.score}</Text>
            <Text style={[styles.statValue, { color: theme.accentRed }]}>{score}</Text>
          </View>
          <View
            style={[
              styles.statBox,
              { backgroundColor: theme.surfaceSubtle, borderColor: theme.surfaceBorder },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.textPrimary }]}>{t.best}</Text>
            <Text style={[styles.statValue, { color: theme.accentRed }]}>{highScore}</Text>
          </View>
        </View>

        {score > 0 && saveStatus !== 'live' && saveStatus !== 'local' && (
          <View style={styles.saveRow}>
            <TextInput
              style={styles.nameInput}
              value={name}
              onChangeText={setName}
              placeholder={t.yourName}
              maxLength={16}
            />
            <Pressable
              style={({ pressed }) => [styles.saveButton, pressed && styles.playButtonPressed]}
              onPress={() => {
                void handleSave();
              }}
            >
              <Text style={styles.saveButtonText}>
                {saveStatus === 'saving' ? '...' : t.save}
              </Text>
            </Pressable>
          </View>
        )}

        {saveStatus === 'live' && <Text style={styles.savedNote}>{t.saved}</Text>}
        {saveStatus === 'local' && (
          <Text style={styles.savedNote}>Saved locally (offline)</Text>
        )}
        {saveStatus === 'error' && (
          <Text style={styles.savedNote}>Could not save score</Text>
        )}

        <Pressable
          style={({ pressed }) => [styles.playButton, pressed && styles.playButtonPressed]}
          onPress={onPlayAgain}
        >
          <Text style={styles.playButtonText}>{t.playAgain}</Text>
        </Pressable>

        <View style={styles.footerActions}>
          <Pressable
            style={({ pressed }) => [styles.leaderboardButton, pressed && styles.playButtonPressed]}
            onPress={onOpenLeaderboard}
          >
            <Text style={styles.leaderboardText}>{t.leaderboard}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.leaderboardButton, pressed && styles.playButtonPressed]}
            onPress={() => {
              void handleShare();
            }}
          >
            <Text style={styles.leaderboardText}>
              {copied ? 'Copied!' : t.shareScore}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(62, 39, 35, 0.5)',
    zIndex: 20,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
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
    fontSize: 30,
    fontWeight: '900',
    color: '#4E342E',
    marginBottom: 4,
  },
  newBest: {
    fontSize: 14,
    fontWeight: '800',
    color: '#E65100',
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: 14,
    width: '100%',
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F2FBEF',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2E7D32',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FF3B1F',
    marginTop: 2,
  },
  saveRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginBottom: 12,
  },
  nameInput: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#66BB6A',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
    color: '#2E7D32',
    backgroundColor: '#F9FFF8',
  },
  saveButton: {
    backgroundColor: '#FF7A00',
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  savedNote: {
    fontSize: 13,
    fontWeight: '700',
    color: '#009E3D',
    marginBottom: 12,
  },
  playButton: {
    width: '100%',
    backgroundColor: '#43A047',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#2E7D32',
  },
  playButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  playButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  footerActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  leaderboardButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  leaderboardText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2E7D32',
  },
});
