// Render the editable SVG and social-ready PNG for Scripture Trails.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const out = path.join(process.cwd(), "public", "promos");
const logo = fs.readFileSync("public/brand/mark.svg", "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*$/, "");
const palette = ["#5a478e","#467f91","#ae7291","#d69b70","#6d61a6","#438b87"];
const star = (x,y,r,c="#ffda89") => `<path d="M${x} ${y-r} Q${x+2} ${y-2} ${x+r} ${y} Q${x+2} ${y+2} ${x} ${y+r} Q${x-2} ${y+2} ${x-r} ${y} Q${x-2} ${y-2} ${x} ${y-r}Z" fill="${c}"/>`;
const point = (a,r) => [300 + Math.cos(a)*r, 254 + Math.sin(a)*r];
const panes = Array.from({length: 40}, (_,i) => {
  const a = i*Math.PI/20, b = (i+1)*Math.PI/20;
  const p = point(a,700), q = point(b,700);
  return `<path d="M300 254L${p.join(" ")} ${q.join(" ")}Z" fill="${palette[i%palette.length]}" stroke="#29203d" stroke-width="3"/>`;
}).join("");
const rings = [85,142,204,268,336].map(r => `<circle cx="300" cy="254" r="${r}" fill="none" stroke="#302342" stroke-width="4" opacity=".75"/>`).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
<defs>
  <linearGradient id="bg" x2="1" y2="1"><stop stop-color="#211931"/><stop offset=".55" stop-color="#35264e"/><stop offset="1" stop-color="#182d3b"/></linearGradient>
  <linearGradient id="gold" x2=".8" y2="1"><stop stop-color="#fff0bc"/><stop offset=".5" stop-color="#f2c578"/><stop offset="1" stop-color="#c58055"/></linearGradient>
  <radialGradient id="glow"><stop stop-color="#e9ac6f" stop-opacity=".55"/><stop offset="1" stop-color="#b77ba8" stop-opacity="0"/></radialGradient>
  <clipPath id="arch"><path d="M12 545V254Q12 93 300 12Q588 93 588 254V545Z"/></clipPath>
  <pattern id="grain" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#e9caa5" opacity=".2"/></pattern>
</defs>
<rect width="1080" height="1350" fill="url(#bg)"/><rect width="1080" height="1350" fill="url(#grain)"/>
<circle cx="540" cy="695" r="550" fill="url(#glow)"/>
<rect x="26" y="26" width="1028" height="1298" rx="28" fill="none" stroke="#c99d74" stroke-width="2"/>
<rect x="39" y="39" width="1002" height="1272" rx="21" fill="none" stroke="#b688a0" stroke-opacity=".45"/>
<g transform="translate(83 68) scale(.9)">${logo}</g>
<g font-family="Arial, sans-serif" font-weight="bold" letter-spacing="3" fill="#f5d397">
  <text x="153" y="105" font-size="22">CHURCH FRIENDLIES</text>
</g>
<g transform="translate(0 0)" text-anchor="middle">
  <rect x="423" y="151" width="234" height="43" rx="21" fill="#4c3761" stroke="#be91ad"/>
  <text x="540" y="179" font-family="Arial, sans-serif" font-size="19" font-weight="bold" letter-spacing="3" fill="#ffe0a4">READY TO PLAY</text>
  <text x="540" y="302" font-family="Georgia, Times New Roman, serif" font-weight="bold" font-size="105" letter-spacing="-4" fill="#fff1d6">Scripture Trails</text>
  <text x="540" y="363" font-family="Arial, sans-serif" font-size="32" fill="#e6d5eb">Explore the Bible. Test your knowledge.</text>
</g>
<g transform="translate(240 402)">
  <g clip-path="url(#arch)"><rect width="600" height="550" fill="#524475"/>${panes}${rings}
    <path d="M0 444 113 341l82 60 105-115 125 111 72-65 103 105v120H0Z" fill="#4e8292" stroke="#302342" stroke-width="5"/>
    <path d="M0 492q133-70 300-14t300-20v110H0Z" fill="#665390" stroke="#302342" stroke-width="5"/>
    <path d="M0 524q132-42 293-14t307-9v57H0Z" fill="#367b80" stroke="#302342" stroke-width="5"/>
    ${star(105,183,17)}${star(488,260,13)}${star(171,109,12)}${star(420,87,15)}
  </g>
  <path d="M12 545V254Q12 93 300 12Q588 93 588 254V545Z" fill="none" stroke="#f2c88c" stroke-width="7"/>
  <path d="M25 535V255Q25 104 300 25Q575 104 575 255V535Z" fill="none" stroke="#302342" stroke-width="3"/>
  <g transform="translate(396 148) rotate(13)">
    <circle r="51" fill="#302342" opacity=".65" transform="translate(4 6)"/>
    <circle r="49" fill="url(#gold)" stroke="#302342" stroke-width="5"/>
    <circle r="37" fill="#fff0c9" stroke="#7d5265" stroke-width="3"/>
    <path d="m0-31 9 22 22 9-22 9-9 22-9-22-22-9 22-9Z" fill="#6c58a0" stroke="#302342" stroke-width="3"/>
    <path d="m0-31 9 22-9 9Z" fill="#e88d79"/><circle r="5" fill="#f8ce80"/>
  </g>
  <g transform="translate(0 0)" stroke="#302342" stroke-linejoin="round">
    <path d="M70 319q111-41 230 29 119-70 230-29l-16 112q-105-27-214 36-111-63-214-36Z" fill="#b76f61" stroke-width="7"/>
    <path d="M78 300q105-38 222 31 118-69 222-31l-15 111q-101-28-207 35-108-63-208-35Z" fill="url(#gold)" stroke-width="5"/>
    <path d="M92 285q103-34 208 37 106-71 208-37l-14 102q-101-21-194 43-95-64-194-43Z" fill="#fff0cb" stroke-width="5"/>
    <path d="M300 322v108M109 308q83-19 166 29m-170-6q82-18 167 28m-170-6q83-18 165 28M490 308q-83-19-165 29m169-6q-82-18-167 28m170-6q-83-18-165 28" fill="none" stroke="#bc926c" stroke-width="3"/>
    <path d="M421 290v49l12-11 12 5v-48Z" fill="#d67c75" stroke-width="3"/>
  </g>
  <path d="M0 548h600M18 559h564" stroke="#efc68a" stroke-width="5" stroke-linecap="round"/>
</g>
${star(163,552,17)}${star(910,625,20)}${star(145,855,9)}${star(928,879,10)}
<g text-anchor="middle" font-family="Arial, sans-serif">
  <text x="540" y="1041" font-size="28" font-weight="bold" letter-spacing="4" fill="#f4d39b">READ · CHALLENGE · EARN XP</text>
  <text x="540" y="1092" font-size="27" fill="#e7d7ed">Discover illustrated stories and build your Bible knowledge.</text>
  <rect x="197" y="1142" width="686" height="82" rx="41" fill="url(#gold)"/>
  <text x="540" y="1195" font-size="32" font-weight="bold" fill="#30213e">Play Scripture Trails →</text>
  <text x="540" y="1282" font-size="22" fill="#d6bed5">Open Church Friendlies · Start with the Law books</text>
</g>
</svg>`;
async function main() {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "scripture-trails-flyer.svg"), svg);
  await sharp(Buffer.from(svg)).png().toFile(path.join(out, "scripture-trails-flyer.png"));
}
main().catch(e => { console.error(e); process.exitCode = 1; });
