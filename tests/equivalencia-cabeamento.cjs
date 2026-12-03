const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const motor=fs.readFileSync(require('path').resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:1400}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../tools/app-referencia_v79.html')+'');
const res=await p.evaluate((motor)=>{
 const M=(new Function(motor+';return createMotor'))();
 const mk=(i,modelo,desc,un,sis,prod)=>({i,marca:'X',modelo,desc,un:un||'un',sis:sis||'Automação',prod:prod||100,inst:10,prog:5,cp:1,ci:1,cg:0,fo:'S',es:'I. FINA',cat:catOf(sis||'Automação')});
 S.lib=[mk(0,'NexansCAT06','CAT06','m','Cabeamento',9),mk(1,'NexansCAT05','CAT05','m','Cabeamento',7),mk(2,'KPUL2','Pulsador 2 teclas'),mk(3,'KP6','Keypad 6 teclas'),mk(4,'KPW','Keypad wifi 4 teclas'),mk(5,'TV55','TV parede 55','un','Áudio e Vídeo',3000),mk(6,'SW8','Switch 8 portas','un','TI',500)];
 S.lib.forEach(p=>{p.sym=symOf(p)});fillCab();fillSys&&fillSys();
 const c=document.createElement('canvas');c.width=1000;c.height=700;S.img=c;S.pxm=100;
 const c2=document.createElement('canvas');c2.width=1000;c2.height=700;S.plans.push({label:'P2',img:c2,pxm:100,pdf:false});
 S.sys=[{id:1,name:'Iluminação',disc:'au'},{id:2,name:'Cortinas',disc:'au'}];
 const out=[];const ser=x=>JSON.stringify(x,(k,v)=>v instanceof Set?[...v]:(k==='p'&&v&&v.modelo?v.i:v));
 for(const sc of [0,1,2]){
  S.hubs=[];S.items=[];S.hid=0;S.sup=new Set();
  S.hubs.push({id:1,type:'CTI',n:1,pav:'Térreo',pt:[50,50]},{id:2,type:'QA',n:1,pav:'Térreo',pt:[100,100]});S.hid=2;
  if(sc>0)S.hubs.push({id:3,type:'QA',n:2,pav:'Térreo',pt:[800,500]});S.hid=3;
  const it=(p,x,y,sys,disc)=>({p:S.lib[p],pt:[x,y],qty:1,pav:'Térreo',amb:'Sala',sys,disc:disc||'au',sym:S.lib[p].sym});
  S.items.push(it(2,200,100,1),it(3,500,300,2),it(2,300,100,1),it(4,900,600,1),it(5,400,400,null,'av'),it(6,600,200,null,'ti'));
  if(sc==2)S.items.push(it(3,150,300,1),it(2,700,650,2));
  S.cfg={cab6:$('#cab6').value,devH:$('#devH').value,flH:$('#flH').value,hubH:$('#hubH').value,lkMode:$('#lkMode').value,pd:$('#pd').value,pe:$('#pe').value,qaSys:$('#qaSys').value,qaTop:$('#qaTop').value,sb:$('#sb').value,via:$('#via').value,amb:$('#amb').value};
  const a=computeLinks(),m=M(S).computeLinks();
  const AL=S.items.concat(linkItems()),AM=S.items.concat(M(S).linkItems());
  out.push({sc,nl:a.L.length,eqL:ser(a)===ser(m),eqLI:ser(linkItems())===ser(M(S).linkItems()),eqB:ser(budgetCore(AL))===ser(M(S).budgetCore(AM)),kinds:[...new Set(a.L.map(l=>l.kind))].join()})}
 return out},motor);
console.log(JSON.stringify(res));console.log(er);await b.close()})()
