import { useId } from "react";
import { bibleLibrary } from "@/lib/bible-library";

type Kind = "trails" | "old" | "new" | "section" | "book" | "story";
type Motif = "compass" | "scroll" | "gospel" | "garden" | "sea" | "altar" | "camp" | "tablets" |
  "ark" | "tower" | "tent" | "mountain" | "coat" | "prison" | "grain" | "crown" | "lamp" |
  "harp" | "quill" | "star" | "city" | "fish" | "letter" | "vision" |
  "well" | "ladder" | "cradle" | "family" | "pillar" | "ring" | "cup" | "handshake" |
  "flame" | "scales" | "basket" | "staff" | "calendar" | "map" | "music";
const colors = [
  ["#67518e","#c1a5ed","#ffcf76","#ef947d","#68b9ad"],
  ["#365d71","#88b9c7","#ffd182","#e88771","#75bbaa"],
  ["#775074","#d6a2c6","#ffe09b","#ed9479","#86b9cd"],
  ["#456558","#a2cba2","#ffcc79","#df8d76","#9d9ad6"],
];

function MotifDrawing({ motif, light, gold, coral, mint }: { motif: Motif; light: string; gold: string; coral: string; mint: string }) {
  switch (motif) {
    case "compass": return <><path d="M13 48q22-7 45 7 23-14 47-7l-3 27q-23-5-44 8-23-13-42-8Z" fill={light}/>
      <path d="M58 55v28M23 56q16-4 28 5m15 0q15-9 31-5" fill="none"/>
      <circle cx="76" cy="34" r="22" fill={gold}/><circle cx="76" cy="34" r="16" fill="#fff0c7"/>
      <path d="m84 24-5 14-12 7 5-14Z" fill={coral}/></>;
    case "scroll": return <><path d="M27 22h51q9 0 9 9v7H35v29q0 8-8 8-8 0-8-8V31q0-9 8-9Z" fill={gold}/>
      <path d="M27 22q8 0 8 9v36q0 8 8 8h34q10 0 10-9V38H35" fill={light}/>
      <path d="M43 43h33m-33 9h26m-26 9h30" fill="none"/></>;
    case "gospel": return <><path d="M19 42q21-6 40 7 21-13 42-7l-3 30q-21-5-39 8-22-13-38-8Z" fill={light}/>
      <path d="M59 49v31m-32-29q13-3 24 5m17 0q12-8 25-5" fill="none"/>
      <path d="M58 14v26m-10-17h20" stroke={gold} strokeWidth="5"/></>;
    case "garden": return <><path d="M56 73V37m0 17L39 40m17 8 17-16" fill="none" strokeWidth="6"/>
      <g fill={mint}><circle cx="38" cy="35" r="15"/><circle cx="57" cy="26" r="18"/><circle cx="77" cy="38" r="15"/></g>
      <circle cx="47" cy="39" r="4" fill={coral}/><circle cx="67" cy="31" r="4" fill={gold}/><path d="M35 74q22-7 44 0" fill="none"/></>;
    case "sea": return <><path d="M12 58q13-9 27 0t27 0 27 0 17 0v17H12Z" fill={mint}/>
      <path d="M14 50q10-23 28-28l-6 28 13 8-32 4Z" fill={light}/>
      <path d="M106 50Q96 27 78 22l6 28-13 8 32 4Z" fill={coral}/><path d="M24 69q13-6 26 0t26 0 26 0" fill="none"/></>;
    case "altar": return <><path d="m26 55 32-13 34 13-33 14Z" fill={gold}/><path d="M26 55v18l33 12 33-15V55L59 69Z" fill={coral}/>
      <path d="M56 49q-16-10 1-29-1 12 9 18 7-7 6-13 14 17-3 24Z" fill={gold}/></>;
    case "camp": return <><path d="m11 70 32-43 34 43Z" fill={gold}/><path d="m43 27 34 43H57Z" fill={coral}/>
      <path d="m55 76 24-34 29 34Z" fill={mint}/><path d="m79 42 29 34H90Z" fill={coral}/>
      <path d="m34 70 9-20 10 20m18 6 8-15 9 15" fill={light}/></>;
    case "tablets": return <><path d="M23 73V31q0-14 17-14t17 14v42Z" fill={gold}/>
      <path d="M57 73V31q0-14 17-14t17 14v42Z" fill={light}/><path d="M31 34h18m-18 10h18m-18 10h18m17-20h17m-17 10h17m-17 10h17" fill="none"/></>;
    case "ark": return <><path d="M15 61q43 8 89-3L91 77H34Z" fill={coral}/><path d="M32 59V36l21-13 30 5 14 15v16Z" fill={gold}/>
      <path d="m28 37 25-18 32 6 16 18-48-9Z" fill={light}/><path d="M45 44h12v12H45Zm22-3h10v10H67Z" fill={mint}/></>;
    case "tower": return <><path d="m22 75 14-23 9-24 11-13 21 4 7 21 13 23 8 12Z" fill={gold}/>
      <path d="m33 52 55 3m-46-21 40 4m-32-18 26 4" fill="none"/><path d="m48 75 11-22 12 22Z" fill={coral}/></>;
    case "tent": return <><path d="m15 75 42-57 49 57Z" fill={gold}/><path d="m57 18 49 57H73Z" fill={coral}/>
      <path d="m43 75 14-34 17 34Z" fill={light}/><path d="m15 75-7 7m98-7 7 7" fill="none"/></>;
    case "mountain": return <><path d="m10 78 48-63 48 63Z" fill={coral}/><path d="m58 15 48 63H73Z" fill={mint}/>
      <path d="m43 35 15-20 15 21-14-5Z" fill={gold}/></>;
    case "coat": return <><path d="m43 19 13 8 14-8 26 22-13 17-10-9 3 30H39l3-30-10 9-15-17Z" fill={gold}/>
      <path d="m43 20 11 58h11L56 27m13-7 5 58h-9" fill={coral}/><path d="m26 36 13 11m42-12 10 9" stroke={mint} strokeWidth="5"/></>;
    case "prison": return <><path d="M21 78V39q0-24 37-24t38 24v39Z" fill={coral}/>
      <path d="M38 78V40q0-15 20-15t21 15v38Z" fill={light}/><path d="M48 29v49m12-52v52m12-47v47M39 52h39" stroke={gold} strokeWidth="3"/></>;
    case "grain": return <><path d="m32 79 13-52m10 52 6-58m8 58 15-48" fill="none" strokeWidth="4"/>
      {[ [45,27],[61,21],[84,31] ].map(([x,y],i) => <g key={i} transform={`translate(${x} ${y})`} fill={gold}>
        <path d="M0 25q-16-9-13-19Q-2 9 0 25Zm0-6q15-8 13-19Q1 6 0 19Zm0-7Q-8 2 0-8 8 2 0 12Z"/></g>)}</>;
    case "crown": return <><path d="m19 30 18 15 21-29 22 29 18-15-8 39H27Z" fill={gold}/>
      <path d="M27 69h63v9H27Z" fill={coral}/><circle cx="58" cy="55" r="6" fill={mint}/></>;
    case "lamp": return <><path d="M34 62q20-9 44 0l-7 13H41Z" fill={coral}/><path d="M56 60q-18-10 0-32-2 13 9 21 7-6 7-13 12 17-5 24Z" fill={gold}/>
      <path d="M25 54h-7m63-8 8-4M34 33l-6-6" stroke={gold}/></>;
    case "harp": return <><path d="M28 20q30-9 58 8l-9 49H34q-12-22-6-57Z" fill={gold}/>
      <path d="M38 30q20-6 38 7l-7 31H43Z" fill={light}/><path d="M48 29v39m9-39v39m9-36v36" fill="none"/></>;
    case "quill": return <><path d="M26 66h51l8 12H19Z" fill={coral}/><path d="M43 63q8-39 46-49-1 28-37 45Z" fill={light}/>
      <path d="m39 68 40-45m-25 27 17-2" fill="none"/></>;
    case "star": return <><path d="m58 13 9 26 28 1-22 17 8 27-23-16-23 16 8-27-22-17 28-1Z" fill={gold}/>
      <path d="m58 13 9 26-9 16-9-16Z" fill={coral}/></>;
    case "city": return <><path d="M19 76V38h17v-9h11v47Zm30 0V26h22v50Zm23 0V41h25v35Z" fill={light}/>
      <path d="M49 26 60 15l11 11m1 15 12-10 13 10M28 49v10m31-24v10m23 5v10" fill={coral}/></>;
    case "fish": return <><path d="M22 49q24-29 52-5l23-17v43L74 54Q43 78 22 49Z" fill={mint}/>
      <circle cx="39" cy="47" r="3" fill="#49385e"/><path d="M50 38q-8 12 0 24m10-21 8-11 7 15" fill={gold}/></>;
    case "letter": return <><rect x="19" y="29" width="78" height="47" rx="6" fill={light}/>
      <path d="m20 32 38 27 38-27M20 74l26-22m50 22L70 52" fill="none"/><circle cx="58" cy="57" r="7" fill={coral}/></>;
    case "vision": return <><path d="M15 49q43-42 86 0-43 42-86 0Z" fill={light}/><circle cx="58" cy="49" r="16" fill={mint}/>
      <circle cx="58" cy="49" r="7" fill={gold}/><path d="M58 14v9m-25-3 5 8m45-8-5 8" fill="none"/></>;
    case "well": return <><path d="M25 51q33-15 66 0v20q-33 15-66 0Z" fill={coral}/>
      <ellipse cx="58" cy="51" rx="33" ry="10" fill={mint}/><path d="M31 48V24m54 24V24M25 24h66l-33-12Z" fill={gold}/>
      <path d="M58 25v15m-8 0h16l-3 10H53Z" fill={light}/></>;
    case "ladder": return <><path d="m32 80 26-65m-8 65 26-65" fill="none" strokeWidth="5"/>
      <path d="m39 66 17 3m-12-16 17 3m-12-16 17 3m-12-16 17 3" fill="none" stroke={gold} strokeWidth="4"/>
      <path d="m87 14 3 6 7 2-7 2-3 6-2-6-7-2 7-2Z" fill={gold}/></>;
    case "cradle": return <><path d="M20 46q36 12 76-2l-9 23q-30 13-58-1Z" fill={coral}/>
      <path d="M26 45q10-24 30-13l21 12" fill={light}/><path d="M20 75q38 13 78-2M35 67l-4 10m46-9 5 9" fill="none" strokeWidth="4"/>
      <path d="M37 53v13m13-10v14m14-13v13m13-17v14" fill="none"/></>;
    case "family": return <><g fill={gold}><circle cx="38" cy="31" r="11"/><circle cx="76" cy="31" r="11"/></g>
      <path d="M19 72q0-30 19-30t19 30Z" fill={coral}/><path d="M57 72q0-30 19-30t19 30Z" fill={mint}/>
      <circle cx="57" cy="51" r="8" fill={light}/><path d="M44 77q0-19 13-19t13 19Z" fill={gold}/></>;
    case "pillar": return <><path d="m37 67 6-43 30-5 9 48Z" fill={light}/>
      <path d="m43 24 16 7 14-12m-14 12 4 36" fill="none"/><path d="M26 68h64l7 10H19Z" fill={coral}/>
      <path d="m35 14 3 6 6 2-6 2-3 6-2-6-6-2 6-2Z" fill={gold}/></>;
    case "ring": return <><circle cx="56" cy="52" r="23" fill={gold}/><circle cx="56" cy="52" r="14" fill={light}/>
      <path d="m42 27 8-12h16l8 12-18 11Z" fill={mint}/><path d="m50 15 6 23 10-23m-24 12h32" fill="none"/></>;
    case "cup": return <><path d="M32 22h49l-5 30q-4 16-20 16T36 52Z" fill={gold}/>
      <path d="M81 29q25-2 16 15-5 9-20 9M56 68v9m-17 2h34" fill="none" strokeWidth="4"/>
      <path d="m55 32 4 7 8 1-6 5 2 8-8-4-7 4 2-8-6-5 8-1Z" fill={coral}/></>;
    case "handshake": return <><path d="m13 37 19-9 18 14-18 24-20-13Z" fill={mint}/>
      <path d="m105 36-19-8-16 13 17 25 19-13Z" fill={coral}/>
      <path d="m37 44 17-12 16 5 17 18-11 15-9 3-20-13-9-6Z" fill={gold}/>
      <path d="m54 34-12 14q5 8 14 1l8-6 18 15m-21 1 13 11m-20-6 12 10" fill="none"/></>;
    case "flame": return <><path d="M30 70q-17-18 3-39-1 16 13 23Q39 29 60 14q-3 21 13 34 8-7 10-18 24 32-2 44Z" fill={coral}/>
      <path d="M45 72q-8-12 11-27-1 12 9 19 8-7 9-15 11 17-2 25Z" fill={gold}/></>;
    case "scales": return <><path d="M58 21v51m-23 6h46M24 33h68" fill="none" strokeWidth="4"/>
      <circle cx="58" cy="23" r="6" fill={gold}/><path d="m30 34-14 26h28Zm56 0L72 60h28Z" fill={mint}/>
      <path d="M16 60q14 18 28 0m28 0q14 18 28 0" fill={coral}/></>;
    case "basket": return <><path d="M21 43q37-16 75 0l-10 29q-27 14-54 0Z" fill={gold}/>
      <path d="M30 42q2-29 28-29t29 29M27 52h63m-59 10h56M40 43l6 32m14-35v39m18-36-5 32" fill="none"/>
      <ellipse cx="58" cy="43" rx="37" ry="8" fill={coral}/></>;
    case "staff": return <><path d="m39 80 26-56q7-15 19-7 10 8 0 18" fill="none" stroke={gold} strokeWidth="8"/>
      <path d="M59 42q-18-2-18-16 16 1 18 16Zm9-12q0-15 14-17 1 14-14 17Z" fill={mint}/></>;
    case "calendar": return <><rect x="22" y="24" width="72" height="54" rx="7" fill={light}/>
      <path d="M22 35q0-11 7-11h58q7 0 7 11v5H22Z" fill={coral}/>
      <path d="M38 17v14m40-14v14" fill="none" strokeWidth="5"/>
      <g fill={mint}><rect x="34" y="49" width="12" height="10" rx="2"/><rect x="52" y="49" width="12" height="10" rx="2"/>
      <rect x="70" y="49" width="12" height="10" rx="2"/></g><path d="M34 67h30" fill="none"/></>;
    case "map": return <><path d="m17 29 27-9 29 10 27-9v49l-27 10-29-10-27 9Z" fill={light}/>
      <path d="M44 20v50m29-40v50" fill="none"/><path d="M28 59q12-17 25-7t29-10" fill="none" stroke={coral} strokeWidth="4" strokeDasharray="4 4"/>
      <circle cx="83" cy="41" r="5" fill={gold}/></>;
    case "music": return <><path d="M43 62V27l40-10v38" fill="none" stroke={gold} strokeWidth="6"/>
      <path d="m43 35 40-10" fill="none" strokeWidth="4"/>
      <ellipse cx="34" cy="66" rx="12" ry="8" fill={coral}/><ellipse cx="74" cy="59" rx="12" ry="8" fill={mint}/></>;
  }
}

const sectionMotifs: Record<string, Motif> = {
  "Law (Pentateuch / Torah)": "tablets", History: "city", "Poetry & Wisdom": "harp",
  "Major Prophets": "quill", "Minor Prophets": "lamp", Gospels: "gospel",
  "Letters (Epistles)": "letter", "Apocalyptic / Prophecy": "vision",
};
const bookMotifs: Record<string, Motif> = {
  Genesis:"garden", Exodus:"sea", Leviticus:"altar", Numbers:"camp", Deuteronomy:"tablets",
  Joshua:"mountain", Judges:"lamp", Ruth:"grain", "1 Samuel":"crown", "2 Samuel":"city",
  "1 Kings":"crown", "2 Kings":"city", Psalms:"harp", Proverbs:"scroll", Jonah:"fish",
  Matthew:"gospel", Mark:"lamp", Luke:"quill", John:"star", Acts:"lamp", Revelation:"vision",
};
const genesisMotifs: Record<number, Motif> = {
  1:"garden", 4:"altar", 6:"ark", 10:"tower", 12:"tent", 15:"star", 18:"city",
  20:"cradle", 22:"mountain", 23:"scroll", 25:"well", 27:"ladder", 29:"family",
  31:"pillar", 34:"city", 37:"coat", 38:"ring", 39:"prison", 41:"grain",
  42:"cup", 45:"handshake", 48:"crown",
};
const lawMotifs: Record<string, Record<number, Motif>> = {
  Exodus: {1:"basket",3:"flame",5:"crown",8:"vision",11:"calendar",13:"sea",16:"grain",19:"mountain",21:"scroll",25:"tent",32:"ring",35:"camp"},
  Leviticus: {1:"grain",4:"altar",6:"scroll",8:"crown",10:"flame",11:"vision",16:"pillar",17:"family",21:"lamp",23:"calendar",25:"garden",26:"scales"},
  Numbers: {1:"camp",5:"scales",7:"altar",10:"music",13:"map",15:"letter",16:"staff",18:"scroll",20:"well",22:"star",25:"family",27:"handshake",31:"pillar",33:"compass",35:"city"},
  Deuteronomy: {1:"map",4:"scroll",5:"tablets",6:"family",12:"altar",15:"calendar",17:"crown",19:"scales",22:"tent",26:"grain",27:"mountain",29:"ring",31:"music",33:"star"},
};
function getMotif(kind: Kind, name: string): Motif {
  if (kind === "trails") return "compass";
  if (kind === "old") return "scroll";
  if (kind === "new") return "gospel";
  if (kind === "section") return sectionMotifs[name] ?? "scroll";
  const [book, chapterText] = name.split(" ");
  const chapter = Number(chapterText);
  if (kind === "story" && book === "Genesis") {
    return genesisMotifs[chapter] ?? "garden";
  }
  if (kind === "story" && lawMotifs[book]?.[chapter]) return lawMotifs[book][chapter];
  const fullBook = name.replace(/ \d+$/, "");
  const known = bookMotifs[fullBook];
  if (known) return known;
  const all = bibleLibrary.flatMap(t => t.sections.flatMap(s => s.books));
  const options: Motif[] = ["scroll","city","quill","lamp","star","letter","mountain","harp","vision"];
  return options[Math.max(0,all.indexOf(fullBook)) % options.length];
}

export default function TrailArt({ kind = "book", name = "" }: { kind?: Kind; name?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const seed = [...name].reduce((n,c) => n+c.charCodeAt(0),0);
  const [ink, light, gold, coral, mint] = colors[(kind === "old" ? 1 : kind === "new" ? 2 : seed) % colors.length];
  return <svg className="trail-art" viewBox="0 0 120 96" aria-hidden="true" focusable="false">
    <defs><radialGradient id={id}><stop stopColor={light} stopOpacity=".65"/><stop offset="1" stopColor={light} stopOpacity=".12"/></radialGradient></defs>
    <circle cx="59" cy="48" r="40" fill={`url(#${id})`}/>
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <MotifDrawing motif={getMotif(kind,name)} light={light} gold={gold} coral={coral} mint={mint}/>
    </g>
    <g fill={gold}><path d="m12 18 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><path d="m104 12 1.5 4.5L110 18l-4.5 1.5L104 24l-1.5-4.5L98 18l4.5-1.5Z"/></g>
    <circle cx="108" cy="72" r="2.5" fill={coral}/><circle cx="13" cy="72" r="2" fill={mint}/>
  </svg>;
}

