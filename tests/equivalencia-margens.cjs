// marginCore/cmpMap/cmpTot do motor x app, com linhas reais do budgetCore
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const motor=fs.readFileSync(path.resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../tools/app-referencia_v83.html'));
const r=await p.evaluate(m=>{const out=[];const mk=(i,modelo,o)=>Object.assign({i,marca:'X',modelo,desc:'',un:'un',sis:'Automação',prod:100+i*7,inst:10+i,prog:5+i,cp:i%3?50+i:0,ci:i%4?5:0,cg:3,fo:'S',es:'I. FINA',cat:'au',sym:'gen'},o||{});
 S.lib=[mk(0,'A'),mk(1,'B',{cat:'av'}),mk(2,'C',{cat:'ti'}),mk(3,'D',{cat:'av'})];S.sys=[{id:'s1',name:'Ilum'}];S.sup=new Set();S.hubs=[];S.wps=[];
 const ser=x=>JSON.stringify(x,(k,v)=>typeof v==='function'?'fn':v instanceof Set?[...v]:v);
 const Ps=[{imp:6,car:3.5,sel:10.5,ent:0,par:10,ven:3,arq:5,altE:30,keep:'pct'},{imp:0,car:0,sel:0,ent:5000,par:0,ven:0,arq:0,altE:150,keep:'val'},{imp:8,car:4,sel:14,ent:1e9,par:12,ven:2,arq:10,altE:20,keep:'pct'},{imp:'x',car:-3,sel:'',ent:'',par:3.7,ven:1,arq:1,altE:0,keep:'val'}];
 for(let t=0;t<4;t++){S.items=[];for(let i=0;i<6+t*4;i++)S.items.push({p:S.lib[i%4],qty:1+i%3,pt:[10,10],pav:'Térreo',amb:'Sala '+(i%3),sys:i%2?'s1':null,disc:['au','av','ti'][i%3],inst:i%5!=0,prog:i%4!=0});
  const rows=budgetCore(S.items).rows;S.rows=rows;const M=(new Function(m+';return createMotor'))()(S);
  const res=Ps.map(P=>{const a=marginCore(rows,P),c=M.marginCore(rows,P);const pf=[[1,0],[0,1],[0,5],[.3,12],[0,12]].map(([e,n])=>[a.priceFor(e,n),c.priceFor(e,n)]);
   return ser(a)===ser(c)&&pf.every(([x,y])=>x===y)});
  const A=cmpMap(rows),B=M.cmpMap(rows);S.cmp={rows:A};const D1=cmpDiff(),D2=M.cmpDiff();
  const Lp=purchList(rows),Lm=M.purchList(rows);const pc=[true,false].map(f=>ser(purchCore(Lp,f))===ser(M.purchCore(Lm,f)));out.push({t,compras:pc,eqLista:ser(Lp)===ser(Lm),margem:res,eqMap:ser(A)===ser(B),eqDiff:ser(D1)===ser(D2),eqTot:ser(cmpTot(D1))===ser(M.cmpTot(D2)),V:marginCore(rows,Ps[0]).V.toFixed(2)})}
 return out},motor);
console.log(JSON.stringify(r));console.log(er);await b.close()})()
