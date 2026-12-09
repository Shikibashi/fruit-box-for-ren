import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface GameOverOverlayProps {
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  onPlayAgain: () => void;
}

export const GameOverOverlay: React.FC<GameOverOverlayProps> = ({
  score,
  highScore,
  isNewHighScore,
  onPlayAgain,
}) => {
  const isNewBest = isNewHighScore && score > 0;

  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <Text style={styles.title}>Time's Up!</Text>
        {isNewBest && <Text style={styles.newBest}>New High Score!</Text>}

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Score</Text>
            <Text style={styles.statValue}>{score}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Best</Text>
            <Text style={styles.statValue}>{highScore}</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.playButton, pressed && styles.playButtonPressed]}
          onPress={onPlayAgain}
        >
          <Text style={styles.playButtonText}>Play Again</Text>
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
    backgroundColor: 'rgba(62, 39, 35, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 20,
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
    marginVertical: 16,
    width: '100%',
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F5ECD8',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D9C7A3',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#795548',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#D32F2F',
    marginTop: 2,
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
});
