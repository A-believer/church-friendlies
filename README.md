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

## Scoring

Every correct answer earns 1 point, with no speed or win bonus. Each game has five questions. Church rankings use points earned under this scoring system. Older weighted totals are retained for historical records and do not affect the new ranking. Tied churches share a position.

The bank contains 300 questions with Scripture references, including 100 advanced questions. Each game draws two easy, one medium, one hard and one advanced question. Advanced questions emphasize linked details and receive 10 seconds each. Run `npm run test:questions` to check IDs, options and game selection.
# church-friendlies

### NKJV review

Passage links open the NKJV on Bible Gateway. Questions use original wording and references. A licensed NKJV dataset is required for a full wording and factual review.

To create a review list, run `node scripts/audit-nkjv.cjs <authorized-nkjv-json> > nkjv-review.json`. The JSON must contain `books`, each with `englishName` and `chapters`, each chapter with `chapter` and `verses`, and each verse with `number` and `text`. The script checks reference availability and explicit fill-in quotations. Factual accuracy, answer choices, and passages spanning multiple verses still need human review. Keep licensed text and review exports outside version control.
