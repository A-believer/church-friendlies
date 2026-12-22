const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

async function renderStoryTeaser() {
  const root = path.resolve(__dirname, "..");
  const output = path.join(root, "public", "promos");
  const art = await fs.readFile(path.join(root, "public", "story-mode-art.svg"), "utf8");
  const illustration = art.replace(/<svg[^>]*>/, '<svg x="110" y="242" width="860" height="538" viewBox="0 0 320 200" fill="none">');
  const poster = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
    <defs>
      <linearGradient id="background" x2="1" y2="1"><stop stop-color="#30204b"/><stop offset="1" stop-color="#704887"/></linearGradient>
    </defs>
    <rect width="1080" height="1080" fill="url(#background)"/>
    <rect x="32" y="32" width="1016" height="1016" rx="42" fill="none" stroke="#b38bdb" stroke-width="2"/>
    <g font-family="Arial, sans-serif" text-anchor="middle">
      <text x="540" y="112" font-size="29" font-weight="700" letter-spacing="6" fill="#f4d595">CHURCH FRIENDLIES</text>
      <rect x="405" y="145" width="270" height="55" rx="27" fill="#ffd579"/>
      <text x="540" y="182" font-size="26" font-weight="700" letter-spacing="3" fill="#442858">COMING SOON</text>
      ${illustration}
      <text x="540" y="875" font-size="98" font-weight="800" fill="#fff1d6">Story Mode</text>
      <text x="540" y="941" font-size="35" fill="#ead7f5">Explore Bible stories. Build mastery.</text>
      <text x="540" y="1001" font-size="24" font-weight="700" letter-spacing="2" fill="#f4d595">#ChurchFriendlies</text>
    </g>
  </svg>`;
  await fs.mkdir(output, { recursive: true });
  await fs.writeFile(path.join(output, "story-mode-teaser.svg"), poster);
  await sharp(Buffer.from(poster)).png().toFile(path.join(output, "story-mode-teaser.png"));
}

renderStoryTeaser().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
