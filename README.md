# Church Friendlies

Timed Bible quiz games for churches and denominations. Each correct answer earns one point in solo and battle games. Players see their church’s position after a completed game.

## Setup

1. Create a Firebase project. Enable Anonymous authentication and create a Firestore database.
2. The supplied Church Friendlies web configuration is in `.env.local`. For another project, update the `NEXT_PUBLIC_FIREBASE_*` values using `.env.example` as a template.
3. Deploy the included Firestore rules to your project.

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy --only firestore:rules,firestore:indexes
   ```

4. Install dependencies and start the app.

   ```bash
   npm install
   npm run dev
   ```

Open http://localhost:3000. To test a battle, use separate browser profiles or an incognito window.

## Admin dashboard

The Question bank tab lets administrators search and filter the active bank, create and edit questions, and delete or restore them. Changes are stored in Firestore's `questionOverrides` collection using the existing service account. New games load the current bank. New battles keep question snapshots so later edits do not change a round in progress. Each difficulty must retain at least five active questions.

Run `npm run test:question-bank` to validate the question manager and its storage logic with a simulated Firestore store. Without a service account, local play uses the built-in bank and admin editing is unavailable.

Players can report unclear questions, suspected wrong answers and questionable references from answer review. Reports store a snapshot of the question and an optional note without a player account identifier. Administrators can review or reopen reports in Admin → Question bank.

Type `/admin` into the address bar. The app has no admin navigation link. Set these server-only environment variables in `.env.local` and in your deployment environment.

- `ADMIN_PASSWORD` must be at least 12 characters. Use a unique password.
- `ADMIN_SESSION_SECRET` must be at least 32 characters. Generate a random value, for example with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `FIREBASE_SERVICE_ACCOUNT_JSON` is the single-line JSON content of a service account key for the same Firebase project. Grant the account Firestore access, such as the Cloud Datastore User role. Keep the key in your deployment secret store and never commit it.

Restart the server after changing environment variables. Use HTTPS in production. The dashboard shows player profiles, recent completed games, waiting players and recent battles. Administrators can correct points, country and battle wins, or void and restore games. Corrections also update church totals. The dashboard uses anonymous Firebase IDs to group games from the same browser.

### If the dashboard returns 503

Run `npm run check:firebase-admin` locally to check the service account and make a read-only Firestore request. The check prints no credentials or player data. If it succeeds but the deployed dashboard fails, check the deployment environment separately.

On Vercel, open the project’s Settings → Environment Variables. Set `FIREBASE_SERVICE_ACCOUNT_JSON` to the complete service-account JSON from the same project as `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. Paste the JSON as the value, preserving the escaped newline characters in `private_key`. Do not wrap the entire value in extra quotes in the Vercel form. Set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in the same environment. Redeploy after saving.

For a Firestore 403, grant the service account Cloud Datastore User access in Google Cloud IAM and confirm the default Firestore database exists. Service accounts use IAM access. Browser clients still need the deployed Firestore rules and Anonymous authentication.

The local `.env.local` file can contain single-line JSON. Keep it and any downloaded service-account key files out of version control.

The password session lasts eight hours. Login throttling is local to each server instance. Add a shared rate limiter or hosting-level protection for a public deployment. Rotating the session secret invalidates existing sessions.

The dashboard includes sortable, paginated activity tables, game and country filters, detail dialogs and controls for editing scores, wins, country and void status. The Leaderboard tab shows leading and trailing churches, with an optional country filter. Country rankings sum active games recorded in that country under the current scoring system. Player profiles and live match updates are also available.

The Game stats tab shows daily solo and battle results for the last seven UTC days, unique anonymous players, average scores under the current scoring system, and the all-time count of non-voided results. Battle results count once per player. The view refreshes every 60 seconds while open, with a pause and manual refresh option. Recent metrics are limited to the newest 3,000 results and display a warning when the limit is reached. Run `npm run test:game-stats` to validate the calculations.

Visitor statistics start when the tracking feature is deployed. Each browser stores a random ID locally. The server stores its hash once per browser and once per UTC day in `visitors` and `visitDays/{day}/visitors`. The dashboard counts unique browsers, so clearing storage or using another browser can count again. These are not authenticated user counts. The app does not store IP addresses in these records. Configure retention and hosting-level rate limiting for your deployment.

The Visitors tab also shows tracked browsers that completed a game, visit sessions, and completed player results. Sessions are tracked per tab, ending after 30 minutes of inactivity or at UTC midnight. Session counts and visitor-to-play links begin with this update and cannot be reconstructed for earlier visits. Plays come from non-voided activity records and can include browsers that opted out of visitor tracking. Battle results count once per player.

The Social graphics tab previews and exports 1080 × 1920 PNGs for any leaderboard, game activity, or community reach. Leaderboards support country filters and top 5 or top 10. Previews refresh every 60 seconds while the tab is visible and can be refreshed manually. Device sharing is available where the browser supports file sharing.

## Promotional assets

The two PNGs and a 12-second silent MP4 are in `public/promos`. Run `npm run render:promos` to regenerate them and the Open Graph image. The social image is also used for link previews. Set `NEXT_PUBLIC_SITE_URL` to your production origin if it differs from the default Vercel URL.

The app logo is in `public/brand/mark.svg`. After editing it, run `npm run render:brand` to regenerate the browser favicon and Apple touch icon.

## Data and privacy

Selecting a church or denomination triggers an optional browser location request. When permission is granted, the browser sends current coordinates directly to [BigDataCloud](https://www.bigdatacloud.com/docs/article/why-is-reverse-geocoding-api-free), which also sees the requesting IP. Church Friendlies stores only the country and church details. If permission is denied or lookup fails, the player can continue with an unknown country. Location access requires HTTPS or localhost. Firebase Anonymous Auth supplies a random ID for matchmaking and activity records.

Battles pair players from different denominations. Players without a church can choose No Church Affiliation and receive a Google Maps discovery invitation after their first completed game on that browser.

The home screen includes a share button after a church is saved. The first completed game also prompts the player to invite church friends. The link prefills the recipient’s church selection for review. Existing profiles remain unchanged until the recipient saves.

New completed games are stored in `activities` and update `denominations` in one transaction. Existing leaderboard totals are retained. Games played before activity logging was added cannot be individually edited here. Older matchmaking or leaderboard documents may still contain previously collected location information and require separate cleanup if desired.

The quiz answers and scoring run in the browser. Firestore rules constrain score ranges and link each leaderboard update to a new activity, but cannot verify that a player answered honestly. For a competitive deployment, move answer validation and score calculation to a trusted server.

## Church directory

The searchable directory prioritizes Nigerian churches and includes churches across Africa. Players can enter a church that is missing. Directory research included [Churchlist Nigeria](https://churchlist.ng/church-denominations-in-nigeria/), the [Christian Council of Ghana](https://www.christiancouncilofghana.org/Pages/Member-Churches.php), [National Council of Churches of Kenya](https://ncck.org/membership-of-ncck/), [South African Council of Churches](https://sacc.org.za/members/) and [Global Mission Database](https://www.globalmissiondata.org/denominations.php?b=Ghana&submit=Search). No directory can guarantee complete coverage.

## Private friend challenges

Choose **Invite a friend** on the home or results screen. Enter a player name, choose a level, and share the link through WhatsApp, the device share sheet, or a copied message. An optional friend name and church personalize the message. The first player from a different church to accept starts the battle. Links expire after 24 hours.

The app uses Firebase Anonymous Authentication and saves the player name locally and in the player document. Players can resume on another device from **Player profile → Resume with a profile ID** using their profile ID and private recovery key. The profile ID is also the referral ID and may be shared. The recovery key grants account access and must be kept private. Players can copy it from their profile or replace it there. Google sign-in is also available.

Existing players receive an ID on their next sign-in if they do not already have one. The app displays a notice when it creates the ID or recovery key. Resume requires the server-side `FIREBASE_SERVICE_ACCOUNT_JSON` for the same Firebase project, including its signing private key. Deploy the updated Firestore rules with the app.

Anyone with a challenge link can see the host name and church.

Deploy the updated Firestore rules before using private challenges or saving player names. Test with two separate browser profiles and different churches. Anonymous authentication must be enabled.

## Referral management

New profile and referral IDs use two short words and three digits, such as `MINT-DOVE-482`. Existing IDs are simplified on the next sign-in. Previous IDs remain valid for referrals and profile recovery.

Open **Admin → Referral controls** to pause the program, change XP per successful referral, inspect linked accounts and search by gamer ID, UID or status. The player list and audit log are paginated. Switch off **Show linked referrals only** to manage unlinked IDs. Search scans pages and may require loading more results.

An administrator can suspend or restore an inviter ID, approve or reject a pending link, or reverse a reward. Approval awards XP immediately. Reversal deducts the original reward and reduces the inviter’s successful-referral count. Every change requires a reason and is recorded in the audit log. Pausing holds pending rewards until a qualifying round after resumption. Existing admin authentication and server-side Firestore credentials are required.

## Scoring

Each correct answer earns 1, 2, 3, 4 or 5 points according to the selected level. Each game has five questions. There is no speed or win bonus. Tied churches share a position.

The built-in playable bank contains 1,000 questions, with 200 each for Beginner, Enthusiast, Apologist, Theologian and Elder. Apologist sits between Enthusiast and Theologian. Higher levels emphasize connections between passages, biblical arguments and precise textual details. The higher levels allow additional reading time. Older retired questions remain available for restoration in the admin question bank. Existing rounds retain their question snapshots.

Run `npm run test:questions` to validate counts, IDs, answer options and selection. Run `npm run audit:questions` for automated review hints, including repeated prompt patterns. Player reports are reviewed under Admin → Question bank. Firestore overrides can change the live active count. See [question quality review](docs/question-quality.md) for the editorial checklist and limits of automated checks.

Answer review opens the cited passage in the built-in Bible viewer. Administrators can add question-specific explanations in the Question bank editor. Questions without an authored explanation say so and still offer the passage. Missed questions are saved for review, synced to the player account when the secure game service is available, and return the following day after another miss. A correct answer removes the question from the review queue.

## Vertical promotions

Five 1080 × 1920 PNGs, a silent vertical MP4 and posting captions are in `public/promos/vertical`. Run `npm run render:vertical` to regenerate the artwork and video.
# church-friendlies

## Party mode

Party mode supports both a shared-device gathering and a live room for three to nine people on their own devices. Open **Party mode** from the home screen and choose how to play. For an online game, the host creates a room and shares its six-character code or invite link; friends enter a name and join. The host starts once at least three people are in the lobby. Players can rejoin an active room from its link after refreshing their browser.

- **Quickfire:** everyone takes one five-question turn. The highest score wins.
- **Team Rally:** players alternate between Team Lantern and Team Flame. Their five-question scores add to their team total.
- **Crown Chase:** everyone takes a turn, then the highest individual score claims the crown.

Online rounds show the same timed question to everyone, lock each answer once submitted, and reveal the answer after everyone responds or time runs out. Hosts can pause, resume, remove lobby players, end a round or start a rematch. The room link stays active while the group returns, up to 30 days after its last activity. Results keep the latest 200 rounds; the shared standings total each player’s points for the current Monday-to-Monday UTC week. Invite friends with the same link and replay to add to that week’s rivalry. Party scores do not add guests to church standings. Secure online rooms use the same Firebase service-account configuration as the secure game API.

### NKJV review

Passage links open the NKJV on Bible Gateway. Questions use original wording and references. A licensed NKJV dataset is required for a full wording and factual review.

To create a review list, run `node scripts/audit-nkjv.cjs <authorized-nkjv-json> > nkjv-review.json`. The JSON must contain `books`, each with `englishName` and `chapters`, each chapter with `chapter` and `verses`, and each verse with `number` and `text`. The script checks reference availability and explicit fill-in quotations. Factual accuracy, answer choices, and passages spanning multiple verses still need human review. Keep licensed text and review exports outside version control.
# Weekly church leaderboard

Weekly standings start at Sunday 00:00 UTC. Completed, non-voided games contribute to the current week. The previous week’s leading denomination is announced on the leaderboard, including tied denominations.

Players matched within their denomination see a warning and can continue or rematch with a different denomination. Both players must confirm before the battle starts. Each question both players miss deducts its difficulty weight from the church once per battle. Individual XP and match results remain based on the answers.

The weekly monitor in the admin dashboard shows live and finalized standings, deductions, and the best player for each denomination, overall, and in Daily Challenge, Solo Walk and Church Battle. Player ranking uses earned points, wins, games played and game XP in that order, with player ID breaking exact ties. Finalized results are stored as snapshots.

For scheduled finalization on Vercel, set a strong server-only `CRON_SECRET` and deploy the included `vercel.json`. The cron runs at 00:05 UTC on Sundays. The leaderboard also finalizes the preceding week on demand if the scheduled run has not completed. Deploy the updated `firestore.rules` alongside the app to allow same-denomination matches.

Run `npm run test:weekly` and `npm run test:game-security` to check the weekly and battle logic.

## Phone installation and push reminders

Users can open **App & reminders** in the footer to install the app and opt in to push notifications. On iPhone and iPad, use Safari’s Share menu to add the app to the Home Screen, then open the installed app to enable notifications. Android browsers may show an install prompt.

Reminders use Firebase Cloud Messaging. In Firebase Console, enable the Cloud Messaging API and generate or select a Web Push certificate under Project settings → Cloud Messaging. Set `NEXT_PUBLIC_FIREBASE_VAPID_KEY` to its public key in Vercel. Keep the VAPID private key in Firebase. The existing `FIREBASE_SERVICE_ACCOUNT_JSON` must belong to the same project and have Firestore access plus permission to send FCM messages (Firebase Cloud Messaging API Admin). Set a strong `CRON_SECRET` and redeploy after changing environment variables.

The included Vercel Schedules configuration checks hourly. Users choose daily reminders at 9 am, weekly challenge reminders on Monday at noon, and Solo Walk encouragement on Tuesday, Thursday and Saturday at 5 pm, in their device’s time zone. Delivery can occur within the following two hours to allow for delayed runs. Browser permission and explicit opt-in are required. Settings are stored per browser installation.

Deploy the updated Firestore rules with the app. Push subscriptions are server-only. Test on a real HTTPS deployment with an installed app and notification permission. Inspect the play-reminders schedule’s execution history for delivery errors. Run `npm run test:push` for scheduling checks.
