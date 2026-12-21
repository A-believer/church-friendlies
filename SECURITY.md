# Game security

## Trust boundaries

The game API authenticates Firebase ID tokens and selects questions on the server. It sends one shuffled question at a time. Answer keys and references are returned only after the answer is recorded. The complete bank remains in server code and the private question store.

The server checks answer membership, deadlines, question order, round ownership and replayed submissions. Battle players share a question set and schedule. Scores and wins are computed from stored answers. A completed round can be credited once, using an atomic Firestore commit. Battle credit requires both players to finish. Abandoned battles do not affect rankings.

Firestore rules deny client writes to activities, denomination totals and match progress. The game service uses its service account to write these records. Church affiliation and country are self-declared. The selected profile is fixed when a round starts.

## Deployment

1. Enable Firebase Anonymous Authentication and Firestore. Configure the existing public Firebase web settings and the server-only `FIREBASE_SERVICE_ACCOUNT_JSON` for the same project. The service account needs Firestore read/write access.
2. Keep `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in server environment settings. Never prefix secrets with `NEXT_PUBLIC_`. Keep service-account files outside the repository and public assets. Rotate any key that has been shared or committed.
3. Deploy the updated application and `firestore.rules` together. Use a maintenance window if needed. Old clients cannot write scores under the new rules. Existing matches with embedded question snapshots cannot use the new game service.
4. Verify solo play, a two-player battle, leaderboard credit, admin access and direct client write denial in a staging Firebase project. Secure play requires Firebase and server credentials, including solo play.

Run `npm run security:check`, `npm run test:game-security`, and `npm run build` before deployment. The build checks for recognizable credentials in source files and for configured server secrets in browser assets. These checks cannot detect every kind of secret. They do not scan Git history.

## Limits

The per-account start cooldown helps limit rapid harvesting. Anonymous accounts can be recreated, and external lookups or automated answering cannot be eliminated by this design. Configure hosting-level rate limits and abuse monitoring for the game and admin endpoints. Consider stronger account verification if competitive rankings need to resist multiple accounts.

Private round and question-set documents accumulate in Firestore. Set an appropriate retention policy after deciding how long completed rounds must remain available for retries and audits. Source control contains the built-in answer bank, so keep the repository private if that bank must remain confidential.
