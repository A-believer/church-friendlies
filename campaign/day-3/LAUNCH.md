# Day 3 — Weekly quests

Three quests renew Monday at 00:00 UTC. Complete three learning rounds, learn on three separate days, and score 5/5 in one round. Only completed rounds with at least one correct answer count.

## Posts

**X** — New Bible learning quests are live 📜 Can you finish all three this week? Track your progress on Church Friendlies. https://church-friendlies.vercel.app/?utm_source=x&utm_campaign=day3 #ChurchFriendlies

**Threads** — This week’s quests are here! Three rounds, three learning days, one perfect score. Which will you finish first? https://church-friendlies.vercel.app/?utm_source=threads&utm_campaign=day3

**TikTok / WhatsApp Status** — Upload the vertical video. Voiceover: “This week, complete three rounds, learn on three days and get a perfect score. Track your quests on Church Friendlies and download your achievement card when you finish.”

**WhatsApp group** — Our weekly Bible quests are live 📜 Try the three goals together and share your achievement card when you complete them. https://church-friendlies.vercel.app/?utm_source=whatsapp&utm_campaign=day3

## Schedule

Morning post X and Threads with their graphics. Afternoon upload the vertical video. Evening share WhatsApp Status and the group invitation. Ask which Scripture surprised players.

## Release checklist for both days

Deploy the app with the existing Firebase service-account configuration. Sign in, complete a scored round, return home and check the streak and quest counters. Retry finishing the same round to confirm no duplicate progress. Check the UTC day and Monday rollover in a test environment. Record link clicks and completed rounds using available analytics. UTM parameters require analytics capture to report attribution.

Regenerate media with `node scripts/render-retention.cjs 2` or `node scripts/render-retention.cjs 3`.
