import React, { useEffect, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useGameStore } from '../../../store/gameStore';
import { getStrings } from '../../../i18n/strings';
import { useTheme } from '../../../theme/colors';
import { useGameAudio } from '../../audio/useGameAudio';
import { useStoreReview } from '../../review/useStoreReview';
import { AdBanner } from '../../ads/AdBanner';
import type { AdMobConsentState } from '../../ads/useAdMobInit';
import { GameBoard } from './GameBoard';
import { GameOverOverlay } from './GameOverOverlay';
import { LeaderboardOverlay } from './LeaderboardOverlay';
import { TimerBar } from './TimerBar';
import { TitleOverlay } from './TitleOverlay';

interface GameScreenProps {
  adConsent: AdMobConsentState;
}

export const GameScreen: React.FC<GameScreenProps> = ({ adConsent }) => {
  const t = getStrings();
  const phase = useGameStore((s) => s.phase);
  const cells = useGameStore((s) => s.cells);
  const cols = useGameStore((s) => s.cols);
  const rows = useGameStore((s) => s.rows);
  const score = useGameStore((s) => s.score);
  const highScore = useGameStore((s) => s.highScore);
  const isNewHighScore = useGameStore((s) => s.isNewHighScore);
  const timeLeft = useGameStore((s) => s.timeLeft);
  const lightColors = useGameStore((s) => s.lightColors);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const bgmEnabled = useGameStore((s) => s.bgmEnabled);
  const orientationMode = useGameStore((s) => s.orientationMode);
  const themeMode = useGameStore((s) => s.themeMode);
  const leaderboard = useGameStore((s) => s.leaderboard);
  const playerName = useGameStore((s) => s.playerName);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const theme = useTheme(themeMode);

  const hydrate = useGameStore((s) => s.hydrate);
  const startGame = useGameStore((s) => s.startGame);
  const resetGame = useGameStore((s) => s.resetGame);
  const commitSelection = useGameStore((s) => s.commitSelection);
  const syncTimer = useGameStore((s) => s.syncTimer);
  const toggleLightColors = useGameStore((s) => s.toggleLightColors);
  const toggleBgm = useGameStore((s) => s.toggleBgm);
  const toggleThemeMode = useGameStore((s) => s.toggleThemeMode);
  const setOrientationMode = useGameStore((s) => s.setOrientationMode);
  const submitScore = useGameStore((s) => s.submitScore);
  const refreshLeaderboard = useGameStore((s) => s.refreshLeaderboard);

  const openLeaderboard = () => {
    setShowLeaderboard(true);
    void refreshLeaderboard();
  };

  useGameAudio(phase, bgmEnabled);
  useStoreReview(phase);

  const { width: winW, height: winH } = useWindowDimensions();
  const isLandscapeScreen = winW > winH;
  const isRotatedWebLandscape =
    Platform.OS === 'web' && orientationMode === 'landscape' && winW < winH;
  const isLandscapeLayout = isLandscapeScreen || isRotatedWebLandscape;

  // Web can't lock orientation, so follow the device when it is rotated.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    setOrientationMode(isLandscapeScreen ? 'landscape' : 'portrait');
  }, [isLandscapeScreen, setOrientationMode]);

  const handleCommitSelection = (selectedIds: string[]) => commitSelection(selectedIds);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (phase !== 'playing') return;
    syncTimer();
    const interval = setInterval(() => {
      syncTimer();
    }, 250);
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncTimer();
      }
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [phase, syncTimer]);

  useEffect(() => {
    const lockOrientation = async () => {
      try {
        if (orientationMode === 'landscape') {
          await ScreenOrientation.lockAsync(
            ScreenOrientation.OrientationLock.LANDSCAPE
          );
        } else {
          await ScreenOrientation.lockAsync(
            ScreenOrientation.OrientationLock.PORTRAIT_UP
          );
        }
      } catch {
        // Ignore on platforms/simulators that don't support locking
      }
    };
    void lockOrientation();
  }, [orientationMode]);

  const handleToggleOrientation = () => {
    setOrientationMode(orientationMode === 'portrait' ? 'landscape' : 'portrait');
  };

  const bottomBar = (
        <View style={[styles.bottomBar, isLandscapeScreen && styles.bottomBarLandscape]}>
          <Pressable
            style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
            onPress={() => resetGame()}
          >
            <Text style={styles.resetButtonText}>{t.reset}</Text>
          </Pressable>

          <View style={[styles.togglesGroup, isLandscapeLayout && styles.togglesLandscape]}>
            <Pressable
              style={({ pressed }) => [styles.checkboxRow, pressed && styles.pressed]}
              onPress={toggleLightColors}
            >
              <View style={[styles.checkbox, lightColors && styles.checkboxChecked]}>
                {lightColors && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.checkboxLabel}>{t.lightColors}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.checkboxRow, pressed && styles.pressed]}
              onPress={toggleBgm}
            >
              <View style={[styles.checkbox, bgmEnabled && styles.checkboxChecked]}>
                {bgmEnabled && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.checkboxLabel}>{t.bgm}</Text>
            </Pressable>
          </View>
        </View>
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.frameBg }]}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View
        style={[
          styles.frame,
          isLandscapeLayout && styles.frameLandscape,
          isRotatedWebLandscape && {
            position: 'absolute',
            width: winH,
            height: winW,
            left: (winW - winH) / 2,
            top: (winH - winW) / 2,
            transform: [{ rotate: '90deg' }],
          },
          { backgroundColor: theme.frameBg },
        ]}
      >
        <View style={isLandscapeLayout ? styles.sidePanel : undefined}>
        <View style={[styles.hud, isLandscapeLayout && styles.hudLandscape]}>
          <View style={styles.scoreGroup}>
            <View style={[styles.scorePill, { backgroundColor: theme.pillBg }]}>
              <Text style={[styles.scoreLabel, { color: theme.pillLabel }]}>{t.score}</Text>
              <Text style={[styles.scoreValue, { color: theme.accentRed }]}>{score}</Text>
            </View>
            <View style={[styles.scorePill, { backgroundColor: theme.pillBg }]}>
              <Text style={[styles.scoreLabel, { color: theme.pillLabel }]}>{t.best}</Text>
              <Text style={[styles.scoreValue, { color: theme.accentRed }]}>{highScore}</Text>
            </View>
          </View>

          <View style={styles.actionsGroup}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle Dark Mode"
              style={({ pressed }) => [styles.hudButton, pressed && styles.pressed]}
              onPress={() => toggleThemeMode(theme.isDark)}
            >
              <Text style={styles.hudButtonText}>{theme.isDark ? '☀️' : '🌙'}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.hudButton, pressed && styles.pressed]}
              onPress={handleToggleOrientation}
            >
              <Text style={styles.hudButtonText}>
                {orientationMode === 'portrait' ? '10×17' : '17×10'}
              </Text>
            </Pressable>
          </View>
        </View>

        {!isLandscapeLayout && <TimerBar timeLeft={timeLeft} theme={theme} />}
        {isLandscapeLayout && bottomBar}
        </View>

        <View style={styles.contents}>
        {isLandscapeLayout && <TimerBar timeLeft={timeLeft} theme={theme} />}

        <View style={[styles.boardWrapper, { backgroundColor: theme.boardBg }]}>
          <GameBoard
            cells={cells}
            cols={cols}
            rows={rows}
            lightColors={lightColors}
            hapticsEnabled={hapticsEnabled}
            disabled={phase !== 'playing'}
            rotated90={isRotatedWebLandscape}
            onCommitSelection={handleCommitSelection}
          />

          {phase === 'title' && (
            <TitleOverlay
              highScore={highScore}
              theme={theme}
              isPrivacyOptionsRequired={adConsent.isPrivacyOptionsRequired}
              onShowPrivacyOptions={() => {
                void adConsent.showPrivacyOptions();
              }}
              onOpenLeaderboard={openLeaderboard}
              onPlay={() => startGame()}
            />
          )}

          {phase === 'gameover' && (
            <GameOverOverlay
              score={score}
              highScore={highScore}
              isNewHighScore={isNewHighScore}
              defaultName={playerName}
              theme={theme}
              onSaveScore={(n) => submitScore(n)}
              onOpenLeaderboard={openLeaderboard}
              onPlayAgain={() => startGame()}
            />
          )}

          {showLeaderboard && phase !== 'playing' && (
            <LeaderboardOverlay
              entries={leaderboard}
              theme={theme}
              onClose={() => setShowLeaderboard(false)}
            />
          )}
        </View>

        {!isLandscapeLayout && bottomBar}
        </View>
      </View>

      <AdBanner
        visible={phase !== 'playing'}
        canRequestAds={adConsent.canRequestAds}
        backgroundColor={theme.frameBg}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#00C24E',
  },
  frame: {
    flex: 1,
    backgroundColor: '#00C24E',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 6,
  },
  frameLandscape: {
    flexDirection: 'row',
    gap: 10,
  },
  contents: {
    flex: 1,
  },
  sidePanel: {
    width: 170,
    justifyContent: 'space-between',
  },
  hudLandscape: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  bottomBarLandscape: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 6,
  },
  togglesLandscape: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
  },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  scoreGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scorePill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'center',
    minWidth: 66,
  },
  scoreLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#009E3D',
    letterSpacing: 0.5,
  },
  scoreValue: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FF3B1F',
    fontVariant: ['tabular-nums'],
  },
  hudButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  hudButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  boardWrapper: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#F2FBEF',
    borderRadius: 20,
    padding: 4,
    overflow: 'hidden',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingTop: 8,
  },
  resetButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  resetButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  togglesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#FFFFFF',
  },
  checkmark: {
    color: '#00B84C',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 16,
  },
  checkboxLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
