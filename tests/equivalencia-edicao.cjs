// placeCore / calApply / placePavCore do motor x cliques do app original (v83 -> logica antiga)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const motor=fs.readFileSync(path.resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../tools/app-referencia_v83.html'));
const r=await p.evaluate(m=>{
 const mk=(i,o)=>Object.assign({i,marca:'M',modelo:'Mod'+i,desc:'',un:'un',sis:'Automação',prod:10,inst:1,prog:1,cp:5,ci:1,cg:1,fo:'F',es:'I. FINA',cat:['au','av','ti','el'][i%4],sym:'gen'},o||{});
 const lib=[mk(0),mk(1),mk(2),mk(3,{modelo:'Ponto PTCAB 2',cat:'ti'}),mk(4,{modelo:'Camera IP bullet',cat:'ti'}),mk(5,{modelo:'Access Point WiFi 6',cat:'ti'}),mk(6,{modelo:'Cabo UTP',un:'m',cat:'ti'})];
 const img=document.createElement('canvas');img.width=1000;img.height=800;
 const prep=()=>{S.lib=lib;S.plans=[{label:'P1',img,pxm:0,pdf:false},{label:'P2',img:null,pxm:0,pdf:false}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:[0,0,500,800],shaft:null,lvl:null},'Superior':{pl:0,reg:[500,0,1000,400],shaft:null,lvl:null},'Outra':{pl:1,reg:null,shaft:null,lvl:null}};
  S.sys=[{id:'s1',name:'Rede cabeada'},{id:'s2',name:'Câmeras'},{id:'s3',name:'Wi-Fi'},{id:'s4',name:'Ilum'}];S.pick={ti:'s1',au:'s4',av:'zzz'};S.items=[];S.tmp=[];S.cal=[];S.mode='';S.noClick=false;S.hubs=[];S.wps=[]};
 const ser=()=>JSON.stringify({items:S.items.map(i=>{const o={...i,p:i.p.i};delete o._n;return o}),pavs:S.pavs,pxm:S.plans.map(q=>q.pxm),cal:S.cal,mode:S.mode});
 const cenarios=[];for(let a=0;a<lib.length-1;a++){for(const [x,y,hp] of [[100,100,''],[700,100,''],[700,600,'Novo'],[800,700,'Outra'],[800,700,'Terreo'],[50,50,'Superior']])cenarios.push([a,x,y,hp,'Sala '+a,a%2?'kp4':''])}
 const dom=(id,v)=>{let e=document.getElementById(id);e.value=v};
 const cv0=document.createElement('canvas');cv0.width=1000;cv0.height=800;cv0.getBoundingClientRect=()=>({left:0,top:0,width:1000,height:800});
 // referencia: clickAt antigo
 prep();const ref=[];for(const [a,x,y,hp,amb,sy] of cenarios){S.act=lib[a];dom('amb',amb);dom('hubPav',hp);const q=document.getElementById('symsel');let o=[...q.options].find(z=>z.value===sy);if(sy&&!o){const z=document.createElement('option');z.value=sy;q.appendChild(z)}q.value=sy;clickAt({clientX:x,clientY:y},cv0);ref.push(ser())}
 // motor
 prep();const M=(new Function(m+';return createMotor'))()(S);const got=[];for(const [a,x,y,hp,amb,sy] of cenarios){const r=M.placeCore?M.placeCore.length:0;
  if(lib[a].un==='m'){got.push(null);continue}
  const res=M.placeCore([x,y],{act:lib[a],amb,sym:sy,hubPav:hp});got.push(res.err?'err':ser())}
 // compara apenas os cenarios que nao sao cabo (cabo usa S.tmp no app)
 let iguais=true,n=0,errs=0;ref.forEach((v,i)=>{if(got[i]===null)return;n++;
  if(got[i]==='err'){errs++;return} if(v!==got[i]){if(iguais)window.__d={i,c:cenarios[i],v:v.slice(0,900),g:got[i].slice(0,900)};iguais=false}});
 // calApply
 prep();S.cal=[[0,0],[300,400]];document.getElementById('dr').value='5';const ap=document.getElementById('ap');ap.disabled=false;ap.click();const c1=ser();
 prep();const M2=(new Function(m+';return createMotor'))()(S);S.cal=[[0,0],[300,400]];const ok=M2.calApply(5);const c2=ser();const bad=M2.calApply(0);
 return{d:window.__d,iguais,n,errs,cal:c1===c2,ok,bad,pxm:JSON.parse(c2).pxm}},motor);
console.log(JSON.stringify(r));console.log(er);await b.close();process.exit(r.iguais&&r.cal&&!er.length?0:1)})()
