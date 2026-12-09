import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface TitleOverlayProps {
  highScore: number;
  onPlay: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  highScore,
  onPlay,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.brand}>GameSaien</Text>
      <View style={styles.titleRow}>
        <Text style={[styles.titleWord, styles.titleFruit]}>Fruit </Text>
        <Text style={[styles.titleWord, styles.titleBox]}>Box</Text>
      </View>

      <Pressable
        style={({ pressed }) => [styles.appleButtonWrap, pressed && styles.appleButtonPressed]}
        onPress={onPlay}
      >
        <View style={styles.appleTopRow}>
          <View style={styles.appleStem} />
          <View style={styles.appleLeaf} />
        </View>
        <View style={styles.appleBody}>
          <View style={styles.appleShine} />
          <Text style={styles.playText}>Play</Text>
        </View>
      </Pressable>

      <Text style={styles.subtitle}>
        Drag to enclose apples whose numbers total 10!
      </Text>

      {highScore > 0 && (
        <View style={styles.bestBadge}>
          <Text style={styles.bestText}>Best Score: {highScore}</Text>
        </View>
      )}
    </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 20,
  },
  brand: {
    fontSize: 16,
    fontWeight: '800',
    color: '#64B52D',
    marginBottom: -4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  titleWord: {
    fontSize: 46,
    fontWeight: '900',
    textShadowColor: '#FFFFFF',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  titleFruit: {
    color: '#FF7A00',
  },
  titleBox: {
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
});
