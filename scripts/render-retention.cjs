const sharp = require("sharp");
const ffmpeg = require("@ffmpeg-installer/ffmpeg").path;
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const out = path.join(process.cwd(), "campaign", "day-" + (process.argv[2] === "3" ? "3" : "2"), "media");
fs.mkdirSync(out, { recursive: true });
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const day = process.argv[2] === "3" ? "3" : "2";
const slides = day === "2" ? [
  ["DAY 02 · LEARNING STREAKS", ["Build a learning", "streak"], ["Complete a round with a correct answer."]],
  ["COME BACK DAILY", ["One day at", "a time"], ["Your streak grows on consecutive UTC days."]],
  ["REACH SEVEN", ["7-day milestone"], ["Earn one streak protection."]],
  ["CHURCH FRIENDLIES", ["How long can", "you keep going?"], ["Play today and download your streak card."]]
] : [
  ["DAY 03 · WEEKLY QUESTS", ["This week’s", "Bible quests"], ["Three goals to work toward."]],
  ["QUEST 01", ["Complete three", "learning rounds"], ["Review the Scripture after each round."]],
  ["MORE GOALS", ["Learn on 3 days", "or score 5/5"], ["Quests reset every Monday at 00:00 UTC."]],
  ["CHURCH FRIENDLIES", ["Start a quest", "today"], ["Visit your learning goals on the home page."]]
];
function artwork(slide, w, h) {
  const scale = Math.min(w / 1080, h / 1080);
  const rays = Array.from({length: 24}, (_, i) => {
    const a = i * Math.PI / 12, b = (i + .72) * Math.PI / 12;
    return '<path d="M'+w/2+' '+h*.58+'L'+(w/2+700*scale*Math.cos(a))+' '+(h*.58+700*scale*Math.sin(a))+'L'+(w/2+700*scale*Math.cos(b))+' '+(h*.58+700*scale*Math.sin(b))+'Z" fill="#e4b779" opacity=".09"/>';
  }).join("");
  const lines = (texts, y, gap, size, color, family) => '<g text-anchor="middle" font-family="'+family+'" font-size="'+size+'" fill="'+color+'">'+texts.map((t,i)=>'<text x="'+w/2+'" y="'+(y+i*gap)+'">'+esc(t)+'</text>').join("")+'</g>';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#15152d"/><stop offset=".6" stop-color="#32224d"/><stop offset="1" stop-color="#172c42"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>${rays}
    <rect x="${w*.035}" y="${h*.025}" width="${w*.93}" height="${h*.95}" rx="28" fill="none" stroke="#d7ab72" stroke-opacity=".55" stroke-width="2"/>
    ${lines(["CHURCH FRIENDLIES"],h*.11,0,27*scale,"#f5c986","Arial")}
    ${lines([slide[0]],h*.19,0,22*scale,"#f5c986","Arial")}
    ${lines(slide[1],h*.28,66*scale,58*scale,"#fff1d8","Georgia")}
    <g transform="translate(${w/2} ${h*.58}) scale(${scale})">
      <path d="M-200 150V-35Q-200 -150 0 -210Q200 -150 200 -35V150Z" fill="#245267" stroke="#e1ad70" stroke-width="5"/>
      <path d="M0 -210L-200 -35 0 0Z" fill="#498b93"/><path d="M0 -210L200 -35 0 0Z" fill="#77558f"/>
      <circle r="130" fill="#25213e" stroke="#efbd79" stroke-width="3"/>
      <path d="M0 -45Q-65 -100 -105 -65V75Q-65 45 0 95Q65 45 105 75V-65Q65 -100 0 -45Z M0 -45V95" fill="none" stroke="#f4ca88" stroke-width="7" stroke-linejoin="round"/>
    </g>
    ${lines(slide[2],h*.80,39*scale,27*scale,"#f4e6d5","Arial")}
    ${lines(["PLAY · LEARN · RETURN"],h*.94,0,20*scale,"#f5c986","Arial")}
  </svg>`);
}
async function main() {
  for (let i=0;i<slides.length;i++) await sharp(artwork(slides[i],1080,1920)).png().toFile(path.join(out,"slide-"+(i+1)+".png"));
  await sharp(artwork(slides[0],1200,630)).png().toFile(path.join(out,"launch-x.png"));
  await sharp(artwork(slides[0],1080,1080)).png().toFile(path.join(out,"launch-square.png"));
  const args = ["-y", ...slides.flatMap((_,i)=>["-loop","1","-t","3","-i",path.join(out,"slide-"+(i+1)+".png")]),
    "-filter_complex_threads","1","-filter_complex","[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0,format=yuv420p[v]",
    "-map","[v]","-r","24","-c:v","libx264","-threads","2","-preset","fast","-crf","23","-movflags","+faststart","-an",path.join(out,"day-" + day + "-vertical.mp4")];
  const result = spawnSync(ffmpeg,args,{stdio:"inherit"});
  if (result.status !== 0) throw new Error("Video rendering failed.");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
