# Field and Follow

Field and Follow is a local-first app for managing contacts, visits, follow-ups, and territories. Settings includes accent choices and JSON backup and restore. Contacts, visits, territories, and photos are stored on the device where they were entered.

## Web

Requires Node.js 22.16 or later.

```sh
npm ci
npm run lint
npm run dev
```

Use `npm run build` and `npm run preview` to try the production web build. Once the interface has loaded on localhost or HTTPS, it can reopen offline. Saved coordinates are available offline. OpenStreetMap tiles and external links require an internet connection.

## Android

Install JDK 21 and the Android SDK with Platform 36 and Build Tools 35.0.0. Configure `JAVA_HOME` and `ANDROID_HOME` for your installation, or use Android Studio.

```powershell
npm ci
npm run build
npx cap sync android
cd android
.\gradlew.bat :app:assembleDebug
```

The test APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk` from the repository root. An in-place Android update requires the same app ID and signing key as the installed copy.

Set `VITE_PROJECT_PAGE_URL` before building to connect **More about this project** to a landing page.
