export type SupportedLocale = 'en' | 'ko' | 'ja';

export interface AppStrings {
  play: string;
  subtitle: string;
  score: string;
  best: string;
  bestScore: string;
  reset: string;
  lightColors: string;
  bgm: string;
  timesUp: string;
  newHighScore: string;
  playAgain: string;
  save: string;
  saved: string;
  shareScore: string;
  leaderboard: string;
  top10: string;
  noScores: string;
  close: string;
  privacyOptions: string;
  yourName: string;
}

const DICTIONARIES: Record<SupportedLocale, AppStrings> = {
  en: {
    play: 'Play',
    subtitle: 'Drag to enclose apples whose numbers total 10!',
    score: 'SCORE',
    best: 'BEST',
    bestScore: 'Best Score',
    reset: 'Reset',
    lightColors: 'Light Colors',
    bgm: 'Sound',
    timesUp: "Time's Up!",
    newHighScore: 'New High Score!',
    playAgain: 'Play Again',
    save: 'Save',
    saved: 'Saved to Leaderboard!',
    shareScore: 'Share Score',
    leaderboard: 'Leaderboard',
    top10: 'Top 10 Scores',
    noScores: 'No scores saved yet. Play a round!',
    close: 'Close',
    privacyOptions: 'Privacy Options',
    yourName: 'Your name',
  },
  ko: {
    play: '시작',
    subtitle: '사과 숫자의 합이 10이 되도록 드래그하세요!',
    score: '점수',
    best: '최고',
    bestScore: '최고 점수',
    reset: '리셋',
    lightColors: '연한 색',
    bgm: '소리',
    timesUp: '시간 종료!',
    newHighScore: '신기록 달성!',
    playAgain: '다시 하기',
    save: '저장',
    saved: '리더보드에 저장됨!',
    shareScore: '점수 공유',
    leaderboard: '리더보드',
    top10: '상위 10개 기록',
    noScores: '아직 저장된 점수가 없습니다.',
    close: '닫기',
    privacyOptions: '개인정보 설정',
    yourName: '이름',
  },
  ja: {
    play: 'プレイ',
    subtitle: '合計が10になるようにリンゴを囲もう！',
    score: 'スコア',
    best: 'ベスト',
    bestScore: 'ハイスコア',
    reset: 'リセット',
    lightColors: '淡い色',
    bgm: 'サウンド',
    timesUp: 'タイムアップ！',
    newHighScore: 'ハイスコア更新！',
    playAgain: 'もう一度',
    save: '保存',
    saved: 'ランキングに保存しました！',
    shareScore: 'スコアを共有',
    leaderboard: 'ランキング',
    top10: 'トップ10スコア',
    noScores: 'まだ記録がありません。',
    close: '閉じる',
    privacyOptions: 'プライバシー設定',
    yourName: '名前',
  },
};

export function getStrings(): AppStrings {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
    if (locale.startsWith('ko')) return DICTIONARIES.ko;
    if (locale.startsWith('ja')) return DICTIONARIES.ja;
  } catch {
    // Fallback to English
  }
  return DICTIONARIES.en;
}
