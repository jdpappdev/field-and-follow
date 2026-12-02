<div align="center">
  <img src="public/icon-192.png" width="80" height="80" alt="">
  <h1>Field and Follow</h1>
  <p>A local-first planner for contacts, field visits, and follow-ups.</p>
  <p>Web · Android · v1.0.0</p>
</div>

![Field and Follow dashboard and Appearance settings](docs/media/field-and-follow.png)

## What you can do

| Area | Features |
| --- | --- |
| **Home** | Personalize your greeting, see what’s coming up this week, review recent visits, and log standalone time in Field Hours. Weekly and monthly totals combine visit time and standalone time. |
| **Contacts** | Keep contact details, optional photos and locations, and an individual visit history. |
| **Calendar** | See scheduled follow-ups and open the related contact. |
| **Territories** | Organize contacts by territory and view saved locations as a list or on a map. |
| **Settings** | Choose an accent, download a JSON backup that includes standalone hours, or restore a backup on another device. |

Swipe left or right across the main pages on a touchscreen, or select a page from navigation.

## Privacy and offline use

Field and Follow stores records and preferences on your device. A production web build can reopen offline after its first successful load. The Android app includes the interface in the APK. Saved coordinates are available offline, while map tiles and external links need a connection. Backup files can contain personal information, so store them somewhere private.

## Run locally

Use Node.js 22.16 or later.

```sh
npm ci
npm run lint
npm run dev
```

For a production preview, run `npm run build` followed by `npm run preview`. The web build is written to `dist/`.

Set `VITE_PROJECT_PAGE_URL` before building to add a project website link to the About card.

## Build for Android

Install JDK 21, Android SDK Platform 36, and Android Build Tools 35.0.0. Set `JAVA_HOME` and `ANDROID_HOME` to their install locations. The APK supports Android 7.0 and later with an up-to-date Android System WebView.

```powershell
npm ci
npm run build
npx cap sync android
cd android
.\gradlew.bat :app:assembleRelease
```

Gradle writes the unsigned release to `android/app/build/outputs/apk/release/`. Align it with `zipalign`, sign it with the project’s release key using `apksigner`, then run `apksigner verify --verbose --print-certs`. Keep the signing key and its password in a secure place outside the repository. Use the same key and increase `versionCode` for each subsequent Android release. See the [Android signing guide](https://developer.android.com/studio/publish/app-signing) and the [command-line build guide](https://developer.android.com/build/building-cmdline).

For a developer test build, run `:app:assembleDebug` instead. To move from a debug APK to the signed release, export a backup in Settings before uninstalling the debug app. Install the release and restore that backup.

## Repository layout

| Path | Contents |
| --- | --- |
| `src/components/` | Screens and shared UI |
| `src/services/` | Local records, backups, and appearance preferences |
| `public/` | App icons, fonts, and the web manifest |
| `scripts/` | Offline build and service worker |
| `android/` | Capacitor Android shell and native file saving |

Built with React, TypeScript, Vite, Tailwind CSS, Leaflet, and Capacitor. Created by Jade Polo. [Contact Jade](https://jdpappdev.github.io/contact/).
