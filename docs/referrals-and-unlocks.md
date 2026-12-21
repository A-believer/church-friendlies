# Referrals and unlocks

Players share their 12-character gamer ID or a link from Invite & earn. A new account can link one inviter within 24 hours of account creation, before completing a game. The inviter receives 100 personal XP when the referred player completes a round earning positive XP. Church points remain unchanged.

Hard difficulty unlocks at player level 3 and Expert at level 5. The server checks the level for solo and battle rounds. Battles still require different denominations.

The admin XP & referrals tab shows lifetime XP, successful referrals, level distribution, unlock counts and the latest 10 referral rewards. The Players tab shows individual levels, XP and referral counts. Accounts without an XP record are excluded from the progression totals.

Deploy the app and Firestore rules together. Referral records, gamer ID mappings and XP writes are server controlled. Verify with two new test accounts in staging before using production. Anonymous accounts can be recreated, so monitor unusual referral activity.
