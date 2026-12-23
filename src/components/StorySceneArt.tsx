import { useId } from "react";
import type { StoryScene } from "@/lib/story-library";

const palettes: Record<StoryScene, [string, string, string, string, string]> = {
  pasture: ["#7256a1", "#ffc28c", "#92769b", "#67978b", "#315e59"],
  desert: ["#68477d", "#ffb975", "#bd796e", "#c68b61", "#805147"],
  prison: ["#242c51", "#8e79a2", "#61587a", "#514968", "#302c49"],
  palace: ["#67478e", "#ffc77f", "#a4788e", "#b78365", "#644866"],
  river: ["#6761a5", "#f8b68e", "#8b85a4", "#6eaaa5", "#326e71"],
  bush: ["#4e4185", "#f1a479", "#956c88", "#a07869", "#614d64"],
  sea: ["#403c79", "#a3a5df", "#7479b3", "#4f92b6", "#285b89"],
  mountain: ["#61599b", "#f6b7a0", "#827da2", "#6d858c", "#405e70"],
  valley: ["#786298", "#ffc68c", "#a38293", "#8b9b80", "#526b5c"],
  city: ["#704f91", "#f9b887", "#a87989", "#b78b72", "#70596e"],
};

function House({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="#674c65" strokeWidth="2" strokeLinejoin="round">
    <path d="M0 18 24 7 51 18 28 28Z" fill="#e9ac78" />
    <path d="M0 18v29l28 12V28Z" fill="#d58c68" /><path d="M28 28 51 18v29L28 59Z" fill="#f4c58a" />
    <path d="M19 43v-9q4-7 9 0v20Z" fill="#795873" /><path d="M36 33l8-4v9l-8 4Z" fill="#a66f66" />
  </g>;
}

function Traveler({ scene }: { scene: StoryScene }) {
  const robe = scene === "pasture" ? "#e97668" : scene === "prison" ? "#a695cf" : "#e5a770";
  return <g transform="translate(390 214)" stroke="#493850" strokeWidth="3" strokeLinejoin="round">
    <ellipse cx="18" cy="97" rx="31" ry="7" fill="#342b47" opacity=".32" stroke="none" />
    <path d="M7 76 4 94l-9 3 17 1 6-20m10-2 5 18 12 3-17 1-9-22" fill="#825c57" />
    <path d="M5 31q13-9 26 0l10 48q-19 12-44 0Z" fill={robe} />
    <path d="M10 31 4 77m20-48 9 52" stroke="#f6d091" strokeWidth="4" fill="none" />
    <path d="M5 35q-9 8-11 27l7 3 13-23m16-6q10 9 13 24l-7 4-13-19" fill={robe} />
    <path d="M-6 62q-4 6 1 9l6-5m40-6q7 4 3 9l-8-5" fill="#c98769" />
    <path d="M6 12q0-15 15-15 16 0 16 17l-5 15q-13 9-23-2Z" fill="#c98769" />
    <path d="M4 14q-2-19 16-21 20-1 20 19l-8-3-5-8Q16 12 4 14Z" fill="#503b51" />
    <path d="M27 17h3" strokeLinecap="round" /><path d="M7 3q15-8 29 0" stroke="#f2bd70" strokeWidth="4" fill="none" />
  </g>;
}

export default function StorySceneArt({ scene, className = "" }: { scene: StoryScene; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [top, horizon, far, mid, near] = palettes[scene];
  const water = scene === "river" || scene === "sea";
  const built = scene === "city";
  return <svg className={`story-scene-art ${className}`} viewBox="0 0 800 380" role="img"
    aria-label={`Illustrated biblical landscape, ${scene}`} preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id={`${id}sky`} x2="0" y2="1"><stop stopColor={top} /><stop offset="1" stopColor={horizon} /></linearGradient>
      <linearGradient id={`${id}ground`} x2="0" y2="1"><stop stopColor={mid} /><stop offset="1" stopColor={near} /></linearGradient>
      <radialGradient id={`${id}glow`}><stop stopColor="#fff0b6" stopOpacity=".7" /><stop offset="1" stopColor="#ffc381" stopOpacity="0" /></radialGradient>
    </defs>
    <path d="M0 0h800v380H0Z" fill={`url(#${id}sky)`} />
    <circle cx="590" cy="98" r="100" fill={`url(#${id}glow)`} />
    <circle cx="590" cy="98" r="32" fill="#ffe1a2" opacity=".92" />
    <g fill="#ffe5b9" opacity=".7">
      {[[54,32],[132,65],[205,25],[292,61],[375,24],[452,56],[528,24],[671,40],[749,73]].map(([x,y], i) =>
        <path key={x} transform={`translate(${x} ${y}) scale(${i % 3 === 0 ? 1.4 : .8})`} d="M0-5 1.5-1.5 5 0 1.5 1.5 0 5-1.5 1.5-5 0-1.5-1.5Z" />)}
    </g>
    <path d="M0 191 73 127l47 38 82-83 76 75 71-54 81 69 61-47 80 58 69-54 90 50 70-45v117H0Z" fill={far} />
    <path d="m150 135 52-53 48 48-37-17-15 9-15-8Zm153 5 46-37 42 36-36-15-16 9-13-8Z" fill="#f4c3a8" opacity=".55" />
    <path d="M0 218q79-62 161-29t151-3q73-44 156-8t153 4q81-37 179-1v116H0Z" fill={mid} />
    {built && <g><House x={70} y={151} scale={.9} /><House x={116} y={142} scale={1.2} />
      <House x={174} y={163} scale={.8} /><House x={635} y={145} scale={1.3} /><House x={699} y={164} scale={.9} />
      <path d="M134 150v-33l17-13 17 13v33Z" fill="#e5ac78" stroke="#735675" strokeWidth="3" />
      <path d="m130 118 21-17 21 17Z" fill="#a56a77" /></g>}
    {scene === "palace" && <g stroke="#76546b" strokeWidth="3" strokeLinejoin="round">
      <path d="M95 203v-76l95-39 93 39v76Z" fill="#d39a75" />
      <path d="m84 127 106-46 106 46-7 12-99-38-98 38Z" fill="#f2c17d" />
      <path d="M143 202v-43q0-32 47-45 47 13 47 45v43Z" fill="#765677" />
      {[107, 128, 246, 265].map(x => <g key={x}>
        <path d={`M${x} 140h11v61h-11Z`} fill="#f3c48d" />
        <path d={`M${x-3} 136h17v6h-17Zm0 62h17v6h-17Z`} fill="#d79870" />
      </g>)}
      <path d="M165 192v-23l9-8 16 8 16-8 9 8v23Z" fill="#edb654" />
      <path d="M158 193h64v8h-64Z" fill="#f8d391" />
    </g>}
    {water && <g>
      <path d={scene === "sea" ? "M0 215q110-28 220 0l119 165H0Zm800 0q-110-28-220 0L461 380h339Z" : "M0 212q200-35 365 8t435-10v170H0Z"} fill={near} />
      <g fill="none" stroke="#a3d5db" strokeWidth="3" opacity=".65">
        {Array.from({length: 6}, (_, i) => <path key={i} d={`M${12+i*7} ${237+i*22}q65-12 130 0m${scene === "sea" ? 465 : 260} 0q65-12 130 0`} />)}
      </g>
    </g>}
    <path d="M0 272q112-36 228-14t199-6q155-46 373 6v122H0Z" fill={`url(#${id}ground)`} opacity={water ? ".75" : "1"} />
    <path d="M305 380q-10-33 69-62t85-65l21-6q4 43-78 77t-42 56Z" fill="#e7ba89" opacity=".78" />
    {scene === "pasture" && <g fill="#f5d9b1" stroke="#68566b" strokeWidth="2">
      {[76,128,190,650,710].map((x, i) => <g key={x} transform={`translate(${x} ${260+(i%2)*12})`}>
        <ellipse rx="15" ry="9" /><circle cx="13" cy="-3" r="6" /><path d="M-7 7v7m12-7v7" /></g>)}
    </g>}
    {scene === "bush" && <g transform="translate(555 206)">
      <path d="M0 58q-35-15-29-40 11 14 21 13-9-30 11-49-1 24 13 30 5-24 23-35-5 24 7 38 18-13 20-27 17 36-7 65Z" fill="#ff9762" />
      <path d="M-9 54q-12-14-5-28 11 15 18 10Q3 14 17 5q-1 19 10 31 10-6 16-17 11 22-4 36Z" fill="#ffda79" />
      <path d="M-23 60q8-21 29-13 13-18 27 0 22-9 33 13Z" fill="#487d62" />
    </g>}
    {scene === "prison" && <g fill="#423950" stroke="#766480" strokeWidth="4">
      <path d="M0 0h118v380H0Zm683 0h117v380H683Z" />
      {[35,95,155,215].map(y => <path key={y} d={`M0 ${y}h118m565 0h117`} />)}
      <path d="M118 0q282 125 565 0v19Q400 149 118 19Z" />
    </g>}
    <Traveler scene={scene} />
    <g fill={near} opacity=".9">
      {Array.from({length: 18}, (_, i) => {
        const x = i < 9 ? i * 18 : 640 + (i-9)*20;
        const y = 345 + (i%3)*9;
        return <path key={i} d={`M${x} 380q-4-22-12-${380-y} 14 11 15 30 2-20 11-29-7 22-5 34Z`} />;
      })}
    </g>
  </svg>;
}
