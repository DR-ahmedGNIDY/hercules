# Android app

Capacitor shell that loads the live site (`server.url` in `capacitor.config.json`)
and opens on `/login`. The WebView adds `HerculesApp/<version>` to its user agent;
the middleware (`src/lib/auth/auth.config.ts`) uses it to hide marketing pages and
send signed-in users straight to their dashboard. Every website change ships to
the app with no new APK.

    cd mobile
    npm install
    npm run build:debug      # android/app/build/outputs/apk/debug/app-debug.apk
    npm run open             # open in Android Studio

Icons and splash: replace `assets/logo.png`, then
`npx @capacitor/assets generate --android --iconBackgroundColor "#050505" --splashBackgroundColor "#050505"`.

## Reminder notifications (water & vitamins)

`@capacitor/local-notifications` schedules a client's reminders **on the phone**,
so they fire on time even offline or with the app closed. The site does the work
(`src/components/providers/native-reminders.tsx`): on launch, resume, navigation
and every reminder/water/dose change it fetches `/api/me/reminders` (next 7 days,
already filtered for today's progress), cancels the pending notifications and
schedules the new list. Tapping a notification opens `/client/reminders`.

Adding a native plugin needs a new APK (website-only changes don't).
Status-bar icon: `android/app/src/main/res/drawable/ic_stat_notify.xml`.

## Google Play

- Store title: `HERCULES – Coaching` (the launcher label stays `HERCULES`, longer names get cut under the icon).
- Application id: `com.fitxnet.hercules`. It can never change after the first upload; `com.hercules.app` belongs to another gym app.
- Site: `https://hercules.fitxnet.com`.
