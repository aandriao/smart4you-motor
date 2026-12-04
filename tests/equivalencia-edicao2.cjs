// Edicao do croqui (2B): finCore, hitCore, moveCore, delCore, toHubCore, undoCore, clearCore, catCore do motor x logica antiga (legado v84)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const motor=fs.readFileSync(path.resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../tools/legado/app-v84.html'));
const r=await p.evaluate(m=>{
 const mk=(i,o)=>Object.assign({i,marca:'M',modelo:'Mod'+i,desc:'',un:'un',sis:'Automação',prod:10,inst:1,prog:1,cp:5,ci:1,cg:1,fo:'F',es:'I. FINA',cat:['au','av','ti','el'][i%4],sym:'gen'},o||{});
 const lib=[mk(0,{cat:'el'}),mk(1,{cat:'el'}),mk(2,{cat:'el'}),mk(3,{modelo:'Ponto PTCAB 2',cat:'ti'}),mk(4,{modelo:'Cabo UTP',un:'m',cat:'ti'}),mk(5,{modelo:'Cabo HDMI',un:'m',cat:'av'})];
 const img=document.createElement('canvas');img.width=1000;img.height=800;
 const cfg={pe:'2.7',h1:'0.3',h2:'1.2',via:'teto',pd:'10',sb:'2'};
 const setDom=c=>{for(const k in c){const e=document.getElementById(k);if(e)e.value=c[k]}};
 const prep=()=>{S.lib=lib;S.plans=[{label:'P1',img,pxm:100,pdf:false},{label:'P2',img:null,pxm:0,pdf:false}];S.pi=0;S.cfg=cfg;
  S.pavs={'Térreo':{pl:0,reg:null,shaft:null,lvl:null}};S.sys=[{id:'s1',name:'Rede cabeada'},{id:'s2',name:'Câmeras'},{id:'s4',name:'Ilum'}];S.pick={ti:'s1',au:'s4'};S.ambs=[];S.proj=PJD();
  S.hubs=[{id:'h1',type:'CAV',n:1,pt:[600,300],pav:'Térreo'},{id:'h2',type:'QA',n:1,pt:[100,700],pav:'Térreo'}];S.hid=2;S.wps=[{id:'w1',wp:true,amb:'Sala',disc:'ti',pav:'Térreo',pt:[800,100]}];
  S.items=[{p:lib[0],pt:[100,100],qty:1,amb:'Sala',sym:'gen',pav:'Térreo',sys:null,uid:'u1'},{p:lib[1],pt:[400,200],qty:2,amb:'Sala',sym:'gen',pav:'Térreo',sys:null,uid:'u2'},{p:lib[2],pt:[400,600],qty:1,amb:'Quarto',sym:'gen',pav:'Térreo',sys:null,uid:'u3'}];
  S.tmp=[];S.cal=[];S.mode='';S.mv=null;S.sup=new Set();S.lastDel=null;S.cat='';S.leg={on:true,x:null,y:null,s:1};S.img=img;setDom(cfg)};
 const ser=()=>JSON.stringify({items:S.items.map(i=>{const o={...i,p:i.p.i};delete o._n;delete o.orig;return o}),hubs:S.hubs,wps:S.wps,tmp:S.tmp,pxm:S.plans.map(q=>q.pxm)},(k,v)=>typeof v==='function'?'fn':v instanceof Set?[...v]:v);
 const out={};
 // --- finCore
 const trac=[[[100,100],[300,100],[400,200]],[[100,100]],[[400,200],[500,250],[100,100]],[[100,100],[900,900],[400,600]]];
 const finRun=(M,viaV)=>{const res=[];for(const pts of trac){for(const v of [viaV,'parede']){prep();cfg.via=v;S.cfg={...cfg};setDom(cfg);S.act=lib[4];S.tmp=pts.map(q=>[...q]);document.getElementById('amb').value='Sala';
  let r;if(M){r=M.finCore({act:lib[4],amb:'Sala'});res.push(ser()+JSON.stringify([r.vazio,r.err,r.len,r.vert,r.qty,r.donoTxt]))}else{const say0=window.say;let msg='';window.say=(a,t)=>{if(a==='#hn')msg=t};fin();window.say=say0;const c=S.items[S.items.length-1];const isc=c&&c.pts;res.push(ser()+JSON.stringify([S.tmp.length===0&&!isc&&msg===''?true:undefined,undefined,isc?c.len:undefined,isc?c.vert:undefined,isc?c.qty:undefined,undefined]))}}}return res};
 // simplificado: compara o estado (itens/tmp) e o cabo criado
 const cabo=(M)=>{const res=[];for(const pts of trac){for(const v of ['teto','parede']){prep();cfg.via=v;S.cfg={...cfg};setDom(cfg);S.act=lib[4];S.tmp=pts.map(q=>[...q]);document.getElementById('amb').value='Sala';
  if(M){M.finCore({act:lib[4],amb:'Sala'})}else{fin()}res.push(ser())}}return res};
 // referencia primeiro (app legado), depois o motor (precisa da mesma S)
 const refCab=cabo(null);prep();const M=(new Function(m+';return createMotor'))()(S);const gotCab=cabo(M);
 out.fin=refCab.every((v,i)=>v===gotCab[i]);out.finN=refCab.length;
 // --- hitCore
 const pts=[[100,100],[104,103],[400,200],[600,300],[800,100],[250,100],[700,700],[300,150]];
 const cv0=document.createElement('canvas');cv0.width=1000;cv0.height=800;cv0.getBoundingClientRect=()=>({left:0,top:0,width:1000,height:800});
 prep();S.items.push({p:lib[4],pts:[[100,100],[300,100],[400,200]],pl:0,len:3,vert:1,qty:5,amb:'Sala',sys:null});
 const hr=[],hg=[];cv0._lr=null;
 for(const q of pts){const t=hitAt({clientX:q[0],clientY:q[1]},cv0);hr.push(t?(t.w?'w'+t.w.id:t.h?'h'+t.h.id:'i'+S.items.indexOf(t.it)):null)}
 const M2=(new Function(m+';return createMotor'))()(S);
 for(const q of pts){const k=Math.min(Math.max(cv.width/(cv0.clientWidth||cv.width),.4),25);const t=M2.hitCore(q[0],q[1],k,null);hg.push(t?(t.w?'w'+t.w.id:t.h?'h'+t.h.id:'i'+S.items.indexOf(t.it)):null)}
 out.hit=JSON.stringify(hr)===JSON.stringify(hg);out.hitAmostra=hr;
 // --- moveCore (item com cabo associado, central, ponto de chegada)
 const mvRun=(M3,alvo)=>{prep();S.act=lib[4];S.tmp=[[100,100],[300,100],[400,200]];document.getElementById('amb').value='Sala';(M3?M3.finCore({act:lib[4],amb:'Sala'}):fin());
  const mo=alvo==='item'?S.items[1]:alvo==='hub'?S.hubs[0]:S.wps[0];
  if(M3)M3.moveCore(mo,[500,500]);else{S.mv=mo;S.mode='mv';cv0._lr=null;S.img=img;clickAt({clientX:500,clientY:500},cv0)}return ser()};
 out.move=['item','hub','wp'].every(a=>{const A=mvRun(null,a);const MM=(new Function(m+';return createMotor'))()(S);return A===mvRun(MM,a)});
 // --- delCore
 const delRef=(a)=>{prep();S.act=lib[4];S.tmp=[[100,100],[300,100],[400,200]];(fin());const t=a==='item'?{it:S.items[1]}:a==='hub'?{h:S.hubs[0]}:{w:S.wps[0]};
  if(t.w){S.wps=S.wps.filter(x=>x!==t.w);syncOwned()}else if(t.h){S.hubs=S.hubs.filter(x=>x.id!==t.h.id);S.items=S.items.filter(i=>i.hub!==t.h.id)}else{S.items=S.items.filter(x=>x!==t.it)}syncOwned();return ser()};
 const delMot=(a)=>{prep();const MM=(new Function(m+';return createMotor'))()(S);S.act=lib[4];S.tmp=[[100,100],[300,100],[400,200]];MM.finCore({act:lib[4],amb:'Sala'});const t=a==='item'?{it:S.items[1]}:a==='hub'?{h:S.hubs[0]}:{w:S.wps[0]};MM.delCore(t);return ser()};
 out.del=['item','hub','wp'].every(a=>delRef(a)===delMot(a));
 // --- toHubCore
 const hubRun=(Mx)=>{prep();S.items.push({p:lib[1],pt:[10,10],qty:1,amb:'X',sym:'gen',pav:'Térreo',sys:null});const it=S.items[1],it2=S.items[3];if(Mx){Mx.toHubCore(it,S.hubs[0]);Mx.toHubCore(it2,S.hubs[0])}else{toHub(it,S.hubs[0]);toHub(it2,S.hubs[0])}return ser()};
 const A1=hubRun(null);prep();const M4=(new Function(m+';return createMotor'))()(S);out.toHub=A1===hubRun(M4);
 // --- undo / clear / cat
 const misc=(Mx)=>{const r=[];prep();S.tmp=[[1,1],[2,2]];Mx?Mx.undoCore():(()=>{document.getElementById('un').click()})();r.push(ser());Mx?Mx.undoCore():document.getElementById('un').click();Mx?Mx.undoCore():document.getElementById('un').click();r.push(ser());
  if(Mx)Mx.catCore(S.items[0],'av');else{const it=S.items[0];if(catI(it)!=='av'){it.disc='av';const sy=sysOf('av');it.sys=sy.length?sy[0].id:null}}r.push(ser());
  if(Mx)Mx.clearCore();else{S.lastDel=null;S.sup.clear();S.items=[];S.hubs=[];S.wps=[];S.tmp=[]}r.push(ser());return JSON.stringify(r)};
 const A2=misc(null);prep();const M5=(new Function(m+';return createMotor'))()(S);out.misc=A2===misc(M5);
 return out},motor);
console.log(JSON.stringify(r));console.log(er);await b.close();process.exit(r.fin&&r.hit&&r.move&&r.del&&r.toHub&&r.misc&&!er.length?0:1)})()
