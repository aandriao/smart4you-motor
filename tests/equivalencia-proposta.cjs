// propBlocks/syCore/scopeCore/pjPack/pjRestore do motor x app
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const motor=fs.readFileSync(path.resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../tools/app-referencia_v82.html'));
const r=await p.evaluate(m=>{const out=[];const mk=(i,o)=>Object.assign({i,marca:i%5==0?'Cliente':'X',modelo:'M'+i,desc:i%2?'d'+i:'',un:i%4?'un':'m',sis:'Automação',prod:100+i*7,inst:10+i,prog:5+i,cp:50+i,ci:5,cg:3,fo:'S',es:'I. FINA',cat:'au',sym:['gen','kp4','tv','cam'][i%4]},o||{});
 S.lib=[...Array(10)].map((_,i)=>mk(i,{cat:['au','av','ti','el'][i%4]}));S.sys=[{id:'s1',name:'Ilum'},{id:'s2',name:'Som'}];S.sup=new Set();S.hubs=[];S.wps=[];
 const ser=x=>JSON.stringify(x,(k,v)=>typeof v==='function'?'fn':v instanceof Set?[...v]:v);
 for(let t=0;t<4;t++){S.items=[];for(let i=0;i<8+t*5;i++)S.items.push({p:S.lib[i%10],qty:1+i%3,pt:[10,10],pav:'Térreo',amb:'Sala '+(i%4),sys:['s1','s2',null][i%3],disc:['au','av','ti','el'][i%4],inst:i%5!=0,prog:i%4!=0,sym:S.lib[i%10].sym});
  S.rows=budgetCore(S.items).rows;S.cmp=null;const M=(new Function(m+';return createMotor'))()(S);
  const a1=propBlocks(),m1=M.propBlocks();
  S.cmp={rows:cmpMap(S.rows.slice(2))};const a2=propBlocks(),m2=M.propBlocks();
  const sy=ser(syCore(a1.filter(x=>x.L.some(y=>!y.rem))))===ser(M.syCore(m1.filter(x=>x.L.some(y=>!y.rem))));
  const sc=ser(scopeCore())===ser(M.scopeCore());
  const inp={cli:'A',ob:'B'},pl=[{label:'P1',img:null,pxm:3,pdf:false}];
  const k1=pjPack(inp,pl),k2=M.pjPack(inp,pl);delete k1.saved;delete k2.saved;
  const pack=ser(k1)===ser(k2);
  const d=JSON.parse(JSON.stringify(pjPack(inp,pl)));const sv={...S};
  pjRestore(d,[{label:'P1',img:null,pxm:3,pdf:false}]);const A=ser({items:S.items,lib:S.lib,sys:S.sys,hubs:S.hubs,proj:S.proj,pi:S.pi,sup:S.sup});
  const Sm={...S};Object.assign(S,{items:[],lib:[],sys:[],hubs:[],proj:null});M.pjRestore(d,[{label:'P1',img:null,pxm:3,pdf:false}]);const Bm=ser({items:S.items,lib:S.lib,sys:S.sys,hubs:S.hubs,proj:S.proj,pi:S.pi,sup:S.sup});
  out.push({t,eqBlk:ser(a1)===ser(m1),eqBlkCmp:ser(a2)===ser(m2),n:a2.length,sy,sc,pack,restore:A===Bm,nItems:S.items.length})}
 return out},motor);
console.log(JSON.stringify(r));console.log(er);await b.close()})()
