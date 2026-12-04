// pjUpdCore (atualizar itens do projeto com a planilha nova) do motor x app
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const motor=fs.readFileSync(path.resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../tools/app-referencia_v85.html'));
const r=await p.evaluate(m=>{
 const mk=(i,o)=>Object.assign({i,marca:'M'+(i%5),modelo:'Mod'+i,desc:'d'+(i%3),un:'un',sis:'Automação',prod:100+i,inst:1,prog:1,cp:50,ci:1,cg:1,fo:'Sem fornecedor',es:'I. FINA',cat:'au',sym:'gen'},o||{});
 const ser=x=>JSON.stringify(x);
 const prep=()=>{const old=[...Array(12)].map((_,i)=>mk(i));const nw=[...Array(14)].map((_,i)=>mk(i+(i>9?20:0),{i,prod:200+i,fo:'Forn'+(i%3)}));
  S.lib=nw;S.oldLib=old;S.items=[...Array(15)].map((_,j)=>({p:old[j%12],qty:1,pt:[1,1],pav:'Térreo',ptp:j%4==0?(j%12):undefined}));S.items.push({p:mk(99,{marca:'X',modelo:'Fora'}),qty:1});
  S.hubs=[{id:'h1',ptn:{p:3}},{id:'h2',ptn:'no'},{id:'h3'}]};
 prep();const a=pjUpdCore();const A=ser({a,items:S.items.map(i=>[i.p.i,i.p.prod,i.p.fo,i.ptp]),hubs:S.hubs,same:S.oldLib===S.lib});
 prep();const M=(new Function(m+';return createMotor'))()(S);const c=M.pjUpdCore();const B=ser({a:c,items:S.items.map(i=>[i.p.i,i.p.prod,i.p.fo,i.ptp]),hubs:S.hubs,same:S.oldLib===S.lib});
 return{iguais:A===B,ok:a.ok,miss:a.miss.length,amostra:JSON.parse(B).items.slice(0,3)}},motor);
console.log(JSON.stringify(r));console.log(er);await b.close();process.exit(r.iguais&&!er.length?0:1)})()
