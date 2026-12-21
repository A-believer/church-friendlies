# Church Friendlies · Day 1 launch kit

## Before launch

The feature is at /daily. The home page links to it after profile setup. It uses five beginner questions shared by all players for each UTC day. A signed-in anonymous account gets one scored round per day. Players can resume on the same account and review answers and Scripture references. Completing the round adds points to their church leaderboard.

The intended public URL from the app metadata is https://church-friendlies.vercel.app/daily . Confirm the deployed URL and replace it in the posts if your production domain differs. The challenge resets at 00:00 UTC. Do not promise a local midnight reset.

Deploy the code through your normal release process. Confirm Firebase client configuration, anonymous sign-in and server service-account configuration are present in production. Keep credentials server-side. Check the production challenge with a test account before posting. No deployment or social posting is performed by this kit.

## Media

- media/launch-x.png · 1200 × 630 launch graphic for X
- media/launch-square.png · 1080 × 1080 graphic for Threads and WhatsApp
- media/day-1-vertical.mp4 · 12-second silent 1080 × 1920 video for TikTok and WhatsApp Status
- media/slide-1.png through slide-4.png · vertical video frames

The public example question is for promotion. The in-app questions are selected from the managed question bank and may differ. The video reveals Moses and points viewers to Exodus 14.

## X / Twitter

Attach launch-x.png. Post

How well do you know the Bible? 👀 Try the Church Friendlies Daily Faith Challenge. Five questions, a fresh set every day, and Scripture references to explore. Play today: https://church-friendlies.vercel.app/daily?utm_source=x&utm_campaign=day1 #ChurchFriendlies #BibleQuiz

Reply prompt

Who led the Israelites through the Red Sea? A) Moses B) Joshua C) Aaron D) David. Answer before you look it up! We’ll share the reference in a reply.

Follow-up reply

Moses. Read Exodus 14 for the full story. Try today’s five-question challenge at https://church-friendlies.vercel.app/daily?utm_source=x&utm_campaign=day1

## TikTok

Upload day-1-vertical.mp4. The four frames introduce the challenge, ask the question, reveal Moses and invite viewers to play. Add your own voiceover if desired.

Voiceover

How well do you know the Bible? Who led the Israelites through the Red Sea? Take a second. It was Moses. Read Exodus fourteen for the full story. Try the daily challenge on Church Friendlies.

Caption

Did you get Moses? 📖 Try five Bible questions daily on Church Friendlies. Link in bio. #ChurchFriendlies #BibleQuiz #BibleStudy

Set your bio link to https://church-friendlies.vercel.app/daily?utm_source=tiktok&utm_campaign=day1 if your account supports a clickable link. Otherwise put the site address in the caption or on your profile. Add licensed audio only if you want music.

## WhatsApp

For Status, upload day-1-vertical.mp4. For a church group, attach launch-square.png and send the message below to a group where sharing is welcome.

Hi everyone! We’ve added a Daily Faith Challenge to Church Friendlies 🙌🏽 It’s five Bible questions with Scripture references to review afterward. Try today’s challenge and tell us how you did: https://church-friendlies.vercel.app/daily?utm_source=whatsapp&utm_campaign=day1

Status text

Five Bible questions a day 📖 Try Church Friendlies today. https://church-friendlies.vercel.app/daily?utm_source=whatsapp&utm_campaign=day1

## Threads

Attach launch-square.png. Post

Bible quiz time 📖 Who led the Israelites through the Red Sea? Drop your answer, then check Exodus 14. We’ve launched a daily five-question challenge on Church Friendlies. Try it here https://church-friendlies.vercel.app/daily?utm_source=threads&utm_campaign=day1

Follow-up

The answer is Moses! What Bible story should we explore in a future challenge?

## Your launch schedule

1. Before posting, open the production URL on a phone, create a test profile, finish the challenge and check the review and save status. Reopen it to confirm the same result.
2. Morning in your audience’s timezone, publish X and Threads with their graphics.
3. Afternoon, publish the TikTok video and check the bio link.
4. Evening, share the WhatsApp Status and the group message where appropriate.
5. Reply to comments with the reference. Record post views, link clicks where available, and completed challenges in your existing analytics. The UTM tags identify sources only if your analytics captures them.

## Day 2 preparation

Save questions and feedback. Invite people to return after the UTC reset. The next planned feature is learning streaks. Streaks are not included in this Day 1 release.

## Regenerate media

Run `node scripts/render-day-one.cjs` from the project root. The video is silent and uses original artwork.
