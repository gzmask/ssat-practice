# Wordtrail — Maia’s SSAT Upper Level practice

A local React + TypeScript trainer. The first visit goes straight to ten flashcards. No account, microphone, server-side progress, external fonts, analytics or API keys. The Mac serves static files. Answers and drafts live in the browser that Maia uses.

## Start on the Mac

Use a current Node.js (22.12+ or newer; tested with Node 26) and npm. In Terminal:

```sh
cd ~/personal/MaiaHighSchoolApp/ssat-practice
npm ci
npm run build
npm run preview -- --port 4173 --strictPort
```

Open **http://localhost:4173/**. If that preview is already running, just open the link. `npm ci` is only needed on a fresh install or when the lockfile changes. Stop a server with Control-C. For editing, `npm run dev` starts Vite without offline caching. Do not open `index.html` directly.

## Hosted version (GitHub Pages)

The repo deploys itself to **https://gzmask.github.io/ssat-practice/** via `.github/workflows/deploy.yml` on every push to `main`. That origin is trusted HTTPS, so offline caching and Add to Home Screen work with no certificate setup:

1. Open the URL once **while online** so the service worker caches the app. After that it reloads with Wi-Fi off; check Settings → “Ready for offline practice.”
2. Share → **Add to Home Screen** on the iPad/phone, then launch from the icon.
3. Progress lives in the browser’s IndexedDB under that origin — per device, per browser. The hosted page never sees answers; use Settings → Save backup / Restore to move between devices or browsers.

Notes: the site itself is public (no login), so treat the word list and UI as publicly readable even though the repository can stay private. Progress and drafts never leave the device. The deploy path comes from `.env.production` (`VITE_BASE=/ssat-practice/`); if you rename the repository, update that file or assets will 404. LAN previews below remain useful for quick testing without pushing.

## One-tap update or repair

While online, open **[Update Wordtrail](https://gzmask.github.io/ssat-practice/upgrade/)** in the **same browser and profile** you use to study. Or use **Settings → Update Wordtrail** inside the installed app. To open Math directly after updating, use [upgrade/#math](https://gzmask.github.io/ssat-practice/upgrade/#math). No developer tools, cache clearing, backup restoration or reinstallation needed. A browser tab cannot update an isolated Home Screen app’s separate storage.

The standalone `upgrade/` page is outside the offline cache. It checks the release ID, requests a fresh service worker, verifies its version and waits for it to control the page before reopening Wordtrail. On the current release it refreshes the offline files instead. The worker ships its own matching HTML and reloads assets without using the browser HTTP cache. It never clears IndexedDB or local storage. Other open tabs are not forcibly reloaded; reopen those when convenient. Timed rounds keep their original deadline. If the update fails, reconnect and retry. Use the production build on HTTPS or localhost, not the development server.

## Open on an iPad or phone

1. Connect the Mac and device to the same trusted home Wi-Fi. From the app folder, after installation, run **`npm run ipad`**. This builds the app and serves the production files on the Mac’s `en0` address, port 4175. Allow incoming connections on the private network if macOS asks.
2. On the device, open the **Network** address printed by Vite in Safari, e.g. `http://192.168.1.20:4175/`. Do not use `localhost` on the phone: that means the phone itself. If Wi-Fi uses another interface, find its IP in System Settings → Wi-Fi → Details → TCP/IP, then run `npm run build` and `npm run preview -- --host YOUR_MAC_IP --port 4175 --strictPort --bypass-lock` with the actual IP.
3. Keep the Mac awake and the server running for ordinary HTTP access. Anyone on that network able to reach the address can load the app, **not** Maia’s device database. Do not expose this preview to the public internet. Use HTTPS for offline use or on any network where others could modify traffic.

### Offline on iOS / iPadOS

A service worker requires a **secure origin**: trusted HTTPS on the device, or localhost on the same machine. An HTTP LAN address works for online practice, not for guaranteed offline reload. A browser certificate warning is not a substitute for a trusted certificate.

The production preview accepts a directory containing `cert.pem` and `key.pem` via `WORDTRAIL_CERT_DIR`. The certificate must include the Mac address you open. Use an existing trusted development certificate, or, on devices you manage, use `mkcert` on the Mac, for example:

```sh
IP=$(ipconfig getifaddr en0)
CERTS="$HOME/.wordtrail-certs"
mkdir -p -m 700 "$CERTS"
mkcert -cert-file "$CERTS/cert.pem" -key-file "$CERTS/key.pem" "$IP"
mkcert -CAROOT
WORDTRAIL_CERT_DIR="$CERTS" npm run ipad
```

With `mkcert`, transfer **only** the public `rootCA.pem` from its printed CA directory to your own device via a trusted channel. Never share `rootCA-key.pem` or the server private key. Install the downloaded profile in Settings and enable full trust under General → About → Certificate Trust Settings. Trusting a CA is device-wide; only do this for a CA you control and protect. Remove that profile when no longer needed. Reissue the certificate if the Mac IP changes.

Open `https://YOUR_MAC_IP:4175/` without warnings. Optionally use Share → Add to Home Screen. Open in the mode you plan to use while still connected. Check **Settings → On this device** for “Ready for offline practice,” then test by disconnecting and reloading. The production build caches the shell, questions, fonts and illustrations together. For an immediate update, reconnect and choose **Settings → Update Wordtrail**.

**Storage is per device, browser and origin**, including protocol, host and port. A Home Screen app may also have its own storage. The Mac will not automatically see iPad scores. Check Progress on the study device or move a backup. Before changing addresses, switching from HTTP to HTTPS, changing browsers or clearing data, use Settings → Save backup. Avoid private browsing. There is no cloud recovery.

## Verbal practice

Open **Verbal** from the main navigation. A study link opens the paper review directly. On a Home Screen installation with separate storage, choose **Verbal → Use a study link** and paste the original link. Without a plan, focus practice draws from all 60 skills.

- The paper groups are fixed: **Missed**, **Skipped**, and **Guessed** (correct but uncertain). Count a question only once, using a marked miss or blank ahead of a note about unfamiliar words. Study notes and drills use the paper numbers but new examples, choices and explanations. They are not a reproduction or scoring key.
- Focus rounds give immediate feedback on up to ten skills, starting with untried skills, then recent difficulties. Mark lucky answers **I guessed**. Retry uses the alternate form. Two consecutive correct answers without guessing, one per form, make a skill secure. A new miss, skip or guess puts it back in practice. Mixed practice also picks up new trouble spots from the full section.
- Full section gives 30 minutes for 30 synonyms and 30 analogies. Navigate, clear answers and flag guesses before submitting. The deadline persists across tabs and reloads; after time expires the next visit submits any blanks as skips. Results count correct answers, not a scaled score. Progress and backups include verbal work separately from scheduled vocabulary.
- The personal plan is a URL fragment, not sent to Pages. The app saves it locally and removes the code from the address bar. Anyone with the original link can see the paper groups; keep it and backups private. Never commit a personal plan or scans. The public content in `src/verbalBank.ts` has two original five-choice forms per skill.

## Math Coach

Open **Math** (or `#math`). Everything below uses original parameterized questions, not scans. The first six-question **Transfer check** mixes the skills from the last six questions of the first paper section. Allow 7:12, without reviewing the lessons first. It’s a check of transfer to new examples, not a reconstruction of the paper test.

- **Today’s workout** starts with two quick items, then prioritizes due skills, untried paper misses/skips, follow-up checks and other skills. After the ten-item practice you can start a six-minute sprint. **Learn & practice** offers individual lessons; **Speed drills** shows a target time and **Recognition** focuses on choosing expressions and identifying relationships. These modes have no deadline. After a miss, skip, hint or guess, practice inserts one alternate form. End practice saves answered items only.
- **Pacing practice** offers 5 in 6 minutes and 10 in 12 with first-pass cues (22/30 of the time; consider moving on after 75 seconds). The 19-question, 23-minute diagnostic and 25-question, 30-minute mock have no cues. Timed rounds lock on submission or expiry, never reveal solutions in advance, and keep a wall-clock deadline across navigation and reloads. Reopening Math finalizes an expired round. Use the numbered buttons to revisit flags, blanks and answers.
- Reports separate skipped, unfinished and never reached. Time on each item excludes hidden intervals and feedback. The 72-second comparison is a budgeting aid, not an estimate of points lost. Raw points are correct minus ¼ per wrong; no scaled score. See **Progress** for a summary and **Math → Round history** for complete reports, including first visits, returns and changes.
- Independent success starts **Applied**. A clean recall at least seven days later can earn **Retained**, or **Fluent** on a timed item within 72 seconds. Hints, guesses, misses and deliberate skips prompt new practice. Unreached and unfinished items do not lower mastery. Clean reviews use 1, 3, 7, 14 and 30 day intervals; early repeats do not advance the interval. Slow items return sooner. Questions are generated locally from stable skill IDs and form numbers in `src/mathBank.ts`; number combinations can recur after repeated rounds. No answer data leaves the device.
- Optional private baseline: open `#math=FIRST.REVIEW.SECONDS` or paste the code under **Use a math study link**. FIRST is 50 characters, Section 1 then Section 4, in question order: c correct, m missed, s skipped, u unreached, x excluded. REVIEW is 50 characters: c correct, m missed, - not retried. SECONDS is total follow-up time; omit both suffixes for a first pass only. Loading replaces only the paper baseline and strips the fragment down to `#math`. Paper and after-review results never count as independent app attempts. Keep codes, links, backups and photos private.
- Math is optional in version 1 backups; older word/verbal backups still load. Updated devices should use this version before restoring a backup containing math. Save a current backup before replacing any data.

## Practice and review

- Think of a synonym aloud, then reveal and compare. The two examples are close answers, not the only valid responses. Self-grades prioritize unsure → new → known. They do not schedule reviews. The first check offers five questions; later checks can be shorter as you finish the list or approach the daily limit.
- Choose one answer or “I don’t know.” The choice locks. Read the meaning, example and the distinction for a wrong choice. Mark a lucky answer “I guessed” before moving on. **Try these again** revisits just the difficult words with alternate choices, unscored.
- Tap Pause session or Practice to return to the menu. Resume keeps the same item, order and feedback. Starting a different round asks before replacing an unfinished queue; existing answers remain. Use Tab / Shift-Tab and Enter / Space with a keyboard. Safari may require Option-Tab or enabling keyboard navigation.
- Review due words shows the oldest due cards first. Learn new words introduces up to 10 per round, within the daily limit (5–15, default 15). The limit counts first scored synonym exposures, not self-checks. Rounds already started keep their queue. Extra practice does not change scheduling or measured scores. Analogies have a separate history and never schedule individual words.
- `ts-fsrs` 6.0.1 uses its default parameters. Wrong or skipped → Again. Correct guessed or over the threshold → Hard. Other correct → Good. Exactly 8 seconds is Good at the default. The threshold is configurable; no timeout or penalty for pausing. Only visible question time counts, not feedback. Settings affect future answers.
- Progress shows check coverage and due counts. First-attempt accuracy uses the first scored response to each sense or analogy. Median time covers correct scored answers. Confused pairs count a word and the wrong synonym chosen. Next-day recall counts the first scored retest on the **local calendar day immediately after first scored exposure**, divided into correct / actually retested. Skips count as incorrect. No percentile or streak prediction.

## Content, backups and verification

- `src/words.json`: 100 senses from the supplied provisional transcription of pp. 74–75, in handoff order. Each has part of speech, a plain definition, two near synonyms, an original example and two distinct distractor sets with explanations. `src/content.ts` makes 200 five-choice variants with stable sense/item IDs and option keys independent of displayed order. Senses include _console_ (comfort a friend), _sage_ (wise advice), _resolve_ (settle a problem) and _incumbent_ (current officeholder).
- The printed pages were not supplied for comparison. **All 100 spellings/order are transcription-based**, particularly the beginning of column three: _inconspicuous, jeopardy, lavish, lull, mediocre_. These are practice materials, not official frequency claims or a verified answer key. Definitions and choices are locally authored, not copied from the book.
- `src/analogies.json`: 20 original five-choice questions, four each for degree, function, part–whole, synonym and antonym. Each explains the direction.
- Settings accepts newline-separated draft words. Drafts are inert; they are never sent out or included in questions. New quiz content needs reviewed full records and updated tests. No camera/OCR.
- `src/store.ts`: one IndexedDB read/write transaction commits each locked attempt, full FSRS state and queue position. Revision checks reject concurrent writes by stale tabs. A guess regrades from the original card, without another repetition. Backups are plain JSON, version 1, containing private progress and drafts. Restore validates the structure, IDs, choices, scores, schedule and queue before asking to **replace**, not merge. Keep a second copy before restoring.

```sh
npm run lint
npm test
npx playwright install chromium webkit
npm run test:browser
```

Vitest uses a fake clock, seeded shuffling and fake IndexedDB. Playwright builds the production app, starts a separate localhost preview on port 4174 and runs Chromium and WebKit. Coverage includes 768×1024 and 1024×768, portrait and landscape phone layouts, keyboard and touch, offline reload, a due review, progress, timing, focused retries, backups and analogies. These are desktop browser engines with simulated viewports, not hardware iPad or iPhone tests.
