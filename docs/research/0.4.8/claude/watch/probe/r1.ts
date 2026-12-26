import * as N from "NEW/index.ts"; import * as A from "NEW/ai.ts"; const X=A as any,{newGame,apply,botAction,deployOptions}=N as any;
let s:any=newGame(810,{research:true}); while(s.active!=="B")s=apply(s,botAction(s)); while(s.phase!=="purchase")s=apply(s,botAction(s));
console.log("lift need",[...X.sealiftNeed(s,"B")]);
const f=()=>deployOptions(s,"transport").filter((o:any)=>o.ok).flatMap((o:any)=>o.seas.filter((z:any)=>z.ok).map((z:any)=>o.hub+"/"+z.id+" "+X.launchRisk(s,z.id,"Allies").toFixed(2)));
console.log("purchase",f().join(" | "),"next",A.nextPurchase(s,A.DEFAULT_STYLE));while(s.phase!=="deploy")s=apply(s,botAction(s));console.log("deploy",f().join(" | "));
