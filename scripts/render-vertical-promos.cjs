// Original, editable 9:16 artwork for TikTok and WhatsApp.
const sharp = require("sharp");
const ffmpeg = require("@ffmpeg-installer/ffmpeg").path;
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const out = path.join(process.cwd(), "public", "promos", "vertical");
const mark = fs.readFileSync("public/brand/mark.svg", "utf8")
  .replace("<svg ", '<svg x="78" y="105" width="78" height="78" ');
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cards = [
  { tag: "SUNDAY SCHOOL TEST", title: ["Sunday school", "star? Prove it."], sub: ["Five questions. One timer.", "How far can you get?"], action: "Try Beginner", color: "#65c7bc", art: "book" },
  { tag: "TIMED QUIZ", title: ["8 seconds.", "Still confident?"], sub: ["The Elder level is calling.", "Think fast and earn church points."], action: "Pick your level", color: "#f4bd78", art: "timer" },
  { tag: "CHURCH LEADERBOARD", title: ["Big church talk?", "Show the points."], sub: ["Every correct answer earns points.", "Put your denomination on the board."], action: "Climb the ranks", color: "#e79abb", art: "trophy" },
  { tag: "NEW · FRIEND CHALLENGES", title: ["Bible expert?", "Send this."], sub: ["Invite a friend from another church.", "Same five questions. Who scores higher?"], action: "Challenge a friend", color: "#a7adff", art: "chat" },
  { tag: "NEW · FAITH & HISTORY", title: ["Know the early", "church? Prove it."], sub: ["Explore Jesus, salvation and", "the first-century church."], action: "Play a round", color: "#e6b578", art: "scroll" },
];
const symbols = {
  book: '<path d="M-205 -105Q-100 -145 0 -75Q100 -145 205 -105V125Q100 90 0 160Q-100 90 -205 125Z"/><path d="M0 -75V160M-170 -55Q-95 -75 -35 -30M35 -30Q95 -75 170 -55M-170 0Q-95 -20 -35 25M35 25Q95 -20 170 0"/>',
  timer: '<circle r="155"/><path d="M0 -155V-200M-52 -200H52M110 -110L145 -145M0 -105V0L78 48"/>',
  trophy: '<path d="M-105 -155H105V-45Q105 60 0 75Q-105 60 -105 -45Z M-105 -125H-170V-72Q-170 3 -85 14 M105 -125H170V-72Q170 3 85 14 M0 75V145 M-85 160H85"/>',
  chat: '<path d="M-200 -125H65Q95 -125 95 -95V5Q95 35 65 35H-75L-140 90V35H-170Q-200 35 -200 5Z M-40 60V110Q-40 140 -10 140H95L150 185V140H170Q200 140 200 110V-5Q200 -35 170 -35H125"/><path d="M-150 -75H45M-150 -35H-15M10 95H150"/>',
  scroll: '<path d="M-125 -145H125Q165 -145 165 -105V-80H125V110Q125 150 85 150H-145Q-185 150 -185 110V85H-145V-105Q-145 -145 -105 -145 M-145 85H85V110Q85 150 125 150 M-105 -75H85M-105 -25H85M-105 25H35"/>',
};
function artwork(c, i) {
  const rays = Array.from({ length: 24 }, (_, j) => {
    const a = j * Math.PI / 12, b = (j + 1) * Math.PI / 12;
    return `<path d="M540 995L${540 + 530*Math.cos(a)} ${995 + 530*Math.sin(a)}L${540 + 530*Math.cos(b)} ${995 + 530*Math.sin(b)}Z" fill="${[c.color, "#8062a0", "#cf8c75"][j%3]}" opacity=".13"/>`;
  }).join("");
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="back" x2="1" y2="1"><stop stop-color="#191429"/><stop offset=".55" stop-color="#352147"/><stop offset="1" stop-color="#211a35"/></linearGradient>
      <radialGradient id="glow"><stop stop-color="${c.color}" stop-opacity=".48"/><stop offset="1" stop-color="${c.color}" stop-opacity="0"/></radialGradient>
      <clipPath id="windowShape"><path d="M220 1250V940Q220 775 540 690Q860 775 860 940V1250Z"/></clipPath>
      <pattern id="grid" width="54" height="54" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V54" stroke="#dcb3d1" stroke-opacity=".08" stroke-width="2"/></pattern>
    </defs>
    <rect width="1080" height="1920" fill="url(#back)"/><rect width="1080" height="1920" fill="url(#grid)"/>
    <rect x="32" y="32" width="1016" height="1856" rx="34" fill="none" stroke="#bd937a" stroke-opacity=".42" stroke-width="2"/>
    ${mark}
    <g font-family="Arial, sans-serif" font-weight="bold">
      <text x="176" y="153" font-size="34" fill="#ffe1ae" letter-spacing="2">CHURCH FRIENDLIES</text>
      <rect x="80" y="246" width="${Math.min(800, c.tag.length*18+52)}" height="56" rx="28" fill="${c.color}" fill-opacity=".16" stroke="${c.color}" stroke-opacity=".65"/>
      <text x="106" y="284" font-size="25" letter-spacing="2" fill="${c.color}">${esc(c.tag)}</text>
    </g>
    <g font-family="Georgia, 'Times New Roman', serif" font-size="${i === 2 || i === 4 ? 86 : 100}" font-weight="bold" fill="#fff1db" letter-spacing="-3">
      <text x="76" y="416">${esc(c.title[0])}</text><text x="76" y="526">${esc(c.title[1])}</text>
    </g>
    <circle cx="540" cy="980" r="410" fill="url(#glow)"/>
    <path d="M220 1250V940Q220 775 540 690Q860 775 860 940V1250Z" fill="#29203d" stroke="#e8bb84" stroke-width="5"/>
    <g clip-path="url(#windowShape)">${rays}<circle cx="540" cy="995" r="205" fill="#211a34" stroke="${c.color}" stroke-opacity=".7" stroke-width="3"/>
      <g transform="translate(540 992)" fill="none" stroke="${c.color}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${symbols[c.art]}</g>
    </g>
    <path d="M205 1264H875M230 1280H850" stroke="#e8bb84" stroke-width="4" stroke-linecap="round"/>
    <g font-family="Arial, sans-serif" fill="#f0dceb" font-size="38">
      <text x="80" y="1380">${esc(c.sub[0])}</text><text x="80" y="1433">${esc(c.sub[1])}</text>
    </g>
    <rect x="80" y="1500" width="620" height="94" rx="47" fill="${c.color}"/>
    <text x="120" y="1561" font-family="Arial, sans-serif" font-size="38" font-weight="bold" fill="#20172d">${esc(c.action)}  →</text>
    <text x="82" y="1654" font-family="Arial, sans-serif" font-size="22" letter-spacing="3" fill="#e9c28e">BIBLE QUIZ GAMES</text>
  </svg>`);
}
async function main() {
  fs.mkdirSync(out, { recursive: true });
  for (const [i, card] of cards.entries()) {
    await sharp(artwork(card, i)).png().toFile(path.join(out, `0${i+1}-${card.art}.png`));
  }
  const files = cards.map((c, i) => path.join(out, `0${i+1}-${c.art}.png`));
  const filters = files.map((_, i) =>
    `[${i}:v]scale=720:1280,zoompan=z='min(zoom+0.0006,1.05)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=96:s=720x1280:fps=24,fade=t=in:st=0:d=0.25,fade=t=out:st=3.75:d=0.25,setsar=1[v${i}]`
  ).join(";") + ";[v0][v1][v2][v3][v4]concat=n=5:v=1:a=0,scale=1080:1920,format=yuv420p[out]";
  const run = spawnSync(ffmpeg, ["-y", ...files.flatMap(f => ["-i", f]), "-filter_complex_threads", "1",
    "-filter_complex", filters, "-map", "[out]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
    "-movflags", "+faststart", path.join(out, "church-friendlies-vertical.mp4")], { encoding: "utf8", maxBuffer: 16*1024*1024 });
  if (run.status !== 0) throw new Error(run.stderr || run.error?.message || "Video export failed.");
  console.log("Vertical promos saved to " + out);
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
