const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");
const out = path.join(process.cwd(), "campaign", "appreciation");
const data = JSON.parse(fs.readFileSync(path.join(out, "firebase-snapshot.json"), "utf8"));
const logo = "data:image/svg+xml;base64," + fs.readFileSync("public/brand/mark.svg").toString("base64");
const n = data.uniquePlayerIds.toLocaleString("en-US");
const games = data.completedResults.toLocaleString("en-US");
function spark(x,y,r) {
  return `<path d="M${x} ${y-r}Q${x+2} ${y-2} ${x+r} ${y}Q${x+2} ${y+2} ${x} ${y+r}Q${x-2} ${y+2} ${x-r} ${y}Q${x-2} ${y-2} ${x} ${y-r}Z" fill="#f6d291"/>`;
}
function artwork(vertical) {
  const w = vertical ? 1080 : 1200, h = vertical ? 1920 : 630;
  const cx = vertical ? 540 : 900, cy = vertical ? 940 : 310, radius = vertical ? 420 : 240;
  const rings = Array.from({length:13}, (_,i) => `<circle cx="${cx}" cy="${cy}" r="${radius+i*19}" fill="none" stroke="#dfb47d" stroke-opacity="${.24-i*.012}" stroke-width="1.4"/>`).join("");
  const rays = Array.from({length:32}, (_,i) => {
    const a=i*Math.PI/16,b=(i+.75)*Math.PI/16, r=radius*1.8;
    return `<path d="M${cx} ${cy}L${cx+r*Math.cos(a)} ${cy+r*Math.sin(a)}L${cx+r*Math.cos(b)} ${cy+r*Math.sin(b)}Z" fill="${["#6cb7b0","#9c78b5","#e5a572"][i%3]}" opacity=".065"/>`;
  }).join("");
  const text = (x,y,size,content,fill,font="Arial",weight="normal",extra="") =>
    `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${content}</text>`;
  const book = `<g transform="translate(${cx} ${cy}) scale(${radius/300})">
    <path d="M-190 92V-48Q-190 -175 0 -238Q190 -175 190 -48V92Z" fill="#2d2946" stroke="url(#gold)" stroke-width="5"/>
    <path d="M0 -225L-176 -48L0 12Z" fill="#4f9397"/><path d="M0 -225L176 -48L0 12Z" fill="#84679e"/>
    <path d="M-176 -48V82L0 12Z" fill="#527996"/><path d="M176 -48V82L0 12Z" fill="#ae718b"/>
    <circle cy="-65" r="68" fill="url(#gold)" stroke="#402a45" stroke-width="4"/>
    <path d="M0 -112Q6 -75 40 -65Q6 -57 0 -18Q-6 -57 -40 -65Q-6 -75 0 -112Z" fill="#fff1c4"/>
    <path d="M-155 29Q-80 4 0 48Q80 4 155 29V102Q80 83 0 125Q-80 83 -155 102Z" fill="url(#gold)" stroke="#38253d" stroke-width="6"/>
    <path d="M0 48V122M-136 47Q-80 30 -20 57M136 47Q80 30 20 57" fill="none" stroke="#a5745b" stroke-width="3"/>
    <path d="M-202 137H202" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>
  </g>`;
  const content = vertical
    ? `<g text-anchor="middle">
      <image href="${logo}" x="502" y="105" width="76" height="76"/>
      ${text(540,230,25,"CHURCH FRIENDLIES","#f4d39e","Arial","bold",'letter-spacing="5"')}
      ${text(540,365,64,"A community milestone","#fff2d9","Georgia")}
      ${text(540,540,158,n,"url(#gold)","Georgia","bold")}
      ${text(540,602,31,"PLAYERS SINCE LAUNCH","#f4d39e","Arial","bold",'letter-spacing="4"')}
      </g>
      ${book}${spark(155,850,19)}${spark(910,1010,15)}
      <g text-anchor="middle">
      ${text(540,1430,52,"Thank you for playing","#fff2d9","Georgia")}
      ${text(540,1500,30,games+" completed results","#f4d39e","Arial","bold")}
      ${text(540,1590,28,"For every quiz, every battle, every player.","#d9cce0")}
      ${text(540,1780,23,"PLAY  ·  LEARN  ·  RETURN","#f4d39e","Arial","bold",'letter-spacing="4"')}
      </g>`
    : `<image href="${logo}" x="70" y="55" width="48" height="48"/>
      ${text(130,89,20,"CHURCH FRIENDLIES","#f4d39e","Arial","bold",'letter-spacing="3"')}
      ${text(70,180,38,"A community milestone","#fff2d9","Georgia")}
      ${text(62,325,125,n,"url(#gold)","Georgia","bold")}
      ${text(70,372,24,"PLAYERS SINCE LAUNCH","#f4d39e","Arial","bold",'letter-spacing="3"')}
      <path d="M70 406H520" stroke="#bb936d"/>
      ${text(70,460,32,"Thank you for playing","#fff2d9","Georgia")}
      ${text(70,507,22,games+" completed results","#d9cce0")}
      ${book}${spark(690,120,13)}${spark(1105,470,16)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#20182f"/><stop offset=".55" stop-color="#38264c"/><stop offset="1" stop-color="#162c3c"/></linearGradient>
  <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff0bd"/><stop offset=".5" stop-color="#f4cd8c"/><stop offset="1" stop-color="#d99763"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#d69b73" stop-opacity=".38"/><stop offset="1" stop-color="#d69b73" stop-opacity="0"/></radialGradient>
  <pattern id="lines" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 32L32 0" stroke="#c9a9d6" stroke-opacity=".075"/></pattern></defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/><rect width="${w}" height="${h}" fill="url(#lines)"/>
  <circle cx="${cx}" cy="${cy}" r="${radius*1.6}" fill="url(#halo)"/>${rays}${rings}
  <rect x="24" y="24" width="${w-48}" height="${h-48}" rx="18" stroke="#d9ae79" stroke-opacity=".65" fill="none"/>
  ${content}</svg>`;
}
async function main() {
  for (const [name,vertical] of [["players-vertical",true],["players-x",false]]) {
    const svg = artwork(vertical);
    fs.writeFileSync(path.join(out,name+".svg"),svg);
    await sharp(Buffer.from(svg)).png().toFile(path.join(out,name+".png"));
  }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
