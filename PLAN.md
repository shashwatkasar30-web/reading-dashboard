# Reading and writing dashboard: plan

Status: approved on 2026-11-29 and built. See README.md. Added since: daily automatic feed refresh, and the Stanford Encyclopedia of Philosophy plus more sources.

## Stack
- Next.js 16 (App Router), React 19, TypeScript, Tailwind 4
- Drizzle with `@libsql/client`: a local SQLite file now, Turso later by changing two environment settings
- `rss-parser` for feeds; a local `refresh` script, plus a daily cron route on Vercel
- Claude API only if `ANTHROPIC_API_KEY` is set. Everything works without it.
- Installable PWA (web manifest and a small service worker). Offline shows the app and the last loaded set; editing needs a connection.
- Lora for reading text, Inter for the interface, your colour tokens, light and dark

## Data model
| Table | Holds |
|---|---|
| sources | site, feed URL, default kind, muted, last fetch status and error |
| items | title, link, source, date, author, feed summary, reading time, kind, tags |
| daily_sets, set_slots | one saved set per date with its thread and phase; swaps recorded |
| reading_log | status, takeaway, notes, highlights (length capped), Indian lens, question, rating, time |
| drafts | date, format, text, idea/drafting/published, rating, Substack URL |
| ideas | brainstorm notes, typed or dictated; can be turned into a draft |
| cases, case_items | brief, 3 questions, linked readings |
| videos | chosen post, script outline, picked/scripted/recorded/uploaded |
| settings, phase_history | weekly rhythm, phase changes, time zone, voice language |

## Screens
1. **Today**: thread, reading set, swap, streak, phase progress, heatmap
2. **Piece**: open link, timer, status and note fields
3. **Write**: draft pre-filled from today's notes, templates, word count, Copy for Substack
4. **Brainstorm**: quick ideas, mic button, "turn into draft"
5. **How to write**
6. **Cases**
7. **Notes**: search and filters, plus the Indian lens view
8. **YouTube**: Sunday ranking, script outline, status
9. **Sources**: feed status; add, remove, mute, re-tag
10. **Settings**: rhythm, phase, voice language, export

Phone: bottom bar (Today, Write, Brainstorm, Notes, More). Laptop: side bar.

## Voice to text
- A mic button in the draft editor, Brainstorm and note fields. Speech appears as text at the cursor.
- Uses the browser's built-in speech recognition: free, no extra key.
- Works best in Chrome and Edge. Safari is less consistent (especially an installed app on iPhone), Firefox has none. Where it is unavailable, your keyboard's dictation still works.
- Needs internet. The browser may send audio to its maker's servers (Google, Apple, Microsoft) to transcribe it.
- Default language: Indian English, with Hindi selectable.
- Audio is not saved, only the text.

## Build order
1. Setup, colour tokens, database
2. Find and test every feed; show you the ones that fail
3. Daily set, swaps, Today screen
4. Marking, notes, streak, heatmap, phases
5. Writing space, voice to text, Brainstorm, Copy for Substack, How to write
6. Cases, Notes search, YouTube planner
7. Optional Claude features
8. PWA, export, README, DEPLOY.md, checks at 375px in light and dark

Dark mode and phone layout are built in from step 1.

## Defaults I will use unless you change them
- Daily target is the low end of the phase: 1, 2 or 3 pieces.
- Weeks run Monday to Sunday. Sunday never breaks the streak. Move-up is offered after two weeks with 5 hit days each, and you confirm it.
- The weekly rhythm picks the main kinds; extra slots are filled from the same thread.
- A day counts as written when its draft has 100+ words or is published.
- Time zone: India (Asia/Kolkata).
- Reading time comes from the feed's text length (counted, not stored); otherwise a per-source estimate marked "approx".
- Short stories: Gutenberg and Standard Ebooks feeds mostly announce whole books, so I expect to add a hand-picked list of public-domain stories.
- When deployed, a single passcode protects your notes.
