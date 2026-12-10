# Ren's Apple Game 🍎

Playable right now on your phone at **[https://plumblines.uk](https://plumblines.uk)**!

> **iPhone Tip:** Open `https://plumblines.uk` in Safari, tap **Share → Add to Home Screen**, and launch it full-screen like a native app (zero page sliding or rubber-banding).

---

## Features

- **170-Apple Grid**: `10×17` in portrait (default) or `17×10` in landscape, with total sum guaranteed divisible by 10.
- **120fps Touch & Mouse Drag Selection**: Draw a box around apples whose numbers sum to `10` to clear them and score 1 point per apple.
- **120-Second Round Timer**: Color-coded countdown bar with persistent High Score.
- **Light Colors & BGM**: Pastel apple palette and a Brian Eno-esque ambient soundtrack with clear chimes.
- **Google AdMob Banner & UMP Consent**: Anchored adaptive banner shown only on title and post-round screens (never during active gameplay), with Google UMP consent + iOS ATT.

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
     npx eas-cli@latest env:create --name EXPO_PUBLIC_ADMOB_IOS_BANNER_ID --value "ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ" --environment production --visibility plaintext
     ```
6. **Required `app-ads.txt` Verification**
   - Since January 2025, Google requires newly registered App Store apps in AdMob to complete `app-ads.txt` verification before receiving full ad serving. Host your AdMob `app-ads.txt` snippet at your marketing URL (e.g., `https://plumblines.uk/app-ads.txt`) and pass AdMob's readiness review.

---

## Part 2: Submitting to the Apple App Store

1. **Enroll in the Apple Developer Program**
   - Sign up at [https://developer.apple.com/programs/](https://developer.apple.com/programs/) ($99/year).
2. **Create the App in App Store Connect**
   - Go to [https://appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **My Apps → + → New App**.
   - Set the **Bundle ID** to match `expo.ios.bundleIdentifier` in [app.json](app.json) (currently `com.ren.fruitbox` — change it to something unique like `com.ren.fruitboxgame` if needed).

### Option A: Build & Submit Locally with Xcode (Mac mini)

1. Install **Xcode** from the Mac App Store and **CocoaPods** (`brew install cocoapods` or `sudo gem install cocoapods`).
2. Create a `.env` file in the project root with your production AdMob Banner ID:
   ```env
   EXPO_PUBLIC_ADMOB_IOS_BANNER_ID=ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ
   ```
3. Generate the native iOS project and test on iOS Simulator or your plugged-in iPhone (enable **Settings → Privacy & Security → Developer Mode** on your iPhone first):
   ```bash
   npm install
   npx expo prebuild --platform ios
   npx expo run:ios --device
   ```
4. Open `ios/FruitBox.xcworkspace` in **Xcode**:
   - Select your Apple Developer Team under **Signing & Capabilities**.
   - Choose **Any iOS Device (arm64)** as the build target.
   - Click **Product → Archive**, then **Distribute App → App Store Connect**.

### Option B: Cloud Build via Expo EAS

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production
```

### Final Step: App Store Review Info

- Replace `assets/icon.png` with a custom `1024×1024` PNG app icon (no transparency) — Apple rejects the default Expo placeholder icon.
- In App Store Connect, add a public **Privacy Policy URL** (required for apps using AdMob), screenshots, description, and **App Privacy** disclosures:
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

## Browser qualification (Playwright)

The `e2e/` suite drives the exported web build in Chromium, Firefox and WebKit,
desktop and mobile (Pixel 7, iPhone 13), at 375×667, 667×375, 390×844, 844×390
and 568×320. It locates apples by `data-testid="apple-<row>-<col>"` and their
rendered bounding boxes (never DOM order), seeds `Math.random` so boards are
reproducible, and covers valid/invalid selections, consecutive clears, partially
cleared boards, pointer cancellation, simultaneous touches, rotation mid-drag and
landscape cell size.

```bash
npm run build:web             # export dist/
npm run test:e2e:container    # full matrix in mcr.microsoft.com/playwright (needed for WebKit on non-Ubuntu hosts)
npm run test:e2e -- --project=chromium-desktop   # quick local run
npm run qualify               # typecheck + unit + build + full e2e matrix
```
