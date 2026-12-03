// Extrai do app (HTML) um módulo "motor" sem tela, por fecho de dependências, preservando o código original.
const ts=require(require('child_process').execSync('npm root -g').toString().trim()+'/typescript');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const m=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];const code=m[m.length-1][1];
const sf=ts.createSourceFile('app.js',code,ts.ScriptTarget.ES2020,true,ts.ScriptKind.JS);
const decl=new Map(),order=[];
sf.statements.forEach((st,idx)=>{
 const names=[];
 if(ts.isFunctionDeclaration(st)&&st.name)names.push(st.name.text);
 if(ts.isVariableStatement(st))st.declarationList.declarations.forEach(d=>{if(ts.isIdentifier(d.name))names.push(d.name.text)});
 const text=code.slice(st.getFullStart(),st.getEnd());
 order.push({idx,names,text,st});names.forEach(n=>decl.set(n,idx))});
// identificadores usados num statement
const idsOf=st=>{const s=new Set();const v=n=>{if(ts.isIdentifier(n))s.add(n.text);ts.forEachChild(n,v)};v(st);return s};
const entries=JSON.parse(process.argv[3]);
const provided=new Set(['S','$']);const need=new Set(),stack=[...entries];const missing=new Set();
while(stack.length){const n=stack.pop();if(provided.has(n))continue;const i=decl.get(n);if(i===undefined){missing.add(n);continue}if(need.has(i))continue;need.add(i);
 for(const id of idsOf(order[i].st))if(!provided.has(id)&&decl.has(id)&&!need.has(decl.get(id)))stack.push(id)}
const picked=[...need].sort((a,b)=>a-b);
// globais proibidos (DOM/navegador) dentro do fecho
const bad=/\$\(|document\.|window\.|getContext|createElement|innerHTML|requestAnimationFrame|localStorage|XLSX|pdfjsLib/;
const report=[];picked.forEach(i=>{const t=order[i].text;if(bad.test(t))report.push([order[i].names.join(','),(t.match(bad)||[])[0]])});
const body=picked.map(i=>order[i].text.replace(/^\s*\n/,'')).join('\n');
fs.writeFileSync(process.argv[4],`// GERADO por extract.js a partir de orcamento-croqui.html — não editar à mão.\nexport function createMotor(S){\nconst $=sel=>{const v=(S.cfg||{})[String(sel).replace(/^#/,'')];return{value:v===undefined?'':v,checked:!!v,textContent:'',innerHTML:'',getContext(){return{}},width:(S.cvSize&&S.cvSize[0])||1200,height:(S.cvSize&&S.cvSize[1])||800,clientWidth:0,parentElement:null}};\n${body}\nreturn{${entries.join(',')}}}\n`);
console.log('statements',picked.length,'bytes',body.length);console.log('DOM no fecho:',JSON.stringify(report));
// diagnóstico: quem puxou cada função de tela
if(process.env.WHY){const target=process.env.WHY;const rev=new Map();picked.forEach(i=>{for(const id of idsOf(order[i].st))if(!provided.has(id)&&decl.has(id)&&order[decl.get(id)].names.length){const k=order[decl.get(id)].names[0];if(!rev.has(k))rev.set(k,new Set());rev.get(k).add(order[i].names[0])}});console.log(target,'<-',[...(rev.get(target)||[])])}
