# Put it online, so your phone and laptop share the same notes

You need two free accounts: **Turso** (the online database) and **Vercel** (runs the app). Check each service's current free limits when you sign up.

## 1. Create the database

1. Sign up at https://app.turso.tech and create a database (choose a region near you, such as Mumbai if offered).
2. Copy its **URL** (it starts with `libsql://`) and create a **token** with read and write access.
3. In this folder, copy `.env.example` to `.env` and fill in:

   ```
   TURSO_DATABASE_URL=libsql://...
   TURSO_AUTH_TOKEN=...
   ```

## 2. Move your data across

If you have already been using the app on this computer, this copies everything, once, into the empty online database:

```powershell
npm run copy-to-cloud
```

If you are starting fresh, run `npm run setup` instead.

While those two lines are in `.env`, the app on your computer uses the online database too.

## 3. Deploy

```powershell
npx vercel
```

Follow the questions (sign in, accept the suggested settings). Then, in the Vercel website, open the project, go to **Settings → Environment Variables** and add these for **Production**:

| Name | Value |
|---|---|
| `TURSO_DATABASE_URL` | from step 1 |
| `TURSO_AUTH_TOKEN` | from step 1 |
| `APP_PASSCODE` | a long passcode you will type once on each device |
| `CRON_SECRET` | a long random string |
| `ANTHROPIC_API_KEY` | optional |

Never put these values in a file you share. Then publish:

```powershell
npx vercel --prod
```

Without `APP_PASSCODE` the online app refuses to open, so your notes are never public.

## 4. Install on your phone

Open your `https://....vercel.app` address and enter the passcode.

- **Android (Chrome)**: menu → **Add to Home screen** or **Install app**.
- **iPhone (Safari)**: Share → **Add to Home Screen**.

Voice typing in an installed iPhone app can be unreliable. If it is, open the address in Safari, or use the keyboard's mic.

## Daily refresh

`vercel.json` asks Vercel to call `/api/cron/refresh` once a day at 00:30 UTC (06:00 in India). On the free plan the exact minute can vary. The app also refreshes on your first visit of the day.

## Offline

The installed app can show pages you have already opened. Saving needs a connection; text you type while disconnected is kept on the device and saved when it can be.

## Updating

After the app's files change, run `npx vercel --prod` again. If the database structure changed, run `npm run setup` first.
