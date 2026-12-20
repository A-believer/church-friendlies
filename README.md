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

The password session lasts eight hours. Login throttling is local to each server instance. Add a shared rate limiter or hosting-level protection for a public deployment. Rotating the session secret invalidates existing sessions.

## Data and privacy

Selecting a church or denomination triggers an optional browser location request. When permission is granted, the browser sends current coordinates directly to [BigDataCloud](https://www.bigdatacloud.com/docs/article/why-is-reverse-geocoding-api-free), which also sees the requesting IP. Church Friendlies stores only the country and church details. If permission is denied or lookup fails, the player can continue with an unknown country. Location access requires HTTPS or localhost. Firebase Anonymous Auth supplies a random ID for matchmaking and activity records.

Battles pair players from different denominations. Players without a church can choose No Church Affiliation and receive a Google Maps discovery invitation after their first completed game on that browser.

New completed games are stored in `activities` and update `denominations` in one transaction. Existing leaderboard totals are retained. Games played before activity logging was added cannot be individually edited here. Older matchmaking or leaderboard documents may still contain previously collected location information and require separate cleanup if desired.

The quiz answers and scoring run in the browser. Firestore rules constrain score ranges and link each leaderboard update to a new activity, but cannot verify that a player answered honestly. For a competitive deployment, move answer validation and score calculation to a trusted server.

## Church directory

The searchable directory prioritizes Nigerian churches and includes churches across Africa. Players can enter a church that is missing. Directory research included [Churchlist Nigeria](https://churchlist.ng/church-denominations-in-nigeria/), the [Christian Council of Ghana](https://www.christiancouncilofghana.org/Pages/Member-Churches.php), [National Council of Churches of Kenya](https://ncck.org/membership-of-ncck/), [South African Council of Churches](https://sacc.org.za/members/) and [Global Mission Database](https://www.globalmissiondata.org/denominations.php?b=Ghana&submit=Search). No directory can guarantee complete coverage.

## Scoring

Every correct answer earns 1 point, with no speed or win bonus. Each game has five questions. Church rankings use points earned under this scoring system. Older weighted totals are retained for historical records and do not affect the new ranking. Tied churches share a position.

The bank contains 200 questions with Scripture references. Run `npm run test:questions` to check IDs, options and game selection.
# church-friendlies
