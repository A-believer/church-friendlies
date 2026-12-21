// Original Church Friendlies artwork. Run with npm run render:promos.
const sharp = require("sharp");
const ffmpeg = require("@ffmpeg-installer/ffmpeg").path;
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const output = path.join(process.cwd(), "public", "promos");

function esc(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function star(x, y, r, color = "#f5c982") {
  return `<path d="M${x} ${y-r} Q${x+2} ${y-2} ${x+r} ${y} Q${x+2} ${y+2} ${x} ${y+r} Q${x-2} ${y+2} ${x-r} ${y} Q${x-2} ${y-2} ${x} ${y-r}Z" fill="${color}"/>`;
}
function arch(x, y, scale) {
  const rays = Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    const colors = ["#398d95", "#5aafae", "#5478a1", "#74549b", "#b77389", "#d8976a"];
    return `<path d="M180 186 L${180+360*Math.cos(a)} ${186+360*Math.sin(a)} L${180+360*Math.cos(b)} ${186+360*Math.sin(b)}Z" fill="${colors[i%colors.length]}" stroke="#302441" stroke-width="3"/>`;
  }).join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M12 440V177Q12 62 180 8Q348 62 348 177V440Z" fill="#20182c" stroke="#eac188" stroke-width="5"/>
    <g clip-path="url(#archClip)">${rays}
      <path d="M0 328L180 226 360 328V444H0Z" fill="#60427b" stroke="#302441" stroke-width="4"/>
      <path d="M0 382L180 270 360 382M0 418L180 310 360 418" fill="none" stroke="#ac80a5" stroke-width="3"/>
      <circle cx="180" cy="186" r="65" fill="url(#gold)" stroke="#302441" stroke-width="5"/>
      <circle cx="180" cy="186" r="48" fill="#c7835d" stroke="#59354d" stroke-width="3"/>
      ${star(180,186,36,"#fff0bf")}
      <path d="M57 337Q115 318 180 352Q245 318 303 337V397Q242 378 180 414Q118 378 57 397Z" fill="#ac674f" stroke="#302441" stroke-width="4"/>
      <path d="M63 328Q122 309 180 345Q238 309 297 328V383Q238 369 180 403Q122 369 63 383Z" fill="url(#gold)" stroke="#493043" stroke-width="4"/>
      <path d="M180 345V401M76 342Q120 331 166 357M284 342Q240 331 194 357M76 354Q120 343 166 369M284 354Q240 343 194 369" fill="none" stroke="#a86b51" stroke-width="3"/>
    </g>
    <path d="M21 432V178Q21 70 180 18Q339 70 339 178V432Z" fill="none" stroke="#f1c993" stroke-width="3"/>
    <path d="M2 447H358M20 456H340" stroke="#eac188" stroke-width="4" stroke-linecap="round"/>
  </g>`;
}
function artwork(w, h, scene = 0, square = false) {
  const defs = `<defs>
    <linearGradient id="bg" x2="1" y2="1"><stop stop-color="#20172f"/><stop offset=".55" stop-color="#382449"/><stop offset="1" stop-color="#211d36"/></linearGradient>
    <radialGradient id="halo"><stop stop-color="#d89b75" stop-opacity=".48"/><stop offset="1" stop-color="#d89b75" stop-opacity="0"/></radialGradient>
    <linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff0bb"/><stop offset="1" stop-color="#dfa06a"/></linearGradient>
    <clipPath id="archClip"><path d="M21 432V178Q21 70 180 18Q339 70 339 178V432Z"/></clipPath>
    <pattern id="lines" width="52" height="52" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0V52" stroke="#c3a0c8" stroke-opacity=".13" stroke-width="2"/></pattern>
  </defs>`;
  const copy = [
    ["BIBLE QUIZ GAMES", "Play the Word", "together.", "Five questions. One friendly challenge."],
    ["SOLO WALK", "Test your Bible", "knowledge.", "Play five timed questions and review your answers."],
    ["SHARE AN INVITE", "Invite your", "church friends.", "Share the app and play for your denomination."],
  ][scene];
  const baseW = square ? 1080 : 1200, baseH = square ? 1080 : 630;
  const ornament = square
    ? `<circle cx="540" cy="373" r="340" fill="url(#halo)"/><circle cx="540" cy="373" r="285" fill="none" stroke="#c8978055" stroke-width="2"/>${arch(345, 100, 1.08)}`
    : `<circle cx="930" cy="300" r="295" fill="url(#halo)"/><circle cx="930" cy="300" r="222" fill="none" stroke="#d9a27c55" stroke-width="2"/>${arch(753, 76, 1)}`;
  const text = square
    ? `<g text-anchor="middle"><text x="540" y="660" class="label">CHURCH FRIENDLIES</text>
      <text x="540" y="758" class="title" font-size="84">Play the Word</text><text x="540" y="845" class="title" font-size="84">together.</text>
      <text x="540" y="922" class="sub" font-size="28">Five questions. One friendly challenge.</text></g>`
    : `<g><text x="74" y="130" class="label">${esc(copy[0])}</text>
      <text x="70" y="247" class="title" font-size="80">${esc(copy[1])}</text>
      <text x="70" y="334" class="title" font-size="80">${esc(copy[2])}</text>
      <text x="74" y="401" class="sub" font-size="25">${esc(copy[3])}</text>
      <path d="M74 449H532" stroke="#d0a57a" stroke-opacity=".65"/>
      <text x="74" y="500" class="label" font-size="17">CHURCH FRIENDLIES</text></g>`;
  const sparks = square ? star(237, 310, 16) + star(835, 418, 12) : star(717, 184, 13) + star(1127, 360, 16) + star(720, 435, 8);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${baseW} ${baseH}">
    ${defs}<style>.title{font-family:Georgia,'Times New Roman',serif;font-weight:bold;fill:#fff0d7;letter-spacing:-2px}.label{font-family:Arial,sans-serif;font-size:20px;font-weight:bold;letter-spacing:3px;fill:#efc68b}.sub{font-family:Arial,sans-serif;fill:#e3cfe2}</style>
    <rect width="100%" height="100%" fill="url(#bg)"/><rect width="100%" height="100%" fill="url(#lines)"/>
    <rect x="22" y="22" width="${baseW-44}" height="${baseH-44}" rx="24" fill="none" stroke="#b68b785c" stroke-width="2"/>
    ${ornament}${sparks}${text}</svg>`);
}
async function main() {
  fs.mkdirSync(output, { recursive: true });
  await sharp(artwork(1200, 630)).png().toFile(path.join(output, "church-friendlies-social.png"));
  await sharp(artwork(1080, 1080, 0, true)).png().toFile(path.join(output, "church-friendlies-square.png"));
  fs.copyFileSync(path.join(output, "church-friendlies-social.png"), path.join(process.cwd(), "src", "app", "opengraph-image.png"));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "church-promo-"));
  try {
    for (let i = 0; i < 3; i++) {
      await sharp(artwork(1600, 840, i)).resize(1600, 900, { fit: "cover" }).png().toFile(path.join(temp, `scene${i}.png`));
    }
    const filters = [0, 1, 2].map((i) =>
      `[${i}:v]zoompan=z='min(zoom+0.0006,1.06)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=96:s=1280x720:fps=24,fade=t=in:st=0:d=0.35,fade=t=out:st=3.65:d=0.35,setsar=1[v${i}]`
    ).join(";") + ";[v0][v1][v2]concat=n=3:v=1:a=0,format=yuv420p[out]";
    const run = spawnSync(ffmpeg, ["-y", ...[0, 1, 2].flatMap((i) => ["-i", path.join(temp, `scene${i}.png`)]),
      "-filter_complex_threads", "1", "-filter_complex", filters, "-map", "[out]", "-c:v", "libx264",
      "-preset", "fast", "-crf", "20", "-movflags", "+faststart", path.join(output, "church-friendlies-promo.mp4")],
      { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
    if (run.status !== 0) throw new Error(run.stderr || run.error?.message || "Video export failed.");
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  console.log("Promotional images and video saved in public/promos.");
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
