# Meal reminders setup

## Vercel environment variables

Set these in the Vercel project for Production (and Preview if you want to test there):

- `REMINDER_SECRET`: a long random secret used only by cron-job.org and the endpoint.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: the Firebase service account JSON as one JSON value. Keep it server-side; never use a `VITE_` prefix.
- `FIREBASE_DATABASE_URL`: the Realtime Database URL, for example `https://your-project-default-rtdb.firebaseio.com`.
- `VITE_FIREBASE_VAPID_KEY`: the Web Push certificate key pair's public key, needed by the browser to create FCM tokens.

Redeploy after changing environment variables. The service account needs Firebase Cloud Messaging send access and Realtime Database read/write access. The endpoint reads registrations and records the daily send marker; the marker is claimed atomically before sending, so repeated or concurrent calls cannot send a second batch for that meal and date.

## Firebase setup

1. In Firebase Console, open **Project settings → Cloud Messaging → Web configuration** and generate a Web Push certificate key pair. Copy its **Key pair** public key to `VITE_FIREBASE_VAPID_KEY`.
2. In **Authentication → Sign-in method**, enable **Anonymous** sign-in. The app uses the anonymous UID to scope each browser's private subscription records.
3. Create a service account in **Project settings → Service accounts** and store its JSON securely as `FIREBASE_SERVICE_ACCOUNT_JSON` in Vercel. Do not commit the JSON or put its private key in a client variable.
4. Deploy the Realtime Database rule addition below. It permits each signed-in anonymous UID to read and edit only its own hashed token records; the server service account can read and clean up registrations.

Add this child under the existing top-level `rules` object. Keep the existing rules as they are:

```json
"meal_reminder_subscriptions": {
  "$meal": {
    ".read": false,
    "$uid": {
      ".read": "auth != null && auth.uid === $uid",
      "$tokenKey": {
        ".write": "auth != null && auth.uid === $uid && ($meal === 'breakfast' || $meal === 'lunch' || $meal === 'hitea' || $meal === 'dinner') && $tokenKey.matches(/^[a-f0-9]{64}$/) && (newData.isString() || !newData.exists())",
        ".validate": "!newData.exists() || (newData.isString() && newData.val().length <= 4096)"
      }
    }
  }
}
```

## cron-job.org schedules

Create four daily jobs. Set each job's timezone to **Asia/Kolkata**, method to **GET** (POST also works), and add the request header `Authorization: Bearer <your REMINDER_SECRET>`.

| Time | URL |
| --- | --- |
| 7:45 AM | `https://messmate-uh.vercel.app/api/send-reminder?meal=breakfast` |
| 1:15 PM | `https://messmate-uh.vercel.app/api/send-reminder?meal=lunch` |
| 6:00 PM | `https://messmate-uh.vercel.app/api/send-reminder?meal=hitea` |
| 8:45 PM | `https://messmate-uh.vercel.app/api/send-reminder?meal=dinner` |

These are the requested fixed times. The menu data uses different weekend breakfast windows: Saturday is 7:00–9:30 AM and Sunday brunch is 8:00 AM–2:30 PM with no separate lunch, so the 7:45 AM breakfast reminder is not mid-meal on those days. The default weekday windows match the requested end times. User-edited meal timings do not change this fixed schedule.

## Manual check

Use the same secret header as the cron jobs. This sends a real notification to all current subscribers for the meal and consumes that meal's once-daily send marker, so use a test deployment or a meal that has not sent today.

```sh
curl -i -H "Authorization: Bearer YOUR_REMINDER_SECRET" \
  "https://messmate-uh.vercel.app/api/send-reminder?meal=lunch"
```

PowerShell equivalent:

```powershell
Invoke-RestMethod -Method Get `
  -Headers @{ Authorization = "Bearer YOUR_REMINDER_SECRET" } `
  -Uri "https://messmate-uh.vercel.app/api/send-reminder?meal=lunch"
```

The response reports sent, removed, failed and duplicate counts. An unauthenticated call returns 401; a repeated successful/claimed meal call on the same Kolkata calendar date returns `duplicate: true`.
