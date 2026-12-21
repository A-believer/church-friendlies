# Player accounts and XP

## Production setup

1. In Firebase Authentication, enable Anonymous and Google providers. Add the production domain to authorized domains and configure the Google OAuth consent screen.
2. Set the existing Firebase web and server credentials in your deployment environment. Keep the service account secret on the server.
3. Deploy the updated Firestore rules alongside the app. Players can read their own playerXp document. Only the game service writes XP.
4. Set NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID to the Google Analytics 4 measurement ID, such as G-XXXXXXXXXX, and rebuild. Analytics stays disabled until a valid ID is configured. Check your Firebase app is connected to the intended GA4 property.
5. Verify Google linking, guest refresh, a completed round and the XP bar in a staging environment. Check GA4 DebugView or Realtime after enabling analytics. The privacy setting stops future analytics on that browser.

## Progression

Level 1 starts at 0 XP. Each next level costs 100 XP plus 10 XP for each level already gained. Level 2 starts at 100, level 3 at 210 and level 4 at 330. Level 100 starts at 58,410 XP and is the maximum level. Lifetime XP continues accumulating after level 100. Existing XP is retained and levels are recalculated using this curve.

## Design references

Fortnite uses XP from multiple experiences to unlock pass rewards. Its daily and weekly quests have also awarded XP. See [Fortnite progression](https://www.fortnite.com/news/coming-soon-progress-your-fortnite-passes-by-playing-any-experience) and [quest XP](https://www.fortnite.com/news/save-the-world-v22-40-homebase-status-report).

Destiny 2 uses XP thresholds for seasonal ranks and rewards. See [Bungie’s rewards pass guide](https://help.bungie.net/hc/en-us/articles/360048722772-Rewards-Pass-Ranks-Artifacts-and-Mods). Church Friendlies uses persistent personal levels and rewards quiz learning through the existing XP formula.

Rounds with at least one correct answer earn 20 completion XP plus 10 XP per correct answer at Beginner. Each higher difficulty adds 5 XP per correct answer. A perfect round adds 25 XP and a daily challenge adds 15 XP. Zero correct answers earn zero XP.

XP is awarded once when the server saves a completed round. Church points remain the existing quiz score. Activities include the earned XP and daily flag. Existing completed rounds are not retroactively awarded XP.

## Account linking

Guests use Firebase anonymous accounts. Linking a new Google account preserves the same UID and XP. If the Google account already exists, the player is warned before switching. Guest XP is not merged into an existing Google account. Clearing browser storage can remove access to a guest account.
