# Android App Packaging Strategy

**Status:** Recommended technical direction  
**Target source:** V10 React + TypeScript + Vite app

## 1. Decision recommendation

Use **Capacitor** to package the existing V10 web app as an Android app first. Do not rebuild the current app in React Native merely to obtain an APK.

Why:
- V10 already is a React/Vite web app with a production build.
- Capacitor is designed to be added to an existing web project and copies the built web assets into a native Android project.
- It preserves the existing React components and CSS, reducing rewrite and data-migration risk.
- Native Android APIs can be added later through Capacitor plugins when a real need appears.

Newly (formerly Natively) is a different approach. Its current product builds React Native + Expo apps. It can be useful if Mission OS is intentionally being rebuilt as a native-component mobile app, but it is not a one-click compiler that turns this Vite codebase into an APK. A migration would involve rebuilding screens, navigation, styling and browser-specific behaviors in React Native, then validating storage and imports again.

## 2. Proposed build flow

1. Keep the existing V10 web app as the source baseline.
2. Add Capacitor core and CLI dependencies.
3. Create a Capacitor config with a stable Android application ID and Vite output directory.
4. Build the Vite app.
5. Add the Android platform.
6. Sync the built web assets into the Android project.
7. Open/build through Android Studio or a verified CI workflow.
8. Install a debug APK on a physical Android device and test.
9. Produce a signed release APK only after the data and device checks pass.

## 3. Android-specific checks

- IndexedDB persists across app restarts and app upgrades.
- Export creates a file the user can actually locate/share.
- Import can select a backup through Android's document picker.
- Keyboard does not cover editors or forms.
- Safe-area/system bars and screen rotation behave correctly.
- Android back button closes overlays/navigation sensibly.
- App cold-start and offline behavior are reliable.
- Service worker behavior and external font loading are tested in WebView.
- Clear-data/uninstall consequences are documented.
- App identity, icon, splash screen and versioning are correct.
- Debug and release signing are not confused.

## 4. Data safety rule

Do not treat Android app storage as the backup. Uninstalling the app or clearing its storage can remove local workspace data. Complete Backup/Restore must be verified before relying on the APK as the primary home for important records.

## 5. Build environment

Capacitor Android development uses Android Studio and an Android SDK. A cloud CI build can later produce artifacts, but the workflow must be tested and the exact APK artifact verified before sharing it.

## 6. Not in scope for the first APK

- Rebuilding the app in React Native.
- Replacing IndexedDB before its migration tests exist.
- Enabling cloud sync by default.
- Adding broad native permissions without a feature need.
- Publishing to Google Play before private device testing and data recovery checks.

## 7. Proposed implementation order

A. Complete the V10 data/backup safety tests.  
B. Add Capacitor on a dedicated branch.  
C. Build and install a debug APK.  
D. Test import/export, persistence, keyboard, navigation and offline behavior.  
E. Fix issues and run regression tests.  
F. Create signed release APK/AAB when the user is ready.

The first milestone is a working **debug APK for private testing**, not a public store release.
