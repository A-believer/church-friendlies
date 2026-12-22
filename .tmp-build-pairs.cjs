const fs=require('node:fs');
const {loadProjectModule}=require('./scripts/load-project-module.cjs');
const bank=loadProjectModule('src/lib/question-data.ts').QUESTIONS;
const ref=q=>{const m=q.reference.match(/^(.+?) (\d+)(?::(\d+))?/);return m?{book:m[1].toLowerCase(),chapter:+m[2],verse:+(m[3]||0)}:null};
const words=s=>new Set(s.toLowerCase().match(/[a-z]{4,}/g)||[]);
const overlap=(a,b)=>[...a].filter(w=>b.has(w)).length;
const clean=s=>s.toLowerCase().trim();
function compatible(a,b){
 if(clean(a.options[0])===clean(b.options[0]))return false;
 if(clean(a.question).includes(clean(b.options[0]))||clean(b.question).includes(clean(a.options[0])))return false;
 if(a.options.some(x=>b.options.some(y=>clean(x)===clean(y))))return false;
 const aw=words(a.question),bw=words(b.question);
 return overlap(aw,bw)/(Math.min(aw.size,bw.size)||1)<.72;
}
const out=[],usage=new Map();
for(const q of bank.filter(q=>['apologist','hard'].includes(q.difficulty)&&!q.id.startsWith('exp-'))){
 const r=ref(q);let selected=[q];
 const count=q.difficulty==='hard'?3:2;
 while(selected.length<count){
  const candidates=bank.filter(x=>x.id!==q.id&&ref(x)?.book===r?.book&&selected.every(y=>compatible(x,y))&&
    [...selected,x].map(y=>y.question).join(' ').length<470&&
    [...selected,x].map(y=>y.options[0]).join(' / ').length<160&&
    [...selected,x].map(y=>y.reference).join('; ').length<155);
  candidates.sort((a,b)=>{
   const rank=x=>Math.abs(ref(x).chapter-r.chapter)*12+Math.abs(ref(x).verse-r.verse)*.2+
    (usage.get(x.id)||0)*5-overlap(words(x.question),words(q.question))*2;
   return rank(a)-rank(b);
  });
  if(!candidates.length)break;
  selected.push(candidates[0]);
 }
 if(selected.length<count){console.log('UNMATCHED',q.id,q.reference);continue;}
 for(const x of selected.slice(1))usage.set(x.id,(usage.get(x.id)||0)+1);
 const a=selected.map(x=>x.options[0]),b=selected.map(x=>x.options[1]);
 const masks=count===2?[[0,0],[0,1],[1,0],[1,1]]:[[0,0,0],[0,1,1],[1,0,1],[1,1,0]];
 const options=masks.map(mask=>mask.map((v,i)=>v?b[i]:a[i]).join(' / '));
 if(options.some(x=>x.length>200)||new Set(options).size!==4){console.log('INVALID',q.id);continue;}
 out.push({...q,question:selected.map(x=>x.question).join(' '),options,reference:[...new Set(selected.map(x=>x.reference))].join('; ')});
}
console.log('Generated',out.length);
fs.writeFileSync('.tmp-pairs.json',JSON.stringify(out,null,2));
