# Fruit Box (Apple Game) for Ren 🍎

Playable right now on your phone at **[https://plumblines.uk](https://plumblines.uk)**!

> **iPhone Tip:** Open `https://plumblines.uk` in Safari, tap **Share → Add to Home Screen**, and launch it full-screen like a native app (zero page sliding or rubber-banding).

---

## Features

- **170-Apple Grid**: `10×17` in portrait (default) or `17×10` in landscape, with total sum guaranteed divisible by 10.
- **120fps Touch & Mouse Drag Selection**: Draw a box around apples whose numbers sum to `10` to clear them and score 1 point per apple.
- **120-Second Round Timer**: Color-coded countdown bar with persistent High Score.
- **Light Colors & BGM**: Pastel apple palette and a Brian Eno-esque ambient soundtrack with clear chimes.
- **Google AdMob Banner**: Anchored adaptive banner at the bottom of the screen + iOS App Tracking Transparency (ATT) prompt.

---

## Part 1: Setting Up Google AdMob (Monetization)

1. **Create an AdMob Account**
   - Sign up at [https://admob.google.com](https://admob.google.com).
2. **Add Your iOS App**
   - In AdMob, go to **Apps → Add App → iOS** and copy your **App ID** (looks like `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`).
3. **Create a Banner Ad Unit**
   - Inside your new app, go to **Ad units → Add ad unit → Banner** and copy the **Ad Unit ID** (looks like `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`).
4. **Update `app.json`**
   - Open [app.json](app.json) and replace the test `iosAppId` under `react-native-google-mobile-ads` with your real iOS App ID.
5. **Set Your Production Banner ID in EAS**
   - Run:
     ```bash
     npx eas-cli@latest env:create --name EXPO_PUBLIC_ADMOB_IOS_BANNER_ID --value "ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ" --environment production
     ```
6. **Optional `app-ads.txt`**
   - Once your app is on the App Store, add your AdMob `app-ads.txt` snippet to your marketing URL (e.g., `https://plumblines.uk/app-ads.txt`) so AdMob verifies your inventory.

---

## Part 2: Submitting to the Apple App Store (No Mac Required)

You can build and submit the iOS `.ipa` from any OS (Windows, Linux, or macOS) using **Expo EAS Build**:

1. **Enroll in the Apple Developer Program**
   - Sign up at [https://developer.apple.com/programs/](https://developer.apple.com/programs/) (\$99/year).
2. **Create an Expo Account**
   - Sign up at [https://expo.dev](https://expo.dev).
3. **Create the App in App Store Connect**
   - Go to [https://appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **My Apps → + → New App**.
   - Set the **Bundle ID** to match `expo.ios.bundleIdentifier` in [app.json](app.json) (currently `com.ren.fruitbox` — change it to something unique like `com.ren.fruitboxgame` if needed).
4. **Log In & Build the Production `.ipa`**
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest build --platform ios --profile production
   ```
   - EAS will automatically handle your Apple distribution certificate, provisioning profile, and cloud Xcode build.
5. **Submit to App Store Connect**
   ```bash
   npx eas-cli@latest submit --platform ios --profile production
   ```
6. **Complete App Store Review Info**
   - In App Store Connect, add your screenshots, description, and **App Privacy** disclosures:
     - Declare **Advertising Data** / **Device ID** (used by Google AdMob).
     - The iOS **App Tracking Transparency (ATT)** permission prompt is already wired up via `expo-tracking-transparency`.
   - Click **Submit for Review**.

---

## Local Development

```bash
npm install
npm run web        # Play/test in browser
npm run typecheck  # TypeScript check
npm test           # Run unit tests
```
