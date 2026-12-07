// GERADO por extract.js a partir de orcamento-croqui.html — não editar à mão.
export function createMotor(S){
const $=sel=>{const v=(S.cfg||{})[String(sel).replace(/^#/,'')];return{value:v===undefined?'':v,checked:!!v,textContent:'',innerHTML:'',getContext(){return{}},width:(S.cvSize&&S.cvSize[0])||1200,height:(S.cvSize&&S.cvSize[1])||800,clientWidth:0,parentElement:null}};
/* Legenda padrao do croqui e da proposta: FORA da imagem (abaixo da planta) e em 3 colunas (ocupa menos pagina). */
function legPadrao(){return{on:true,out:true,cols:3,x:null,y:null,s:1}}
/* Circuitos de iluminacao por produto e por sistema de automacao (puro, sem tela).
   Prioridade: campos da biblioteca (p.cDim/p.cOn, se existirem) > leitura do modelo/descricao.
   Retorna {dim,on,est}: circuitos dimerizaveis e on/off POR UNIDADE; est=true quando e estimativa por leitura do texto. */
function circuitosProdutoCore(p){
 if(!p)return{dim:0,on:0,rgb:0,est:false};
 if(Number.isFinite(+p.cDim)||Number.isFinite(+p.cOn)||Number.isFinite(+p.cRgb))return{dim:Math.max(0,+p.cDim||0),on:Math.max(0,+p.cOn||0),rgb:Math.max(0,+p.cRgb||0),est:!!p.cAlt};
 const t=((p.modelo||'')+' '+(p.desc||'')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
 if(p.cat&&p.cat!=='au')return{dim:0,on:0,rgb:0,est:false};
 if(/cortina|persiana|ventilador|\bfan\b|motor|\bir\b|rs ?-?232|sensor de movimento|fonte|hub de rede|gateway|controle remoto|condicionador|\bac-rl/.test(t)&&!/dimmer|dimer|dimeriz|on ?\/? ?off/.test(t))return{dim:0,on:0,rgb:0,est:false};
 const n=(re)=>{const m=t.match(re);return m?+m[1]:0};
 let dim=0,on=0,est=false;
 /* "(1 on/off e 1 dimmer)" ou "2 circuitos (1 on/off e 1 dimmer)" */
 const par=t.match(/\((?:[^)]*?)(\d+)\s*(?:circuitos?\s*|canais?\s*|canal\s*)?on ?\/? ?off(?:[^)]*?)(\d+)\s*(?:circuitos?\s*|canais?\s*|canal\s*)?dimm?er/);
 const par2=t.match(/\((?:[^)]*?)(\d+)\s*(?:circuitos?\s*|canais?\s*|canal\s*)?dimm?er(?:[^)]*?)(\d+)\s*(?:circuitos?\s*|canais?\s*|canal\s*)?on ?\/? ?off/);
 if(par){on=+par[1];dim=+par[2]}
 else if(par2){dim=+par2[1];on=+par2[2]}
 else{
  const eDim=/dimm?er|dimeriz|pwm|fitas? led/.test(t),eOn=/on ?\/? ?off|\bswitch\b|liga\/?desliga/.test(t);
  const q=n(/(\d+)\s*(?:x\s*)?(?:canais|canal|circuitos?|secoes|saidas)\b/)||n(/\b(\d+)\s*(?:x\s*)?(?:canais|circuitos?)\b/);
  if(eDim&&!eOn){dim=q||1;est=!q}
  else if(eOn&&!eDim){on=q||1;est=!q}
  else if(eDim&&eOn){dim=q||1;on=0;est=true}
 }
 /* mesmo modulo citado tambem para persianas/motores: a parte de iluminacao e estimada */
 if((dim||on)&&/persiana|cortina|motor/.test(t))est=true;
 return{dim,on,rgb:0,est}}
/* items: [{p,qty,sys,disc}] ; sysList: [{id,disc,name}] ; devolve [{id,nome,dim,on,est,itens:[{modelo,qty,dim,on}]}] so para sistemas da disciplina 'au' com circuitos */
function circuitosLuzCore(items,sysList){
 const out=new Map();
 (items||[]).forEach(it=>{
  if(!it||!it.p)return;const d=it.disc!==undefined?it.disc:it.p.cat;if(d!=='au')return;
  const c=circuitosProdutoCore(it.p);if(!c.dim&&!c.on&&!c.rgb)return;
  const sy=(sysList||[]).find(x=>x.id===it.sys&&x.disc==='au'),id=sy?sy.id:0,q=Math.max(1,+it.qty||1);
  let o=out.get(id);if(!o){o={id,nome:sy?sy.name:'Automação (sem sistema)',dim:0,on:0,rgb:0,est:false,itens:[]};out.set(id,o)}
  o.dim+=c.dim*q;o.on+=c.on*q;o.rgb+=(c.rgb||0)*q;if(c.est)o.est=true;
  const k=o.itens.find(x=>x.modelo===it.p.modelo);if(k){k.qty+=q;k.dim+=c.dim*q;k.on+=c.on*q;k.rgb+=(c.rgb||0)*q}else o.itens.push({modelo:it.p.modelo,qty:q,dim:c.dim*q,on:c.on*q,rgb:(c.rgb||0)*q})});
 const ord=x=>x.id?(sysList||[]).findIndex(y=>y.id===x.id):9999;
 return [...out.values()].sort((a,b)=>ord(a)-ord(b))}
/* GORDURA DE NEGOCIACAO (pura, sem tela). O vendedor define um acrescimo % sobre o valor BASAL da proposta (preco dos itens, sem gordura).
   O cliente ve so o preco final; a gordura nunca aparece na proposta. Desconto ate o valor da gordura (preco >= basal) e livre para o vendedor;
   abaixo do basal vale a regra normal de margem (MC minima, aprovacao do admin). S.gord = {pct, desc:{tipo:'pct'|'rs',valor}|null}. cfg.gordMax (opcional) limita o %. */
function gorduraCore(V0,g,o){o=o||{};g=g||{};const V=Math.max(0,+V0||0),pct=Math.max(0,+g.pct||0),max=+(o.max!=null?o.max:S.cfg&&S.cfg.gordMax);
 if(max>0&&pct>max+1e-9)return{err:'A gordura máxima permitida é '+max+'%.'};
 const comG=Math.round(V*(1+pct/100)*100)/100,gRS=Math.round((comG-V)*100)/100;let preco=comG;const d=g.desc;
 if(d&&+d.valor>0){const dv=d.tipo==='rs'?+d.valor:comG*(+d.valor/100);if(dv>comG+1e-9)return{err:'O desconto não pode ser maior que o valor da proposta.'};preco=Math.round((comG-dv)*100)/100}
 const descRS=Math.round((comG-preco)*100)/100,livre=preco>=V-0.005,disp=Math.max(0,Math.round((preco-V)*100)/100);
 return{ok:true,basal:V,pct,gorduraRS:gRS,comGordura:comG,preco,descontoRS:descRS,descontoPct:comG?descRS/comG*100:0,livre,abaixoBasal:!livre,disponivelRS:disp,
  excedeRS:livre?0:Math.round((V-preco)*100)/100,fator:V?preco/V:1,max:max>0?max:null}}
/* Define a gordura (e, opcionalmente, o desconto) no projeto. d: {tipo:'pct'|'rs',valor} ou null para tirar o desconto. */
function gorduraDefinirCore(pct,d,V0){const p=+pct;if(!(p>=0)||!isFinite(p))return{err:'Informe a gordura em % (zero ou mais).'};
 if(d&&!(+d.valor>=0))return{err:'Informe o desconto como número positivo.'};
 const g={pct:Math.round(p*100)/100,desc:d&&+d.valor>0?{tipo:d.tipo==='rs'?'rs':'pct',valor:+d.valor}:null},r=gorduraCore(V0,g);if(r.err)return r;S.gord=g;return Object.assign({gord:g},r)}
function gorduraLimparCore(){const t=!!S.gord;S.gord=null;return{ok:true,tinha:t}}
/* Distribui o preco final entre as linhas do orcamento (valores recalculados ate o centavo, somando EXATAMENTE o preco final), para gerar a proposta final e o contrato.
   modo 'margem' (padrao): a diferenca entre o preco final e o basal e repartida entre as linhas na proporcao da margem de contribuicao de cada uma (cada linha mantem a mesma fatia da MC total;
   nenhuma linha vai abaixo do custo enquanto a MC total nao zera). modo 'valor': reparte na proporcao do valor de cada linha. Dentro de cada linha, produto/instalacao/programacao mantem a proporcao.
   A MC% total depende so do preco final: e a mesma nos dois modos. */
function gorduraLinhasCore(rows,P,g,o){o=o||{};g=g||S.gord;rows=rows||[];const V0=marginCore(rows,Object.assign({},P,{ent:0,par:0})).V,r=gorduraCore(V0,g);if(r.err)return r;
 const tot=x=>(x.va||0)+(x.b||0)+(x.c||0),pr=rows.map(tot);if(!(V0>0))return Object.assign({},r,{rows:rows.map(x=>Object.assign({},x))});
 const m0=marginCore(rows,P),dR=m0.dR,mc=rows.map((x,i)=>pr[i]*(1-dR)-((x.cm||0)+(x.ci||0)+(x.cg||0))),pos=mc.map(x=>Math.max(0,x)),S2=pos.reduce((a,b)=>a+b,0);
 const delta=r.preco-V0,margem=(o.modo||'margem')==='margem'&&S2>0&&delta<=S2/(1-dR)*0+1e9;
 let w=margem?pos.map(x=>x/S2):pr.map(x=>x/V0),T=pr.map((x,i)=>Math.max(0,x+delta*w[i]));
 /* centavos: maior resto, somando exatamente o preco final */
 const alvo=Math.round(r.preco*100),tc=T.map(x=>x*100),fl=tc.map(Math.floor),tt=tc.reduce((a,b)=>a+b,0);let sc=tt>0?alvo/tt:0;
 const ex=tc.map(x=>x*sc),f2=ex.map(Math.floor);let falta=alvo-f2.reduce((a,b)=>a+b,0);ex.map((x,i)=>({i,r:x-f2[i]})).sort((a,b)=>b.r-a.r||a.i-b.i).slice(0,Math.max(0,falta)).forEach(q=>f2[q.i]++);
 const rr=rows.map((x,i)=>{const t=f2[i]/100,t0=pr[i],f=t0>0?t/t0:0,va=Math.round((x.va||0)*f*100)/100,b=Math.round((x.b||0)*f*100)/100;
  return Object.assign({},x,{va,b,c:Math.round((t-va-b)*100)/100})});
 return Object.assign({},r,{rows:rr,modo:margem?'margem':'valor'})}
/* Linhas ja no preco final + margem resultante para a regra de liberacao (nao muda a gordura). */
function gorduraAplicarCore(rows,P,g,o){const r=gorduraLinhasCore(rows,P,g,o);if(r.err)return r;const m=mcCore(r.rows,P),min=mcMin();
 return Object.assign({},r,{V:m.V,mcPct:m.mcPct,minimo:min,margemOk:m.V<=0||m.mcPct>=min-1e-9})}
/* Aplica correcoes confirmadas pelo dono (lista [{marca,modelo,cDim,cOn,cRgb,cAlt}]) aos produtos da biblioteca, por marca+modelo. Retorna quantos produtos mudaram. */
function circuitosAplicarCorrecoesCore(lib,corr){const k=x=>String(x||'').trim().toLowerCase();const m=new Map();(corr||[]).forEach(c=>m.set(k(c.marca)+'|'+k(c.modelo),c));let n=0;
 (lib||[]).forEach(p=>{const c=m.get(k(p.marca)+'|'+k(p.modelo));if(!c)return;p.cDim=+c.cDim||0;p.cOn=+c.cOn||0;p.cRgb=+c.cRgb||0;if(c.cAlt)p.cAlt=c.cAlt;else delete p.cAlt;n++});return n}
function circuitosTextoCore(r){
 const a=[];if(r.dim)a.push(r.dim+' dimerizável(is)');if(r.on)a.push(r.on+' on/off');if(r.rgb)a.push(r.rgb+' RGB');
 return a.join(' · ')+(r.est?' (estimado)':'')}
const num=v=>typeof v==='number'&&isFinite(v)?v:0;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CC={av:'#1e6b34',au:'#d32f2f',ti:'#1f5fbf',el:'#b7791f','':'#5d6b7a'},catI=it=>it.disc!==undefined?it.disc:it.p.cat,vis=it=>(!S.cat||catI(it)===S.cat)&&inPl(it);
/* ===== Projeto executivo (cálculo do projeto, como na planilha “Cálculo do Projeto (1o Aqui)”) ===== */
const PJN=[['ht','Home Theater'],['htp','Home Theater Projetor'],['som','Som Ambiente'],['luz','Automação Iluminação'],['per','Automação Persianas'],['ar','Automação Ar Condicionado'],['tv','Automação TV'],['bom','Bomba Piscina']],
 PJT=[100,150,200,300,400],PJTL=['Até 100 m²','Até 150 m²','Até 200 m²','Até 300 m²','Até 400 m²','Acima de 400 m²'],
 PJD=()=>({on:true,area:150,rooms:[],rede:false,pabx:false,cam:false,mk:1.3,min:1100,pr:{ht:781.25,htp:1250,som:62.5,luz:78.125,per:46.875,ar:15.625,tv:46.875,bom:125},tier:{rede:[770,900,1025,1380,2015,2780],pabx:[400,520,630,775,950,1350],cam:[400,520,630,775,950,1350]}}),
 PJRM=["Hall Social", "Hall Entrada", "Galeria", "Gazebo", "Living", "Lareira", "Home Theater", "Escritório", "Louceiro", "Biblioteca", "Brinquedoteca", "Adega", "Sala de Jantar", "Sala de Almoço", "Sala Intima", "Copa", "Bar", "Lavabo", "Varanda", "Churrasqueira", "Chapelaria", "Piscina", "SPA", "Sauna", "Academia", "Sala de Jogos", "Jardim Fundos", "Jardim Frente", "Jardim Lateral", "Cozinha", "Lavanderia", "Despensa", "Sala Academia", "Hall Intimo", "Corredor/Circulação Intimo", "Corredor/Circulação Serviço", "Suíte Master", "Closet", "Closet Sr", "Closet Sra", "Banho Suíte Master", "Banho Suíte Master Sr", "Banho Suíte Master Sra", "Terraço Master", "SPA Master", "Suíte 1", "Closet Suíte 1", "Banho Suíte 1", "Suíte 2", "Closet 2", "Banho Suíte 2", "Suíte 3", "Closet 3", "Banho Suíte 3", "Suíte 4", "Closet 4", "Banho Suíte 4", "Suíte 5", "Closet 5", "Banho Suíte 5"];
const pjTier=a=>{const i=PJT.findIndex(x=>a<=x);return i<0?5:i};
function projCalc(){const P=S.proj,cnt={};PJN.forEach(([k])=>{cnt[k]=P.rooms.reduce((a,r)=>a+(!r.na&&r.f&&r.f[k]?1:0),0)});
 const sub=PJN.reduce((a,[k])=>a+cnt[k]*(+P.pr[k]||0),0),val=sub*(+P.mk||0),ti=pjTier(+P.area||0),t=k=>P[k]?(+P.tier[k][ti]||0):0,rede=t('rede'),pabx=t('pabx'),cam=t('cam'),raw=val+rede+pabx+cam;
 return{cnt,sub,val,ti,rede,pabx,cam,raw,total:raw>0?Math.max(raw,+P.min||0):0}}
/* Escopo do projeto executivo para a proposta (sem tela): colunas, ambientes marcados, N/A, complementares e valor */
function projEscopo(){const P=S.proj,c=projCalc();return{cols:PJN.map(([k,n])=>({k,n})),rooms:(P.rooms||[]).map(r=>({n:r.n,na:!!r.na,f:PJN.reduce((o,[k])=>{o[k]=!r.na&&!!(r.f&&r.f[k]);return o},{})})),cnt:c.cnt,na:(P.rooms||[]).filter(r=>r.na).map(r=>r.n),rede:!!P.rede,pabx:!!P.pabx,cam:!!P.cam,total:c.total}}
/* Edicao do calculo do projeto executivo (sem tela) */
function pjAddRoom(n){n=String(n||'').trim();if(!n||S.proj.rooms.some(r=>pk(r.n)===pk(n)))return false;S.proj.rooms.push({n,f:{}});return true}
/* Renomeia um ambiente em TODO o projeto (puro, sem tela): itens do croqui/orcamento, lista de ambientes, planilha de calculo do projeto (escopo), pontos de chegada e itens suprimidos.
   Comparacao sem diferenciar maiusculas. Se o novo nome ja existe, recusa, a nao ser que o.mesclar=true (une os dois: na planilha de calculo vale a linha do nome que ja existia). */
function ambienteRenomearCore(de,para,o){o=o||{};const a=String(de==null?'':de).trim(),n=String(para==null?'':para).trim().replace(/\s+/g,' '),k=x=>String(x||'').trim().toLowerCase();
 if(!a)return{err:'Escolha o ambiente a renomear.'};if(!n)return{err:'Informe o novo nome do ambiente.'};if(n.length>60)return{err:'O nome do ambiente pode ter até 60 caracteres.'};
 const proj=(S.proj&&S.proj.rooms)||[],todos=()=>[].concat(S.items.filter(i=>!i.hub&&i.amb).map(i=>i.amb),S.ambs||[],proj.map(r=>r.n),(S.wps||[]).map(w=>w.amb));
 if(!todos().some(x=>k(x)===k(a)))return{err:'O ambiente “'+a+'” não foi encontrado neste projeto.'};
 const mudaSoCaixa=k(a)===k(n),existe=!mudaSoCaixa&&todos().some(x=>k(x)===k(n));
 if(existe&&!o.mesclar)return{err:'Já existe um ambiente chamado “'+n+'”. Escolha outro nome ou una os dois.',existe:true};
 let itens=0,salas=0,pontos=0,suprimidos=0;
 S.items.forEach(i=>{if(!i.hub&&i.amb&&k(i.amb)===k(a)){i.amb=n;itens++}});
 if(S.ambs){S.ambs=S.ambs.map(x=>k(x)===k(a)?n:x);S.ambs=S.ambs.filter((x,j,v)=>v.findIndex(y=>k(y)===k(x))===j)}
 if(S.proj&&S.proj.rooms){const jaTem=S.proj.rooms.some(r=>k(r.n)===k(n)&&k(r.n)!==k(a)),antes=S.proj.rooms.length;
  if(jaTem){S.proj.rooms=S.proj.rooms.filter(r=>k(r.n)!==k(a));salas=antes-S.proj.rooms.length}
  else S.proj.rooms.forEach(r=>{if(k(r.n)===k(a)){r.n=n;salas++}})}
 if(S.wps){S.wps.forEach(w=>{if(k(w.amb)===k(a)){w.amb=n;pontos++}});const vist=new Set();S.wps=S.wps.slice().reverse().filter(w=>{const c=k(w.amb)+'|'+w.disc+'|'+k(w.pav);if(vist.has(c))return false;vist.add(c);return true}).reverse()}
 if(S.sup&&S.sup.size){const novos=[];S.sup.forEach(key=>{const p=String(key).split('|');if(p.length===4){let am='';try{am=decodeURIComponent(p[3])}catch(e){am=p[3]}if(am&&k(am)===k(a)){novos.push([key,p[0]+'|'+p[1]+'|'+p[2]+'|'+encodeURIComponent(n)])}}});novos.forEach(([ve,no])=>{S.sup.delete(ve);S.sup.add(no);suprimidos++})}
 return{ok:true,de:a,para:n,itens,salas,pontos,suprimidos,mesclado:existe}}
function pjAmbsCroqui(){return[...new Set(S.items.filter(i=>!isCab(i)&&!i.hub&&i.amb).map(i=>i.amb).concat(S.ambs||[]))].sort((a,b)=>a.localeCompare(b,'pt'))}
function pjImportar(){let n=0;pjAmbsCroqui().forEach(x=>{if(pjAddRoom(x))n++});return n}
function pjPadrao(){let n=0;PJRM.forEach(x=>{if(pjAddRoom(x))n++});return n}
function pjDetalhe(){const P=S.proj,c=projCalc(),lp=pjLib();return{area:P.area,mk:P.mk,min:P.min,pr:P.pr,tier:P.tier,faixa:PJTL[c.ti],faixas:PJTL,calc:c,incluir:!!(P.on&&!(lp&&S.sup.has('||'+lp.i+'|prj'))),itemNaPlanilha:!!lp,minimoAplicado:c.raw>0&&c.raw<P.min}}
const pjLib=()=>S.lib.find(p=>/projeto t[ée]cnico/i.test(p.modelo||'')&&/smart4you/i.test(p.marca||''));
function projItem(){const P=S.proj,lp=pjLib();if(!P.on||!lp||S.sup.has('||'+lp.i+'|prj'))return null;const c=projCalc();if(!(c.total>0))return null;
 const p=Object.assign({},lp,{prod:+c.total.toFixed(2),cp:+(c.total/3).toFixed(2),inst:0,prog:0,ci:0,cg:0,desc:'Projeto técnico — '+P.rooms.filter(r=>!r.na).length+' ambiente(s)'});
 return{p,qty:1,link:true,prj:true,disc:'',sys:null,amb:'Projeto executivo',sub:'prj',inst:false,prog:false}}
const pk=n=>String(n||'Térreo').toLowerCase().trim(),pavKey=n=>Object.keys(S.pavs).find(x=>pk(x)===pk(n)),pavRec=n=>{const k=pavKey(n);return k?S.pavs[k]:null},
 plOf=n=>{const r=pavRec(n);return r&&S.plans[r.pl]?r.pl:0},pxOf=n=>S.plans[plOf(n)].pxm||0,
 lvlOf=n=>{const k=pavKey(n);if(!k)return 0;const ks=Object.keys(S.pavs),ok=v=>v!==null&&v!==undefined&&v!==''&&!isNaN(+v);
  /* nivel manual vale quando informado; os pavimentos sem nivel seguem a ordem pelo nome (subsolo<terreo<superior<2o<...<cobertura) deslocada pelo nivel manual de referencia (ex.: Terreo=1 e os demais vazios => Superior=2, Cobertura=3) */
  if(ok(S.pavs[k].lvl)&&ks.every(x=>ok(S.pavs[x].lvl)))return+S.pavs[k].lvl;
  const nm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),rk=x=>{const t=nm(x);let m;if(/subsolo|garagem inferior/.test(t))return-((m=/(\d)/.exec(t))?+m[1]:1);if(/terreo|^pav\.? ?0/.test(t))return 0;if((m=/(\d+)\s*(?:o|º|°|\.)?\s*(?:pav|andar|piso)/.exec(t)))return+m[1];if(/^sup|primeiro/.test(t))return 1;if(/segundo/.test(t))return 2;if(/terceiro/.test(t))return 3;if(/cobertura|terraco|atico|rooftop/.test(t))return 'top';return null},
   R=ks.map(rk),known=R.filter(v=>typeof v==='number'),top=(known.length?Math.max(...known):0)+1,i=ks.indexOf(k),v=R[i];
  const er=R.map((q,j)=>q==='top'?top:q!==null?q:j),j0=ks.findIndex(x=>ok(S.pavs[x].lvl)),off=j0>=0?+S.pavs[ks[j0]].lvl-er[j0]:0;
  return ok(S.pavs[k].lvl)?+S.pavs[k].lvl:er[i]+off},
 lvlD=(a,b)=>pk(a)===pk(b)?0:Math.max(1,Math.abs(lvlOf(a)-lvlOf(b))),
 plIt=it=>it.pts?(it.pl||0):plOf(it.pav),inPl=it=>(it.pt||it.pts)?plIt(it)===S.pi:true;
function pavAt(p){let best=null,ba=1e18;Object.keys(S.pavs).forEach(n=>{const r=S.pavs[n];if(r.pl!==S.pi||!r.reg)return;const[x0,y0,x1,y1]=r.reg;if(p[0]>=x0&&p[0]<=x1&&p[1]>=y0&&p[1]<=y1){const a=(x1-x0)*(y1-y0);if(a<ba){ba=a;best=n}}});return best}
/* Em qual pavimento cai um ponto clicado (area marcada, campo Pavimento ou Terreo); pura, sem tela */
function pavDaPlantaAtiva(){const ns=Object.keys(S.pavs).filter(x=>S.pavs[x].pl===S.pi);return ns.sort((a,b)=>lvlOf(a)-lvlOf(b))[0]||''}
function placePavCore(p,hp,forcar){const hpT=String(hp==null?'':hp).trim();
 let n=(forcar&&hpT)||pavAt(p)||hpT||pavDaPlantaAtiva()||'Térreo';const k=pavKey(n);let novo=false;
 if(k){if(S.pavs[k].pl!==S.pi)return{err:'O pavimento “'+k+'” pertence a “'+S.plans[S.pavs[k].pl].label+'”. Troque a planta ativa ou digite outro pavimento no campo “Pavimento”.'};n=k}
 else{S.pavs[n]={pl:S.pi,reg:null,shaft:null,lvl:null};novo=true}
 return{pav:n,novo}}
/* Gestao de pavimentos (sem tela): cada pavimento tem planta (pl), nivel (lvl), area na imagem (reg) e prumada (shaft) */
const pavUsed=n=>S.items.some(i=>(i.pt||i.pts)&&i.pav&&pk(i.pav)===pk(n))||S.hubs.some(h=>pk(h.pav)===pk(n));
function pavAddCore(n,pl){n=String(n||'').trim();if(!n)return{err:'Informe o nome do pavimento.'};if(pavKey(n))return{err:'Já existe um pavimento com esse nome.'};
 const i=pl===undefined?S.pi:pl;if(!S.plans[i])return{err:'Planta inexistente.'};S.pavs[n]={pl:i,reg:null,shaft:null,lvl:null};return{ok:true,pav:n}}
function pavSetPlanCore(n,pl){const k=pavKey(n);if(!k)return{err:'Pavimento não encontrado.'};if(!S.plans[pl])return{err:'Planta inexistente.'};const r=S.pavs[k];if(r.pl!==pl){r.pl=pl;r.reg=null;r.shaft=null}return{ok:true,pav:k}}
function pavLvlCore(n,lvl){const k=pavKey(n);if(!k)return{err:'Pavimento não encontrado.'};S.pavs[k].lvl=(lvl===''||lvl===null||lvl===undefined||isNaN(+lvl))?null:+lvl;return{ok:true,pav:k}}
function pavAreaCore(n,a,b){const k=pavKey(n);if(!k)return{err:'Pavimento não encontrado.'};if(S.pavs[k].pl!==S.pi)return{err:'Abra a planta “'+S.plans[S.pavs[k].pl].label+'” para marcar a área deste pavimento.'};
 const x0=Math.min(a[0],b[0]),y0=Math.min(a[1],b[1]),x1=Math.max(a[0],b[0]),y1=Math.max(a[1],b[1]);if(x1-x0<20||y1-y0<20)return{err:'Área muito pequena: marque dois cantos opostos mais afastados.'};S.pavs[k].reg=[x0,y0,x1,y1];return{ok:true,pav:k}}
function pavShaftCore(n,pt){const k=pavKey(n);if(!k)return{err:'Pavimento não encontrado.'};const r=S.pavs[k];if(r.pl!==S.pi)return{err:'Abra a planta “'+S.plans[r.pl].label+'” para marcar a prumada deste pavimento.'};
 if(r.reg){const[x0,y0,x1,y1]=r.reg;if(pt[0]<x0||pt[0]>x1||pt[1]<y0||pt[1]>y1)return{err:'A prumada deve ficar dentro da área marcada do pavimento “'+k+'”.'}}r.shaft=[pt[0],pt[1]];syncOwned();return{ok:true,pav:k}}
/* Varios pavimentos no MESMO arquivo: cria os pavimentos da lista na planta ativa e sugere areas em grade (cols colunas, linhas calculadas) sobre a imagem w x h; o usuario ajusta depois.
   nomes: ex. ['Subsolo','Térreo','1º pav','Cobertura']; ordem = nivel crescente a partir de lvl0 (padrao 0). Pavimentos que ja existem sao reaproveitados (area redefinida). */
function pavGradeCore(nomes,w,h,cols,lvl0){nomes=(nomes||[]).map(x=>String(x||'').trim()).filter(Boolean);if(!nomes.length)return{err:'Informe os nomes dos pavimentos.'};if(!(w>0&&h>0))return{err:'Tamanho da planta desconhecido.'};
 if(new Set(nomes.map(pk)).size!==nomes.length)return{err:'Há nomes de pavimento repetidos.'};
 const n=nomes.length,c=Math.max(1,Math.min(n,cols||Math.ceil(Math.sqrt(n)))),r=Math.ceil(n/c),cw=w/c,ch=h/r,base=(lvl0===undefined||lvl0===null||isNaN(+lvl0))?0:+lvl0;
 nomes.forEach((nm,i)=>{let k=pavKey(nm);if(!k){S.pavs[nm]={pl:S.pi,reg:null,shaft:null,lvl:null};k=nm}const q=S.pavs[k];if(q.pl!==S.pi){q.pl=S.pi;q.shaft=null}
  const ci=i%c,ri=Math.floor(i/c);q.reg=[Math.round(ci*cw),Math.round(ri*ch),Math.round((ci+1)*cw),Math.round((ri+1)*ch)];q.lvl=base+i;
  if(q.shaft){const[x0,y0,x1,y1]=q.reg;if(q.shaft[0]<x0||q.shaft[0]>x1||q.shaft[1]<y0||q.shaft[1]>y1)q.shaft=null}});
 return{ok:true,pavs:nomes.map(x=>pavKey(x))}}
function pavClearCore(n){const k=pavKey(n);if(!k)return{err:'Pavimento não encontrado.'};S.pavs[k].reg=null;S.pavs[k].shaft=null;return{ok:true,pav:k}}
function pavDelCore(n){const k=pavKey(n);if(!k)return{err:'Pavimento não encontrado.'};if(pavUsed(k))return{err:'Há itens ou centrais no pavimento “'+k+'”: mova ou apague antes de excluir.'};delete S.pavs[k];return{ok:true}}
/* Renomear pavimento (corrige erro de digitacao): troca o nome na lista e em todos os itens e centrais, mantendo planta, nivel, area, prumada e a ordem */
function pavRenomearCore(de,para){const k=pavKey(de);if(!k)return{err:'Pavimento não encontrado.'};const nv=String(para==null?'':para).trim().replace(/\s+/g,' ');if(!nv)return{err:'Informe o novo nome do pavimento.'};
 const outro=pavKey(nv);if(outro&&outro!==k)return{err:'Já existe um pavimento chamado “'+outro+'”.'};if(nv===k)return{ok:true,pav:k,mudou:0};
 const velho=S.pavs,novo={};Object.keys(velho).forEach(x=>{novo[x===k?nv:x]=velho[x]});Object.keys(velho).forEach(x=>delete velho[x]);Object.keys(novo).forEach(x=>{velho[x]=novo[x]});
 let mudou=0;S.items.forEach(i=>{if(i.pav&&pk(i.pav)===pk(k)){i.pav=nv;mudou++}});S.hubs.forEach(h=>{if(h.pav&&pk(h.pav)===pk(k)){h.pav=nv;mudou++}});
 return{ok:true,pav:nv,mudou}}
/* Recortar a folha: cada pavimento com area marcada na planta ativa vira uma planta propria (recorte da imagem), com a escala herdada. So antes de haver itens/centrais nesta planta. A tela recorta a imagem pelo retangulo devolvido */
function pavRecortarCore(){const src=S.pi,sp=S.plans[src];if(!sp)return{err:'Planta inexistente.'};
 const ns=Object.keys(S.pavs).filter(n=>S.pavs[n].pl===src&&S.pavs[n].reg).sort((a,b)=>lvlOf(a)-lvlOf(b));if(!ns.length)return{err:'Marque a área de cada pavimento antes de recortar.'};
 if(S.items.some(i=>(i.pt||i.pts)&&plIt(i)===src)||S.hubs.some(h=>plOf(h.pav)===src))return{err:'Esta planta já tem produtos ou centrais: recorte antes de posicionar.'};
 const planos=ns.map(n=>{const r=S.pavs[n],[x0,y0,x1,y1]=r.reg.map(Math.round),i=S.plans.length;
  S.plans.push({label:n,img:null,pxm:sp.pxm||0,pdf:!!sp.pdf,recorte:{de:src,x0,y0,x1,y1}});
  r.pl=i;r.reg=null;if(r.shaft)r.shaft=[r.shaft[0]-x0,r.shaft[1]-y0];return{pav:n,pl:i,nome:n,recorte:{x0,y0,x1,y1,w:x1-x0,h:y1-y0}}});
 return{ok:true,de:src,planos}}
function pavResumo(){const ns=Object.keys(S.pavs),multi=ns.length>1;return ns.map(n=>{const r=S.pavs[n];return{n,pl:r.pl,planta:(S.plans[r.pl]||{}).label||'',lvl:lvlOf(n),lvlManual:r.lvl!==null&&r.lvl!==undefined,reg:r.reg||null,shaft:r.shaft||null,usado:pavUsed(n),faltaPrumada:multi&&!r.shaft,mesmaPlanta:ns.filter(m=>S.pavs[m].pl===r.pl).length>1&&!r.reg}})}
function xLen(a,pa,b,pb,wp,man){
 const dm=(p,q)=>man?Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]):Math.hypot(p[0]-q[0],p[1]-q[1]),sa=pxOf(pa),sb=pxOf(pb),miss=[];
 if(!sa||!sb)return{err:'Calibre a escala da planta “'+S.plans[plOf(!sa?pa:pb)].label+'” para calcular o cabo.',miss};
 if(pk(pa)===pk(pb))return{len:wpLen(a,b,wp,man)/sa,miss};
 const ra=pavRec(pa),rb=pavRec(pb),ha=ra&&ra.shaft,hb=rb&&rb.shaft;
 if(!ha)miss.push('Defina a prumada do pavimento “'+pa+'” (seção 2) para calcular o cabo entre pavimentos.');
 if(!hb&&pk(pa)!==pk(pb))miss.push('Defina a prumada do pavimento “'+pb+'” (seção 2) para calcular o cabo entre pavimentos.');
 if(plOf(pa)===plOf(pb)&&(!ha||!hb))return{len:wpLen(a,b,wp,man)/sa,miss};
 const A=ha?dm(a,ha)/sa:0,B=(hb?(wp?dm(hb,wp.pt)+dm(wp.pt,b):dm(hb,b)):(wp?dm(wp.pt,b):0))/sb;
 return{len:A+B,miss}}
const CATS={av:'Áudio e Vídeo',au:'Automação',ti:'TI / Câmeras',el:'Elétrica'},O={av:0,au:1,ti:2,el:3};
const catOf=s=>{s=s.toLowerCase();if(/c[âa]mera|cabeam|^ti$|infra/.test(s))return'ti';if(/^[aá]udio|^v[ií]deo|suporte|mobili|acess/.test(s))return'av';if(/^el[ée]trica/.test(s))return'el';if(/controle|automa|trilho|el[ée]trica/.test(s))return'au';return''};
const SYMN=(()=>{const o={emb:'Caixa de embutir',sob:'Caixa de sobrepor',book:'Caixa bookshelf / torre',central:'Caixa central',sub:'Subwoofer',wifi:'Antena Wi-Fi',recv:'Receiver / amplificador',media:'Matriz / player / streaming',proj:'Projetor',tela:'Tela de projeção',tv:'TV / display',cam:'Câmera',nvr:'Gravador (NVR/DVR)',keypad:'Keypad / pulsador',sensor:'Sensor',rack:'Rack',switch:'Switch / roteador',mod:'Módulo de automação',persiana:'Persiana / cortina',ponto:'Ponto de rede / tomada',gen:'Outro item'};for(let n=1;n<=6;n++)o['pul'+n]='Pulsador '+n+(n>1?' teclas':' tecla');for(let n=2;n<=12;n++)o['kp'+n]='Keypad '+n+' teclas';o.pul='Pulsador';o.keypad='Keypad';return o})();
const SYMR=[['sup',/suporte|pedestal|backbox|flap|bracket/],['cam',/c[âa]mera|camera|cftv/],['nvr',/\bnvr\b|\bdvr\b|gravador/],['keypad',/keypad|pulsador|kpul|teclas/],['sensor',/sensor/],['mod',/m[óo]dulo|dimmer|driver|gateway|\bhub\b|central de automa/],['wifi',/wi-?fi|access point|antena|\bap\b/],['switch',/switch|roteador|router/],['rack',/\brack\b/],['proj',/projetor/],['media',/apple tv|streaming|streamer/],['tv',/\btv\b|televis/],['sub',/subwoofer|\bsub\b/],['central',/caixa central|central de embutir/],['emb',/embutir|embutid|in-wall|forro|\bteto\b/],['sob',/sobrepor|outdoor|pendente/],['recv',/receiver|amplific|pr[ée]-?amp|processador|\bavr\b/],['media',/matriz|matrix|apple tv|player|streaming|streamer|\bdac\b|downmixer|extrator/],['tela',/retr[áa]til|multiformato|tensionad|tela de proje|proje[çc][ãa]o/],['persiana',/persiana|cortina|trilho|motor/],['ponto',/ponto de|rj-?45|keystone|expansor/],['book',/caixa|bookshelf|torre|standmount/]];
const keyN=p=>{const t=((p.modelo||'')+' '+(p.desc||'')).toLowerCase(),m=/(\d{1,2})\s*(?:teclas|botões|botoes|bot[ãa]o|acionamentos)/.exec(t)||/kpuls?\s*-?\s*(\d{1,2})/.exec(t)||/(?:keypad|pulsador)[^\d]{0,14}(\d{1,2})\b/.exec(t);return m?+m[1]:0};
const symOf=p=>{const t=(p.modelo+' '+p.desc).toLowerCase();for(const[k,r]of SYMR)if(r.test(t)){if(k==='keypad'){const n=keyN(p);return /pul[sz]?ador|kpul/.test(t)?(n>=1&&n<=6?'pul'+n:'pul'):(n>=2&&n<=12?'kp'+n:'keypad')}return k==='sup'?'gen':k}return'gen'};
function sym(g,t,x,y,k,c,sc){
 /* Estilo moderno (padrao): peca arredondada na cor da disciplina com o desenho em branco; "classico" (S.leg.estilo) mantem o contorno antigo */
 const M=!(S.leg&&S.leg.estilo==='classico'),gc=M?'#fff':c;
 g.save();g.translate(x,y);const u=(sc||1.1)*k;g.scale(u,u);g.lineJoin='round';g.lineCap='round';
 if(M){g.save();g.shadowColor='rgba(15,23,42,.28)';g.shadowBlur=3;g.shadowOffsetY=1;g.beginPath();if(g.roundRect)g.roundRect(-12.5,-12.5,25,25,8);else g.rect(-12.5,-12.5,25,25);g.fillStyle=c;g.fill();g.restore();
  g.beginPath();if(g.roundRect)g.roundRect(-12.5,-12.5,25,25,8);else g.rect(-12.5,-12.5,25,25);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1.4;g.stroke()}
 else{g.beginPath();if(g.roundRect)g.roundRect(-12,-12,24,24,5);else g.rect(-12,-12,24,24);g.fillStyle='#fff';g.fill();g.strokeStyle=c;g.lineWidth=2;g.stroke()}
 g.lineWidth=M?1.8:1.5;g.strokeStyle=gc;g.fillStyle=gc;
 const RR=(a,b,w,h,r)=>{g.beginPath();if(g.roundRect)g.roundRect(a,b,w,h,r);else g.rect(a,b,w,h)},
  R=(a,b,w,h)=>{if(M){RR(a,b,w,h,2.2);g.save();g.globalAlpha=.28;g.fill();g.restore();g.stroke()}else g.strokeRect(a,b,w,h)},
  C=(a,b,r,f)=>{g.beginPath();g.arc(a,b,r,0,7);if(f)g.fill();else{if(M){g.save();g.globalAlpha=.28;g.fill();g.restore()}g.stroke()}},
  Ln=(a,b,e,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(e,d);g.stroke()};
 switch(/^pul\d$/.test(t)?'pul':/^kp\d+$/.test(t)?'kpn':t){
  case'pul':{const n=+t.slice(3)||2,h=14/n;R(-5,-9,10,18);for(let i=0;i<n;i++)g.fillRect(-3.2,-7+i*h+.7,6.4,h-1.4);break}
  case'kpn':{const n=+t.slice(2),cl=n<=2?1:2,rw=Math.ceil(n/cl),cw=10/cl,ch=15/rw,r=Math.min(cw/2-.6,ch/2-.5,2.3);R(-6,-9,12,18);for(let i=0;i<n;i++)C(-5+cw*(i%cl)+cw/2,-7.5+ch*Math.floor(i/cl)+ch/2,r,1);break}
  case'emb':C(0,0,7.5);C(0,0,3.2);break;
  case'sob':R(-6,-8.5,12,17);C(0,3,3.6);C(0,-4.5,1.6,1);break;
  case'book':R(-5,-8.5,10,17);C(0,-3.8,1.7,1);C(0,3.2,3.2);break;
  case'central':R(-9.5,-4.5,19,9);C(-4.6,0,2.6);C(4.6,0,2.6);break;
  case'sub':R(-7.5,-7.5,15,15);C(0,0,4.8);C(0,0,1.5,1);break;
  case'wifi':C(0,6,1.6,1);for(const r of[4,7.5,11]){g.beginPath();g.arc(0,6,r,-2.356,-.785);g.stroke()}break;
  case'recv':R(-10,-5,20,10);C(-6.2,0,2);C(6.2,0,2);R(-2.5,-2,5,4);break;
  case'media':R(-9,-6,18,12);g.beginPath();g.moveTo(-2.5,-3.5);g.lineTo(4,0);g.lineTo(-2.5,3.5);g.closePath();g.fill();break;
  case'proj':R(-9.5,-4,19,8);C(3.5,0,2.8);Ln(-7,-4,-7,-6.5);Ln(7,-4,7,-6.5);break;
  case'tela':g.lineWidth=2.6;Ln(-10,-8,10,-8);g.lineWidth=1.5;R(-9,-6.5,18,12);Ln(-3,3,3,-3);break;
  case'tv':R(-9.5,-7,19,12);Ln(0,5,0,8.5);Ln(-4.5,8.5,4.5,8.5);break;
  case'cam':g.beginPath();g.arc(0,3,8,Math.PI,0);g.closePath();g.stroke();C(0,-0.5,2.4,1);break;
  case'nvr':R(-9.5,-6.5,19,13);Ln(-9.5,-2,9.5,-2);Ln(-6.5,2.5,0,2.5);C(6,2.5,1.3,1);break;
  case'keypad':R(-6,-9,12,18);for(let i=0;i<3;i++)for(let j=0;j<2;j++)C(-2.6+5.2*j,-4.8+4.8*i,1.3,1);break;
  case'sensor':C(0,0,2.6,1);for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;Ln(Math.cos(a)*5.2,Math.sin(a)*5.2,Math.cos(a)*9,Math.sin(a)*9)}break;
  case'rack':R(-6,-9.5,12,19);Ln(-6,-4.5,6,-4.5);Ln(-6,0,6,0);Ln(-6,4.5,6,4.5);break;
  case'switch':R(-10,-4.5,20,9);for(let i=0;i<4;i++)g.fillRect(-8+4.7*i,-1.5,3,3);break;
  case'mod':R(-8.5,-6,17,12);Ln(1.5,-4,-2,0.5);Ln(-2,0.5,2,0.5);Ln(2,0.5,-1.5,4.5);break;
  case'persiana':Ln(-9,-8,9,-8);Ln(-8,-4,8,-4);Ln(-8,0,8,0);Ln(-8,4,8,4);Ln(-6,8,6,8);break;
  case'ponto':R(-7,-6.5,14,13);g.fillRect(-3,-6.5,6,3.5);C(-3,2,1.2,1);C(3,2,1.2,1);break;
  default:g.beginPath();g.moveTo(0,-7);g.lineTo(7,0);g.lineTo(0,7);g.lineTo(-7,0);g.closePath();g.stroke();C(0,0,1.5,1)}
 g.restore()}
const isM=p=>['m','mt','mts','metro','metros'].includes(p.un.toLowerCase());
const cv=$('#cv');
let cx=cv.getContext('2d');
const V={cv:{c:cv,w:cv.parentElement,z:1}};
let pop=null,pc=null,PV=null;
/* Leitura da biblioteca (linhas da aba “Biblioteca” → produtos); pura, sem tela */
function parseLib(rows,hdr0){
 const hdr=(hdr0||[]).map(h=>String(h==null?'':h).replace(/\s+/g,' ').trim()),nz=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),
  fkey=hdr.find(h=>/fornecedor\s*(de|do)?\s*produto/.test(nz(h)))||hdr[14]||'Fornecedor';
 const lib=rows.map(r=>{const o={};for(const k in r)o[String(k).replace(/\s+/g,' ').trim()]=r[k];return o})
  .filter(o=>o.Modelo&&o.Marca).map((o,i)=>({i,marca:String(o.Marca).trim(),modelo:String(o.Modelo).trim(),desc:String(o['Descrição']||'').trim(),
   un:String(o.Unidade||'peça').trim(),sis:String(o.Sistema||'Outros').trim().replace(/^Audio$/,'Áudio'),
   prod:num(o['Preço Produto']),inst:num(o['Preço Instalção 2026']),prog:num(o['Preço Programação 2026']),
   cp:num(o['Preço Custo']),ci:num(o['Custo Instalação (2026)']),cg:num(o['Custo Programação (2026)']),fo:fornNorm(o[fkey]),es:estNorm(o['Estagio da Obra'])}));
 lib.forEach(p=>{p.cat=/condi[ci]*onador de energia|filtro de linha/i.test((p.modelo||'')+' '+(p.desc||''))?'el':catOf(p.sis);p.sym=symOf(p)});
 return lib}
/* Move um item, central ou ponto de chegada para o ponto p; os cabos associados acompanham; pura, sem tela */
function moveCore(mo,p){const old=mo.pt;S.items.forEach(c=>{if(!isCab(c))return;const dest=!!(c.own||c.ownHub||c.ownWp)&&(mo.wp?c.ownWp===mo.id:c.own?c.own===mo.uid:c.ownHub===mo.id&&mo.type&&!mo.p),orgi=c.orig?origOf(c):null,org=!!c.orig&&((!!mo.uid&&mo.uid===c.orig)||(!!orgi&&!!mo.type&&!mo.p&&orgi.hub===mo.id));if(!dest&&!org)return;let bi=0,bd=1e18;c.pts.forEach((q,k)=>{const d=Math.hypot(q[0]-old[0],q[1]-old[1]);if(d<bd){bd=d;bi=k}});c.pts[bi]=p;recCab(c)});mo.pt=p}
/* Exclui o alvo da planta (w = ponto de chegada, h = central, it = item ou cabo); pura, sem tela */
function delCore(t){if(t.w){S.wps=S.wps.filter(x=>x!==t.w)}else if(t.h){S.hubs=S.hubs.filter(x=>x.id!==t.h.id);S.items=S.items.filter(i=>i.hub!==t.h.id)}else if(t.it){S.items=S.items.filter(x=>x!==t.it)}syncOwned()}
/* Cabos ligados a estes itens (como origem ou destino); usado ao substituir um produto */
function cabosDe(its){const u=new Set(its.map(uidOf));return S.items.filter(c=>isCab(c)&&(u.has(c.orig)||u.has(c.own))).map(c=>({uid:uidOf(c),papel:u.has(c.orig)?'origem':'destino',modelo:c.p.modelo,len:c.len,qty:c.qty}))}
/* Substitui o produto de itens (its) por np na disciplina d. Se houver cabos ligados e dec nao foi dado, nada muda e devolve {decidir:true,cabos}.
   dec[uidDoCabo] = 'manter' (padrao) | 'remover' | {p: produtoDeCaboNovo} (troca o cabo e recalcula) */
function trocarCore(its,np,d,dec){inferirLegados();const cb=cabosDe(its);if(cb.length&&!dec)return{decidir:true,cabos:cb};dec=dec||{};
 its.forEach(it=>{it.disc=d;it.p=np;if(it.pt)it.sym=np.sym});
 let rem=0,troc=0;cb.forEach(x=>{const c=S.items.find(i=>i.uid===x.uid),v=dec[x.uid];if(!c||!v||v==='manter')return;if(v==='remover'){S.items=S.items.filter(i=>i!==c);rem++}else if(v.p){c.p=v.p;recCab(c);troc++}});
 syncOwned();return{ok:true,removidos:rem,trocados:troc,mantidos:cb.length-rem-troc,revisar:cabosARevisar()}}
/* Cabos cujo destino e um ponto (PTCAB/PTAUTOM/PT AV) de classe diferente da classe do produto de origem (ex.: switch trocado por receiver) */
function cabosARevisar(){const r=[];S.items.forEach(c=>{if(!isCab(c)||!c.orig||!c.own)return;const o=origOf(c),d=ownerOf(c);if(!o||!d||d.wp||d.type&&!d.p)return;const cl=origCls(o),dc=ptCls(d.p);if(cl&&dc&&dc!==cl)r.push({uid:uidOf(c),origem:o.p.modelo,classeOrigem:cl,destino:d.p.modelo,classeDestino:dc,ponto:PTNOME[cl]})});return r}
/* Cabos de projetos antigos nao guardam origem/destino. Infere pelas pontas (produto/central/ponto de chegada a ate 40 px, na planta do cabo):
   origem = produto da ponta que fica junto a central (ou, se ambas forem produtos, a primeira ponta); a outra ponta vira destino. So preenche cabos sem vinculo algum; idempotente. */
function inferirLegados(){let n=0;const R=40;
 S.items.forEach(c=>{if(!isCab(c)||c.orig||c.own||c.ownHub||c.ownWp||!c.pts||c.pts.length<2)return;const pl=c.pl||0;
  const near=q=>{let b=null,bd=R;const t=(o,pt,k)=>{if(!pt)return;const d=Math.hypot(pt[0]-q[0],pt[1]-q[1]);if(d<bd){bd=d;b={k,o}}};
   S.items.forEach(i=>{if(!isCab(i)&&i.pt&&plIt(i)===pl)t(i,i.pt,'prod')});if(b)return b;
   S.hubs.forEach(h=>{if(plOf(h.pav)===pl)t(h,h.pt,'hub')});S.wps.forEach(w=>{if(plOf(w.pav)===pl)t(w,w.pt,'wp')});return b},
  nearHub=i=>S.hubs.some(h=>plOf(h.pav)===pl&&i.pt&&Math.hypot(h.pt[0]-i.pt[0],h.pt[1]-i.pt[1])<R*1.5),
  a=near(c.pts[0]),z=near(c.pts[c.pts.length-1]);
  let o=null,d=null;
  if(a&&a.k==='prod'&&z&&z.k==='prod'){if(nearHub(z.o)&&!nearHub(a.o)){o=z;d=a}else{o=a;d=z}}
  else if(a&&a.k==='prod'){o=a;d=z}else if(z&&z.k==='prod'){o=z;d=a}
  if(!o)return;
  c.orig=uidOf(o.o);if(d){if(d.k==='prod')c.own=uidOf(d.o);else if(d.k==='hub')c.ownHub=d.o.id;else c.ownWp=d.o.id}
  n++});
 if(n)syncOwned();return n}
/* Troca o ponto de destino do cabo pelo ponto da classe certa (ex.: PTCAB -> PT AV), mantendo posicao, ambiente e pavimento */
function corrigirPontoCore(cabUid,o){o=o||{};const c=S.items.find(i=>i.uid===cabUid&&isCab(i));if(!c)return{err:'Cabo não encontrado.'};const r=cabosARevisar().find(x=>x.uid===cabUid);if(!r)return{ok:true,nada:true};
 const d=ownerOf(c),np=ptProd(r.classeOrigem);if(!np)return{err:'Produto de '+PTNOME[r.classeOrigem]+' não encontrado na planilha. Cadastre-o na biblioteca.'};
 d.p=np;d.disc=r.classeOrigem;d.sys=curSysOf(np);if(r.classeOrigem==='av')d.prev=(o.prev||d.prev||'').trim();else delete d.prev;syncOwned();return{ok:true,ponto:np.modelo}}
/* Remover o ponto errado: apaga o cabo, o ponto de chegada (PTCAB/PTAUTOM/PT AV) e, se pedido, o produto instalado na ponta (item a ate 40 px do ponto, no mesmo pavimento).
   o.produto=true remove tambem esse produto. Devolve o que foi removido; outros cabos que chegavam ao ponto saem junto (ficam orfaos). */
function removerPontoCore(cabUid,o){o=o||{};const c=S.items.find(i=>i.uid===cabUid&&isCab(i));if(!c)return{err:'Cabo não encontrado.'};
 const d=ownerOf(c);if(!d)return{err:'Ponto de chegada não encontrado.'};
 const pos=d.pt||d.pos||(d.x!==undefined?[d.x,d.y]:null);
 const na=[];if(o.produto&&pos)S.items.forEach(i=>{if(i===d||isCab(i)||!i.pt||ptCls(i.p)||(d.pav&&i.pav&&pk(i.pav)!==pk(d.pav)))return;if(Math.hypot(i.pt[0]-pos[0],i.pt[1]-pos[1])<=40)na.push(i)});
 const antes=S.items.length;S.items=S.items.filter(i=>i!==c&&i!==d&&!na.includes(i));
 if(d.wp||d.id&&S.wps.includes(d))S.wps=S.wps.filter(w=>w!==d);
 syncOwned();return{ok:true,ponto:d.p?d.p.modelo:'ponto',produtos:na.map(i=>i.p.modelo),removidos:antes-S.items.length}}
/* Muda a categoria (disciplina) de um item; devolve false se ja era essa */
function catCore(it,d){if(catI(it)===d)return false;it.disc=d;const sy=sysOf(d);it.sys=sy.length?sy[0].id:null;return true}
/* Liga/desliga a sugestao de ponto de rede (campo 'ptn', de item ou quadro) ou de cabo CAT06 (campo 'ptc') */
function toggleCore(o,campo){if(campo==='ptn')o.ptn=o.ptn&&o.ptn!=='no'?'no':undefined;else if(campo==='ptc')o.ptc=o.ptc==='ok'?'no':undefined}
/* Desfaz: tira o ultimo ponto do cabo em tracado ou, sem cabo, o ultimo item visivel */
function undoCore(){if(S.tmp.length)S.tmp.pop();else{const i=S.items.map(vis).lastIndexOf(true);if(i>=0)S.items.splice(i,1)}}
/* Limpa o croqui inteiro (itens, cabos, centrais e pontos de chegada) */
function clearCore(){S.lastDel=null;S.sup.clear();S.items=[];S.hubs=[];S.wps=[];S.tmp=[]}
/* Dados para montar o menu de botao direito de um alvo de hitCore */
function ctxInfo(t){
 if(t.w)return{kind:'w',titulo:'Ponto de chegada — '+t.w.amb+' · '+(CATS[t.w.disc]||t.w.disc)};
 if(t.h){const h=t.h;return{kind:'h',titulo:hubName(h)+' — '+HT[h.type].n,qa:h.type==='QA',ptnOn:!!(h.ptn&&h.ptn!=='no')}}
 const it=t.it,own=isCab(it)&&(it.own||it.ownHub),dono=ownerOf(it);
 return{kind:'it',titulo:it.p.marca+' '+it.p.modelo+(it.pts?' (cabo'+(dono?' de '+ownTxt(dono):' sem item associado')+')':''),cabo:!!it.pts,
  mover:!!it.pt,rede:!!(it.pt&&isNetDev(it.p)),redeOn:!!(it.ptn&&it.ptn!=='no'),cat6:!!(it.pt&&isPT(it.p)),cat6On:it.ptc==='ok',
  emHub:!!it.hub,ambSegueDono:!!own,amb:it.amb||'',ambientes:ambNames(),categorias:CATS,cat:catI(it)}}
/* Aparelho solto sobre uma central: ok = o tipo de central costuma receber esse aparelho */
function hubOk(it,h){return{ok:!HOK[h.type]||HOK[h.type](it.p),nome:hubName(h),tipo:HT[h.type].n}}
/* Aloca o item numa central (QA, CAV ou CTI); itens iguais ja na central somam a quantidade */
function toHubCore(it,h){
 delete it.pt;delete it.sym;delete it.pav;it.hub=h.id;it.amb=hubName(h)+' · '+h.pav;
 const ex=S.items.find(i=>i!==it&&i.hub===h.id&&i.p.i===it.p.i&&(i.sys||null)===(it.sys||null)&&catI(i)===catI(it)&&i.inst===it.inst&&i.prog===it.prog);
 if(ex){S.items.forEach(c=>{if(!isCab(c))return;if(it.uid&&c.orig===it.uid)c.orig=uidOf(ex);if(it.uid&&c.own===it.uid)c.own=uidOf(ex)});ex.qty+=it.qty;S.items=S.items.filter(x=>x!==it)}}
/* Posiciona um produto (nao cabo) no ponto clicado; pura, sem tela. o={act,amb,sym,hubPav} */
function placeCore(p,o){const a=o.act,r=placePavCore(p,o.hubPav);if(r.err)return{err:r.err};
 const it={p:a,pt:p,qty:1,amb:o.amb,sym:o.sym||a.sym,pav:r.pav,sys:curSysOf(a)};S.items.push(it);
 if(isPT(a)){it.disc='ti';const sy=ptSys(a);if(sy)it.sys=sy}
 if(o.inst===false)it.inst=false;if(o.prog===false)it.prog=false;
 return{item:it,pav:r.pav,novo:r.novo}}
/* Lanca um produto da lista direto numa central (QA/CAV/CTI), sem desenhar na planta; pura, sem tela. ok=false so avisa: o chamador confirma antes. */
function produtoNaCentralCore(pi,hid,o){o=o||{};const p=S.lib.find(x=>x.i===+pi),h=S.hubs.find(x=>x.id===+hid);
 if(!p)return{err:'Produto não encontrado.'};if(!h)return{err:'Central não encontrada.'};if(isCab(p)||p.pts)return{err:'Cabos não são alocados em central.'};
 const q=Math.max(1,Math.floor(+o.qtd||1)),conf=hubOk({p},h);
 const it={p,qty:q,amb:'',sys:curSysOf(p)};if(o.inst===false)it.inst=false;if(o.prog===false)it.prog=false;
 S.items.push(it);toHubCore(it,h);const res=S.items.includes(it)?it:S.items.find(i=>i.hub===h.id&&i.p.i===p.i);
 return{ok:true,item:res,central:hubName(h),tipo:conf.tipo,compativel:conf.ok,qtd:q}}
/* Aplica a calibracao: dois pontos em S.cal e a medida real em metros; pura, sem tela */
function calApply(d){if(S.cal.length<2||!(d>0))return false;const[a,b]=S.cal;S.plans[S.pi].pxm=Math.hypot(a[0]-b[0],a[1]-b[1])/d;S.mode='';S.cal=[];S.items.forEach(c=>{if(isCab(c)&&(c.pl||0)===S.pi)recCab(c)});return true}
const nuid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3),uidOf=it=>it.uid||(it.uid=nuid()),
 isCab=c=>!!c.pts&&Array.isArray(c.pts),
 ownerOf=c=>c.ownWp?(S.wps.find(w=>w.id===c.ownWp)||null):c.own?(S.items.find(i=>i.uid===c.own&&!isCab(i))||null):c.ownHub?(S.hubs.find(h=>h.id===c.ownHub)||null):null,
 origOf=c=>c.orig?(S.items.find(i=>i.uid===c.orig&&!isCab(i))||null):null,
 orph=c=>isCab(c)&&((!!(c.own||c.ownHub||c.ownWp)&&!ownerOf(c))||(!!c.orig&&!origOf(c))),
 ownAmb=o=>!o?'':o.wp?o.amb:o.type&&!o.p?hubName(o)+' · '+o.pav:(o.amb||o.pav||''),
 ownTxt=o=>!o?'':o.wp?'ponto de chegada de '+o.amb+' ('+(CATS[o.disc]||o.disc)+')':o.type&&!o.p?hubName(o):o.p.marca+' '+o.p.modelo+(o.amb?' ('+o.amb+')':'');
const wpFor=(amb,pav,disc)=>!amb||!disc?null:(S.wps||[]).find(w=>w.amb===amb&&w.disc===disc&&String(w.pav||'Térreo').toLowerCase()===String(pav||'Térreo').toLowerCase())||null,
 wpLen=(a,b,wp,man)=>{const d=(p,q)=>man?Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]):Math.hypot(p[0]-q[0],p[1]-q[1]);return wp?d(a,wp.pt)+d(wp.pt,b):d(a,b)},
 viaTx=r=>r&&r.via?' (inclui a passagem pelo ponto de chegada de '+esc(r.via.amb)+' · '+(CATS[r.via.disc]||r.via.disc)+')':'';
/* Lista fechada de ambientes do projeto (itens do croqui, ambientes criados e comodos do projeto executivo); pura */
function ambienteListaCore(){const m=new Map();const add=n=>{n=String(n||'').trim().replace(/\s+/g,' ');if(!n)return;const k=nz2(n);if(!m.has(k))m.set(k,n)};
 S.items.filter(i=>!isCab(i)&&!i.hub&&i.amb).forEach(i=>add(i.amb));(S.ambs||[]).forEach(add);((S.proj&&S.proj.rooms)||[]).forEach(r=>add(r.n));
 return[...m.values()].sort((a,b)=>a.localeCompare(b,'pt'))}
/* Resolve um nome digitado para o ambiente que ja existe (sem diferenca de acento, caixa ou espacos); novo = nao existe */
function ambienteResolverCore(txt0){const n=String(txt0||'').trim().replace(/\s+/g,' ');if(!n)return{err:'Informe o ambiente.'};
 const k=nz2(n),ex=ambienteListaCore().find(a=>nz2(a)===k);if(ex)return{nome:ex,novo:false};
 const par=ambienteListaCore().filter(a=>{const x=nz2(a);return x.includes(k)||k.includes(x)});return{nome:n,novo:true,parecidos:par}}
/* Cria um ambiente da lista (ou devolve o que ja existe com o mesmo nome) */
function ambienteAdicionarCore(txt0){const r=ambienteResolverCore(txt0);if(r.err||!r.novo)return r.err?r:{ok:true,nome:r.nome,novo:false};
 S.ambs=S.ambs||[];S.ambs.push(r.nome);return{ok:true,nome:r.nome,novo:true,parecidos:r.parecidos}}
const ambNames=()=>[...new Set(S.items.filter(i=>!isCab(i)&&!i.hub&&i.amb).map(i=>i.amb).concat(S.ambs||[],(S.proj&&S.proj.rooms||[]).map(r=>r.n),$('#amb').value.trim()?[$('#amb').value.trim()]:[]))].sort((a,b)=>a.localeCompare(b,'pt'));
function findOwner(pt){let best=null,bd=32;
 S.items.forEach(i=>{if(isCab(i)||!i.pt)return;const d=Math.hypot(i.pt[0]-pt[0],i.pt[1]-pt[1]);if(d<bd){bd=d;best=i}});
 S.hubs.forEach(h=>{const d=Math.hypot(h.pt[0]-pt[0],h.pt[1]-pt[1]);if(d<bd){bd=d;best=h}});S.wps.forEach(h=>{const d=Math.hypot(h.pt[0]-pt[0],h.pt[1]-pt[1]);if(d<bd){bd=d;best=h}});return best}
const cat06P=p=>!!p&&isM(p)&&/cat ?0?6a?\b/i.test((p.modelo||'')+' '+(p.desc||''));
const ptSysIt=it=>{const ti=v=>v!=null&&S.sys.some(y=>y.id===v&&y.disc==='ti'),wfSys=v=>S.sys.some(y=>y.id===v&&/wi-?fi/i.test(y.name||'')),ant=it.p&&(isWF(it.p)||isWT(it.p));if(ti(it.sys)&&(ant||!wfSys(it.sys)))return it.sys;/* aparelho que nao e antena nunca cai na rede Wi-Fi por heranca */if(it.ptsy!==undefined&&it.ptsy!==null&&!ant&&wfSys(it.ptsy))return ptSys(it.p);if(it.ptsy===null||ti(it.ptsy))return it.ptsy;return ptSys(it.p)},
 linkAmb=(o,lab)=>!o?lab:o.wp?(o.amb||lab):o.type&&!o.p?hubName(o)+' · '+o.pav:(o.amb||(lab+(o.pav?' · '+o.pav:'')));
function cat06Fix(c){if(!c||!c.p||!cat06P(c.p))return false;let m=false;const d=catI(c);if(d!=='ti'&&d!=='av'){c.disc='ti';m=true}const dd=catI(c),x=c.sys?S.sys.find(y=>y.id===c.sys):null;if(c.sys&&(!x||x.disc!==dd)){c.sys=m?ptSys(c.p):null;m=true}return m}
function cat06AjustarCore(){let lib=0,itens=0;S.lib.forEach(p=>{if(cat06P(p)&&p.cat!=='ti'&&p.cat!=='av'){p.cat='ti';lib++}});S.items.forEach(c=>{if(cat06Fix(c))itens++});return{ok:true,lib,itens}}
function syncOwned(){S.items=S.items.filter(c=>!orph(c));
 S.items.forEach(c=>{if(!isCab(c)||!(c.own||c.ownHub||c.ownWp))return;const o=ownerOf(c);if(c.ownWp){c.amb=o.amb;c.disc=o.disc}else if(c.own){c.amb=o.amb||'';c.disc=catI(o);c.sys=o.sys||null}else c.amb=hubName(o)+' · '+o.pav});
 /* centro de custo e sistema do cabo = os do produto de ORIGEM */
 S.items.forEach(c=>{if(!isCab(c)||!c.orig)return;const o=origOf(c);if(o){c.disc=catI(o);c.sys=o.sys||null}});
 S.items.forEach(c=>{if(!isCab(c))return;if(c.dx&&cabOk(c.p,c.dx)){c.disc=c.dx;const x=c.sys?S.sys.find(y=>y.id===c.sys):null;if(!x||x.disc!==c.dx)c.sys=curSysOfDisc(c.dx)}cat06Fix(c)})}
function recCab(c){const px=c.pts.reduce((a,q,i)=>i?a+Math.hypot(q[0]-c.pts[i-1][0],q[1]-c.pts[i-1][1]):0,0);const sc=(S.plans[c.pl||0]||S.plans[0]).pxm;if(!sc)return;c.len=px/sc;c.qty=Math.ceil((c.len+c.vert)*(1+(+$('#pd').value||0)/100)+(+$('#sb').value||0))}
/* Pontos de chegada obrigatorios por classe de origem do cabo: av -> PT AV (previsao futura), ti -> PTCAB, au -> PTAUTOM */
const PTRE={av:/^pt\s*(rede\s*)?av\s*\d*$/i,ti:/^ptcab\s*\d*$/i,au:/^ptautom\s*\d*$/i},isPtAv=p=>PTRE.av.test((p.modelo||'').trim()),
 ptCls=p=>{if(!p||isM(p))return null;const m=(p.modelo||'').trim();return PTRE.av.test(m)?'av':PTRE.ti.test(m)?'ti':PTRE.au.test(m)?'au':null},
 PTNOME={av:'PT AV (ponto de previsão de áudio e vídeo)',ti:'ponto de rede (PTCAB)',au:'ponto de automação (PTAUTOM)'};
function ptProd(cls){const L=S.lib.filter(p=>ptCls(p)===cls);if(!L.length)return null;const n=S.items.filter(i=>!isCab(i)&&ptCls(i.p)===cls).reduce((a,i)=>a+(i.qty||1),0);
 return L.find(p=>n+1<=10?!/10$/.test((p.modelo||'').trim())&&/\d$/.test((p.modelo||'').trim()):/10$/.test((p.modelo||'').trim()))||L[0]}
const ptAvProd=()=>ptProd('av');
/* Classe do cabo pela origem: central CAV/CTI/QA, NTL, equipamento de rede (switch/roteador), produto de AV. null = sem regra */
/* Classe do cabo pelo PRODUTO de origem (nunca pela central): NTL/controladora -> au; receiver/multiroom/TV -> av; switch/roteador -> ti; senao pela categoria */
function origCls(it){if(!it||!it.p)return null;const p=it.p;if(ptCls(p))return null;if(isNTL(p)||isCtrl(p))return'au';if(isAVN(p))return'av';if(isNet(p))return'ti';const c=catI(it);return c==='av'||c==='ti'||c==='au'?c:null}
function ptCore2(cls,p,o){o=o||{};const a=ptProd(cls);if(!a)return{err:'Produto de '+PTNOME[cls]+' não encontrado na planilha. Cadastre-o na biblioteca.'};
 const r=placePavCore(p,o.hubPav);if(r.err)return{err:r.err};
 const it={p:a,pt:p,qty:1,amb:o.amb||'',sym:a.sym,pav:r.pav,sys:curSysOf(a),disc:cls};if(cls==='av')it.prev=(o.prev||'').trim();S.items.push(it);return{item:it,pav:r.pav,novo:r.novo}}
const ptAvCore=(p,o)=>ptCore2('av',p,o);
/* Fecha o cabo que esta sendo tracado (S.tmp) e o lanca em S.items; pura, sem tela. o={act,amb} */
/* Produtos de uma central que podem ser ORIGEM de cabo: fontes (receiver, amplificador, multizona, PMR, matriz, decoder, player...) primeiro; passivos (cabo, balun, suporte, caixa) so se nao houver mais nada */
const FONTE_RE=/receiver|amplificador|\bpmr-?\d+|multi-?zona|multizona|multi-?r?room|mutiroom|processador|pr[eé]-?amp|matri[zx]|decoder|\bplayer\b|apple ?tv|streamer|switch|roteador|router|\bntl\b|controladora|\bnvr\b|servidor|gateway/,PASSIVO_RE=/cabo|balun|extender|extensor|suporte|caixa ac[uú]stica|alto-?falante|subwoofer|conector|r[eé]gua|kit de|bracket|moldura/;
const AUDIO_RE=/receiver|amplificador|\\bpmr-?\\d+|multi-?zona|multizona|multi-?r?room|mutiroom|processador|pr[eé]-?amp|\\bavr\\b/;
function origemListaCore(res,cabo){const som=!!cabo&&tipoProdutoCore(cabo)==='cabo-som',RE=som?AUDIO_RE:FONTE_RE;const l=res.map(it=>({it,fonte:RE.test(txt(it.p))&&!/^cabo/.test(txt(it.p).trim())})),pas=x=>PASSIVO_RE.test(txt(x.it.p))&&!x.fonte;
 let ok=l.filter(x=>!pas(x));if(som&&ok.some(x=>x.fonte))ok=ok.filter(x=>x.fonte);const base=ok.length?ok:l;return base.sort((a,b)=>(b.fonte?1:0)-(a.fonte?1:0))}
function finCore(o){
 if(S.tmp.length<2){S.tmp=[];return{vazio:true}}
 let px=0;for(let i=1;i<S.tmp.length;i++)px+=Math.hypot(S.tmp[i][0]-S.tmp[i-1][0],S.tmp[i][1]-S.tmp[i-1][1]);
 const pe=+$('#pe').value||0,h1=+$('#h1').value||0,h2=+$('#h2').value||0,teto=$('#via').value==='teto';
 if(!S.plans[S.pi].pxm)return{err:'Calibre a escala desta planta antes de lançar cabos.'};
 if(teto&&!pe)return{err:'Informe o pé direito na seção 2 para calcular as subidas e descidas.'};
 let aEnd=anchorAt(S.tmp[S.tmp.length-1]);const aIni=anchorAt(S.tmp[0]);
 if(!aIni)return{err:'O cabo deve sair de um produto (ou de uma central, escolhendo o produto de origem).'};
 if(aIni.k==='wp'||aIni.k==='shaft'||(aIni.k==='prod'&&ptCls(aIni.o.p)))return{err:'O cabo deve sair de um produto (equipamento), não de um ponto de chegada, prumada ou ponto de cabeamento. Comece no produto de origem; pontos de chegada e prumadas servem de passagem ou destino.'};
 let oItem=null;
 if(aIni.k==='prod')oItem=aIni.o;
 else if(aIni.k==='hub'){const res=S.items.filter(i=>!isCab(i)&&i.hub===aIni.o.id);
  if(!res.length)return{err:'A central '+hubName(aIni.o)+' ainda não tem produto de origem. Insira o produto (switch, NTL, receiver...) nela antes de lançar o cabo.'};
  oItem=o.origUid?res.find(i=>i.uid===o.origUid)||null:(res.length===1?res[0]:null);
  if(!oItem)return{err:'Escolha o produto de origem do cabo dentro de '+hubName(aIni.o)+'.',escolherOrigem:true,hub:aIni.o.id,produtos:origemListaCore(res,o.act).map(x=>({uid:uidOf(x.it),label:x.it.p.marca+' '+x.it.p.modelo+(x.it.qty>1?' ×'+x.it.qty:''),cls:origCls(x.it),fonte:x.fonte})),sugerido:(()=>{const f=origemListaCore(res,o.act).filter(x=>x.fonte);return f.length===1?uidOf(f[0].it):null})()}}
 const cls=origCls(oItem),fim=S.tmp[S.tmp.length-1];let epItem=null;
 if(cls){const kc=aEnd&&aEnd.k==='prod'?ptCls(aEnd.o.p):null;
  if(kc&&kc!==cls)return{err:'Este cabo sai de '+oItem.p.modelo+' e deve terminar em '+PTNOME[cls]+', não em '+PTNOME[kc]+'.'};
  if(kc===cls)epItem=aEnd.o;
  else if(!aEnd){const pr=ptProd(cls);
   if(!o.ponto)return{err:'Este cabo deve terminar em '+PTNOME[cls]+'. O sistema sugere criar o ponto neste local.',sugerirPonto:true,cls,pt:fim,prod:pr?pr.modelo:null,prodOk:!!pr,sobre:null,sugerirPtAv:cls==='av'};
   const r=ptCore2(cls,fim,{amb:o.amb,prev:o.ponto.prev,hubPav:o.ponto.hubPav});if(r.err)return{err:r.err};epItem=r.item;aEnd={k:'prod',o:epItem,pt:epItem.pt}}}
 else if(!aEnd){/* origem sem classe: ponta solta sugere PT AV */
  if(!o.ptav&&!o.ponto)return{err:'O cabo termina em um ponto sem produto. Para lançar, o sistema sugere um PT AV (ponto de previsão futura de áudio e vídeo) neste ponto.',sugerirPtAv:true,sugerirPonto:true,cls:'av',pt:fim,prod:ptAvProd()?ptAvProd().modelo:null,prodOk:!!ptAvProd()};
  const pv=o.ponto||o.ptav,r=ptCore2('av',fim,{amb:o.amb,prev:pv.prev,hubPav:pv.hubPav});if(r.err)return{err:r.err};epItem=r.item;aEnd={k:'prod',o:epItem,pt:epItem.pt}}
 S.tmp[0]=aIni.pt;S.tmp[S.tmp.length-1]=aEnd.pt;
 px=0;for(let i=1;i<S.tmp.length;i++)px+=Math.hypot(S.tmp[i][0]-S.tmp[i-1][0],S.tmp[i][1]-S.tmp[i-1][1]);
 const len=px/S.plans[S.pi].pxm,vert=teto?Math.max(pe-h1,0)+Math.max(pe-h2,0):Math.abs(h1-h2),
  qty=Math.ceil((len+vert)*(1+(+$('#pd').value||0)/100)+(+$('#sb').value||0));
 const dx=o.disc&&cabOk(o.act,o.disc)?o.disc:null,cab={p:o.act,pts:S.tmp,pl:S.pi,len,vert,qty,amb:o.amb,sys:dx?curSysOfDisc(dx):curSysOf(o.act)};if(dx){cab.disc=dx;cab.dx=dx}if(oItem)cab.orig=uidOf(oItem);const _cab=cab,ow=findOwner(S.tmp[S.tmp.length-1])||findOwner(S.tmp[0]);
 if(ow){if(ow.wp){cab.ownWp=ow.id;cab.disc=ow.disc}else if(ow.type&&!ow.p)cab.ownHub=ow.id;else{cab.own=uidOf(ow);cab.disc=catI(ow);cab.sys=ow.sys||null}cab.amb=ownAmb(ow);if(epItem&&epItem.prev)cab.prev=epItem.prev;else if(ow.prev)cab.prev=ow.prev}
 S.items.push(cab);S.tmp=[];syncOwned();
 return{cab,len,vert,qty,ow,donoTxt:ow?ownTxt(ow):'',sisTxt:cab.sys?sysName(cab.sys):''}}
/* Acrescenta um ponto ao cabo em tracado; exige escala calibrada */
/* Ancora valida para extremo de cabo: produto, central, ponto de chegada ou prumada, na planta atual, a ate 32 px */
function anchorAt(pt){let best=null,bd=32;const t=(o,q,k,bias)=>{if(!q)return;const d=Math.hypot(q[0]-pt[0],q[1]-pt[1])-(bias||0);if(d<bd){bd=d;best={k,o,pt:q}}};
 S.items.forEach(i=>{if(!isCab(i)&&i.pt&&plIt(i)===S.pi)t(i,i.pt,'prod')});
 S.hubs.forEach(h=>{if(plOf(h.pav)===S.pi)t(h,h.pt,'hub',14)});
 S.wps.forEach(w=>{if(plOf(w.pav)===S.pi)t(w,w.pt,'wp')});
 Object.keys(S.pavs||{}).forEach(n=>{const v=S.pavs[n];if(v&&v.shaft&&plOf(n)===S.pi)t(v,v.shaft,'shaft')});return best}
function cabPtCore(p){if(!S.plans[S.pi].pxm)return{err:'Calibre a escala antes de medir cabos.'};
 if(!S.tmp.length){const a=anchorAt(p);if(!a||!(a.k==='hub'||(a.k==='prod'&&!ptCls(a.o.p))))return{err:'O cabo deve sair de um produto (equipamento) ou de uma central. Clique sobre o produto de origem; pontos de chegada, prumadas e pontos de cabeamento não servem de origem.'};p=a.pt}
 S.tmp.push(p);return{}}
function render(c){
 const W=S.img?S.img.width:cv.width,H=S.img?S.img.height:cv.height;if(c!==cv&&(c.width!==W||c.height!==H)){c.width=W;c.height=H}
 cx=c.getContext('2d');const k=c._k||Math.min(Math.max(cv.width/(c.clientWidth||cv.width),.4),25);cx.clearRect(0,0,W,H);
 if(S.img)cx.drawImage(S.img,0,0);else{cx.fillStyle='#e7ecf2';cx.fillRect(0,0,W,H);cx.fillStyle='#5d6b7a';cx.font=(18*k)+'px system-ui';cx.fillText('Carregue uma planta baixa para começar',30*k,50*k)}
 const L=(pts,c,d)=>{cx.beginPath();pts.forEach((q,i)=>i?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1]));cx.strokeStyle=c;cx.lineWidth=3*k;cx.setLineDash(d?[8*k,6*k]:[]);cx.stroke();cx.setLineDash([])};
 const LM=legModel(!!c._nocab);
 S.items.filter(vis).forEach(it=>{const c=CC[catI(it)]||CC[''];if(it.pts){if(cx.canvas._nocab)return;L(it.pts,c);const m=it.pts[Math.floor(it.pts.length/2)];lab(m,(it._n?it._n+': ':'')+it.len.toFixed(1)+' + '+it.vert.toFixed(1)+' m',k,c)}
  else if(it.pt){sym(cx,it.sym||it.p.sym,it.pt[0],it.pt[1],k,c,.66);if(it._n)lab([it.pt[0]+9*k,it.pt[1]-7*k],String(it._n),k*.75,c)}});
 if(S.tmp.length&&!cx.canvas._pr)L(S.tmp,CC[S.act&&S.act.cat]||CC[''],1);
 if(!cx.canvas._nocab)computeLinks().L.filter(l=>!S.cat||l.cats.includes(S.cat)).forEach(l=>{{const pa=l.a.pav||'Térreo',pb=l.b.pav||'Térreo',cc=CC[l.sub==='ext'?'av':l.kind==='qq'||l.kind==='ir'||l.kind==='kk'?'au':'ti'];if(pk(pa)!==pk(pb)){[[l.a,pa,pb],[l.b,pb,pa]].forEach(([e,pv,ov])=>{if(plOf(pv)!==S.pi)return;const r=pavRec(pv),sh=r&&r.shaft;if(!sh)return;L([e.pt,sh],cc,1);lab([(e.pt[0]+sh[0])/2,(e.pt[1]+sh[1])/2],'↕ '+ov+' · '+l.n+'× '+l.tot.toFixed(1)+' m',k,cc)});return}if(plOf(pa)!==S.pi)return}const c=CC[l.sub==='ext'?'av':l.kind==='qq'||l.kind==='ir'||l.kind==='kk'?'au':'ti'],pts=l.man?[l.a.pt,[l.b.pt[0],l.a.pt[1]],l.b.pt]:[l.a.pt,l.b.pt],m=l.man?pts[1]:[(l.a.pt[0]+l.b.pt[0])/2,(l.a.pt[1]+l.b.pt[1])/2];L(pts,c,1);lab(m,l.kind==='pt'||l.kind==='ir'?l.per+' m':l.n+'× '+l.tot.toFixed(1)+' m',k,c)});
 S.hubs.filter(visH).forEach(h=>hubDraw(cx,h,k));drawLeg(cx,c,k,LM);
 Object.keys(S.pavs).forEach(n=>{const r=S.pavs[n];if(r.pl!==S.pi)return;cx.save();if(r.reg){const[x0,y0,x1,y1]=r.reg;cx.setLineDash([12*k,7*k]);cx.lineWidth=2.5*k;cx.strokeStyle='#0a8f5a';cx.strokeRect(x0,y0,x1-x0,y1-y0);cx.setLineDash([]);cx.fillStyle='#0a8f5a';cx.font='bold '+(13*k)+'px system-ui';cx.fillText(n,x0+6*k,y0+16*k)}if(r.shaft&&!cx.canvas._nocab){const q=r.shaft;cx.fillStyle='#fff';cx.strokeStyle='#0a8f5a';cx.lineWidth=2.5*k;cx.beginPath();cx.arc(q[0],q[1],9*k,0,7);cx.fill();cx.stroke();cx.fillStyle='#0a8f5a';cx.font='bold '+(9*k)+'px system-ui';cx.textAlign='center';cx.fillText('PR',q[0],q[1]+3*k);cx.textAlign='start';cx.fillText('Prumada '+n,q[0]+12*k,q[1]-8*k)}cx.restore()});
 if(S.regA&&!cx.canvas._pr){cx.beginPath();cx.arc(S.regA[0],S.regA[1],6*k,0,7);cx.fillStyle='#0a8f5a';cx.fill()}
 if(!cx.canvas._nocab)S.wps.filter(w=>plOf(w.pav)===S.pi).forEach(w=>{const c0=CC[w.disc]||CC[''];cx.save();cx.translate(w.pt[0],w.pt[1]);cx.rotate(Math.PI/4);cx.fillStyle='#fff';cx.strokeStyle=c0;cx.lineWidth=2.5*k;cx.fillRect(-8*k,-8*k,16*k,16*k);cx.strokeRect(-8*k,-8*k,16*k,16*k);cx.restore();cx.fillStyle=c0;cx.font='bold '+(9*k)+'px system-ui';cx.textAlign='center';cx.fillText('PC',w.pt[0],w.pt[1]+3*k);cx.textAlign='start';lab([w.pt[0]+12*k,w.pt[1]-8*k],'Chegada '+w.amb,k,c0)});
 if(S.drag&&!cx.canvas._pr){const d=S.drag,it=d.it;if(d.h){cx.strokeStyle='#16a34a';cx.lineWidth=3*k;cx.strokeRect(d.h.pt[0]-20*k,d.h.pt[1]-16*k,40*k,32*k)}cx.save();cx.globalAlpha=.75;sym(cx,it.sym||it.p.sym,d.p[0],d.p[1],k,CC[catI(it)]||CC[''],.66);cx.restore()}
 if(S.cal.length&&!cx.canvas._pr){S.cal.forEach(q=>{cx.beginPath();cx.arc(q[0],q[1],6*k,0,7);cx.fillStyle='#0a8f5a';cx.fill()});if(S.cal.length>1)L(S.cal,'#0a8f5a',1)}
}
/* Edição de itens no croqui: botão direito (Windows) ou clique com dois dedos (Mac) */
/* O que existe sob o ponto (x,y) da imagem; k = pixels da imagem por pixel da tela; L = retangulo da legenda; pura, sem tela */
function hitCore(x,y,k,L){const dd=(q,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/l)):0;return Math.hypot(q[0]-a[0]-t*dx,q[1]-a[1]-t*dy)};
 if(S.leg.on&&L&&x>=L.x&&x<=L.x+L.w&&y>=L.y&&y<=L.y+L.h)return null
 for(let i=S.wps.length-1;i>=0;i--){const w=S.wps[i];if(plOf(w.pav)!==S.pi)continue;if(Math.hypot(x-w.pt[0],y-w.pt[1])<=12*k)return{w}}
 for(let i=S.hubs.length-1;i>=0;i--){const h=S.hubs[i];if(visH(h)&&Math.abs(x-h.pt[0])<=15*k&&Math.abs(y-h.pt[1])<=12*k)return{h}}
 for(let i=S.items.length-1;i>=0;i--){const it=S.items[i];if(!vis(it))continue;
  if(it.pt&&Math.hypot(x-it.pt[0],y-it.pt[1])<=11*k)return{it};
  if(it.pts)for(let j=1;j<it.pts.length;j++)if(dd([x,y],it.pts[j-1],it.pts[j])<=9*k)return{it}}
 return null}
function legModel(nc){
 const E=[],idx=new Map();
 S.items.filter(i=>(i.pt||(i.pts&&!nc))&&vis(i)).sort((a,b)=>(O[catI(a)]??3)-(O[catI(b)]??3)||(a.p.marca+a.p.modelo).localeCompare(b.p.marca+b.p.modelo)).forEach(i=>{
  const key=(i.pts?'c':'s')+'|'+i.p.i+'|'+catI(i)+'|'+(i.sym||'');let e=idx.get(key);
  if(!e){e={n:E.length+1,kind:i.pts?'cab':'it',sym:i.sym||i.p.sym,c:CC[catI(i)]||CC[''],p:i.p,q:0,m:0};E.push(e);idx.set(key,e)}
  e.q+=i.pts?1:i.qty;if(i.pts)e.m+=i.len+i.vert;i._n=e.n});
 return{E,H:S.hubs.filter(visH)}}
function legRows(LM){
 const R=[],cut=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
 LM.E.forEach(e=>R.push({k:e.kind,sym:e.sym,c:e.c,t:e.n+'  '+e.p.marca+' '+e.p.modelo+(e.p.desc&&e.p.desc!==e.p.modelo?' — '+cut(e.p.desc,34):'')+(e.kind==='cab'?'  ('+e.m.toFixed(1)+' m)':'  ×'+e.q)}));
 LM.H.forEach(h=>R.push({k:'hub',c:CC[HT[h.type].c],t:hubName(h)+' · '+h.pav+' — '+HT[h.type].n+' ('+S.items.filter(i=>i.hub===h.id).reduce((a,i)=>a+i.qty,0)+')',h}));
 /* circuitos de iluminacao por sistema (so no croqui de automacao ou no completo) */
 if(!S.cat||S.cat==='au')circuitosLuzCore(S.items,S.sys).forEach(r=>R.push({k:'hub',c:CC.au,t:'Iluminação · '+r.nome+': '+circuitosTextoCore(r)}));
 return R}
/* desenha a legenda em N colunas; fonte f independente do tamanho geral sc */
function paintLeg(g,R,x,y,k,sc,f,cols){
 const fs=12*k*sc*f,rh=Math.max(22*k*sc,fs*1.75),pd=8*k*sc,gap=26*k*sc,n=Math.max(1,Math.min(3,cols|0||1)),per=Math.ceil(R.length/n);
 g.save();g.font=fs+'px system-ui';g.textAlign='left';g.textBaseline='middle';
 const cw=[];for(let c=0;c<n;c++){let m=0;R.slice(c*per,(c+1)*per).forEach(r=>{m=Math.max(m,g.measureText(r.t).width)});cw.push(m+28*k*sc)}
 const used=cw.filter((_,c)=>c*per<R.length).length||1,w=pd*2+cw.slice(0,used).reduce((a,b)=>a+b,0)+gap*(used-1)*.3,h=rh*(per+1)+pd;
 g.fillStyle='rgba(255,255,255,.94)';g.strokeStyle='#8a97a6';g.lineWidth=1.5*k;g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);
 g.fillStyle='#1a2430';g.font='bold '+fs+'px system-ui';g.fillText('Legenda',x+pd,y+rh/2+pd/2);g.font=fs+'px system-ui';
 let cx0=x+pd;
 for(let c=0;c<used;c++){
  R.slice(c*per,(c+1)*per).forEach((r,i)=>{const cy=y+rh*(i+1)+rh/2+pd/2,ix=cx0+10*k*sc;
   if(r.k==='it')sym(g,r.sym,ix,cy,k*sc,r.c,.6);
   else if(r.k==='cab'){g.beginPath();g.moveTo(ix-10*k*sc,cy);g.lineTo(ix+10*k*sc,cy);g.strokeStyle=r.c;g.lineWidth=3*k*sc;g.stroke()}
   else{g.fillStyle=r.c;g.fillRect(ix-10*k*sc,cy-6*k*sc,20*k*sc,12*k*sc)}
   g.fillStyle='#1a2430';g.fillText(r.t,cx0+26*k*sc,cy)});
  cx0+=cw[c]+gap*.3}
 const hs=14*k*sc;g.fillStyle='#8a97a6';g.beginPath();g.moveTo(x+w,y+h-hs);g.lineTo(x+w,y+h);g.lineTo(x+w-hs,y+h);g.closePath();g.fill();
 g.restore();return{x,y,w,h,hs}}
function drawLeg(g,c,k,LM){
 c._lr=null;if(!S.leg.on||S.leg.out)return;const R=legRows(LM);if(!R.length)return;
 const L=S.leg;if(L.x==null){L.x=.02*cv.width;L.y=.02*cv.height}
 const r=paintLeg(g,R,L.x,L.y,k,L.s,L.f||1,L.cols||1);c._lr={x:r.x,y:r.y,w:r.w,h:r.h,hx:r.x+r.w-r.hs,hy:r.y+r.h-r.hs}}
function lab(p,t,k,c){cx.font='bold '+(13*k)+'px system-ui';const w=cx.measureText(t).width+8*k;cx.fillStyle=c;cx.fillRect(p[0],p[1]-14*k,w,18*k);cx.fillStyle='#fff';cx.fillText(t,p[0]+4*k,p[1])}
const FM={},fornNorm=v=>{const t=String(v==null?'':v).replace(/\s+/g,' ').trim();if(!t)return 'Sem fornecedor';const k=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return FM[k]||(FM[k]=t)},
 EST=['PROJETO','CABEAMENTO','I. GROSSA','I. FINA'],estNorm=v=>{const t=String(v==null?'':v).trim();if(!t)return 'Sem estágio';const k=t.replace(/[\s.]/g,'').toUpperCase();return k==='IFINA'?'I. FINA':k==='IGROSSA'?'I. GROSSA':k==='CABEAMENTO'?'CABEAMENTO':k==='PROJETO'?'PROJETO':t.toUpperCase()},
 estIdx=e=>{const i=EST.indexOf(e);return i<0?99:i};
const keepPg=d=>d==='au'||d==='ti',keepPgR=r=>keepPg(r.d)||!!(r.sys&&S.sys.some(y=>y.id===r.sys&&y.disc==='ti'));
const sysLbl=s=>s==='prog'?'Programação de itens de outras categorias':s==='inst'?'Instalação de aparelhos de AV e de controle IR':s?sysName(s):'Sem sistema';
/* Núcleo do orçamento (sem tela): agrupa itens em linhas e calcula totais/subtotais */
function budgetCore(AL){const g={};
 AL.forEach(it=>{const d=catI(it),sv=S.sys.some(x=>x.id===it.sys)?it.sys:null,am=it.amb||'',k=d+'|'+(sv||'')+'|'+it.p.i+'|'+am+(it.link?'|L'+(it.sub||''):''),
  x=g[k]=g[k]||{p:it.p,d,sys:sv,amb:am,sub:it.sub||'',q:0,qi:0,qg:0,n:0,a:new Set(),link:!!it.link,prj:!!it.prj};x.q+=it.qty;if(it.inst!==false)x.qi+=it.qty;if(it.prog!==false)x.qg+=it.qty;x.n++;if(it.amb)x.a.add(it.amb)});
 const sidx=x=>x.sys==='prog'?10000:x.sys==='inst'?9998:x.sys?S.sys.findIndex(y=>y.id===x.sys):9999;
 const base=Object.values(g),pgR=[];
 base.forEach(r=>{const p=r.p;r.va=r.q*p.prod;r.b=r.qi*p.inst;r.cm=r.q*p.cp;r.ci=r.qi*p.ci;
  if(keepPgR(r)){r.c=r.qg*p.prog;r.cg=r.qg*p.cg;r.pgm=0}
  else{r.c=0;r.cg=0;r.pgm=r.qg*p.prog;if(r.qg>0&&(p.prog>0||p.cg>0))pgR.push({p,d:'au',sys:progSysFor(r.d),amb:r.amb,pg:true,from:r.d,q:r.qg,qi:0,qg:r.qg,n:0,a:new Set(),va:0,b:0,cm:0,ci:0,c:r.qg*p.prog,cg:r.qg*p.cg})}});
 const igR=[];base.forEach(r=>{if(r.link||!isIRD(r.p)||!(r.b>0||r.ci>0))return;const tg=/\bsplit\b|ar condicionado/.test(txt(r.p))?'au':'av';if(r.d===tg)return;igR.push({p:r.p,d:tg,sys:'inst',amb:r.amb,pg:true,ig:true,from:r.d,q:r.qi,qi:r.qi,qg:0,n:0,a:new Set(),va:0,b:r.b,cm:0,ci:r.ci,c:0,cg:0});r.b=0;r.ci=0});
 const rows0=base.concat(pgR,igR).sort((a,b)=>(O[a.d]??3)-(O[b.d]??3)||sidx(a)-sidx(b)||(a.amb===''?1:0)-(b.amb===''?1:0)||a.amb.localeCompare(b.amb)||a.p.sis.localeCompare(b.p.sis)||a.p.modelo.localeCompare(b.p.modelo));
 const T={p:0,i:0,g:0,c:0},SD={},SS={},SA={};
 rows0.forEach(r=>{const a=r.va||0,b=r.b||0,c=r.c,ks=r.d+'|'+(r.sys||'');
  T.p+=a;T.i+=b;T.g+=c;T.c+=(r.cm||0)+(r.ci||0)+r.cg;
  for(const[o,k]of[[SD,r.d],[SS,ks],[SA,ks+'|'+r.amb]]){const x=o[k]=o[k]||{p:0,i:0,g:0};x.p+=a;x.i+=b;x.g+=c}});
 return{rows:rows0,T,SD,SS,SA}}
const HT={QA:{n:'Quadro de automação',c:'au'},CAV:{n:'Central de áudio e vídeo',c:'av'},CTI:{n:'Central de TI',c:'ti'}};
const visH=h=>(!S.cat||HT[h.type].c===S.cat)&&plOf(h.pav)===S.pi,hubName=h=>h.label||h.type+'-'+h.n,txt=p=>(p.modelo+' '+p.desc).toLowerCase();
const EXC=/keypad|touch|pulsador|wi-?fi|sensor|teclas|teclado|persiana|cortina|trilho|motor|controle remoto/;
const HOK={
 QA:p=>p.cat==='au'&&!EXC.test(txt(p)),
 CAV:p=>(p.cat==='av'||p.cat===''||p.cat==='el')&&/receiver|amplific|multi-?room|mutiroom|apple tv|decoder|stream|matri[zx]|player|blu-?ray|dvd|processador|pr[ée]-?amp|condicionador|\bdac\b|downmixer|extrator|\brack\b|no-?break|distribuidor|splitter|conversor/.test(txt(p)),
 CTI:p=>(p.cat==='ti'&&['switch','nvr','rack','gen'].includes(p.sym)&&!/c[âa]mera|camera/.test(txt(p)))||/switch|roteador|router|\bnvr\b|\bdvr\b|gravador|patch|firewall|servidor|pabx|\bdio\b|voice|no-?break/.test(txt(p))};
function hubDraw(g,h,k){
 const c=CC[HT[h.type].c],M=!(S.leg&&S.leg.estilo==='classico');
 g.save();g.translate(h.pt[0],h.pt[1]);const u=.75*k;g.scale(u,u);
 if(M){g.save();g.shadowColor='rgba(15,23,42,.3)';g.shadowBlur=4;g.shadowOffsetY=1.5;g.beginPath();if(g.roundRect)g.roundRect(-19,-13,38,26,9);else g.rect(-19,-13,38,26);g.fillStyle=c;g.fill();g.restore();
  g.beginPath();if(g.roundRect)g.roundRect(-19,-13,38,26,9);else g.rect(-19,-13,38,26);g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=1.6;g.stroke();
  g.beginPath();if(g.roundRect)g.roundRect(-16,-10.5,32,8,4);else g.rect(-16,-10.5,32,8);g.fillStyle='rgba(255,255,255,.16)';g.fill()}
 else{g.beginPath();if(g.roundRect)g.roundRect(-17,-12,34,24,4);else g.rect(-17,-12,34,24);g.fillStyle=c;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}
 g.fillStyle='#fff';g.font='bold 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(hubName(h),0,M?.5:0);g.restore()}
/* Posiciona uma central (QA, CAV ou CTI) na planta ativa (puro, sem tela). tipo: 'QA'|'CAV'|'CTI'; p: ponto {x,y} em pixels da imagem; pavTexto: pavimento digitado (a area desenhada manda).
   Limite de 3 QA por pavimento. Devolve {ok,hub,nome,novoPav} ou {err}. */
function centralPosicionarCore(tipo,p,pavTexto,o){o=o||{};
 if(!HT[tipo])return{err:'Tipo de central inválido: use QA, CAV ou CTI.'};
 const r=placePavCore(p,pavTexto,!!o.forcar);if(r.err)return r;const pav=r.pav;
 if(tipo==='QA'&&S.hubs.filter(h=>h.type==='QA'&&h.pav.toLowerCase()===pav.toLowerCase()).length>=3)return{err:'Limite de 3 quadros de automação (QA) no pavimento “'+pav+'”.'};
 const h={id:++S.hid,type:tipo,n:++S.hseq[tipo],pav,pt:p};S.hubs.push(h);return{ok:true,hub:h,nome:hubName(h),pav,novoPav:r.novo}}
const NET_INC=/amplificador|processador|pr[eé]-?amp|projetor|soundbar|\bplayer\b|decoder|matri[zx]|\bdac\b|servidor de m[ií]dia|receiver|\bpmr-?\d+|multi-?room|mutiroom|multi-?zona|multizona|apple tv|stream|dvd|blu-?ray|video ?game|videogame|playstation|xbox|c[âa]mera|camera|\btv\b|televis/,
 NET_EXC=/suporte|pedestal|backbox|flap|lift|bracket|(?<!tv a )(?<!tv à )(?<!tv por )(?<!tv com )cabo|conversor|controle|antena|caixa ac[uú]stica|subwoofer|alto-?falante|speaker|sistema de som|tela de|extensor|moldura|tela de|keypad|placa de parede|gravador|injetor|\bnvr\b|\bdvr\b|amplificador para tv/;
const ENERGIA=/\bpgr-?\d+|gerenciador de energia|condicionador de energia|power ?conditioner|filtro de linha|no-?break|nobreak|estabilizador|regulador de tens|protetor de surto|dps\b/,ENERGIA_REDE=/\bpgr-?\d+|gerenciador de energia|condicionador de energia|power ?conditioner/,
 isNet=p=>!isM(p)&&!isCam(p)&&(!/^serv/i.test(p.un||'')||/cliente/i.test(p.marca||''))&&(ENERGIA_REDE.test(txt(p))&&!/suporte|cabo|rack|kit|licen[cç]a/.test(txt(p))||NET_INC.test(txt(p))&&!NET_EXC.test(txt(p)));
/* O produto de A/V recebe a oferta de cabo de audio/video? Equipamento de energia nao */
function cabeamentoAvOfertarCore(p){return !!p&&p.cat==='av'&&!isM(p)&&!/^serv/i.test(p.un||'')&&!ENERGIA.test(txt(p))}
/* Central mais proxima pelo caminho real do cabo: mesmo pavimento em linha reta ortogonal; outro pavimento passa PELA PRUMADA do pavimento de origem e do de destino (mais subida/descida). Sem prumada definida, recai na distancia direta (mesma planta) */
function nearCTI(ct,pt,pav){const k=pk(pav),same=ct.filter(c=>pk(c.pav)===k);if(same.length){let best=null,bd=1e18;same.forEach(c=>{const d=plOf(c.pav)===plOf(pav)?Math.hypot(c.pt[0]-pt[0],c.pt[1]-pt[1]):0;if(d<bd){bd=d;best=c}});return best}
 let best=null,bd=1e18;ct.forEach(c=>{const d=custoCaminho(pt,pav,c);if(d<bd){bd=d;best=c}});return best}
/* custo (m) do caminho do cabo ate a central c: prumada de cada pavimento + subida/descida; sem prumada, penaliza e usa a distancia direta */
function custoCaminho(pt,pav,c){const fl=+$('#flH').value||3,dm=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),ra=pavRec(pav),ha=ra&&ra.shaft,sa=pxOf(pav)||1,rb=pavRec(c.pav),hb=rb&&rb.shaft,sb=pxOf(c.pav)||1,niv=Math.max(1,Math.abs(lvlOf(c.pav)-lvlOf(pav)));let h;
 if(ha&&hb)h=dm(pt,ha)/sa+dm(hb,c.pt)/sb;else if(plOf(c.pav)===plOf(pav))h=Math.hypot(c.pt[0]-pt[0],c.pt[1]-pt[1])/sa;else h=0;
 return(ha&&hb?0:1e6)+h+niv*fl}
function computeLinks0(){
 const out={L:[],warn:[]},qa=S.hubs.filter(h=>h.type==='QA').sort((x,y)=>lvlOf(x.pav)-lvlOf(y.pav)),ct=S.hubs.filter(h=>h.type==='CTI'),wset=new Set();
 const qs={disc:'au',sys:+$('#qaSys').value||null},hubH=+$('#hubH').value||0,devH=+$('#devH').value||0,T=h=>({pt:h.pt,pav:h.pav,label:hubName(h),h:hubH});
 const pairs=[];
 if($('#qaTop').value==='mesh'){for(let i=0;i<qa.length;i++)for(let j=i+1;j<qa.length;j++)pairs.push([qa[i],T(qa[j]),2,'qq',['au'],qs,qa[j]])}
 else for(let i=1;i<qa.length;i++)pairs.push([qa[i-1],T(qa[i]),2,'qq',['au'],qs,qa[i]]);
 qa.forEach(q=>{if(q.ptn&&q.ptn!=='no')return;const c=nearCTI(ct,q.pt,q.pav);if(c)pairs.push([c,T(q),1,'cq',['au','ti'],qs,q]);else out.warn.push('Sem central de TI (CTI) para alimentar '+hubName(q)+'.')});
 let noCTI=0;
 S.items.forEach(it=>{if(!isNet(it.p))return;if(isAVN(it.p)&&(it.pt||it.hub))return;let tg,pt,pav;
  if(it.hub){const h=S.hubs.find(x=>x.id===it.hub);if(!h||h.type==='CTI')return;pt=h.pt;pav=h.pav;tg={pt,pav,label:hubName(h)+' · '+it.p.modelo,h:hubH}}
  else if(it.pt){pt=it.pt;pav=it.pav||'Térreo';tg={pt,pav,label:it.p.modelo+' ('+pav+')',h:devH,wp:wpFor(it.amb,pav,'ti')}}
  else return;
  const c=nearCTI(ct,tg.wp?tg.wp.pt:pt,pav);if(!c){noCTI+=it.qty;return}
  pairs.push([c,tg,it.qty,'dev',['ti',it.p.cat],{disc:catI(it),sys:it.sys||null},it])});
 /* ponto de rede (PTCAB) lancado no croqui: cabo CAT06 ate a CTI mais proxima (pela prumada), exceto se ja tem cabo desenhado ou se pertence a um aparelho (o aparelho ja gera o cabo) */
 S.items.forEach(it=>{if(isCab(it)||it.hub||!it.pt||ptCls(it.p)!=='ti'||it.ptDe)return;const u=uidOf(it);if(S.items.some(c=>isCab(c)&&(c.own===u||c.orig===u)))return;
  const pav=it.pav||'Térreo',tg={pt:it.pt,pav,label:it.p.modelo+' ('+pav+')',h:devH,wp:wpFor(it.amb,pav,'ti')},c=nearCTI(ct,tg.wp?tg.wp.pt:it.pt,pav);if(!c){noCTI+=it.qty||1;return}
  pairs.push([c,tg,it.qty||1,'dev',['ti'],{disc:'ti',sys:it.sys||null},it])});
 if(noCTI)out.warn.push('Sem central de TI (CTI) para alimentar '+noCTI+' aparelho(s) de rede (receivers, TVs, Apple TV, streamers, multizonas, DVDs, videogames, câmeras).');
 {const pulL=S.items.filter(i=>i.pt&&!i.hub&&(isPul(i.p)||isSB(i.p)));
  /* pulsadores: cabo CAT05 DIRETO de cada um ate o QA com IPM-36 mais proximo (pela prumada) */
  if(pulL.length){const qIP=qa.filter(h=>S.items.some(i=>isIPM(i.p)&&(i.hub===h.id||i.ipFor===h.id))),pool=qIP.length?qIP:qa;
   pulL.forEach(i=>{if(!pool.length){out.warn.push('Sem quadro de automação (QA) para ligar o pulsador '+i.p.modelo+' à IPM-36.');return}const pv=i.pav||'Térreo',q=nearCTI(pool,i.pt,pv);
    pairs.push([{pt:q.pt,pav:q.pav,h:hubH},{pt:i.pt,pav:pv,label:i.p.modelo,h:devH},i.qty||1,'kk',['au'],{disc:'au',sys:i.sys||null},i])})}
  const kps=S.items.filter(i=>i.pt&&!i.hub&&((isKP(i.p)&&!isPul(i.p))||isSMT(i.p))),byP={};kps.forEach(i=>{const kk=(isSMT(i.p)?'s|':'k|')+pk(i.pav);(byP[kk]=byP[kk]||[]).push(i)});
  Object.values(byP).forEach(g=>{const R0=ptRules(),H=R0.inI,pav=g[0].pav,q0=qa.length?nearCTI(qa,g[0].pt,pav):null,d=(x,y)=>Math.abs(x[0]-y[0])+Math.abs(x[1]-y[1]);
   let cur=g[0];if(q0&&plOf(q0.pav)===plOf(pav)){let bd=1e18;g.forEach(i=>{const e=d(i.pt,q0.pt);if(e<bd){bd=e;cur=i}})}
   if(q0)pairs.push([{pt:q0.pt,pav:q0.pav,h:hubH},{pt:cur.pt,pav:cur.pav,label:cur.p.modelo,h:H},1,'kk',['au'],{disc:'au',sys:cur.sys||null},cur]);else out.warn.push('Sem quadro de automação (QA) para iniciar o varal de keypads em '+pav+'.');
   const left=g.filter(i=>i!==cur);while(left.length){let bi=0,bd=1e18;left.forEach((i,k)=>{const e=d(i.pt,cur.pt);if(e<bd){bd=e;bi=k}});const nx=left.splice(bi,1)[0];
    pairs.push([{pt:cur.pt,pav:cur.pav,h:H},{pt:nx.pt,pav:nx.pav,label:nx.p.modelo,h:H},1,'kk',['au'],{disc:'au',sys:nx.sys||null},nx]);cur=nx}})}
 if(!pairs.length)return out;
 if(!S.plans.some(p=>p.pxm)){out.warn.push('Calibre a escala para medir os cabos entre centrais.');return out}
 const cab=cab6Prod(),cab5=S.lib.find(p=>/cat ?0?5\b/i.test(p.modelo||'')&&!/^serv/i.test(p.un||''));
 if(!cab){out.warn.push('Carregue a planilha e escolha o cabo CAT06 das interligações.');return out}
 if((qa.length>1||pairs.some(x=>x[3]==='kk'))&&!cab5)out.warn.push('Cabo CAT05 não encontrado na planilha para interligar QAs e keypads.');
 const pe=+$('#pe').value||0,fl=+$('#flH').value||0,teto=$('#via').value==='teto',man=$('#lkMode').value==='man',pd=(+$('#pd').value||0)/100,sb=+$('#sb').value||0;
 pairs.forEach(([a,b,n,kind,cats,src,own])=>{
  const RW=ptRules(),mn=kind==='kk'?true:man,X=xLen(a.pt,a.pav,b.pt,b.pav,b.wp,mn);if(X.err){wset.add(X.err);return}X.miss.forEach(m=>wset.add(m));const len=X.len,
   vert=(teto?Math.max(pe-(a.h!==undefined?a.h:hubH),0)+Math.max(pe-b.h,0):Math.abs((a.h!==undefined?a.h:hubH)-b.h))+fl*lvlD(a.pav,b.pav)+(b.wp?2*Math.max(pe-RW.wpH,0):0),tot=len+vert+(b.wp?RW.wpS:0),per=Math.ceil(tot*(1+pd)+sb);
  const pc=(kind==='qq'||kind==='kk')&&cab5?cab5:cab,t6=cat06P(pc);out.L.push({a,b,n,kind,cats:t6&&cats.includes('au')?['ti']:cats,src:t6&&src.disc==='au'?{disc:'ti',sys:ptSys()}:src,own,via:b.wp,len,vert,tot,per,qty:per*n,p:pc,man:mn,sub:kind==='kk'?'kk':undefined})});
 wset.forEach(w=>out.warn.push(w));return out}
const PTL='Cabeamento dos pontos de rede',WFL='Cabeamento das antenas Wi-Fi de parede',WTL='Cabeamento das antenas Wi-Fi de teto',CML='Cabeamento das câmeras',CMP='Pontos de rede das câmeras',AVL='Cabeamento dos aparelhos de áudio e vídeo',AVP='Pontos de rede dos aparelhos de áudio e vídeo',
 isAVN=p=>isNet(p)&&(/\btv\b|televis|amplificador|processador|pr[eé]-?amp|projetor|soundbar|\bplayer\b|decoder|matri[zx]|\bdac\b|servidor de m[ií]dia|receiver|\bpmr-?\d+|multi-?zona|multizona|multi-?r?room|multirroom|mutiroom|stream|apple ?tv/.test(txt(p))||ENERGIA_REDE.test(txt(p))),
 isCam=p=>/c[aâ]mera/i.test(p.modelo||'')&&/cliente/i.test(p.marca||''),
 isWF=p=>/wi-?fi ?parede/i.test((p.modelo||'')+' '+(p.desc||'')),isWT=p=>/wi-?fi ?teto/i.test((p.modelo||'')+' '+(p.desc||'')),
 isPT=p=>isWF(p)||isWT(p)||isCam(p)||/ptcab|pt ?ti ?\d|ponto de cabeamento estruturado|smart4you ?pt/i.test((p.modelo||'')+' '+(p.desc||'')+' '+(p.marca||'')),
 ptSys=p=>{const l=sysOf('ti'),x=(p&&isCam(p)?l.find(y=>/c[aâ]mera/i.test(y.name)):p&&(isWF(p)||isWT(p))?l.find(y=>/wi-?fi/i.test(y.name)):l.find(y=>/rede cabeada/i.test(y.name)))||l[0];return x?x.id:null};
function ptRules(){const n=(id,d)=>{const v=parseFloat($(id).value);return isNaN(v)?d:v};return{pe:n('#ptPe',3),out:n('#ptOut',.3),in:n('#ptIn',1.1),inT:n('#ptInT',2.4),inC:n('#ptInC',2.4),inV:n('#ptInV',.3),outI:n('#ptOutI',1.5),inI:n('#ptInI',1.1),sobV:n('#ptSobV',3),inD:n('#ptInD',1),sob:n('#ptSob',3),pd:n('#ptPd',20),wpH:n('#ptWpH',2.4),wpS:n('#ptWpS',1)}}
function cab6Prod(){const v=$('#cab6').value;if(v!==''&&v!=null){const p=S.lib[+v];return p&&isM(p)?p:null}return S.lib.find(p=>isM(p)&&cat06P(p))||S.lib.find(p=>isM(p)&&/cat ?0?6\b/i.test((p.modelo||'')+' '+(p.desc||'')))||null}
function ptCalcAt(pos,pav,inH,op){op=op||{};
 const ct=S.hubs.filter(h=>h.type==='CTI');
 if(!ct.length)return{err:'Sem CTI no projeto: posicione uma CTI para calcular o cabo.'};
 if(!pxOf(pav))return{err:'Calibre a escala da planta deste pavimento para calcular o cabo.'};
 const cab=cab6Prod();if(!cab)return{err:'Escolha o cabo CAT06 (carregue a planilha).'};
 const via=wpFor(op.amb,pav,'ti'),ref=via?via.pt:pos;const c=nearCTI(ct,ref,pav);
 const R=ptRules(),man=op.man!==undefined?op.man:$('#lkMode').value==='man',X=xLen(c.pt,c.pav,pos,pav,via,man);if(X.err)return{err:X.err};
 const len=X.len,fl=+$('#flH').value||0,vert=fl*lvlD(c.pav,pav)+Math.max(R.pe-R.out,0)+Math.max(R.pe-inH,0)+(via?2*Math.max(R.pe-R.wpH,0):0),sob=(op.sob!==undefined?op.sob:2*R.sob)+(via?R.wpS:0),tot=len+vert+sob,per=Math.ceil(tot*(1+R.pd/100));
 return{c,cab,len,vert,sob,tot,per,man,pd:R.pd,via}}
function ptCalc(it){const R=ptRules(),dp=devPos(it)||{pos:it.pt,pav:it.pav||'Térreo'};if(isAVN(it.p))return ptCalcAt(dp.pos,dp.pav,R.inV,{sob:R.sobV,man:true,amb:it.amb});return ptCalcAt(dp.pos,dp.pav,isCam(it.p)?R.inC:isWT(it.p)?R.inT:R.in,{amb:it.amb})}
const isKP=p=>/^(pul\d?|kp\d+|keypad)$/.test(p.sym||'')&&!isM(p)&&!/^serv/i.test(p.un||'')&&!/wi-?fi|zigbee|infinet|sem fio|wireless/.test(txt(p)),isNTL=p=>/scenario/i.test(p.marca||'')&&/ntl/i.test(p.modelo||''),isCtrl=p=>!/^serv/i.test(p.un||'')&&/controladora de automa[cç]/i.test((p.modelo||'')+' '+(p.desc||'')),isNetDev=p=>isNTL(p)||isCtrl(p);
function netSrc(){const o=[];
 S.hubs.forEach(h=>{if(h.type==='QA')o.push({key:'h'+h.id,obj:h,pos:h.pt,pav:h.pav,label:hubName(h)+' · '+h.pav,n:1})});
 S.items.forEach((it,i)=>{if(!isNetDev(it.p))return;let pos,pav,lb;
  if(it.hub){const h=S.hubs.find(x=>x.id===it.hub);if(!h||h.type==='CTI')return;pos=h.pt;pav=h.pav;lb=hubName(h)}
  else if(it.pt){pos=it.pt;pav=it.pav||'Térreo';lb=it.amb||pav}else return;
  o.push({key:'i'+i,obj:it,pos,pav,label:it.p.modelo+' ('+lb+')',n:it.qty})});
 return o}
const dvOk=s=>s.obj.ptn&&s.obj.ptn!=='no';
function ptLinks(o){const er=new Set(),R=ptRules();
 S.items.filter(i=>ptEl(i)&&i.ptc==='ok').forEach(it=>{const dp=devPos(it),r=ptCalc(it),wt=isWT(it.p),wf=isWF(it.p),cm=isCam(it.p),av=isAVN(it.p),sy=ptSysIt(it),nq=(cm||av||wt||wf)?(it.qty||1):1;if(r.err){er.add(r.err);return}
  o.L.push({a:r.c,b:{pt:dp.pos,pav:dp.pav,label:(av?it.p.modelo:cm?'Câmera':wf||wt?'Antena Wi-Fi':'Ponto de rede')+' ('+(it.amb||it.pav||'Térreo')+')',h:av?R.inV:cm?R.inC:wt?R.inT:R.in},n:nq,kind:'pt',sub:av?'av':cm?'cm':wt?'wt':wf?'wf':'pt',cats:['ti'],src:{disc:'ti',sys:sy},own:it,via:r.via,len:r.len,vert:r.vert,sob:r.sob,pd:r.pd,tot:r.tot,per:r.per,qty:r.per*nq,p:r.cab,man:r.man})});
 netSrc().filter(dvOk).forEach(sr=>{const r=ptCalcAt(sr.pos,sr.pav,R.inD,{amb:ownAmb(sr.obj)});if(r.err){er.add(r.err);return}
  o.L.push({a:r.c,b:{pt:sr.pos,pav:sr.pav,label:sr.label,h:R.inD},n:sr.n,kind:'pt',sub:'dv',cats:['ti'],src:{disc:'ti',sys:sr.obj.ptns!==undefined?sr.obj.ptns:ptSys()},own:sr.obj,via:r.via,len:r.len,vert:r.vert,sob:r.sob,pd:r.pd,tot:r.tot,per:r.per,qty:r.per*sr.n,p:r.cab,man:r.man})});
 er.forEach(e=>{if(!o.warn.includes(e))o.warn.push(e)})}
const IRL='Cabeamento IR (QA → aparelhos via NTL)',IRE='Cabos IR AC-IRE-1-FE (com programação)',IRN='Módulos NTL para controle IR',
 isIRD=p=>isTVp(p)||!isM(p)&&/\bsplit\b|ar condicionado|tv parede|tv de parede|painel|tv cliente|decoder|dvd|blu-?ray|video ?game|vídeo ?game|matriz|receiver|\bpmr-?\d+|multi-?room|multi-?zona|multizona|mutiroom|projetor|tela retr|flap/.test(txt(p))&&!/suporte|\blift\b|extensor|splitter|spliter|(?<!tv a )(?<!tv à )(?<!tv por )(?<!tv com )cabo|caixa|placa|controladora|\bntl\b|ac-ire|moldura|bracket|pedestal|touch|keypad|automa[cç]|el[eé]trico|solar|dimmer/.test(txt(p)),
 irPos=it=>{if(it.hub){const h=S.hubs.find(x=>x.id===it.hub);return h&&h.type==='CAV'?{pos:h.pt,pav:h.pav}:null}return it.pt?{pos:it.pt,pav:it.pav||'Térreo'}:null},
 irEl=it=>isIRD(it.p)&&it.prog!==false&&!!irPos(it);
function irCalc(it){const L=irPos(it);if(!L)return{err:'Aparelho fora da planta.'};
 let qa=S.hubs.filter(h=>h.type==='QA');if(!qa.length)return{err:'Sem quadro de automação (QA): posicione um QA para o cabo IR.'};
 if(it.irQa!=null){const f=qa.filter(h=>h.id===+it.irQa);if(f.length)qa=f}
  if(!pxOf(L.pav))return{err:'Calibre a escala da planta deste pavimento para calcular o cabo.'};
 const cab=S.lib.find(p=>/cat ?0?5\b/i.test(p.modelo||'')&&!/^serv/i.test(p.un||''));if(!cab)return{err:'Cabo CAT05 não encontrado na planilha.'};
 const via=wpFor(it.amb,L.pav,'au'),ref=via?via.pt:L.pos;const c=nearCTI(qa,ref,L.pav),X=xLen(c.pt,c.pav,L.pos,L.pav,via,true);if(X.err)return{err:X.err};
 const R=ptRules(),len=X.len,vert=(+$('#flH').value||0)*lvlD(c.pav,L.pav)+Math.max(R.pe-R.outI,0)+Math.max(R.pe-R.inI,0)+(via?2*Math.max(R.pe-R.wpH,0):0),sob=R.sobV+(via?R.wpS:0),tot=len+vert+sob,per=Math.ceil(tot*(1+R.pd/100));
 return{qa:c,cab,len,vert,sob,tot,per,pd:R.pd,pos:L.pos,pav:L.pav,via}}
function irPlan(){const m={};
 S.items.forEach(it=>{if(it.irc==='no'||!irEl(it))return;const r=irCalc(it);if(r.err)return;const q=it.qty||1,x=m[r.qa.id]=m[r.qa.id]||{qa:r.qa,D:0,cnt:{},kS:0,kT:0,have:0,need:0,add:0};x.D+=q;x.cnt[it.p.i]=(x.cnt[it.p.i]||0)+q;if(isTVp(it.p))x.kT+=q;else if(/\bsplit\b|ar condicionado/.test(txt(it.p)))x.kS+=q});
 Object.values(m).forEach(x=>{x.have=S.items.filter(i=>isNTL(i.p)&&(i.hub===x.qa.id||i.ntlFor===x.qa.id)).reduce((a,i)=>a+(i.qty||1),0);x.need=Math.max(Math.ceil(x.D/16),Math.ceil(x.kS/8),Math.ceil(x.kT/8),...Object.values(x.cnt).map(c=>Math.ceil(c/8)));x.add=Math.max(x.need-x.have,0)});return m}
function irLinks(o){const R=ptRules(),er=new Set();
 S.items.forEach(it=>{if(it.irc!=='ok'||!irEl(it))return;const r=irCalc(it);if(r.err){er.add(r.err);return}const nq=it.qty||1;
  o.L.push({a:r.qa,b:{pt:r.pos,pav:r.pav,label:it.p.modelo+' ('+(it.amb||r.pav)+')',h:R.inI},n:nq,kind:'ir',sub:'ir',cats:['au'],src:{disc:'au',sys:it.irs!==undefined?it.irs:(+$('#qaSys').value||null)},own:it,via:r.via,len:r.len,vert:r.vert,sob:r.sob,pd:r.pd,tot:r.tot,per:r.per,qty:r.per*nq,p:r.cab,man:true})});
 er.forEach(e=>{if(!o.warn.includes(e))o.warn.push(e)})}
const irPr=()=>({ire:S.lib.find(p=>/ac-?ire-?1-?fe/i.test(p.modelo||'')),ntl:S.lib.find(isNTL)}),
 irEm=()=>S.lib.filter(p=>{const m=((p.marca||'')+' '+(p.modelo||'')+' '+(p.desc||'')).toLowerCase();return !isM(p)&&!/^serv/i.test(p.un||'')&&/scenario|absolute/.test((p.marca||'').toLowerCase())&&/emissor de ir|cabo de controle ir|ac-?ire|ca-?irp/.test(m)&&!/wifi|wireless|wirelless/.test(m)&&typeof p.prod==='number'}).sort((a,b)=>a.prod-b.prod),
 irPe=(it,pr)=>(it.iro!==undefined&&S.lib[it.iro])||pr.ire;
const isExt=p=>!isM(p)&&/audio extender|extensor de [aá]udio|\bbalun\b/.test(txt(p))&&!/cabo|suporte|cabeamento/.test(txt(p)),
 isHExt=p=>!isM(p)&&/(extensor|extender).{0,14}(hdmi|hd ?base ?t|hdbase|\bhd\b|base ?t)|(hdmi|hd ?base ?t) ?extender/.test(txt(p))&&!/[aá]udio|cabo|suporte|usb|kvm|tomada/.test(txt(p)),
 extKind=p=>isHExt(p)?'h':isExt(p)?'a':'',isAnyExt=p=>!!extKind(p),
 isProj=p=>!isM(p)&&/projetor/.test(txt(p))&&!/tela|suporte|lente|lift/.test(txt(p)),
 isTVp=p=>isAVN(p)&&/\btv\b|televis/.test(txt(p)),isRXp=p=>isAVN(p)&&/receiver|\bpmr-?\d+|multi-?zona|multizona|multi-?r?room|multirroom|mutiroom/.test(txt(p)),
 devPos=it=>it.pt?{pos:it.pt,pav:it.pav||'Térreo'}:it.hub?(h=>h?{pos:h.pt,pav:h.pav}:null)(S.hubs.find(x=>x.id===it.hub)):null,
 optCands=()=>S.lib.filter(p=>{const t=txt(p);return !/^serv/i.test(p.un||'')&&/1,5 ?m/.test(t)&&/[óo]ptic|optilink|fibra/.test(t)&&/cabo|cable|optilink/.test(t)&&typeof p.prod==='number'&&p.prod>0}).sort((a,b)=>a.prod-b.prod),
 hdmiLen=p=>{const m=/(\d+(?:,\d+)?) ?m\b/i.exec(p.modelo||'')||/(\d+(?:,\d+)?) ?m\b/i.exec(p.desc||'');return m?parseFloat(m[1].replace(',','.')):null},
 hdmiCands=()=>S.lib.filter(p=>{const t=((p.marca||'')+' '+txt(p));if(/^serv/i.test(p.un||'')||!/scp|audioquest|dmd/.test(t.toLowerCase())||!/hdmi/.test(t.toLowerCase())||/splitter|spliter|extens|extrat|matri/.test(t.toLowerCase()))return false;const l=hdmiLen(p);return l!==null&&l<=3.6&&typeof p.prod==='number'&&p.prod>0}).sort((a,b)=>a.prod-b.prod),
 catCands=()=>S.lib.filter(p=>isM(p)&&/cat ?0?[56]\b/i.test(p.modelo+' '+p.desc)),
 extAcc=p=>extKind(p)==='h'?hdmiCands():optCands(),
 EXL='Cabos do Extender (Audio/HDMI) entre equipamentos';
function extCab(ext){if(extKind(ext.p)==='h'){const l=catCands();return S.lib[ext.exw]&&l.includes(S.lib[ext.exw])?S.lib[ext.exw]:(l.find(p=>/cat ?0?6\b/i.test(p.modelo+' '+p.desc))||l[0])}return S.lib.find(p=>/cat ?0?5\b/i.test(p.modelo||'')&&!/^serv/i.test(p.un||''))}
function extCalc(ext,tv,rx){const h=extKind(ext.p)==='h';if(!tv||!rx)return{err:'Sem '+(h?'TV/projetor':'TV')+' e receiver/multiroom no croqui para associar ao extender.'};
 const A=devPos(tv),B=devPos(rx),cab=extCab(ext);if(!A||!B)return{err:'Equipamento fora da planta.'};if(!cab)return{err:'Cabo CAT'+(h?'06':'05')+' não encontrado na planilha.'};
 const X=xLen(A.pos,A.pav,B.pos,B.pav,null,true);if(X.err)return{err:X.err};const R=ptRules(),fl=+$('#flH').value||0,len=X.len,vert=2*Math.max(R.pe-R.inV,0)+fl*lvlD(A.pav,B.pav),sob=R.sobV,tot=len+vert+sob,per=Math.ceil(tot*(1+R.pd/100));
 return{A,B,cab,len,vert,sob,tot,per,pd:R.pd}}
function extLinks(o){S.items.forEach(ext=>{if(ext.exc!=='ok'||!isAnyExt(ext.p))return;const tv=S.items.find(i=>i.uid&&i.uid===ext.exTv),rx=S.items.find(i=>i.uid&&i.uid===ext.exRx),r=extCalc(ext,tv,rx);if(r.err)return;const q=ext.qty||1,d=catI(ext);
 o.L.push({a:{pt:r.A.pos,pav:r.A.pav,label:tv.p.modelo+' ('+(tv.amb||r.A.pav)+')'},b:{pt:r.B.pos,pav:r.B.pav,label:rx.p.modelo+' ('+(rx.amb||r.B.pav)+')'},n:q,kind:'pt',sub:'ext',cats:[d],src:{disc:d,sys:ext.exs!==undefined?ext.exs:(ext.sys||null)},own:ext,len:r.len,vert:r.vert,sob:r.sob,pd:r.pd,tot:r.tot,per:r.per,qty:r.per*q,p:r.cab,man:true})})}
const linkChave=l=>{const o=l.own,oid=o?(o.p?uidOf(o):'h'+o.id):((l.b&&l.b.label)||'');return oid+'|'+l.kind+'|'+(l.sub||'')},linkGrupo=l=>'*|'+l.kind+'|'+(l.sub||'');
function linkTrocaAplicar(o){const m=S.linkCab||{};if(!Object.keys(m).length)return;o.L.forEach(l=>{const k=linkChave(l),v=m[k]!==undefined?m[k]:m[linkGrupo(l)],np=v!=null?S.lib.find(p=>p.marca+'|'+p.modelo===v):null;if(np&&isM(np)&&cabOk(np,l.src.disc))l.p=np})}
function computeLinks(){const o=computeLinks0();ptLinks(o);irLinks(o);extLinks(o);ipPlan().warn.forEach(w=>{if(!o.warn.includes(w))o.warn.push(w)});linkTrocaAplicar(o);return o}
const DVL='Cabeamento dos equipamentos com ponto de rede',DVP='Pontos de rede dos equipamentos (QA, controladoras e módulos NTL)';
const needPt=p=>isCam(p)||isAVN(p)||isWF(p)||isWT(p),
 isCamIt=i=>(i.pt&&!i.hub||i.hub&&isAVN(i.p)&&!!devPos(i))&&needPt(i.p),
 ptEl=it=>(it.pt&&!it.hub&&(isPT(it.p)||isAVN(it.p)))||(!!it.hub&&isAVN(it.p)&&!!devPos(it));
const linkItems=()=>{const L=computeLinks().L.filter(l=>!S.sup.has(l.src.disc+'|'+(l.src.sys||'')+'|'+l.p.i+(l.kind==='pt'||l.kind==='ir'||l.kind==='kk'?'|'+l.sub:''))).map(l=>({p:l.p,qty:l.qty,link:true,disc:l.src.disc,sys:l.src.sys,sub:l.kind==='pt'||l.kind==='ir'||l.kind==='kk'?l.sub:'',own:l.own,amb:linkAmb(l.own,(l.kind==='kk'?'Interligação entre keypads (CAT05)':l.kind==='ir'?IRL:l.kind==='pt'?(l.sub==='av'?AVL:l.sub==='cm'?CML:l.sub==='wt'?WTL:l.sub==='wf'?WFL:l.sub==='dv'?DVL:PTL):{qq:'Interligação QA↔QA',cq:'Alimentação CTI→QA',dev:'Alimentação CTI→aparelhos de rede'}[l.kind]))}));
 const P=netSrc().filter(dvOk).map(sr=>({p:S.lib[sr.obj.ptn.p],qty:sr.n,link:true,disc:'ti',sys:sr.obj.ptns!==undefined?sr.obj.ptns:ptSys(),amb:linkAmb(sr.obj,DVP),sub:'dvp'})).filter(x=>x.p&&!S.sup.has('ti|'+(x.sys||'')+'|'+x.p.i+'|dvp'));
 const C=S.items.filter(i=>isCamIt(i)&&isCam(i.p)&&i.ptc==='ok'&&i.ptp!==undefined&&S.lib[i.ptp]).map(i=>({p:S.lib[i.ptp],qty:i.qty||1,link:true,disc:'ti',sys:ptSysIt(i),amb:linkAmb(i,CMP),sub:'cmp'})).filter(x=>!S.sup.has('ti|'+(x.sys||'')+'|'+x.p.i+'|cmp'));
 const CA=S.items.filter(i=>isCamIt(i)&&!isCam(i.p)&&i.ptc==='ok'&&i.ptp!==undefined&&S.lib[i.ptp]).map(i=>({p:S.lib[i.ptp],qty:i.qty||1,link:true,disc:'ti',sys:ptSysIt(i),amb:linkAmb(i,AVP),sub:'avp'})).filter(x=>!S.sup.has('ti|'+(x.sys||'')+'|'+x.p.i+'|avp'));
 const qs=+$('#qaSys').value||null,pr=irPr(),acc=S.items.filter(i=>i.irc==='ok'&&irEl(i)&&!irCalc(i).err),nIre=acc.reduce((a,i)=>a+(i.qty||1),0),
  I1=pr.ire?Object.values(acc.reduce((m,i)=>{const k=i.irs!==undefined?(i.irs||''):(qs||''),a=linkAmb(i,IRE),pe=irPe(i,pr),kk=k+'|'+a+'|'+pe.i;(m[kk]=m[kk]||{k,a,pe,n:0}).n+=(i.qty||1);return m},{})).filter(x=>!S.sup.has('au|'+x.k+'|'+x.pe.i+'|ire')).map(x=>({p:x.pe,qty:x.n,link:true,disc:'au',sys:+x.k||null,amb:x.a||IRE,sub:'ire'})):[],
  nN=Object.values(irPlan()).reduce((a,x)=>a+x.add,0),I2=[];
 const X=S.items.filter(i=>i.exc==='ok'&&isAnyExt(i.p)&&S.lib[i.exo]).map(i=>({p:S.lib[i.exo],qty:2*(i.qty||1),link:true,disc:catI(i),sys:i.exs!==undefined?i.exs:(i.sys||null),amb:linkAmb(i,EXL),sub:'extop',own:i})).filter(x=>!S.sup.has(x.disc+'|'+(x.sys||'')+'|'+x.p.i+'|extop'));
 return L.concat(P,C,CA,I1,I2,X)};
const ptCount=()=>S.items.filter(i=>/ptcab/i.test(i.p.modelo||'')).reduce((a,i)=>a+i.qty,0)+S.items.filter(i=>isCamIt(i)&&i.ptc==='ok'&&i.ptp!==undefined).reduce((a,i)=>a+(i.qty||1),0)+netSrc().filter(dvOk).reduce((a,s)=>a+s.n,0);
const isIPM=p=>!isM(p)&&/ipm-?36/i.test(p.modelo||''),
 isPers=p=>/cliente/i.test(p.marca||'')&&/persiana|cortina/.test(txt(p)),
 pulTeclas=p=>{if(isM(p)||/^serv/i.test(p.un||''))return 0;const m=/kpuls?([1-9])/i.exec(p.modelo||'')||/(\d) (?:teclas|acionamentos|bot[õo]es)/i.exec(p.desc||'');return m&&/pul[sz]?ador|pusador|kpul/i.test((p.modelo||'')+' '+(p.desc||''))?+m[1]:0},
 /* pulsador na IPM-36 (contato seco): 1 canal de alimentacao + 1 por tecla + 1 do sensor de presenca se embutido */
 pulSensor=p=>/sensor|presen[cç]a/i.test((p.modelo||'')+' '+(p.desc||''))&&!/sem sensor/i.test((p.modelo||'')+' '+(p.desc||'')),
 pulCh=p=>{const t=pulTeclas(p);return t?1+t+(pulSensor(p)?1:0):0},
 isPul=p=>!isM(p)&&!/^serv/i.test(p.un||'')&&(pulTeclas(p)>0||/^pul\d?$/.test(p.sym||'')),
 /* SMT (IP): varal CAT05 como os keypads. Sensor "burro" (AC-MOV-TETO e qualquer sensor sem IP): contato seco, 2 canais da IPM-36, cabo CAT05 direto ao QA (nao pode ser varal) */
 isSMT=p=>!isM(p)&&!/^serv/i.test(p.un||'')&&/\bsmt\b/i.test((p.modelo||'')+' '+(p.desc||''))&&!/ac-?mov-?teto/i.test(p.modelo||''),
 isSB=p=>{if(isM(p)||/^serv/i.test(p.un||'')||isCam(p)||pulTeclas(p)>0||isSMT(p))return false;const t=(p.modelo||'')+' '+(p.desc||'');if(/ac-?mov-?teto/i.test(p.modelo||''))return true;return /sensor/i.test(t)&&!/suporte|cabo|base|kit de montagem|wi-?fi|zigbee|infinet|sem fio|wireless|\bip\b|poe|c[âa]mera/i.test(t)};
function ipQA(it){if(it.hub){const h=S.hubs.find(x=>x.id===it.hub);return h&&h.type==='QA'?{qa:h}:{skip:true}}if(!it.pt)return{skip:true};const q=S.hubs.filter(h=>h.type==='QA');if(!q.length)return{err:'Sem QA no projeto para o módulo IPM-36 de '+it.p.modelo+'.'};return{qa:nearCTI(q,it.pt,it.pav||'Térreo')}}
function ipPlan(){const m={},warn=new Set();
 S.items.forEach(it=>{const q=it.qty||1,pe=isPers(it.p),pu=pulCh(it.p),sm=isSB(it.p),ch=pe?3*q:pu?pu*q:sm?2*q:0;if(!ch)return;const w=ipQA(it);if(w.err){warn.add(w.err);return}if(w.skip)return;
  const x=m[w.qa.id]=m[w.qa.id]||{qa:w.qa,D:0,pe:0,pu:0,sm:0,have:0,need:0,add:0};x.D+=ch;if(pe)x.pe+=q;else if(pu)x.pu+=ch;else x.sm+=q});
 Object.values(m).forEach(x=>{x.have=S.items.filter(i=>isIPM(i.p)&&(i.hub===x.qa.id||i.ipFor===x.qa.id)).reduce((a,i)=>a+(i.qty||1),0);x.need=Math.ceil(x.D/36);x.add=Math.max(x.need-x.have,0)});
 return{m,warn:[...warn]}}
/* Sistemas = subgrupos de cada disciplina no orcamento (ex.: Automacao terreo, Controle de persianas superior). Lista padrao; o vendedor renomeia, adiciona e remove por orcamento. */
const SISTEMAS_PADRAO=[['av','Home Theater'],['av','Sonorização ambiente'],['av','Controle de áudio e vídeo'],['au','Automação térreo'],['au','Automação social'],['au','Automação superior'],['au','Controle de ar condicionado'],['au','Controle de persianas térreo'],['au','Controle de persianas superior'],['ti','Rede cabeada'],['ti','Rede Wi-Fi'],['ti','Câmeras'],['el','Condicionadores de energia']];
function sistemasPadraoCore(){return SISTEMAS_PADRAO.map(([disc,name])=>({disc,name}))}
/* Edicao de sistemas (pura, sem tela): nome unico dentro da disciplina (sem diferenciar maiusculas), sem vazio. */
function sistemaAdicionarCore(disc,nome){const n=String(nome==null?'Novo sistema':nome).trim().replace(/\s+/g,' ');
 if(!CATS[disc])return{err:'Disciplina inválida.'};if(!n)return{err:'Informe o nome do sistema.'};if(n.length>60)return{err:'O nome do sistema pode ter até 60 caracteres.'};
 if(S.sys.some(x=>x.disc===disc&&x.name.toLowerCase()===n.toLowerCase()))return{err:'Já existe um sistema chamado “'+n+'” em '+CATS[disc]+'.'};
 const x={id:++S.sid,disc,name:n};S.sys.push(x);return{ok:true,sys:x}}
function sistemaRenomearCore(id,nome){const x=S.sys.find(y=>y.id===+id);if(!x)return{err:'Sistema não encontrado.'};const n=String(nome||'').trim().replace(/\s+/g,' ');
 if(!n)return{err:'Informe o nome do sistema.'};if(n.length>60)return{err:'O nome do sistema pode ter até 60 caracteres.'};
 if(S.sys.some(y=>y.id!==x.id&&y.disc===x.disc&&y.name.toLowerCase()===n.toLowerCase()))return{err:'Já existe um sistema chamado “'+n+'” em '+CATS[x.disc]+'.'};
 const antes=x.name;x.name=n;return{ok:true,sys:x,antes}}
function redeConfigPadraoCore(){S.cfg=S.cfg||{};const c=S.cfg,d={ptSob:3,ptSobV:6,ptPd:30,lkMode:'man'};for(const k in d)if(c[k]===undefined||c[k]==='')c[k]=d[k];
 if(c.cab6===undefined||c.cab6===''||!S.lib[+c.cab6]){const L=S.lib.filter(p=>isM(p)&&/cat ?0?[567]/i.test(p.modelo+' '+p.desc)),x=L.find(p=>/cat0?6\b/i.test(p.modelo))||L.find(p=>/cat ?0?6\b/i.test(p.modelo+' '+p.desc));if(x)c.cab6=x.i}
 return{sobra:c.ptSob,sobraAv:c.ptSobV,perda:c.ptPd,modo:c.lkMode,cab6:c.cab6===undefined||c.cab6===''?null:+c.cab6}}
function redeSugerirAutoCore(o){o=o||{};const cfg=redeConfigPadraoCore(),aceitos=[],pendentes=[],avisos=[];
 const alvo=i=>ptEl(i)&&(isAVN(i.p)||isWF(i.p)||isWT(i.p)||(o.cameras&&isCam(i.p)));
 const PP=S.lib.filter(p=>/ptcab/i.test(p.modelo||''));if(!PP.length)avisos.push('Produto PTCAB não encontrado na biblioteca: o cabo foi calculado, mas o ponto de rede não foi incluído.');
 if(cfg.cab6===null)avisos.push('Cabo CAT06 não encontrado na biblioteca.');
 S.items.forEach(it=>{if(!alvo(it)||it.ptc!==undefined)return;const nome=(it.p.marca?it.p.marca+' ':'')+it.p.modelo+' — '+(it.amb||it.pav||'sem ambiente'),r=ptCalc(it);
  if(r.err){pendentes.push({uid:uidOf(it),nome,err:r.err});return}
  const q=it.qty||1,cnt=ptCount(),cdef=(PP.find(p=>cnt+q<=10?/ptcab ?1$/i.test(p.modelo.trim()):/ptcab ?10$/i.test(p.modelo.trim()))||PP[0]);
  it.ptc='ok';if(cdef)it.ptp=cdef.i;
  aceitos.push({uid:uidOf(it),nome,qtd:q,central:hubName(r.c),cabo:r.cab.modelo,planta:r.len,vertical:r.vert,sobras:r.sob,total:r.tot,perdaPct:r.pd,metrosPorPonto:r.per,metrosTotal:r.per*q,ponto:cdef?cdef.modelo:null})});
 return{ok:true,config:cfg,aceitos,pendentes,avisos}}
const automacaoPerguntarEl=it=>!!it&&!!it.p&&!isCab(it)&&isIRD(it.p)&&/\btv\b|televis|decoder|receiver|\bpmr-?\d+|multi-?zona|multizona|multi-?r?room|multirroom|mutiroom|apple ?tv|\bsplit\b|ar condicionado|matriz|\bdvd\b|blu-?ray|video ?game|vídeo ?game|projetor|multi-?room/.test(txt(it.p))&&!!irPos(it);
function automacaoPendentesCore(){return S.items.filter(it=>automacaoPerguntarEl(it)&&it.irc===undefined).map(it=>({uid:uidOf(it),nome:(it.p.marca?it.p.marca+' ':'')+it.p.modelo,ambiente:it.amb||it.pav||'',qtd:it.qty||1}))}
function automacaoPlanoNtlCore(){return Object.values(irPlan()).map(x=>({central:hubName(x.qa),pavimento:x.qa.pav,qaId:x.qa.id,aparelhos:x.D,tvs:x.kT,necessarios:x.need,existentes:x.have,adicionar:x.add,maxIguais:8,maxTotal:16,texto:hubName(x.qa)+': '+x.D+' aparelho(s) → '+x.need+' NTL (máx. 8 iguais e 16 no total por NTL); '+(x.add>0?'faltam '+x.add:'atendido')}))}
const nz2=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function sistemaControleCore(tipo,pav){const re=tipo==='ac'?/controle.*ar.?condicionado|controle.*\bar\b/:/controle.*audio.*video|controle.*\bav\b/,base=tipo==='ac'?'Controle de Ar Condicionado':'Controle de Áudio e Vídeo',pn=nz2(pav);
 const cand=S.sys.filter(x=>x.disc==='au'&&re.test(nz2(x.name)));
 const pavs=[...new Set([...S.hubs.map(h=>h.pav),...S.items.map(i=>i.pav),...Object.keys(S.pavs||{})].filter(Boolean).map(nz2))];
 let x=pn?cand.find(c=>nz2(c.name).includes(pn)):null;
 if(!x)x=cand.find(c=>!pavs.some(v=>v&&nz2(c.name).includes(v)));
 if(x)return{sys:x,criado:false};
 const r=sistemaAdicionarCore('au',pav?base+' ('+pav+')':base);return r.err?{err:r.err}:{sys:r.sys,criado:true}}
/* Quadros (QA) que podem receber o aparelho na automacao/NTL: do mesmo pavimento primeiro; sem quadro no pavimento, os de outros por proximidade (nivel e planta) */
/* Cabos compativeis com o aparelho de destino: subwoofer -> cabo de subwoofer (RCA/sub, vendido por peca em comprimentos fixos); caixa -> cabo speaker (metro) */
function cabosDestinoCore(uid,lenM){const it=S.items.find(i=>i.uid===uid);if(!it||!it.p)return{err:'Equipamento não encontrado.'};
 const tx=p=>((p.marca||'')+' '+(p.modelo||'')+' '+(p.desc||'')).toLowerCase(),ehSub=p=>/subwoofer|sub-?woofer/.test(tx(p))&&!/cabo/.test(tx(p)),
  cabSub=p=>/cabo/.test(tx(p))&&(/subwoofer|sub-?woofer|\bcabo sub\b/.test(tx(p))),cabRCA=p=>/cabo/.test(tx(p))&&/\brca\b|p2/.test(tx(p));
 const sub=ehSub(it.p),compr=p=>{const m=tx(p).match(/(\d+(?:[.,]\d+)?)\s?m(?![a-z])/);return m?+m[1].replace(',','.'):null};
 const lib=S.lib.filter(p=>/cabo/.test(tx(p)));
 if(sub){const l=lib.filter(cabSub).map(p=>({pi:p.i,label:p.marca+' '+p.modelo,compr:compr(p),preco:p.prod,porPeca:!/^m/i.test(p.un||'')})).sort((a,b)=>(a.compr||99)-(b.compr||99));
  const need=+lenM||0,sg=l.find(x=>x.compr&&x.compr>=need)||l[l.length-1]||null;l.forEach(x=>x.sugerido=!!sg&&x===sg);
  return{ok:true,tipo:'subwoofer',opcoes:l,texto:l.length?'Subwoofer: use cabo de subwoofer (não cabo speaker). Sugerido o menor comprimento que atende '+need.toFixed(1)+' m.':'Não há cabo de subwoofer na biblioteca; cadastre um (RCA/sub).',semOpcao:!l.length,excedeu:!!(l.length&&need&&!l.some(x=>x.compr&&x.compr>=need))}}
 const l=lib.filter(p=>!cabSub(p)&&!cabRCA(p)).map(p=>({pi:p.i,label:p.marca+' '+p.modelo,preco:p.prod}));
 return{ok:true,tipo:'padrao',opcoes:l,texto:''}}
/* Sistemas de automacao onde o aparelho pode entrar (o usuario decide: ex. TV da suite no mesmo sistema do ar-condicionado do pavimento). Sugestao pelo pavimento do aparelho */
function automacaoSistemaOpcoesCore(uid){const it=S.items.find(i=>i.uid===uid);if(!it)return{err:'Equipamento não encontrado.'};
 const ac=/\bsplit\b|ar condicionado/.test(txt(it.p)),pav=(irPos(it)||{}).pav||it.pav||'',tipo=ac?'ac':'av',pn=nz2(pav);
 const re=tipo==='ac'?/controle.*ar.?condicionado|controle.*\bar\b/:/controle.*audio.*video|controle.*\bav\b/;
 const aus=S.sys.filter(x=>x.disc==='au'),cand=aus.filter(x=>re.test(nz2(x.name)));
 const sug=pn?cand.find(c=>nz2(c.name).includes(pn)):null;
 const op=aus.map(x=>({id:x.id,nome:x.name,sugerido:!!sug&&x.id===sug.id,doPavimento:!!pn&&nz2(x.name).includes(pn),itens:S.items.filter(i=>!isCab(i)&&i.sys===x.id).length}));
 return{ok:true,pavimento:pav,tipo,opcoes:op,sugeridoId:sug?sug.id:null,atual:it.irs!=null?it.irs:null,
  sugestaoNova:sug?null:(tipo==='ac'?'Controle de Ar Condicionado':'Controle de Áudio e Vídeo')+(pav?' ('+pav+')':''),
  texto:'Em qual sistema de automação este aparelho entra'+(pav?' ('+pav+')':'')+'? Escolha um existente (ex.: o do ar-condicionado do pavimento) ou crie um novo.'}}
function automacaoQuadroOpcoesCore(uid){const it=S.items.find(i=>i.uid===uid);if(!it)return{err:'Equipamento não encontrado.'};const L=irPos(it);if(!L)return{err:'Aparelho fora da planta.'};
 const qa=S.hubs.filter(h=>h.type==='QA');if(!qa.length)return{err:'Sem quadro de automação (QA): posicione um QA no projeto.',semQuadro:true,opcoes:[]};
 const k=pk(L.pav),ntl=h=>S.items.filter(i=>isNTL(i.p)&&(i.hub===h.id||i.ntlFor===h.id)).reduce((a,i)=>a+(i.qty||1),0);
 const op=qa.map(h=>{const niv=Math.abs(lvlOf(h.pav)-lvlOf(L.pav)),mesmo=pk(h.pav)===k,dp=mesmo?Math.hypot(h.pt[0]-L.pos[0],h.pt[1]-L.pos[1])/(pxOf(L.pav)||1):custoCaminho(L.pos,L.pav,h);return{qaId:h.id,nome:hubName(h),pavimento:h.pav,mesmoPavimento:mesmo,niveis:niv,ntls:ntl(h),_d:(mesmo?0:1e7)+dp}}).sort((a,b)=>a._d-b._d);
 op.forEach((x,i)=>{x.sugerido=i===0;delete x._d});
 const mesmoPav=op.some(x=>x.mesmoPavimento);
 return{ok:true,pavimento:L.pav,semQuadroNoPavimento:!mesmoPav,atual:it.irQa!=null?+it.irQa:null,opcoes:op,
  texto:mesmoPav?'':'Não há quadro de automação (QA) no pavimento '+L.pav+'. Escolha um QA de outro pavimento (o mais próximo vem primeiro).'}}
function automacaoDefinirCore(uid,sim,o){o=o||{};const it=S.items.find(i=>i.uid===uid);if(!it)return{err:'Equipamento não encontrado.'};if(!automacaoPerguntarEl(it))return{err:'Este equipamento não entra na pergunta de automação.'};
 if(!sim){it.irc='no';delete it.irNtl;return{ok:true,automatizado:false}}
 if(o.qa!=null){const h=S.hubs.find(x=>x.id===+o.qa&&x.type==='QA');if(!h)return{err:'Quadro de automação não encontrado.'};it.irQa=h.id}
 redeConfigPadraoCore();const ntl=o.ntl!==false;let r={};if(ntl){r=irCalc(it);if(r.err)return{err:r.err}}
 const ac=/\bsplit\b|ar condicionado/.test(txt(it.p)),pavIt=(irPos(it)||{}).pav||it.pav||'';let sc=null;if(ntl){if(o.novoSistema){const nm=String(o.novoSistema).trim();if(!nm)return{err:'Informe o nome do sistema.'};const ex=S.sys.find(x=>x.disc==='au'&&nz2(x.name)===nz2(nm));if(ex)sc={sys:ex};else{const r2=sistemaAdicionarCore('au',nm);if(r2.err)return{err:r2.err};sc={sys:r2.sys}}}
  else if(o.sys!=null){const x=S.sys.find(y=>y.id===+o.sys);if(!x)return{err:'Sistema não encontrado.'};if(x.disc!=='au')return{err:'Escolha um sistema de automação.'};sc={sys:x}}
  else sc=sistemaControleCore(ac?'ac':'av',pavIt)}
 if(sc&&sc.err)return{err:sc.err};
 let ponto=null;if(it.pt&&!it.ptAut){const q=ptCore2('au',it.pt,{amb:it.amb,hubPav:it.pav});if(q.err)return{err:q.err};q.item.qty=it.qty||1;q.item.ptDe=uidOf(it);it.ptAut=uidOf(q.item);ponto=q.item.p.modelo}
 else if(it.ptAut){const e=S.items.find(i=>i.uid===it.ptAut);if(e)e.qty=it.qty||1}
if(ntl){it.irc='ok';it.irNtl=true;it.irs=sc.sys.id}else{it.irc='no';it.irNtl=false}if(it.prog===false)it.prog=true;
 const pr=irPr(),avisos=[];if(ntl&&!pr.ire)avisos.push('Produto AC-IRE-1-FE não encontrado na biblioteca: o emissor de IR não foi incluído.');
 if(!ntl)return{ok:true,automatizado:true,ligadoNtl:false,ponto,avisos,plano:null};
 const pl=automacaoPlanoNtlCore().find(x=>x.qaId===r.qa.id)||null;
 return{ok:true,automatizado:true,ligadoNtl:true,emissor:pr.ire?pr.ire.modelo:null,sistema:{id:sc.sys.id,name:sc.sys.name,criado:sc.criado},avisos,pavimento:r.qa.pav,central:hubName(r.qa),cabo:r.cab.modelo,planta:r.len,vertical:r.vert,sobras:r.sob,total:r.tot,perdaPct:r.pd,metrosPorAparelho:r.per,metrosTotal:r.per*(it.qty||1),ponto,plano:pl}}
const cat05P=p=>!!p&&isM(p)&&/cat ?0?5e?\b/i.test((p.modelo||'')+' '+(p.desc||''));
const cabOk=(p,d)=>cat06P(p)?(d==='ti'||d==='av'):cat05P(p)?(d==='au'||d==='av'||d==='ti'):p.cat===d;
function cabosDaDisciplinaCore(d){return{ok:true,disc:d,cabos:S.lib.filter(p=>isM(p)&&cabOk(p,d)).sort((x,y)=>(x.marca||'').localeCompare(y.marca||'','pt')||(x.modelo||'').localeCompare(y.modelo||'','pt')).map(p=>({i:p.i,marca:p.marca,modelo:p.modelo,desc:p.desc,prod:p.prod,categoria:cat06P(p)?'CAT06':cat05P(p)?'CAT05':'outro'}))}}
const LKROT={pt:{wf:'Antena Wi-Fi de parede',wt:'Antena Wi-Fi de teto',cm:'Câmera',av:'Aparelho de áudio e vídeo',dv:'Aparelho de rede',pt:'Ponto de rede'},ir:{ir:'Controle IR (QA → aparelho)'},qq:{'':'Interligação QA↔QA'},cq:{'':'Alimentação CTI→QA'},dev:{'':'CTI → aparelho de rede'},kk:{kk:'Interligação entre keypads'}};
function cabosAutomaticosCore(){const g={};return{ok:true,cabos:computeLinks().L.map(l=>{const ch=linkChave(l),sub=l.sub||'',rot=((LKROT[l.kind]||{})[sub]||(LKROT[l.kind]||{})[''])||l.kind;
 return{chave:ch,grupo:linkGrupo(l),kind:l.kind,sub,rotulo:rot,destino:(l.b&&l.b.label)||'',origem:(l.a&&l.a.label)||(l.a&&l.a.type?hubName(l.a):''),ambiente:l.own&&l.own.amb||'',pavimento:(l.b&&l.b.pav)||'Térreo',disc:l.src.disc,ligacoes:l.n,metrosPorLigacao:l.per!==undefined?l.per:l.tot,produto:{i:l.p.i,marca:l.p.marca,modelo:l.p.modelo},trocado:(S.linkCab||{})[ch]!==undefined||(S.linkCab||{})[linkGrupo(l)]!==undefined,pts:l.man?[l.a.pt,[l.b.pt[0],l.a.pt[1]],l.b.pt]:[l.a.pt,l.b.pt]}})}}
function caboAutomaticoTrocarCore(chave,novo){S.linkCab=S.linkCab||{};if(novo==null||novo===''){delete S.linkCab[chave];return{ok:true,limpo:true}}
 const np=typeof novo==='number'?S.lib[novo]:novo;if(!np||!isM(np))return{err:'Escolha um cabo (produto vendido por metro).'};
 const L=computeLinks().L.filter(l=>linkChave(l)===chave||linkGrupo(l)===chave);if(!L.length)return{err:'Cabo automático não encontrado.'};
 const ruim=L.find(l=>!cabOk(np,l.src.disc));if(ruim)return{err:'Esse cabo não pode ser usado em '+ruim.src.disc+' (CAT06 não vai para automação).'};
 S.linkCab[chave]=np.marca+'|'+np.modelo;return{ok:true,ligacoes:L.length,produto:{i:np.i,marca:np.marca,modelo:np.modelo}}}
function cabosAlternativasCore(uid){const c=S.items.find(i=>i.uid===uid);if(!c){const l=computeLinks().L.find(x=>linkChave(x)===uid||linkGrupo(x)===uid);if(!l)return{err:'Cabo não encontrado.'};return{ok:true,disc:l.src.disc,atual:l.p.i,opcoes:S.lib.filter(p=>isM(p)&&cabOk(p,l.src.disc)).sort((x,y)=>(x.prod||0)-(y.prod||0)).map(p=>({i:p.i,marca:p.marca,modelo:p.modelo,desc:p.desc,prod:p.prod}))}}if(!isCab(c))return{err:'Cabo não encontrado.'};const d=c.dx||catI(c);
 return{ok:true,disc:d,atual:c.p.i,opcoes:S.lib.filter(p=>isM(p)&&cabOk(p,d)).sort((x,y)=>(x.prod||0)-(y.prod||0)).map(p=>({i:p.i,marca:p.marca,modelo:p.modelo,desc:p.desc,prod:p.prod}))}}
function caboTrocarCore(sel,novo){const np=typeof novo==='number'?S.lib[novo]:novo;if(!np)return{err:'Produto não encontrado na biblioteca.'};if(!isM(np))return{err:'Escolha um cabo (produto vendido por metro).'};
 sel=sel||{};const ms=S.items.filter(c=>isCab(c)&&(sel.uids?sel.uids.includes(uidOf(c)):sel.pi!==undefined&&String(c.p.i)===String(sel.pi)&&(sel.disc===undefined||catI(c)===sel.disc)));
 if(!ms.length)return{err:'Nenhum cabo selecionado.'};
 let troc=0;const rec=[];ms.forEach(c=>{if(!cabOk(np,c.dx||catI(c))){rec.push({uid:uidOf(c),motivo:'Disciplina diferente: o cabo é de '+(c.dx||catI(c))+' e o novo não pode ser usado nela.'});return}if(c.p===np)return;c.p=np;recCab(c);troc++});
 if(!troc&&rec.length)return{err:rec[0].motivo,recusados:rec};
 return{ok:true,trocados:troc,recusados:rec}}
function moduloClasseCore(p){if(!p||isM(p)||/^serv/i.test(p.un||''))return null;const m=p.modelo||'';if(isNTL(p))return{classe:'ntl',padrao:'fora'};if(isCtrl(p))return{classe:'ctrl',padrao:'fora'};if(isIPM(p))return{classe:'ipm',padrao:'dentro'};if(/(^|[^a-z0-9])(drm\d*|rdm\d*|sdm\d*|ps-?5)(?![a-z0-9])/i.test(m)&&p.cat==='au')return{classe:'dim',padrao:'dentro'};return null}
function moduloQuadroItemCore(it,pos){const qa=S.hubs.filter(h=>h.type==='QA');if(isCab(it))return{err:'Cabo não é módulo.'};const c=moduloClasseCore(it.p);if(!c)return{err:'Este produto não é módulo de quadro.'};
 if(pos==='dentro'){if(it.hub){const h=S.hubs.find(x=>x.id===it.hub);if(h&&h.type==='QA'){it.mq='dentro';return{ok:true,pos}}}
  if(!qa.length)return{err:'Posicione um quadro de automação (QA) antes.'};const ref=it.pt||(S.hubs.find(x=>x.id===it.hub)||{}).pt||qa[0].pt,pv=it.pav||(S.hubs.find(x=>x.id===it.hub)||{}).pav||qa[0].pav,q=nearCTI(qa,ref,pv);it.mq='dentro';toHubCore(it,q);return{ok:true,pos,quadro:hubName(q)}}
 const h=it.hub?S.hubs.find(x=>x.id===it.hub):null;if(h){delete it.hub;it.pt=[h.pt[0]+24,h.pt[1]+24];it.pav=h.pav;it.sym=it.p.sym;it.amb=''}it.mq='fora';return{ok:true,pos}}
function moduloQuadroDefinirCore(uid,pos){const it=S.items.find(i=>i.uid===uid);if(!it)return{err:'Item não encontrado.'};if(pos!=='dentro'&&pos!=='fora')return{err:'Use "dentro" ou "fora".'};return moduloQuadroItemCore(it,pos)}
function moduloQuadroAutoCore(){const aloc=[],mover=[],avisos=[];S.mqPref=S.mqPref||{};
 S.items.slice().forEach(it=>{if(isCab(it)||it.mq||it.hub||!it.pt)return;const c=moduloClasseCore(it.p);if(!c||c.padrao!=='dentro')return;if(!S.hubs.some(h=>h.type==='QA')){avisos.push('Posicione um QA: '+it.p.modelo+' fica no quadro por padrão.');return}const r=moduloQuadroItemCore(it,'dentro');if(r.ok)mover.push({modelo:it.p.modelo,quadro:r.quadro})});
 const ip=S.lib.find(isIPM),pr=irPr();
 const criar=(tipo,x,prod,campo)=>{const pref=S.mqPref[tipo+'|'+x.qa.id]||(tipo==='IPM'?'dentro':'fora'),it={p:prod,qty:x.add,[campo]:x.qa.id,sys:curSysOf(prod)};if(pref==='dentro'){it.hub=x.qa.id;it.amb=hubName(x.qa)+' · '+x.qa.pav}else{it.amb='Fora do quadro · '+hubName(x.qa)+' · '+x.qa.pav;it.mq='fora'}S.items.push(it);aloc.push({tipo,modelo:prod.modelo,qtd:x.add,quadro:hubName(x.qa),local:pref})};
 Object.values(ipPlan().m).forEach(x=>{if(x.add<1||S.ipNo[x.qa.id]===x.need)return;if(!ip){avisos.push('Módulo IPM-36 não encontrado na biblioteca.');return}criar('IPM',x,ip,'ipFor')});
 Object.values(irPlan()).forEach(x=>{if(x.add<1||S.ntlNo[x.qa.id]===x.need)return;if(!pr.ntl){avisos.push('Módulo NTL não encontrado na biblioteca.');return}criar('NTL',x,pr.ntl,'ntlFor')});
 ipPlan().warn.forEach(w=>avisos.push(w));return{ok:true,alocados:aloc,movidos:mover,avisos}}
function moduloQuadroFicarForaCore(tipo,qaId,pos){pos=pos||'fora';if(tipo!=='IPM'&&tipo!=='NTL')return{err:'Tipo deve ser IPM ou NTL.'};const q=S.hubs.find(h=>h.id===+qaId&&h.type==='QA');if(!q)return{err:'Quadro não encontrado.'};
 S.mqPref=S.mqPref||{};S.mqPref[tipo+'|'+q.id]=pos;const campo=tipo==='IPM'?'ipFor':'ntlFor';let n=0;
 S.items.forEach(it=>{if(it[campo]!==q.id)return;if(pos==='dentro'){it.hub=q.id;it.amb=hubName(q)+' · '+q.pav;it.mq='dentro'}else{delete it.hub;it.amb='Fora do quadro · '+hubName(q)+' · '+q.pav;it.mq='fora'}n++});return{ok:true,movidos:n}}
function itensMoverSistemaCore(sel,disc,sysId){sel=sel||{};if(!CATS[disc])return{err:'Disciplina inválida.'};
 const ns=sysId==null||sysId===''?null:+sysId;if(ns!==null){const x=S.sys.find(y=>y.id===ns);if(!x)return{err:'Sistema não encontrado.'};if(x.disc!==disc)return{err:'Esse sistema pertence a outra disciplina.'}}
 const m=it=>(sel.disc===undefined||catI(it)===sel.disc)&&(sel.sys===undefined||(it.sys||null)===(sel.sys==null?null:+sel.sys))&&(sel.pi===undefined||String(it.p.i)===String(sel.pi))&&(sel.amb===undefined||(it.amb||'')===sel.amb)&&(sel.uids===undefined||sel.uids.includes(uidOf(it)));
 if(sel.disc===undefined&&sel.sys===undefined&&sel.pi===undefined&&sel.amb===undefined&&sel.uids===undefined)return{err:'Diga quais itens mover.'};
 const its=S.items.filter(m).filter(i=>!isCab(i)||!(i.own||i.ownHub||i.ownWp||i.orig));let n=0;const mv=new Set();its.forEach(it=>{if(catI(it)!==disc||(it.sys||null)!==ns){it.disc=disc;it.sys=ns;n++;mv.add(uidOf(it))}});
 /* o que nasceu do aparelho acompanha: ponto de automacao (ptDe) e emissor IR/NTL (irs) passam para o mesmo sistema de automacao */
 if(disc==='au'&&mv.size){S.items.forEach(i=>{if(isCab(i))return;if(i.ptDe&&mv.has(i.ptDe)&&catI(i)==='au')i.sys=ns;if(mv.has(uidOf(i))&&i.irc==='ok')i.irs=ns})}
 syncOwned();return{ok:true,movidos:n}}
/* Excluir itens pelo Orcamento (mesmo seletor de itensMoverSistemaCore) com cascata: cabos do item somem (orfaos), pontos gerados (ptDe) somem e,
   se for fonte de audio (multizona/receiver/amplificador/PMR...), as caixas ligadas por cabo a ele somem com seus cabos. {simular:true} so devolve o plano. */
function itensExcluirCore(sel,o){o=o||{};sel=sel||{};
 if(sel.disc===undefined&&sel.sys===undefined&&sel.pi===undefined&&sel.amb===undefined&&sel.uids===undefined)return{err:'Diga quais itens excluir.'};
 const m=it=>(sel.disc===undefined||catI(it)===sel.disc)&&(sel.sys===undefined||(it.sys||null)===(sel.sys==null?null:+sel.sys))&&(sel.pi===undefined||String(it.p.i)===String(sel.pi))&&(sel.amb===undefined||(it.amb||'')===sel.amb)&&(sel.uids===undefined||sel.uids.includes(uidOf(it)));
 const base=S.items.filter(i=>!isCab(i)&&m(i));if(!base.length)return{err:'Nenhum item encontrado.'};
 const FONTE=/multi-?zona|multizona|multi-?r?room|multirroom|mutiroom|receiver|amplificador|\bpmr-?\d+|processador|pr[eé]-?amp/,CX=/caixa|subwoofer|alto-?falante|speaker|arandela|sound ?bar|soundbar/;
 const set=new Set(base),cab=new Set();let ch=true;
 while(ch){ch=false;[...set].forEach(it=>{const u=uidOf(it);
  S.items.forEach(c=>{if(set.has(c)||cab.has(c))return;
   if(!isCab(c)&&c.ptDe===u){set.add(c);ch=true}
   if(isCab(c)&&(c.orig===u||c.own===u)){cab.add(c);ch=true}});
  if(FONTE.test(txt(it.p)))S.items.forEach(c=>{if(!isCab(c)||c.orig!==u)return;const d=ownerOf(c);if(d&&d.p&&!set.has(d)&&CX.test(txt(d.p))&&!isCab(d)){set.add(d);ch=true}})})}
 S.items.forEach(c=>{if(isCab(c)&&!cab.has(c)&&((c.orig&&[...set].some(i=>uidOf(i)===c.orig))||(c.own&&[...set].some(i=>uidOf(i)===c.own))))cab.add(c)});
 const nome=i=>(i.p.marca?i.p.marca+' ':'')+i.p.modelo,agr={};[...set].forEach(i=>{const k=nome(i);agr[k]=(agr[k]||0)+(i.qty||1)});
 const plano={itens:Object.entries(agr).map(([n,q])=>({nome:n,qtd:q})),extras:[...set].filter(i=>!base.includes(i)).map(nome),cabos:cab.size,metros:+[...cab].reduce((a,c)=>a+(c.len||0)*(c.qty||1),0).toFixed(1),
  texto:'Excluir '+[...set].reduce((a,i)=>a+(i.qty||1),0)+' item(ns) e '+cab.size+' cabo(s)'+([...set].some(i=>!base.includes(i))?' (inclui itens ligados a ele: '+[...new Set([...set].filter(i=>!base.includes(i)).map(nome))].join(', ')+')':'')+'.'};
 if(o.simular)return{ok:true,simulado:true,plano};
 S.items=S.items.filter(i=>!set.has(i)&&!cab.has(i));syncOwned();return{ok:true,plano}}
/* Tipo do produto para troca por equivalente (mesma categoria funcional): as ligacoes continuam validas */
const TIPOS_PROD=[['cabo-hdmi',/hdmi/,1],['cabo-cat',/cat ?[56]|utp|u\/utp|f\/utp|rj-?45/,1],['cabo-coax',/coaxial|rg-?(6|59)/,1],['cabo-som',/som|[aá]udio|caixa|2x\d|speaker|falante|afwd|pp ?2x/,1],['cabo-eletrico',/el[eé]trico|pp ?\d|flex[ií]vel|\d ?mm/,1],
 ['multizona',/multi-?zona|multizona|multi-?r?room|multirroom|mutiroom|\bpmr-?\d+/],['receiver',/receiver/],['amplificador',/amplificador|pr[eé]-?amp|processador/],['caixa-acustica',/caixa ac[uú]stica|caixa de som|alto-?falante|\bspeaker\b|arandela de som|embutir/],['subwoofer',/subwoofer/],['soundbar',/soundbar|sound ?bar/],
 ['tv',/\btv\b|televis|\bpainel\b/],['apple-tv',/apple ?tv/],['decoder',/decoder/],['player',/\bdvd\b|blu-?ray|\bplayer\b|streamer/],['projetor',/projetor/],['matriz',/matri[zx]/],['camera',/c[âa]mera|camera/],['wifi-teto',/wi-?fi ?teto/],['wifi-parede',/wi-?fi ?parede/],['switch',/switch/],['nvr',/\bnvr\b|\bdvr\b|gravador/],['suporte',/suporte|bracket|pedestal/]];
function tipoProdutoCore(p){if(!p)return null;const t=txt(p),cabo=/^m(etros?)?$/i.test(p.un||'')||/^cabo/.test(t.trim())||/\bcabo\b/.test(t)&&/^m/i.test(p.un||'');
 for(const[k,re,c]of TIPOS_PROD){if(!!c!==cabo)continue;if(re.test(t))return k}
 return(cabo?'cabo-':'')+(p.cat||'x')+(p.sym&&!cabo?':'+p.sym:'')}
function produtosMesmoTipoCore(pi){const p=S.lib.find(x=>x.i===+pi);if(!p)return{err:'Produto não encontrado.'};const k=tipoProdutoCore(p),cab=k.startsWith('cabo');
 const l=S.lib.filter(x=>x.i!==p.i&&tipoProdutoCore(x)===k&&(!cab||(x.cat===p.cat||true))).map(x=>({i:x.i,marca:x.marca,modelo:x.modelo,desc:x.desc,un:x.un,cat:x.cat,preco:x.prod}));
 return{ok:true,tipo:k,atual:{i:p.i,marca:p.marca,modelo:p.modelo},opcoes:l}}
/* Troca o produto dos itens por outro do mesmo tipo, sem excluir nada: cabos e ligacoes ficam; cabos trocados sao recalculados */
function itensTrocarProdutoCore(sel,novoPi,o){o=o||{};sel=sel||{};const np=S.lib.find(x=>x.i===+novoPi);if(!np)return{err:'Produto novo não encontrado.'};
 if(sel.disc===undefined&&sel.sys===undefined&&sel.pi===undefined&&sel.amb===undefined&&sel.uids===undefined)return{err:'Diga quais itens trocar.'};
 const m=it=>(sel.disc===undefined||catI(it)===sel.disc)&&(sel.sys===undefined||(it.sys||null)===(sel.sys==null?null:+sel.sys))&&(sel.pi===undefined||String(it.p.i)===String(sel.pi))&&(sel.amb===undefined||(it.amb||'')===sel.amb)&&(sel.uids===undefined||sel.uids.includes(uidOf(it)));
 const its=S.items.filter(m);if(!its.length)return{err:'Nenhum item encontrado.'};
 const kn=tipoProdutoCore(np),ruins=its.filter(i=>tipoProdutoCore(i.p)!==kn);
 if(ruins.length&&!o.forcar)return{err:'Só dá para trocar por um produto do mesmo tipo ('+tipoProdutoCore(ruins[0].p)+'). O novo é '+kn+'.',tipoAtual:tipoProdutoCore(ruins[0].p),tipoNovo:kn};
 its.forEach(it=>{it.p=np;if(isCab(it))recCab(it);else if(it.pt)it.sym=np.sym});syncOwned();
 return{ok:true,trocados:its.length,novo:(np.marca?np.marca+' ':'')+np.modelo}}
/* Infraestrutura de rede: se ha aparelhos de rede e falta roteador e/ou switch (ou portas), sugere produtos da biblioteca; pura */
const ROT_RE=/roteador|router|gateway de rede|firewall/,SW_RE=/switch/;
function redeInfraSugerirCore(){
 const devs=S.items.filter(i=>!isCab(i)&&i.p&&needPt(i.p)&&!/^serv/i.test(i.p.un||'')),portas=devs.reduce((a,i)=>a+(i.qty||1),0);
 const tem=re=>S.items.filter(i=>!isCab(i)&&i.p&&re.test(txt(i.p)));
 const ports=p=>{const m=txt(p).match(/(\d+) ?(portas|ports|p\b|x ?gbe|-port)|(\d+)-?port/);return m?+(m[1]||m[3]):0};
 const sw=tem(SW_RE).filter(i=>!ROT_RE.test(txt(i.p))),rot=tem(ROT_RE),cap=sw.reduce((a,i)=>a+(ports(i.p)||0)*(i.qty||1),0);
 const sug=[],ps=S.lib.filter(p=>!isCab(p)&&!/^serv/i.test(p.un||'')&&p.cat!=='el');
 if(!portas)return{ok:true,portas:0,itens:[],texto:'Nenhum aparelho de rede no projeto.'};
 if(!rot.length){const c=ps.filter(p=>ROT_RE.test(txt(p))).sort((a,b)=>a.prod-b.prod);sug.push({tipo:'roteador',qtd:1,motivo:'Há '+portas+' ponto(s) de rede e nenhum roteador no orçamento.',opcoes:c.map(p=>({i:p.i,nome:(p.marca?p.marca+' ':'')+p.modelo,desc:p.desc,preco:p.prod}))})}
 if(!sw.length||cap<portas){const falta=Math.max(0,portas-cap),c=ps.filter(p=>SW_RE.test(txt(p))&&!ROT_RE.test(txt(p))).map(p=>({p,n:ports(p)})).sort((a,b)=>a.p.prod-b.p.prod);
  const ok=c.filter(x=>x.n>=falta);const ordem=(ok.length?ok:c).map(x=>({i:x.p.i,nome:(x.p.marca?x.p.marca+' ':'')+x.p.modelo,desc:x.p.desc,preco:x.p.prod,portas:x.n}));
  sug.push({tipo:'switch',qtd:1,motivo:sw.length?'Os switches do orçamento somam '+cap+' porta(s) para '+portas+' ponto(s) de rede (faltam '+falta+').':'Há '+portas+' ponto(s) de rede e nenhum switch no orçamento.',opcoes:ordem})}
 return{ok:true,portas,portasSwitch:cap,temRoteador:rot.length>0,temSwitch:sw.length>0,itens:sug,texto:sug.length?sug.map(x=>x.motivo).join(' '):'Roteador e switch atendem os '+portas+' ponto(s) de rede.'}}
function progSysFor(d){const m=S.progSys||{},v=m[d]!==undefined?m[d]:m['*'];const x=v?S.sys.find(y=>y.id===+v&&y.disc==='au'):null;return x?x.id:'prog'}
function programacaoSistemaDefinirCore(d,sysId){if(!d)return{err:'Diga a disciplina de origem (ex.: av, ti, el) ou * para todas.'};S.progSys=S.progSys||{};
 if(sysId==null||sysId===''){delete S.progSys[d];return{ok:true,sistema:null}}
 const x=S.sys.find(y=>y.id===+sysId);if(!x)return{err:'Sistema não encontrado.'};if(x.disc!=='au')return{err:'A programação é lançada na disciplina Automação: escolha (ou crie) um sistema dela.'};
 S.progSys[d]=x.id;return{ok:true,sistema:{id:x.id,name:x.name}}}
function programacaoSistemaPendenteCore(rows){const o={};(rows||S.rows||[]).forEach(r=>{if(r.pg&&!r.ig&&r.sys==='prog'&&r.from&&(r.c>0||r.cg>0))o[r.from]=(o[r.from]||0)+(r.c||0)});return Object.keys(o).map(d=>({disc:d,valor:o[d]}))}
function sistemaRemoverCore(id){const x=S.sys.find(y=>y.id===+id);if(!x)return{err:'Sistema não encontrado.'};const q=S.items.filter(i=>i.sys===x.id).length;
 S.items.forEach(i=>{if(i.sys===x.id)i.sys=null});S.sys=S.sys.filter(y=>y.id!==x.id);for(const k in S.pick)if(S.pick[k]===x.id)S.pick[k]=null;if(S.progSys)for(const k in S.progSys)if(S.progSys[k]===x.id)delete S.progSys[k];return{ok:true,removido:x,itensSemSistema:q}}
function sysOf(d){return S.sys.filter(x=>x.disc===d)}
function sysName(id){const x=S.sys.find(y=>y.id===id);return x?x.name:''}
function curSysOfDisc(d){const v=S.pick[d];return S.sys.some(x=>x.id===v&&x.disc===d)?v:null}
function curSysOf(a){const d=a&&a.cat;if(!d)return null;const v=S.pick[d];return S.sys.some(x=>x.id===v)?v:null}
const pcv=id=>Math.max(0,+$(id).value||0),pctf=n=>(n*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%',
 mcls=v=>v<0?'neg':'pos',afac=(im,n)=>{if(n<=0)return 1;let a=0;for(let k=1;k<=n;k++)a+=1/Math.pow(1+im,k);return a/n};
/* Núcleo financeiro (sem tela): P = {imp,car,sel,ent,par,ven,arq,altE (em %, entrada em R$), keep:'pct'|'val'} */
function marginCore(rows,P){
 let V=0,CMV=0,CS=0;const grp={},miss=new Set();
 rows.forEach(r=>{const p=r.p,vp=r.va||0,vs=(r.b||0)+r.c,cm=r.cm||0,cs=(r.ci||0)+r.cg;
  V+=vp+vs;CMV+=cm;CS+=cs;const k=r.d+'|'+(r.sys||''),g=grp[k]=grp[k]||{d:r.d,sys:r.sys,v:0,cm:0,cs:0};g.v+=vp+vs;g.cm+=cm;g.cs+=cs;
  if(!r.pg&&((p.prod>0&&!p.cp)||(r.qi>0&&p.inst>0&&!p.ci)||(r.qg>0&&p.prog>0&&!p.cg)))miss.add(p.marca+' '+p.modelo)});
 const c0=x=>Math.max(0,+x||0),imp=c0(P.imp)/100,car=c0(P.car)/100,sel=c0(P.sel)/100,n=Math.floor(c0(P.par)),ven=c0(P.ven)/100,arq=c0(P.arq)/100,polo=c0(P.polo)/100,
  im=Math.pow(1+sel,1/12)-1,entIn=c0(P.ent);
 let entR=entIn;const over=entIn>V&&V>0;if(n<=0||entR>V)entR=V;
 const ef=V?entR/V:1,ps=1-ef,af=afac(im,n),parc=V*ps,finR=ps*(1-af),carR=ps*car,t0=imp+ven+arq+polo,dR=t0+carR+finR;
 const dImp=V*imp,dCar=V*carR,dFin=V*finR,dVen=V*ven,dArq=V*arq,dPolo=V*polo,net=V-dImp-dCar-dFin-dVen-dArq-dPolo,mg=net-CMV-CS;
 const keepPct=P.keep==='pct',m0=V?mg/V:0,costs=CMV+CS,altE=Math.min(c0(P.altE),100)/100;
 const priceFor=(e,nn)=>{const k=t0+(nn>0?(1-e)*(car+(1-afac(im,nn))):0),den=keepPct?1-k-m0:1-k;return den>1e-9?(keepPct?costs:mg+costs)/den:null};
 return{af0:nn=>afac(im,nn),polo,dPolo,V,CMV,CS,grp,miss,imp,car,sel,n,ven,arq,im,entR,over,ef,ps,af,parc,finR,carR,t0,dR,dImp,dCar,dFin,dVen,dArq,net,mg,keepPct,m0,costs,altE,priceFor}}
/* Condicao de pagamento PADRAO (entrada % e parcelas no cartao; padrao 35% + 6x, em S.cfg.condPadrao) e alternativas que mantem EXATAMENTE a mesma margem de contribuicao (MC%) do orcamento.
   PADRAO: mesma MC% em todas as condicoes (o.manter='pct'; considera imposto, comissoes, taxa de cartao e custo do parcelamento pela Selic). o.manter='val' mantem o mesmo valor em R$ (a MC% cai em precos maiores). O preco dos itens (V) e o da condicao padrao.
   Base = preco de venda dos itens com a condicao padrao. Cada alternativa (entrada x parcelas, e a vista) devolve o preco ao cliente que preserva a margem (em R$, ou em % se P.keep==='pct'), entrada, parcela e a MC resultante.
   o.entPct/o.par trocam o padrao so nesta chamada; o.entradas/o.parcelas trocam a grade. */
function condicoesCore(rows,P,o){o=o||{};P=P||{};const pd=(S.cfg&&S.cfg.condPadrao)||{},c=x=>Math.max(0,+x||0);
 const ep=Math.min(100,o.entPct!==undefined?c(o.entPct):(pd.ent!==undefined?c(pd.ent):35)),np=Math.max(1,Math.floor(o.par!==undefined?c(o.par):(pd.par>0?pd.par:6)));
 const m0=marginCore(rows,P);if(!(m0.V>0))return{err:'Posicione itens no croqui para ver as condições de pagamento.'};
 const manter=o.manter==='val'?'val':'pct',m=marginCore(rows,Object.assign({},P,{ent:m0.V*ep/100,par:np,keep:manter})),min=mcMin(),mgBase=m.mg,V=m.V;
 const E=[...new Set([0,20,35,50,70,ep].concat(o.entradas||[]).map(x=>Math.min(100,c(x))))].filter(x=>x<100).sort((x,y)=>x-y),N=[...new Set([1,3,6,10,12,np].concat(o.parcelas||[]).map(x=>Math.max(1,Math.floor(c(x)))))].sort((x,y)=>x-y);
 const mk=(e,nn,id,pad)=>{const P1=m.priceFor(e,nn);if(P1===null)return{id,entPct:e*100,par:nn,viavel:false,padrao:pad};
  const k=m.t0+(nn>0?(1-e)*(m.car+(1-m.af0(nn))):0),mg=P1*(1-k)-m.costs,mc=P1?mg/P1*100:0,ent=nn>0?e*P1:P1;
  return{id,entPct:e*100,par:nn,viavel:true,padrao:pad,preco:P1,delta:P1-V,deltaPct:V?(P1-V)/V*100:0,entrada:ent,parcela:nn>0?P1*(1-e)/nn:0,mg,mcPct:mc,liberada:mc>=min-1e-9}};
 const cen=[];E.forEach(e=>N.forEach(nn=>cen.push(mk(e/100,nn,'e'+e+'x'+nn,Math.abs(e-ep)<1e-9&&nn===np))));
 const av=mk(1,0,'avista',false);
 return{ok:true,base:{entPct:ep,par:np,V,mg:mgBase,mcPct:V?mgBase/V*100:0,minimo:min},mantem:manter,cenarios:cen,avista:av}}
/* Especificador (arquiteto/designer) do orcamento: nome, contato e comissao (% da venda), que entra no calculo da margem como premissa P.arq.
   Comissao acima do limite (S.cfg.espMax, padrao 10%) so vale com aprovacao do admin gravada no projeto (valida so para o mesmo especificador e a mesma comissao).
   O cadastro de especificadores (banco) e uma lista fora do projeto; aqui o motor so valida e aplica ao projeto. */
const espMax=()=>{const v=+(S.cfg&&S.cfg.espMax);return v>0?v:10};
const espSig=e=>e?String(e.nome||'').trim().toLowerCase()+'|'+(+e.com||0):'';
function espDefinirCore(d){d=d||{};if(d.nome===undefined&&d.com===undefined&&!d.tel&&!d.email){S.espec=null;S.aprovEspec=null;S.pedidoEspec=null;return{ok:true,limpo:true}}
 const nome=String(d.nome||'').trim();if(!nome)return{err:'Informe o nome do especificador (arquiteto).'};
 const com=Number(String(d.com===undefined||d.com===''?0:d.com).replace(',','.'));if(!isFinite(com)||com<0||com>100)return{err:'Comissão inválida: use um percentual entre 0 e 100.'};
 const old=S.espec;S.espec={id:d.id||(old&&old.id)||('esp-'+Date.now().toString(36)),nome,empresa:String(d.empresa||'').trim(),cargo:String(d.cargo||'').trim(),tel:String(d.tel||'').trim(),email:String(d.email||'').trim(),obs:String(d.obs||'').trim(),com};
 if(S.aprovEspec&&S.aprovEspec.sig!==espSig(S.espec))S.aprovEspec=null;if(S.pedidoEspec&&S.pedidoEspec.sig!==espSig(S.espec))S.pedidoEspec=null;
 return{ok:true,espec:S.espec,acima:com>espMax()+1e-9,limite:espMax()}}
/* Cadastro de especificador (registro do banco de especificadores): normaliza e valida. Nao mexe no projeto.
   Campos: nome (completo), empresa, cargo, tels[] (ou tel), email, site, instagram (@perfil), endereco, orcou2a (orcou nos ultimos 2 anos, vindo da planilha historica; depois e calculado dos orcamentos), origem, nasc (AAAA-MM-DD), rt (% de RT/comissao padrao sugerida), socios[] (ids de outros especificadores da mesma empresa), obs. */
function espNormalizarCore(d){d=d||{};const nome=String(d.nome||'').trim();if(!nome)return{err:'Informe o nome completo.'};
 const email=String(d.email||'').trim();if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return{err:'E-mail inválido.'};
 let nasc=String(d.nasc||'').trim();if(nasc){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(nasc),dt=m&&new Date(nasc+'T00:00:00Z');if(!m||isNaN(dt)||dt.getUTCMonth()+1!==+m[2]||dt.getUTCDate()!==+m[3]||+m[1]<1900||dt>new Date())return{err:'Data de nascimento inválida (use AAAA-MM-DD).'}}
 const rtRaw=d.rt===undefined||d.rt===null||d.rt===''?null:Number(String(d.rt).replace(',','.'));if(rtRaw!==null&&(!isFinite(rtRaw)||rtRaw<0||rtRaw>100))return{err:'% de RT inválido: use um valor entre 0 e 100.'};
 const tels=[...new Set((Array.isArray(d.tels)?d.tels:[d.tel]).map(x=>String(x||'').trim()).filter(Boolean))];
 const id=d.id||('esp-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5));
 const socios=[...new Set((d.socios||[]).map(String).filter(x=>x&&x!==id))];
 const insta=(()=>{let x=String(d.instagram||'').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i,'').replace(/[\/?#].*$/,'').replace(/^@+/,'').replace(/\s+/g,'');return x?'@'+x.toLowerCase():''})();
 let site=String(d.site||'').trim();if(site&&!/^https?:\/\//i.test(site))site='https://'+site.replace(/^\/+/,'');
 return{ok:true,esp:{id,nome,empresa:String(d.empresa||'').trim(),cargo:String(d.cargo||'').trim(),tels,email,site,instagram:insta,endereco:String(d.endereco||'').replace(/\u00a0/g,' ').trim(),nasc,rt:rtRaw,socios,orcou2a:!!d.orcou2a,origem:String(d.origem||'').trim(),obs:String(d.obs||'').trim()}}}
/* Aplica um cadastro na lista (retorna nova lista) e liga sócios nos dois sentidos (se A tem B como sócio, B passa a ter A). */
function espSalvarNaLista(lista,d){const r=espNormalizarCore(d);if(r.err)return r;let L=(lista||[]).map(x=>Object.assign({},x));const i=L.findIndex(x=>x.id===r.esp.id);
 if(i>=0)L[i]=r.esp;else{if(L.some(x=>x.nome.toLowerCase()===r.esp.nome.toLowerCase()&&x.email.toLowerCase()===r.esp.email.toLowerCase()))return{err:'Já existe um especificador com esse nome e e-mail.'};L.push(r.esp)}
 L.forEach(x=>{if(x.id===r.esp.id)return;const tem=r.esp.socios.includes(x.id),tinha=(x.socios||[]).includes(r.esp.id);if(tem&&!tinha)x.socios=[...(x.socios||[]),r.esp.id];if(!tem&&tinha)x.socios=x.socios.filter(y=>y!==r.esp.id)});
 return{ok:true,lista:L,esp:r.esp}}
function espExcluirDaLista(lista,id){return(lista||[]).filter(x=>x.id!==id).map(x=>Object.assign({},x,{socios:(x.socios||[]).filter(y=>y!==id)}))}
/* Cadastro de CLIENTES (compraram na Smart4You ou orcaram e nao compraram, para acoes futuras). Funcoes puras; a lista fica fora do projeto.
   Campos: tipo 'pf'|'pj', nome (ou razao social), doc (CPF/CNPJ, opcional mas validado), tels[], email, endereco, obras[{nome,endereco}], especId, origem, nasc (pf), obs, consentimento{marketing:boolean,quando}. */
const docDig=x=>String(x||'').replace(/\D/g,'');
function cpfOk(d){d=docDig(d);if(d.length!==11||/^(\d)\1+$/.test(d))return false;for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+d[i]*(t+1-i);if((s*10%11)%10!==+d[t])return false}return true}
function cnpjOk(d){d=docDig(d);if(d.length!==14||/^(\d)\1+$/.test(d))return false;const f=n=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=+d[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};return f(12)===+d[12]&&f(13)===+d[13]}
function cliNormalizarCore(d){d=d||{};const nome=String(d.nome||'').trim();if(!nome)return{err:'Informe o nome (ou razão social) do cliente.'};
 const tipo=d.tipo==='pj'?'pj':'pf',dd=docDig(d.doc);if(dd&&!(tipo==='pf'?cpfOk(dd):cnpjOk(dd)))return{err:(tipo==='pf'?'CPF':'CNPJ')+' inválido.'};
 const email=String(d.email||'').trim();if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return{err:'E-mail inválido.'};
 const tels=[...new Set((Array.isArray(d.tels)?d.tels:[d.tel]).map(x=>String(x||'').trim()).filter(Boolean))];
 const nasc=String(d.nasc||'').trim();if(nasc&&!(/^\d{4}-\d{2}-\d{2}$/.test(nasc)&&!isNaN(new Date(nasc+'T00:00:00Z'))))return{err:'Data de nascimento inválida (use AAAA-MM-DD).'};
 const obras=(d.obras||[]).map(o=>({nome:String(o&&o.nome||'').trim(),endereco:String(o&&o.endereco||'').trim()})).filter(o=>o.nome||o.endereco);
 const c=d.consentimento||{};
 return{ok:true,cli:{id:d.id||('cli-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)),tipo,nome,doc:dd,tels,email,endereco:String(d.endereco||'').trim(),obras,especId:d.especId||'',origem:String(d.origem||'').trim(),nasc,obs:String(d.obs||'').trim(),consentimento:{marketing:!!c.marketing,quando:c.marketing?(c.quando||new Date().toISOString()):''}}}}
function cliSalvarNaLista(lista,d){const r=cliNormalizarCore(d);if(r.err)return r;const L=(lista||[]).map(x=>Object.assign({},x)),i=L.findIndex(x=>x.id===r.cli.id);
 if(r.cli.doc&&L.some(x=>x.id!==r.cli.id&&x.doc===r.cli.doc))return{err:'Já existe um cliente com esse '+(r.cli.tipo==='pf'?'CPF':'CNPJ')+'.'};
 if(i>=0)L[i]=r.cli;else L.push(r.cli);return{ok:true,lista:L,cli:r.cli}}
/* Situacao e resumo do cliente a partir dos orcamentos dele [{id,data(AAAA-MM-DD),valor,situacao}].
   cliente = ao menos 1 orcamento Aprovado/Vendido; prospect = tem orcamentos e nenhum aprovado (para acoes futuras); novo = sem orcamentos. */
/* Etapas do funil comercial do orcamento (definidas pelo dono). "Perdido" fica fora do funil (orcamento encerrado sem venda).
   Venda = a partir de "Assinado". Bloqueios de margem/comissao valem para avancar a partir de "Fechamento". */
const ETAPAS=['Contato frio','Reunião','Primeiro orçamento','Orçamento ajustado','Negociação','Fechamento','Assinado','Pago','Execução de obra','Entregue'],ETAPA_PERDIDO='Perdido',ETAPA_VENDA=6,ETAPA_TRAVA=5;
const etKey=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function etapaInfoCore(sit){const k=etKey(sit),i=ETAPAS.findIndex(e=>etKey(e)===k);
 if(i>=0)return{etapa:ETAPAS[i],idx:i,noFunil:true,venda:i>=ETAPA_VENDA,perdido:false,aberta:i<ETAPA_VENDA,proxima:ETAPAS[i+1]||null};
 if(/^(perdid|recusad|cancelad|declinad)/.test(k))return{etapa:ETAPA_PERDIDO,idx:-1,noFunil:false,venda:false,perdido:true,aberta:false,proxima:null};
 if(/^(aprovad|vendid|contratad)/.test(k))return{etapa:'Assinado',idx:ETAPA_VENDA,noFunil:true,venda:true,perdido:false,aberta:false,proxima:ETAPAS[ETAPA_VENDA+1],legado:true};
 if(/^(em elabora|enviad|em revis)/.test(k))return{etapa:'Primeiro orçamento',idx:2,noFunil:true,venda:false,perdido:false,aberta:true,proxima:ETAPAS[3],legado:true};
 return{etapa:ETAPAS[0],idx:0,noFunil:true,venda:false,perdido:false,aberta:true,proxima:ETAPAS[1],legado:true}}
/* Pode mover o orcamento para a etapa 'para'? Regras do dono:
   - so avanca uma etapa por vez (Contato frio pode ir a Reuniao ou a Primeiro orcamento; Primeiro orcamento pode ir a Negociacao sem ajuste; Orcamento ajustado e opcional);
   - Reuniao: precisa de reuniao marcada (ctx.reuniao.data);
   - Orcamento ajustado: so existe como revisao do primeiro (ctx.revisao >= 2);
   - Fechamento: precisa de DATA PARA ASSINAR O CONTRATO (ctx.dataAssinatura) e margem + comissao liberadas (vl = vendaLiberada);
   - Assinado: contrato assinado no DocuSign (ctx.contrato.docusignId com status concluido) ou arquivo assinado anexado (ctx.contrato.arquivo), ou admin (ctx.adminOk);
   - Pago: SO o financeiro (ctx.perfil==='financeiro'; admin tambem) — com data e forma de recebimento (ctx.pagamento);
   - Execucao de obra: passa para a area tecnica (exige Pago);
   - Entregue: so com o checklist de entrega de obra anexado (ctx.checklistEntrega) ou admin com senha (ctx.adminOk);
   - voltar etapa e livre ate Pago; de Pago em diante so admin; Perdido ate Fechamento (depois so admin).
   Devolve {ok} ou {err,exige,bloqueado}. */
const ETAPA_PROX={0:[1,2],1:[2],2:[3,4],3:[4],4:[5],5:[6],6:[7],7:[8],8:[9]};
function podeMoverEtapaCore(de,para,vl,ctx){ctx=ctx||{};const a=etapaInfoCore(de),b=etapaInfoCore(para),adm=ctx.adminOk===true||ctx.perfil==='admin',nao=(err,exige)=>({err,exige,bloqueado:true});
 if(b.perdido){if(a.perdido)return{ok:true};return a.idx>ETAPA_TRAVA&&!adm?nao('Depois de Fechamento só o admin pode marcar o orçamento como Perdido.','admin'):{ok:true}}
 if(!a.perdido&&b.idx<=a.idx){return a.idx>=7&&b.idx<a.idx&&!adm?nao('Voltar uma etapa depois de “Pago” só o admin pode fazer.','admin'):{ok:true}}
 const orig=a.perdido?0:a.idx;if(a.perdido&&!adm)return nao('Reabrir um orçamento Perdido: use a etapa Contato frio, Reunião ou Primeiro orçamento (ou peça ao admin).','ordem');
 if(!adm&&!(ETAPA_PROX[orig]||[]).includes(b.idx))return nao('Avance uma etapa por vez: de “'+ETAPAS[orig]+'” o próximo passo é “'+(ETAPAS[(ETAPA_PROX[orig]||[])[0]]||'—')+'”.','ordem');
 if(b.idx===1&&!(ctx.reuniao&&ctx.reuniao.data))return nao('“Reunião” só existe com uma reunião marcada: informe a data e a hora.','reuniao');
 if(b.idx===3&&!(+ctx.revisao>=2))return nao('“Orçamento ajustado” é a revisão do primeiro orçamento: crie a Revisão 02 antes.','revisao');
 if(b.idx===5&&!ctx.dataAssinatura)return nao('Sem data marcada para assinar o contrato não pode haver “Fechamento”: informe a data de assinatura.','dataAssinatura');
 if(b.idx>=ETAPA_TRAVA&&vl&&vl.ok===false){const m=vl.margemOk===false,e=vl.espec&&vl.espec.ok===false;return nao('Não é possível avançar para “'+b.etapa+'”: '+(m&&e?'margem de contribuição abaixo do mínimo e comissão do especificador acima do limite, ambas sem aprovação do admin.':m?'margem de contribuição abaixo do mínimo sem aprovação do admin.':'comissão do especificador acima do limite sem aprovação do admin.'),'margem')}
 if(b.idx===6&&!adm){const c=ctx.contrato||{};if(!((c.docusignId&&/conclu|complet|signed|assinad/i.test(String(c.docusignStatus||'')))||c.arquivo))return nao('“Assinado” só depois da assinatura do contrato no DocuSign (envelope concluído) ou com o contrato assinado anexado.','contrato')}
 if(b.idx===7&&!(ctx.perfil==='financeiro'||adm))return nao('Só o financeiro pode marcar o orçamento como “Pago” (cartão passado ou depósito confirmado).','financeiro');
 if(b.idx===7&&!(ctx.pagamento&&ctx.pagamento.data))return nao('Informe a data e a forma do recebimento (cartão ou depósito) para marcar “Pago”.','pagamento');
 if(b.idx===9&&!(ctx.checklistEntrega||adm))return nao('“Entregue” só com o checklist de entrega de obra anexado (ou com a senha do admin).','checklist');
 return{ok:true}}
const SIT_VENDA={test:x=>etapaInfoCore(x).venda},SIT_PERDA={test:x=>etapaInfoCore(x).perdido};
function cliResumoCore(orcs){const L=(orcs||[]).filter(o=>o&&o.id!==undefined),cmp=(a,b)=>String(b.data||'').localeCompare(String(a.data||'')),vendas=L.filter(o=>SIT_VENDA.test(String(o.situacao||''))).sort(cmp),todos=L.slice().sort(cmp);
 const abertos=L.filter(o=>!SIT_VENDA.test(String(o.situacao||''))&&!SIT_PERDA.test(String(o.situacao||'')));
 return{situacao:vendas.length?'cliente':L.length?'prospect':'novo',nOrcamentos:L.length,nCompras:vendas.length,totalComprado:vendas.reduce((s,o)=>s+(+o.valor||0),0),totalOrcado:L.reduce((s,o)=>s+(+o.valor||0),0),
  ultimoOrcamento:todos[0]||null,ultimaCompra:vendas[0]||null,emAberto:abertos.length,
  semRetorno:!vendas.length&&L.length>0&&abertos.length===0}}
/* Numero do orcamento: CAV-MMAAAA-NOMESOBRENOME (primeiro e ultimo nome do cliente, sem acento, maiusculo, sem espacos). Ex.: CAV-122026-ANDREFERREIRA.
   Se ja existir o mesmo numero (mesmo cliente no mesmo mes), acrescenta -2, -3... A revisao e separada (Revisao 01, 02...). data: Date ou 'AAAA-MM-DD'. */
function numeroOrcamentoCore(cliente,data,existentes){const sem=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z\s'-]/g,' ').replace(/['-]/g,'').toUpperCase();
 const w=sem(cliente).split(/\s+/).filter(Boolean);if(!w.length)return{err:'Informe o nome do cliente para gerar o número.'};
 const part=new Set(['DE','DA','DO','DAS','DOS','E']),ws=w.filter(x=>!part.has(x)),nm=ws.length>1?ws[0]+ws[ws.length-1]:(ws[0]||w[0]);
 let d=data instanceof Date?data:new Date(String(data||'').length===10?data+'T12:00:00':data||Date.now());if(isNaN(d))d=new Date();
 const base='CAV-'+String(d.getMonth()+1).padStart(2,'0')+d.getFullYear()+'-'+nm,ex=new Set((existentes||[]).map(x=>String(x).toUpperCase()));
 let n=base,i=1;while(ex.has(n)){i++;n=base+'-'+i}return{ok:true,numero:n,base}}
/* Polo Alphaville: deducao/comissao paga SEMPRE que houver arquiteto responsavel (S.espec). Percentual sobre a venda: padrao 1% (S.cfg.poloPct, so o admin altera); entra no calculo como premissa P.polo.
   Sem arquiteto no orcamento nao ha polo. */
const poloPct=()=>{if(!S.espec)return 0;const v=S.cfg&&S.cfg.poloPct;return v===undefined||v===null||v===''?1:Math.max(0,+v||0)};
/* Follow-up do orcamento: data prevista (+ hora e nota) para o vendedor responsavel retomar o contato; vira alarme (e-mail e WhatsApp/push) quando houver servidor.
   fu = {data:'AAAA-MM-DD', hora:'HH:MM'(opcional), nota, resp (vendedor responsavel), canais:{email,whatsapp,push}, feito:boolean, feitoEm}. Funcoes puras. */
const FU_ETAPA_DIAS={'Primeiro orçamento':3,'Orçamento ajustado':3,'Negociação':2,'Reunião':0};
const fuHoje=h=>{const d=h instanceof Date?h:new Date(h||Date.now());const z=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())};
function followUpDefinirCore(d,agora){d=d||{};const hoje=fuHoje(agora);if(!d.data&&!d.nota&&!d.hora)return{ok:true,fu:null,limpo:true};
 const data=String(d.data||'').trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(data)||isNaN(new Date(data+'T12:00:00Z'))||new Date(data+'T12:00:00Z').toISOString().slice(0,10)!==data)return{err:'Data de follow-up inválida (use AAAA-MM-DD).'};
 if(data<hoje&&!d.permitirPassado)return{err:'A data do follow-up não pode estar no passado.'};
 const hora=String(d.hora||'').trim();if(hora&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora))return{err:'Hora inválida (use HH:MM).'};
 const c=d.canais||{};return{ok:true,fu:{data,hora,nota:String(d.nota||'').trim(),resp:String(d.resp||'').trim(),canais:{email:c.email!==false,whatsapp:c.whatsapp!==false,push:c.push!==false},feito:false,feitoEm:''}}}
/* situacao do follow-up em relacao a "agora": atrasado | hoje | proximo (<=3 dias) | futuro | feito | sem */
function followUpStatusCore(fu,agora){if(!fu||!fu.data)return{status:'sem',dias:null};if(fu.feito)return{status:'feito',dias:null};
 const hoje=fuHoje(agora),dias=Math.round((new Date(fu.data+'T12:00:00Z')-new Date(hoje+'T12:00:00Z'))/864e5);
 return{status:dias<0?'atrasado':dias===0?'hoje':dias<=3?'proximo':'futuro',dias}}
/* sugestao de data conforme a etapa: Primeiro orcamento/Ajustado +3 dias, Negociacao +2, Fechamento = 1 dia antes da assinatura (ou null) */
function followUpSugeridoCore(etapa,agora,dataAssinatura){const e=etapaInfoCore(etapa).etapa,add=(h,n)=>{const d=new Date(h+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)},hoje=fuHoje(agora);
 if(e==='Fechamento'&&dataAssinatura){const x=add(dataAssinatura,-1);return x>=hoje?x:hoje}
 return FU_ETAPA_DIAS[e]!==undefined?add(hoje,FU_ETAPA_DIAS[e]):null}
/* texto do lembrete (e-mail/WhatsApp) para o vendedor responsavel; sem valores nem margens */
function followUpTextoCore(fu,o){o=o||{};if(!fu||!fu.data)return{err:'Sem follow-up marcado.'};const [y,m,d]=fu.data.split('-'),q=d+'/'+m+'/'+y+(fu.hora?' às '+fu.hora:'');
 return{assunto:'Follow-up '+q+' — '+(o.cliente||'cliente')+(o.numero?' ('+o.numero+')':''),
  texto:'Lembrete de follow-up'+(fu.resp?' para '+fu.resp:'')+'\n\nCliente: '+(o.cliente||'—')+(o.obra?'\nObra: '+o.obra:'')+(o.numero?'\nOrçamento: '+o.numero:'')+(o.etapa?'\nEtapa: '+o.etapa:'')+'\nData: '+q+(fu.nota?'\nObservação: '+fu.nota:'')}}
/* arquivo de calendario (.ics) do follow-up: abre no Calendario do Mac/iPhone/Google com alarme 1 dia antes e na hora */
function followUpIcsCore(fu,o){o=o||{};if(!fu||!fu.data)return{err:'Sem follow-up marcado.'};const t=followUpTextoCore(fu,o),dt=fu.data.replace(/-/g,''),esc=x=>String(x).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,'\\$&');
 const hh=fu.hora?fu.hora.replace(':','')+'00':null,uid=(o.numero||'orc')+'-fu-'+dt+'@smart4you';
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Smart4You//Orcamentos//PT','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),
  hh?'DTSTART:'+dt+'T'+hh:'DTSTART;VALUE=DATE:'+dt,hh?'DURATION:PT30M':'DURATION:P1D','SUMMARY:'+esc(t.assunto),'DESCRIPTION:'+esc(t.texto),
  'BEGIN:VALARM','TRIGGER:-PT0M','ACTION:DISPLAY','DESCRIPTION:'+esc(t.assunto),'END:VALARM','BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:'+esc('Amanhã: '+t.assunto),'END:VALARM','END:VEVENT','END:VCALENDAR'];
 return{ok:true,nome:(o.numero||'followup')+'-followup.ics',ics:L.join('\r\n')}}
/* percentual de comissao do especificador a usar como P.arq */
const espPct=()=>S.espec?(+S.espec.com||0):0;
function espLiberada(o){o=o||{};const e=S.espec,lim=espMax();if(!e)return{tem:false,com:0,limite:lim,acima:false,aprovada:false,pendente:false,ok:true};
 const com=+e.com||0,acima=com>lim+1e-9,a=S.aprovEspec||null,sigOk=!!(a&&a.sig===espSig(e)),aprovada=acima&&sigOk&&o.seloEspecOk!==false;
 return{tem:true,nome:e.nome,com,limite:lim,acima,aprovada,pendente:acima&&!aprovada,ok:!acima||aprovada,aprov:a,aprovInvalida:!!(a&&(!sigOk||o.seloEspecOk===false)),pedido:S.pedidoEspec||null}}
function pedirAprovacaoEspecCore(o){o=o||{};const e=S.espec,f=x=>x.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 if(!e)return{err:'Não há especificador neste orçamento.'};const com=+e.com||0,lim=espMax();if(!(com>lim+1e-9))return{err:'A comissão de '+f(com)+'% não passa do limite de '+f(lim)+'%: não precisa de aprovação.'};
 S.pedidoEspec={sig:espSig(e),quando:new Date().toISOString(),quem:o.quem||''};
 return{ok:true,assunto:'Aprovação de comissão de especificador — '+(o.cliente||'cliente')+(o.obra?' ('+o.obra+')':''),
  texto:'Preciso da sua aprovação para uma comissão de especificador acima do limite.\n\nCliente: '+(o.cliente||'—')+(o.obra?'\nObra: '+o.obra:'')+'\nEspecificador: '+e.nome+(e.empresa?' ('+e.empresa+')':'')+'\nComissão: '+f(com)+'% (limite '+f(lim)+'%)'+(o.quem?'\nSolicitante: '+o.quem:'')+'\n\nSegue em anexo o arquivo do projeto. Abra-o no sistema, aprove (ou não) e me devolva o arquivo.'}}
function aprovarEspecCore(o){o=o||{};const e=S.espec;if(!e)return{err:'Não há especificador neste orçamento.'};const com=+e.com||0,lim=espMax();
 if(!(com>lim+1e-9))return{err:'Não há o que aprovar: a comissão não passa do limite.'};if(!String(o.por||'').trim())return{err:'Informe quem aprova.'};
 S.aprovEspec={sig:espSig(e),com,limite:lim,por:String(o.por).trim(),nota:String(o.nota||'').trim(),quando:new Date().toISOString(),selo:o.selo||''};S.pedidoEspec=null;return{ok:true,aprov:S.aprovEspec}}
function revogarAprovacaoEspecCore(){const t=!!S.aprovEspec;S.aprovEspec=null;return{ok:true,tinha:t}}
/* Condicao ESCOLHIDA pelo cliente: o preco da proposta passa a ser o da condicao (mesma margem da empresa) e todos os valores de venda sao reescalados
   proporcionalmente para fechar exatamente nesse total (para anexar a proposta ao contrato). Retorna o fator e os dados de pagamento.
   Nao grava nada: a tela guarda estado.condEscolhida = {entPct,par,preco,fator,quando,por}. */
function condEscolhidaCore(rows,P,o){o=o||{};const r=condicoesCore(rows,P,o.base||{});if(r.err)return r;
 const ep=+o.entPct,np=Math.floor(+o.par);const avista=o.avista===true||(np===0);
 const c=avista?r.avista:r.cenarios.find(x=>Math.abs(x.entPct-ep)<1e-9&&x.par===np);
 if(!c)return{err:'Condição não encontrada na grade: use uma entrada e um número de parcelas oferecidos.'};if(!c.viavel)return{err:'Condição inviável com as premissas atuais.'};
 const min=mcMin();if(!c.liberada)return{err:'Esta condição deixa a margem de contribuição abaixo do mínimo ('+min+'%): precisa de aprovação do admin.',abaixoMinimo:true,mcPct:c.mcPct};
 return{ok:true,entPct:avista?100:c.entPct,par:avista?0:c.par,avista,preco:c.preco,fator:r.base.V?c.preco/r.base.V:1,entrada:c.entrada,parcela:c.parcela,mg:c.mg,mcPct:c.mcPct,baseV:r.base.V}}
/* Reescala uma lista de valores (R$) para somar exatamente alvo (centavos), pelo metodo do maior resto: sem sobra nem falta de centavos. */
function escalarValoresCore(vals,alvo){const v=(vals||[]).map(x=>Math.max(0,+x||0)),tot=v.reduce((a,b)=>a+b,0),T=Math.round((+alvo||0)*100);if(!v.length)return[];
 if(!(tot>0))return v.map(()=>0);const ex=v.map(x=>x/tot*T),fl=ex.map(Math.floor);let falta=T-fl.reduce((a,b)=>a+b,0);
 ex.map((x,i)=>({i,r:x-fl[i]})).sort((a,b)=>b.r-a.r||a.i-b.i).slice(0,Math.max(0,falta)).forEach(o=>fl[o.i]++);return fl.map(x=>x/100)}
/* Margem de contribuicao e liberacao da venda (sem tela). Minimo em S.cfg.mcMin (padrao 25%). Abaixo do minimo a venda so e liberada com aprovacao do admin gravada no projeto (S.aprov),
   valida apenas para os mesmos valores (assinatura); qualquer mudanca de preco, custo ou premissa invalida a aprovacao. O selo (assinatura do admin) e gerado e conferido pela tela. */
const mcMin=()=>{const v=+(S.cfg&&S.cfg.mcMin);return v>0?v:25};
function mcCore(rows,P){const m=marginCore(rows,P);return{V:m.V,mg:m.mg,mcPct:m.V?m.mg/m.V*100:0,sig:[m.V,m.mg,m.CMV,m.CS].map(x=>Math.round(x*100)).join(':')}}
function vendaLiberada(rows,P,o){o=o||{};const m=mcCore(rows,P),min=mcMin(),abaixo=m.V>0&&m.mcPct<min-1e-9,a=S.aprov||null,sigOk=!!(a&&a.sig===m.sig),aprovada=abaixo&&sigOk&&o.seloOk!==false;
 const ea=espLiberada(o);return{V:m.V,mg:m.mg,mcPct:m.mcPct,sig:m.sig,minimo:min,abaixo,aprovada,pendente:abaixo&&!aprovada,ok:(!abaixo||aprovada)&&ea.ok,margemOk:!abaixo||aprovada,espec:ea,aprov:a,aprovInvalida:!!(a&&(!sigOk||o.seloOk===false)),pedido:S.pedidoAprov||null}}
function pedirAprovacaoCore(rows,P,o){o=o||{};const m=mcCore(rows,P),min=mcMin(),f=x=>x.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 if(!(m.V>0&&m.mcPct<min-1e-9))return{err:'A margem de contribuição está em '+f(m.mcPct)+'% (mínimo '+f(min)+'%): não precisa de aprovação.'};
 S.pedidoAprov={sig:m.sig,quando:new Date().toISOString(),quem:o.quem||''};
 const assunto='Aprovação de desconto — '+(o.cliente||'cliente')+(o.obra?' ('+o.obra+')':''),
  texto='Preciso da sua aprovação para uma venda abaixo da margem de contribuição mínima.\n\nCliente: '+(o.cliente||'—')+(o.obra?'\nObra: '+o.obra:'')+'\nValor da venda: R$ '+f(m.V)+'\nMargem de contribuição: '+f(m.mcPct)+'% (mínimo '+f(min)+'%)'+(o.quem?'\nSolicitante: '+o.quem:'')+'\n\nSegue em anexo o arquivo do projeto. Abra-o no sistema, aprove (ou não) e me devolva o arquivo.';
 return{ok:true,sig:m.sig,mcPct:m.mcPct,V:m.V,minimo:min,assunto,texto}}
function aprovarMargemCore(rows,P,o){o=o||{};const m=mcCore(rows,P),min=mcMin();
 if(!(m.V>0&&m.mcPct<min-1e-9))return{err:'Não há o que aprovar: a margem de contribuição não está abaixo do mínimo.'};
 if(!String(o.por||'').trim())return{err:'Informe quem aprova.'};
 S.aprov={sig:m.sig,mcPct:m.mcPct,V:m.V,minimo:min,por:String(o.por).trim(),nota:String(o.nota||'').trim(),quando:new Date().toISOString(),selo:o.selo||''};S.pedidoAprov=null;return{ok:true,aprov:S.aprov}}
function revogarAprovacaoCore(){const t=!!S.aprov;S.aprov=null;return{ok:true,tinha:t}}
/* Núcleo do pedido de compras (sem tela): produtos do orçamento → grupos fornecedor/estágio com custo */
function purchList(rows){const g={};(rows||[]).forEach(r=>{const p=r.p;if(r.pg||r.prj||/^serv/i.test(p.un)||!(p.prod>0||p.cp>0))return;const k=p.i,x=g[k]=g[k]||{p,q:0};x.q+=r.q});return Object.values(g)}
function purchCore(L,byF){const A={};
 L.forEach(x=>{const a=byF?x.p.fo:x.p.es,b=byF?x.p.es:x.p.fo;((A[a]=A[a]||{})[b]=A[a][b]||[]).push(x)});
 const ka=Object.keys(A).sort((a,b)=>byF?a.localeCompare(b):estIdx(a)-estIdx(b)||a.localeCompare(b));
 let G=0,n=0;const cs=x=>x.q*x.p.cp,sum=a=>a.reduce((s,x)=>s+cs(x),0);
 const groups=ka.map(a=>{const kb=Object.keys(A[a]).sort((x,y)=>byF?estIdx(x)-estIdx(y)||x.localeCompare(y):x.localeCompare(y));
  const ta=kb.reduce((s,b)=>s+sum(A[a][b]),0);G+=ta;
  const subs=kb.map(b=>{const it=A[a][b].sort((x,y)=>x.p.marca.localeCompare(y.p.marca)||x.p.modelo.localeCompare(y.p.modelo));it.forEach(x=>{n+=x.q});return{b,total:sum(it),items:it.map(x=>({p:x.p,q:x.q,custo:cs(x)}))}});
  return{a,total:ta,subs}});
 return{groups,G,n}}
const rowV=r=>(r.va||0)+(r.b||0)+r.c;
/* Formato do arquivo de projeto (sem tela) */
function pjPack(inp,plans){
 return{app:'orcamento-croqui',v:2,saved:new Date().toISOString(),inp,plans,pi:S.pi,pavs:S.pavs,proj:S.proj,leg:S.leg,hubs:S.hubs,hid:S.hid,hseq:S.hseq,sys:S.sys,sid:S.sid,pick:S.pick,progSys:S.progSys||{},mqPref:S.mqPref||{},linkCab:S.linkCab||{},sup:[...S.sup],ntlNo:S.ntlNo,ambs:S.ambs,wps:S.wps,ipNo:S.ipNo,lib:S.lib,items:S.items.map(i=>Object.assign({},i,{p:i.p.i})),aprov:S.aprov||null,espec:S.espec||null,aprovEspec:S.aprovEspec||null,pedidoEspec:S.pedidoEspec||null,pedidoAprov:S.pedidoAprov||null,gord:S.gord||null}}
/* Restaura o estado a partir do arquivo de projeto (sem tela); np = plantas já decodificadas */
function pjRestore(d,np){
 S.plans=np;S.pi=Math.min(Math.max(d.pi||0,0),np.length-1);S.pavs=d.pavs||{};S.proj=Object.assign(PJD(),d.proj||{});S.regA=null;S.regN=null;
 S.lib=d.lib||[];S.oldLib=null;if(d.leg)S.leg=d.leg;S.hubs=d.hubs||[];S.hid=d.hid||0;S.hseq=d.hseq||{QA:0,CAV:0,CTI:0};S.sys=d.sys||[];S.sid=d.sid||0;S.pick=d.pick||{};S.progSys=d.progSys||{};S.mqPref=d.mqPref||{};S.linkCab=d.linkCab||{};S.sup=new Set(d.sup||[]);S.ntlNo=d.ntlNo||{};S.ambs=d.ambs||[];S.wps=d.wps||[];S.ipNo=d.ipNo||{};
 S.lib.forEach(p=>{if(p.sym==='keypad')p.sym=symOf(p)});
 S.items=(d.items||[]).map(i=>Object.assign({},i,{p:S.lib[i.p]})).filter(i=>i.p);S.items.forEach(i=>{if(i.sym==='keypad')i.sym=i.p.sym});
 S.aprov=d.aprov||null;S.pedidoAprov=d.pedidoAprov||null;S.espec=d.espec||null;S.aprovEspec=d.aprovEspec||null;S.pedidoEspec=d.pedidoEspec||null;S.gord=d.gord||null;
 S.act=null;S.tmp=[];S.cal=[];S.mode='';S.cat='';S.lastDel=null;S.ptMin=false;S.ptLast=0;}
/* Atualiza os itens do projeto com a biblioteca nova (S.oldLib = a do projeto; S.lib = a planilha nova); pura, sem tela */
function pjUpdCore(){
 const k=p=>(p.marca+'|'+p.modelo+'|'+p.desc).toLowerCase(),k2=p=>(p.marca+'|'+p.modelo).toLowerCase(),m1={},m2={};S.lib.forEach(p=>{m1[k(p)]=m1[k(p)]||p;m2[k2(p)]=m2[k2(p)]||p});
 const find=o=>o&&(m1[k(o)]||m2[k2(o)]);let ok=0,miss=[];
 S.items.forEach(it=>{const n=find(it.p);if(n){it.p=n;ok++}else miss.push(it.p.marca+' '+it.p.modelo);if(it.ptp!==undefined){const x=find(S.oldLib[it.ptp]);if(x)it.ptp=x.i}});
 S.hubs.forEach(h=>{if(h.ptn&&h.ptn!=='no'){const x=find(S.oldLib[h.ptn.p]);if(x)h.ptn={p:x.i}}});
 S.oldLib=S.lib;return{ok,miss}}
/* ===== Comparativo com a versão anterior ===== */
const cmpKeyOf=r=>[r.d||'',sysLbl(r.sys),r.p.marca,r.p.modelo,r.amb||'',r.ig?'i':r.pg?'g':r.link?'c':'n'].join('|');
function cmpMap(rows){const m={};rows.forEach(r=>{const p=r.p,k=cmpKeyOf(r),x=m[k]=m[k]||{k,d:r.d||'',sys:sysLbl(r.sys),lbl:p.marca+' '+p.modelo,marca:p.marca,modelo:p.modelo,desc:p.desc||'',amb:r.amb||'',kind:r.ig?'inst':r.pg?'prog':r.link?'cabo':'item',un:p.un,q:0,v:0,cost:0};x.q+=r.q;x.v+=(r.va||0)+(r.b||0)+r.c;x.cost+=(r.cm||0)+(r.ci||0)+r.cg});return m}
function cmpDiff(){const A=S.cmp.rows,B=cmpMap(S.rows||[]),eq=(a,b)=>Math.abs(a-b)<.005,out=[];
 new Set(Object.keys(A).concat(Object.keys(B))).forEach(k=>{const a=A[k],b=B[k];out.push({k,a,b,ref:b||a,st:!a?'ins':!b?'rem':(eq(a.q,b.q)&&eq(a.v,b.v)&&eq(a.cost,b.cost))?'same':'chg'})});
 return out.sort((x,y)=>(O[x.ref.d]??3)-(O[y.ref.d]??3)||x.ref.sys.localeCompare(y.ref.sys)||x.ref.amb.localeCompare(y.ref.amb)||x.ref.lbl.localeCompare(y.ref.lbl))}
const KL={item:'',cabo:'Cabeamento — ',prog:'Programação — ',inst:'Instalação — '};
function cmpTot(D){const t={};D.forEach(x=>{const d=x.ref.d,g=t[d]=t[d]||{va:0,vb:0,ca:0,cb:0};if(x.a){g.va+=x.a.v;g.ca+=x.a.cost}if(x.b){g.vb+=x.b.v;g.cb+=x.b.cost}});
 const rows=Object.keys(t).sort((a,b)=>(O[a]??3)-(O[b]??3)).map(d=>Object.assign({d},t[d])),T=rows.reduce((a,g)=>({va:a.va+g.va,vb:a.vb+g.vb,ca:a.ca+g.ca,cb:a.cb+g.cb}),{va:0,vb:0,ca:0,cb:0});return{rows,T}}
const DC={au:'#c00000',av:'#375623',ti:'#1f3864',el:'#7f6000','':'#7f7f7f'},MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],
 dlong=d=>d.getDate()+' de '+MES[d.getMonth()]+' de '+d.getFullYear(),nq=q=>(+q).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
function propBlocks(){
 const cm=S.cmp?cmpMap(S.rows||[]):null,B={},sidx=s=>s==='prog'?10000:s==='inst'?9998:s?S.sys.findIndex(y=>y.id===s):9999;
 const add=(d,sl,si,x)=>{const k=d+'|'+sl,b=B[k]=B[k]||{d,sl,nm:sl==='Sem sistema'?(CATS[d]||'Outros')+' — sem sistema definido':sl,si,L:[],tot:0};b.L.push(x);if(!x.rem)b.tot+=x.v};
 (S.rows||[]).forEach(r=>{const p=r.p;let cls='';
  if(cm){const k=cmpKeyOf(r),a=S.cmp.rows[k],b=cm[k];if(!a||Math.abs(a.q-b.q)>.004||Math.abs(a.v-b.v)>.004)cls='or'}
  add(r.d||'',r.prj?'Projeto executivo':sysLbl(r.sys),sidx(r.sys),{amb:r.amb||'',q:r.q,un:p.un,marca:p.marca,desc:(r.ig?'Instalação — ':r.pg?'Programação — ':'')+p.modelo+(p.desc&&p.desc!==p.modelo?' — '+p.desc:''),i:r.ig?'Sim':r.pg?'—':(r.qi>0?'Sim':'Não'),g:r.pg?'Sim':r.ig?'—':(r.qg>0?'Sim':'Não'),v:rowV(r),cl:/cliente/i.test(p.marca||''),cls,rem:false})});
 if(cm)Object.keys(S.cmp.rows).forEach(k=>{if(cm[k])return;const a=S.cmp.rows[k],ex=B[a.d+'|'+a.sys];
  add(a.d,a.sys,ex?ex.si:9997,{amb:a.amb,q:a.q,un:a.un,marca:a.marca||a.lbl,desc:(KL[a.kind]||'')+(a.modelo||'')+(a.desc?' — '+a.desc:''),i:'—',g:'—',v:a.v,cl:false,cls:'or',rem:true})});
 return Object.values(B).sort((a,b)=>(O[a.d]??3)-(O[b.d]??3)||a.si-b.si||a.sl.localeCompare(b.sl))}
/* Totais da visão sintética (sem tela): por bloco e por disciplina */
function syCore(BL){const T={},ds=['au','av','ti','el',''],NM={au:'Automação',av:'Áudio e Vídeo',ti:'TI',el:'Elétrica','':'Projeto'};let tot=0;
 BL.forEach(b=>{T[b.d]=(T[b.d]||0)+b.tot;tot+=b.tot});const use=ds.filter(d=>T[d]>0.004);return{T,NM,tot,use}}
/* Matriz de escopo (sem tela): aparelhos por ambiente x tipo */
function scopeCore(){
 const C={},R={};S.items.filter(i=>!isM(i.p)).forEach(i=>{const d=catI(i)||'',lab=SYMN[i.sym||i.p.sym]||'Outro item',ck=d+'|'+lab,rk=i.amb||'Sem ambiente';C[ck]=C[ck]||{d,lab,t:0};R[rk]=R[rk]||{n:rk,c:{}};R[rk].c[ck]=(R[rk].c[ck]||0)+i.qty;C[ck].t+=i.qty});
 const cols=Object.keys(C).sort((a,b)=>(O[C[a].d]??4)-(O[C[b].d]??4)||C[a].lab.localeCompare(C[b].lab)),rows=Object.values(R);
 const NM={au:'Automação',av:'Áudio e Vídeo',ti:'TI / Câmeras',el:'Elétrica','':'Outros'},grp=[];cols.forEach(k=>{const d=C[k].d,g=grp[grp.length-1];if(g&&g.d===d)g.n++;else grp.push({d,n:1})});
 return{C,cols,rows,grp,NM}}
return{budgetCore,projCalc,projItem,computeLinks,linkItems,parseLib,marginCore,cmpMap,cmpDiff,cmpTot,purchList,purchCore,propBlocks,syCore,scopeCore,pjPack,pjRestore,render,pjUpdCore,placeCore,calApply,placePavCore,hitCore,finCore,cabPtCore,moveCore,delCore,catCore,toggleCore,undoCore,clearCore,ctxInfo,hubOk,toHubCore,produtoNaCentralCore,ambienteListaCore,ambienteResolverCore,ambienteAdicionarCore,cabeamentoAvOfertarCore,anchorAt,ptAvCore,ptAvProd,ptProd,origCls,ptCls,cabosDe,trocarCore,cabosARevisar,corrigirPontoCore,removerPontoCore,inferirLegados,projEscopo,sym,symOf,pavAddCore,pavSetPlanCore,pavLvlCore,pavAreaCore,pavShaftCore,pavAt,pavGradeCore,pavClearCore,pavDelCore,pavRecortarCore,pavDaPlantaAtiva,pavRenomearCore,pavResumo,condEscolhidaCore,escalarValoresCore,numeroOrcamentoCore,followUpDefinirCore,followUpStatusCore,followUpSugeridoCore,followUpTextoCore,followUpIcsCore,poloPct,etapaInfoCore,podeMoverEtapaCore,ETAPAS,legPadrao,circuitosProdutoCore,circuitosLuzCore,circuitosTextoCore,circuitosAplicarCorrecoesCore,gorduraCore,gorduraDefinirCore,gorduraLimparCore,ambienteRenomearCore,sistemasPadraoCore,sistemaAdicionarCore,sistemaRenomearCore,sistemaRemoverCore,itensMoverSistemaCore,itensExcluirCore,redeInfraSugerirCore,tipoProdutoCore,produtosMesmoTipoCore,itensTrocarProdutoCore,redeConfigPadraoCore,programacaoSistemaDefinirCore,programacaoSistemaPendenteCore,moduloQuadroAutoCore,moduloQuadroFicarForaCore,moduloQuadroDefinirCore,moduloClasseCore,cabosAlternativasCore,cabosAutomaticosCore,caboAutomaticoTrocarCore,cabosDaDisciplinaCore,caboTrocarCore,cat06AjustarCore,automacaoPerguntarEl,automacaoPendentesCore,automacaoPlanoNtlCore,automacaoDefinirCore,automacaoQuadroOpcoesCore,cabosDestinoCore,automacaoSistemaOpcoesCore,redeSugerirAutoCore,centralPosicionarCore,gorduraLinhasCore,gorduraAplicarCore,cliNormalizarCore,cliSalvarNaLista,cliResumoCore,cpfOk,cnpjOk,espDefinirCore,espNormalizarCore,espSalvarNaLista,espExcluirDaLista,espPct,espLiberada,pedirAprovacaoEspecCore,aprovarEspecCore,revogarAprovacaoEspecCore,espMax,condicoesCore,mcCore,vendaLiberada,pedirAprovacaoCore,aprovarMargemCore,revogarAprovacaoCore,mcMin,CC,pjAddRoom,pjAmbsCroqui,pjImportar,pjPadrao,pjDetalhe,legModel,irEl,isIRD,isNet,isAVN}}
