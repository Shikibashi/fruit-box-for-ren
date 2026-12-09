# Fruit Box (Mobile)

A React Native (Expo + TypeScript) clone of [Fruit Box](https://en.gamesaien.com/game/fruit_box/) with Google AdMob banner monetization, portrait-first (`10×17`) and landscape (`17×10`) layouts, and EAS Build support for building & submitting to iOS from Linux.

## Features

- **170-Apple Grid**: `10×17` in portrait (default) or `17×10` in landscape, with total sum guaranteed divisible by 10.
- **Drag-Box Selection**: Draw a rectangle over any apples whose numbers sum to `10` to clear them and score 1 point per apple.
- **120-Second Round Timer**: Color-coded countdown bar with persistent High Score.
- **Light Colors Mode**: Pastel apple palette toggleable from the title screen.
- **Google AdMob Banner**: Anchored adaptive banner at the bottom of the screen, separated from the game board, with iOS App Tracking Transparency (ATT) prompt.

## Local Development

```bash
npm install
npm run typecheck
npm test
npx expo start
```

> **Note:** `react-native-google-mobile-ads` requires a custom development build (not Expo Go) to render live native ads. In Expo Go or if an ad fails to load, `AdBanner` safely falls back to a placeholder.

## Configuring Production AdMob IDs

1. In [app.json](app.json), replace the Google test App IDs under `react-native-google-mobile-ads` with your real AdMob App IDs:
   - `iosAppId`
   - `androidAppId`
2. Set your Banner Ad Unit IDs as environment variables (e.g. in EAS Secrets or `.env`):
   - `EXPO_PUBLIC_ADMOB_IOS_BANNER_ID`
   - `EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID`

## Building & Submitting to iOS from Linux (EAS Build)

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production
```
