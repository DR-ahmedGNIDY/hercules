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

## Push notifications (messages, new plans)

Firebase Cloud Messaging, from app version 1.3. The site registers the phone after
sign-in (`src/components/providers/native-push.tsx` → `/api/push/native`) and sends
through `src/lib/notifications/channels/fcm.ts`. Two files from the same Firebase project,
neither of them committed:

- `android/app/google-services.json`: needed to build. A release build fails without it.
- service-account key → `FIREBASE_SERVICE_ACCOUNT` on Vercel. Until it is set the app doesn't ask for permission.

Water and vitamin reminders stay on-device (above) and are never sent by push.

## Google Play

- Store title: `HERCULES – Coaching` (the launcher label stays `HERCULES`, longer names get cut under the icon).
- Application id: `com.fitxnet.hercules`. It can never change after the first upload; `com.hercules.app` belongs to another gym app.
- Site: `https://hercules.fitxnet.com`.
