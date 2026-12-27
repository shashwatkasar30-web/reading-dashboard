# Reading and writing dashboard

A small daily reading set from sources you trust, a place for your notes, and a drafting space that turns them into a Substack post.

## Set it up (about five minutes, once)

You need **Node.js**, version 22 or newer. If you don't have it, download the "LTS" installer from https://nodejs.org and click through it.

1. Open the `reading-dashboard` folder in File Explorer.
2. Click the address bar, type `powershell` and press Enter. A terminal opens in this folder.
3. Type this and press Enter. It downloads the pieces the app is built from.

   ```powershell
   npm install
   ```

4. Then this. It creates your database and fetches the first reading.

   ```powershell
   npm run setup
   ```

## Open it each day

Double-click **Start dashboard** (`Start dashboard.bat`) in the `reading-dashboard` folder. A black window appears and Chrome opens the dashboard. Keep that window open while you use it.

If PowerShell says "running scripts is disabled", type `npm.cmd` wherever these instructions say `npm`.

Or start it by hand in the same kind of terminal:

```powershell
npm run build
```

```powershell
npm start
```

Then open http://localhost:3000 in Chrome or Edge. Leave the terminal open while you use it. To stop, press `Ctrl + C`.

You only need `npm run build` the first time and after the app's files change. After that, `npm start` is enough.

## Daily updates

You don't have to do anything. The first time you open the app each day, it checks every feed and builds that day's set. "Check now" at the bottom of the Today page does the same on demand. If you prefer to fetch from the terminal:

```powershell
npm run refresh
```

The app can only fetch while it is running. Once it is online (see `DEPLOY.md`), it also refreshes on a schedule each morning.

## Using it

| Screen | What you do there |
|---|---|
| **Today** | Read the set, swap a piece or the whole set, see your streak, phase and calendar |
| **Notes button on a piece** | Time yourself, write a one-line takeaway (needed to mark it done), notes, highlights, the Indian lens and a question |
| **Write** | Open today's note or essay. It starts with your notes. "Copy for Substack" copies the finished text |
| **Brainstorm** | Type or speak loose ideas and turn one into a draft |
| **Notes** | Search everything; the Indian lens view lists every connection you have written |
| **Cases** | A real industry question with readings and three prompts |
| **YouTube** | Pick one of the week's published posts and fill in the script outline |
| **Sources** | See which feeds work; add, remove, mute or re-tag them |
| **Settings** | Phase, weekly rhythm, voice language, light or dark, export |

### Copy for Substack

Lines in `[square brackets]` that came with the template, and everything below "My notes", are left out. Pasting into Substack keeps headings and links. Pasting into a plain text editor gives Markdown.

### Voice typing

Press **Speak** under any writing field and talk; press **Stop** when done.

- Works best in Chrome and Edge. Safari is less reliable, especially when the app is installed on an iPhone. Firefox does not support it. Your keyboard's own mic works everywhere.
- It needs internet. Your browser may send the audio to its maker's servers to turn it into text. This app stores only the text.
- On a phone it needs a secure (`https`) address, which you get after deploying.

### How the rules work

- A day counts toward your streak and phase when you finish **1, 2 or 3 pieces** (phase 1, 2, 3).
- **Sunday** never breaks a streak.
- After **two weeks in a row with 5 target days each** (Monday to Sunday), a button offers the next phase. Changing phase restarts this count.
- A day counts as **written** when its draft reaches 100 words or is published.
- Reading times marked **approx.** are estimates, because that feed only gives a short summary.

## Optional: Claude

Everything works without this. With an Anthropic API key, Claude tags new pieces, chooses each day's thread and writes the case brief. This costs money per use on your Anthropic account, and the titles and feed summaries of pieces are sent to Anthropic. Your notes are never sent.

1. Make a copy of `.env.example` and name it `.env`.
2. Put your key after `ANTHROPIC_API_KEY=`.
3. Stop and start the app.

## Sources

Feed addresses were each tested when the app was built. Two could not be verified and show as **Failed** on the Sources page:

- **ISRO**: no feed found on its website. NASA and SpaceNews are included.
- **Project Gutenberg**: the site returned an error. Ten public-domain stories (linked on Wikisource) are included as a hand-picked list.

**Standard Ebooks** is muted because its feed mostly announces whole books. To fix or add a feed, use the Sources page.

The app stores only each piece's title, link, source, date, author, short summary and reading time. You always read on the original site.

## Your data

Everything is in `data/reading.db` on this computer. Copy that file to back it up. **Settings → Export** downloads your notes and drafts as Markdown or JSON.

## If something goes wrong

- **"no such table"**: run `npm run setup`.
- **Port already in use**: another copy is running. Close that terminal.
- **Nothing new today**: open Sources and press "Refresh all feeds".

## For a developer

Next.js (App Router), TypeScript, Tailwind, Drizzle with libSQL. Rules live in `src/lib` and are tested with `npm test`. After changing `src/lib/server/schema.ts`, run `npm run db:generate` then `npm run setup`.
