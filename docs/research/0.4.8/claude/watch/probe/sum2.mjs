import { readFileSync, readdirSync } from "node:fs"; const all=[]; let n=0; for(const f of readdirSync(".").filter(f=>/^lo-\d+\.txt$/.test(f))){n++;for(const l of readFileSync(f,"utf8").trim().split("\n"))all.push(JSON.parse(l));}
const g=(ev,fn=()=>1)=>all.filter(e=>e.ev===ev&&fn(e)); const cnt=(xs,k)=>{const c={};for(const x of xs){const q=k(x);c[q]=(c[q]??0)+1;}return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,16).map(x=>x[0]+"="+x[1]).join("  ");};
console.log("games",n,"ended",g("end").length);
console.log("pick kinds",cnt(g("pick"),e=>e.p+" "+e.kind));
for(const p of "JGABR")for(const sea of [true,false]){const b=g("lo",e=>e.p===p&&e.sea===sea);console.log(p,sea?"sea":"land","battles/game",(b.length/n).toFixed(1),"loss now",(b.reduce((a,e)=>a+e.base,0)/n).toFixed(1),"best order",(b.reduce((a,e)=>a+e.best,0)/n).toFixed(1),cnt(b,e=>e.name));}
console.log("transport launches risk>=1.3",cnt(g("launch"),e=>e.p+(e.risk>=1.3?" risky":" ok")));
console.log("UK r1 launches",cnt(g("launch",e=>e.p==="B"&&e.rd===1),e=>e.sea+" "+e.risk));
console.log("caught total",cnt(g("caught"),e=>e.p+" "+e.u)); console.log("caught with no warship beside it",cnt(g("caught",e=>e.alone),e=>e.p+" "+e.u));
console.log("UK transports caught by round",cnt(g("caught",e=>e.p==="B"&&e.u==="transport"),e=>"r"+e.rd+e.by));
console.log("UK/US carriers",cnt(g("caught",e=>e.u==="carrier"||e.u==="battleship"),e=>`${e.p} ${e.u} r${e.rd} ${e.loc} by ${e.by}`));
for(const p of "AB"){const b=g("boatbuy",e=>e.p===p);console.log(p,"transport buys/game",(b.length/n).toFixed(1),"when empties*2>=home troops",(b.filter(e=>e.empty*2>=e.troops).length/n).toFixed(1),"mean empty",(b.reduce((a,e)=>a+e.empty,0)/b.length).toFixed(1),"mean troops",(b.reduce((a,e)=>a+e.troops,0)/b.length).toFixed(1));}
