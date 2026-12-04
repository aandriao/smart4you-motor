// Compara motor extraído x app: mesmas entradas, mesmas saídas
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const motor=fs.readFileSync(require('path').resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:1400}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../tools/app-referencia_v85.html')+'');
const res=await p.evaluate((motor)=>{
 const out=[];const M=(new Function(motor+';return createMotor'))();
 const mk=(i,modelo,desc,o)=>Object.assign({i,marca:'X',modelo,desc,un:'un',sis:'Automação',prod:100+i*7,inst:10+i,prog:5+i,cp:50+i,ci:5,cg:3,fo:'S',es:'I. FINA',cat:'au',sym:'pul2'},o||{});
 S.lib=[mk(0,'Projeto técnico Smart4You','Projeto técnico',{marca:'Smart4You'}),mk(1,'KP','Keypad 6 teclas'),mk(2,'TV55','TV parede 55',{cat:'av',un:'un'}),mk(3,'HDMI','Cabo HDMI 5m',{un:'m',cat:'av'}),mk(4,'SPL','Split ar condicionado',{cat:'av'}),mk(5,'SW','Switch 8p',{cat:'ti'})];
 S.sys=[{id:'s1',name:'Iluminação'}];
 const cases=[];
 for(let t=0;t<6;t++){
  S.items=[];S.proj=PJD();S.proj.on=t%2==0;S.proj.area=[90,140,190,290,390,450][t];
  PJRM.slice(0,10+t).forEach(n=>pjAdd?pjAdd(n):0);
  S.proj.rooms.forEach((r,i)=>{r.f={ht:i%2,som:1,tv:i%3==0,luz:t>2};if(i%5==0&&t>3)r.na=true});S.proj.rede=t%3==0;S.proj.cam=t>3;
  for(let i=0;i<8+t*3;i++){const q=1+i%3;S.items.push({p:S.lib[1+(i%5)],pt:[100+i*30,200],qty:q,pav:'Térreo',amb:'Sala '+(i%4),sys:i%3==0?'s1':null,disc:['au','av','ti'][i%3],inst:i%7!=0,prog:i%5!=0})}
  S.sup=new Set();
  const AL=S.items.concat(linkItems(),(pi=>pi?[pi]:[])(projItem()));
  const a=budgetCore(AL),mo=M(S),b=mo.budgetCore(AL);
  const ser=x=>JSON.stringify(x,(k,v)=>v instanceof Set?[...v]:v);
  out.push({t,eqBud:ser(a)===ser(b),n:a.rows.length,tot:+(a.T.p+a.T.i+a.T.g).toFixed(2),eqProj:ser(projCalc())===ser(mo.projCalc()),eqItem:ser(projItem())===ser(mo.projItem())});
 }
 return out},motor);
console.log(JSON.stringify(res));console.log(er);await b.close()})()
