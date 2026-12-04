// render (desenho do croqui) do motor x app: compara os pixels
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const motor=fs.readFileSync(path.resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const proj=JSON.parse(fs.readFileSync(path.resolve(__dirname,'projeto-teste.orcamento.json'),'utf8'));
const b=await chromium.launch();const p=await b.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../tools/app-referencia_v84.html'));
const r=await p.evaluate(([m,d])=>{
 const img=document.createElement('canvas');img.width=900;img.height=600;const g=img.getContext('2d');g.fillStyle='#f4efe6';g.fillRect(0,0,900,600);g.strokeStyle='#444';g.strokeRect(40,40,820,520);
 const out=[];
 for(const modo of ['com-planta','sem-planta']){
  pjRestore(d,[{label:'Térreo',img:null,pxm:0,pdf:false}]);
  S.img=modo==='com-planta'?img:null;const cvA=document.querySelector('#cv');cvA.width=1200;cvA.height=800;
  const lib=S.lib;S.items.forEach((it,i)=>{it.pt=[80+i*45,120+(i%4)*90];it._n=i+1});
  const cab=S.items.find(i=>i.p&&i.p.cat);const c0=S.items[0];
  S.items.push({p:c0.p,qty:1,pts:[[80,120],[300,200],[420,380]],len:12.3,vert:2.5,pav:'Térreo',amb:'Sala',disc:'ti',cat:'ti',sys:null,inst:false,prog:false});
  S.tmp=[[60,60],[200,90],[220,140]];S.cal=[[100,500],[400,500]];
  const M=(new Function(m+';return createMotor'))()(S);
  const a=document.createElement('canvas'),c=document.createElement('canvas');a.width=c.width=S.img?900:1200;a.height=c.height=S.img?600:800;a._k=c._k=1.3;
  render(a);M.render(c);
  const A=a.toDataURL(),C=c.toDataURL();
  const px=(x)=>{const d=x.getContext('2d').getImageData(0,0,900,600).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]&&(d[i-3]!==0xf4||d[i-2]!==0xef))n++;return n};
  out.push({modo,iguais:A===C,bytes:A.length,pixelsDesenhados:px(a)});
 }
 return out},[motor,proj]);
console.log(JSON.stringify(r));console.log(er);await b.close();process.exit(r.every(x=>x.iguais)&&!er.length?0:1)})()
