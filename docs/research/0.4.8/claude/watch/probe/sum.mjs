import { readFileSync, readdirSync } from "node:fs";
const H="/Users/johntyler/IronTideCodex/shared/048/claude/watch/probe/"; const all=[]; const ends=[];
for (const f of readdirSync(H).filter(f=>/^\d+\.jsonl$/.test(f))) { const L=readFileSync(H+f,"utf8").trim().split("\n").map(l=>JSON.parse(l)); if(L.at(-1).ev!=="end") continue; ends.push(L.at(-1)); all.push(...L); }
const n=ends.length; console.log("games",n, ends.map(e=>e.seed+":"+e.winner[0]+(e.winner[1])+e.rd).join(" "));
const g=(ev,fn)=>all.filter(e=>e.ev===ev&&(!fn||fn(e)));
const tab=(rows)=>console.table(rows);
const P=["J","B","G","A","R"];
console.log("== idle transports at start of attack moves, by furthest pickup test passed (per game)");
{const o={};for(const p of P){o[p]={boats:0,laden:0};for(const e of g("boats",e=>e.p===p)){o[p].boats+=e.n;for(const f of e.f)o[p][f.why]=(o[p][f.why]??0)+1;}for(const k in o[p])o[p][k]=+(o[p][k]/n).toFixed(1);}tab(o);}
console.log("== where allied idle boats fail");
{const c={};for(const e of g("boats",e=>"AB".includes(e.p)))for(const f of e.f)if(f.why!=="laden"){const k=e.p+" "+f.at+" "+f.why;c[k]=(c[k]??0)+1;}console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,28).map(x=>x[0]+": "+x[1]).join("\n"));}
console.log("== late-stage fails targets");
{const c={};for(const e of g("boats",e=>"ABJ".includes(e.p)))for(const f of e.f)if(f.why==="odds"||f.why==="launch_risk"){const k=e.p+" "+f.why+" "+f.note?.r;c[k]=(c[k]??0)+1;}console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,20).map(x=>x[0]+": "+x[1]).join("\n"));}
console.log("== boats by round A/B/J mean n, laden");
{const o={};for(const p of ["A","B","J"])for(const r of [2,4,6,8,10,12,14]){const es=g("boats",e=>e.p===p&&e.rd===r);(o[p]??={})["r"+r]=es.length?(es.reduce((a,e)=>a+e.n,0)/es.length).toFixed(1)+"/"+(es.reduce((a,e)=>a+e.laden,0)/es.length).toFixed(1):"";}tab(o);}
console.log("== landings"); for(const ev of ["pickland","land"]){const o={};for(const e of g(ev)){const k=e.p;(o[k]??={drops:0,troops:0,inc:0,vp:0,undefended:0});o[k].drops++;o[k].troops+=e.n;o[k].inc+=e.inc;o[k].vp+=e.vp;}console.log(ev);tab(o);}
{const c={};for(const e of g("pickland")){const k=e.p+" "+e.to+(e.def.length?" def":" empty");(c[k]??=[]).push(e.seed+"r"+e.rd);}console.log(Object.entries(c).sort((a,b)=>b[1].length-a[1].length).map(x=>x[0]+" x"+x[1].length+" "+x[1].slice(0,6).join(",")).join("\n"));}
console.log("== sunk: ships/cargo lost by owner (credits per game), split by unit, on whose turn");
{const o={};for(const e of g("sunk")){const k=e.p;(o[k]??={});const key=e.u+(e.p===e.by?"":"*");o[k][key]=(o[k][key]??0)+1;o[k].cr=(o[k].cr??0)+e.c;}for(const k in o)for(const j in o[k])o[k][j]=+(o[k][j]/n).toFixed(1);tab(o);}
{const c={};for(const e of g("sunk",e=>"AB".includes(e.p)&&e.u==="transport"&&e.by!==e.p)){const k=e.p+" "+e.loc+" by "+e.by;c[k]=(c[k]??0)+1;}console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,14).map(x=>x[0]+": "+x[1]).join("\n"));}
console.log("== same battles, 0.4.5 vs now (multi-origin, mixed)");
{const o={};for(const p of P)for(const sea of [false,true]){const b=g("battle",e=>e.p===p&&e.sea===sea),m=b.filter(e=>e.nWin!=null);o[p+(sea?" sea":" land")]={battles:+(b.length/n).toFixed(1),mixed:+(m.length/n).toFixed(1),lossOld:+(m.reduce((a,e)=>a+e.oA,0)/n).toFixed(1),lossNew:+(m.reduce((a,e)=>a+e.nA,0)/n).toFixed(1),saved:+(m.reduce((a,e)=>a+e.oA-e.nA,0)/n).toFixed(1),killOld:+(m.reduce((a,e)=>a+e.oD,0)/n).toFixed(1),killNew:+(m.reduce((a,e)=>a+e.nD,0)/n).toFixed(1),winOld:+(m.reduce((a,e)=>a+e.oWin,0)/m.length).toFixed(3),winNew:+(m.reduce((a,e)=>a+e.nWin,0)/m.length).toFixed(3)};}tab(o);}
console.log("biggest saves");for(const e of g("battle",e=>e.nWin!=null).sort((a,b)=>(b.oA-b.nA)-(a.oA-a.nA)).slice(0,12))console.log(e.seed,"r"+e.rd,e.p,e.loc,"atk",e.atk,"def",e.dfn,"loss",e.oA.toFixed(1),"->",e.nA.toFixed(1),"win",e.oWin,"->",e.nWin);
console.log("errs",g("battle",e=>e.err).length);
console.log("== buys per game");{const o={};for(const e of g("buy")){(o[e.p]??={})[e.u]=(o[e.p][e.u]??0)+e.n;}for(const k in o)for(const j in o[k])o[k][j]=+(o[k][j]/n).toFixed(1);tab(o);}
console.log("== takes by J: region first round mean, count games");{const c={};for(const e of g("take",e=>e.p==="J"&&e.now==="J")){((c[e.r]??={})[e.seed]??=e.rd);}console.log(Object.entries(c).map(([r,x])=>[r,Object.keys(x).length,(Object.values(x).reduce((a,b)=>a+b,0)/Object.keys(x).length).toFixed(1)]).sort((a,b)=>b[1]-a[1]).slice(0,30).join(" | "));}
