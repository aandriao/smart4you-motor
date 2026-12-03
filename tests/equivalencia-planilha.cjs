// Compara parseLib do app x motor com linhas sintéticas da aba "Biblioteca"
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const motor=fs.readFileSync(path.resolve(__dirname,'../src/motor.generated.mjs'),'utf8').replace('export function createMotor','function createMotor');
const b=await chromium.launch();const p=await b.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../tools/app-referencia_v82.html'));
const r=await p.evaluate(m=>{const M=(new Function(m+';return createMotor'))()(S);
 const hdr=['Marca','Modelo','Descrição','Unidade','Sistema','Preço Produto','Preço Instalção 2026','Preço Programação 2026','Preço Custo','Custo Instalação (2026)','Custo Programação (2026)','Estagio da Obra','Fornecedor  de Produto'];
 const sis=['Audio','Áudio','Automação','Câmeras','Cabeamento','Elétrica','Vídeo','Controle','Infra','Outros',''];
 const rows=[];for(let i=0;i<120;i++){rows.push({' Marca ':i%17==5?null:'M'+(i%4),'Modelo':i%13==7?'':['Keypad 6 teclas','Pulsador 2 teclas KPUL2','TV parede 55','Cabo HDMI 5m','Split ar condicionado','Condicionador de energia','Câmera IP','Projeto técnico Smart4You','Receiver 7.2','Wi-Fi Teto'][i%10]+' '+i,'Descrição':i%3?'desc '+i:null,'Unidade':i%5?'un':(i%2?'m':null),'Sistema':sis[i%sis.length],'Preço Produto':i%6?100+i*1.5:'abc','Preço Instalção 2026':i%4?10+i:null,'Preço Programação 2026':i%9?5:undefined,'Preço Custo':50+i,'Custo Instalação (2026)':i%8?3:'x','Custo Programação (2026)':2,'Estagio da Obra':['I. Fina','i.grossa','PROJETO','cabeamento','',null,'  I FINA '][i%7],'Fornecedor  de Produto':['Fornecedor A','fornecedor á','Forn B',null,'  '][i%5]})}
 const a=JSON.stringify(parseLib(rows,hdr)),c=JSON.stringify(M.parseLib(rows,hdr)),a2=JSON.stringify(parseLib(rows,[])),c2=JSON.stringify(M.parseLib(rows,[]));
 return{iguais:a===c,iguaisSemHdr:a2===c2,n:JSON.parse(a).length,amostra:JSON.parse(c)[3]}},motor);
console.log(JSON.stringify(r));console.log(er);await b.close()})()
