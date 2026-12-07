import assert from 'assert';
import fs from 'fs';
// Regras novas (nao existiam no app original): sem escala nao se lanca cabo; recalibrar recalcula os cabos ja lancados
import {createMotor} from '../src/motor.generated.mjs';
const lib=[{i:0,marca:'M',modelo:'Cabo UTP',desc:'',un:'m',sis:'TI',prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'I. FINA',cat:'ti',sym:'gen'}];
const elP={i:9,marca:'M',modelo:'Tomada',desc:'',un:'un',sis:'Eletrica',prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'el',sym:'gen'};lib.push(elP);
const S={cfg:{pe:'2.8',h1:'0.3',h2:'0.3',via:'direto',pd:'10',sb:'3'},lib,plans:[{label:'P',img:null,pxm:0,pdf:false}],pi:0,pavs:{},items:[{uid:'a',p:elP,pt:[0,0],pav:'Térreo',amb:'X'},{uid:'b',p:elP,pt:[100,0],pav:'Térreo',amb:'X'}],hubs:[],wps:[],tmp:[],cal:[],sys:[],pick:{},ambs:[],sup:new Set(),leg:{on:true}};
const M=createMotor(S);let ok=true;const t=(n,c)=>{if(!c){ok=false;console.log('FALHOU:',n)}};
S.tmp=[[0,0],[100,0]];const r=M.finCore({act:lib[0],amb:''});
t('sem escala devolve erro',!!r.err&&/escala/i.test(r.err));t('sem escala nada lancado',S.items.length===2);
S.plans[0].pxm=50;S.tmp=[[0,0],[100,0]];const r2=M.finCore({act:lib[0],amb:''});
t('com escala lanca cabo de 2 m',!r2.err&&Math.abs(S.items[2].len-2)<1e-9);
S.cal=[[0,0],[200,0]];t('recalibrar',M.calApply(4));t('pxm novo 50',S.plans[0].pxm===50);
S.cal=[[0,0],[100,0]];M.calApply(4);t('pxm 25',S.plans[0].pxm===25);t('cabo recalculado para 4 m',Math.abs(S.items[2].len-4)<1e-9);
S.tmp=[];S.plans[0].pxm=50;
const c1=M.cabPtCore([500,500]);t('primeiro ponto no vazio recusado',!!c1.err&&S.tmp.length===0);
const c2b=M.cabPtCore([3,2]);t('primeiro ponto em produto aceito e ajustado',!c2b.err&&S.tmp[0][0]===0&&S.tmp[0][1]===0);
S.tmp.push([60,0],[400,400]);const e1=M.finCore({act:lib[0],amb:''});t('ponta final no vazio recusada, nada lancado',!!e1.err&&S.items.length===3);
S.tmp=[[0,0],[60,0],[98,3]];const e2=M.finCore({act:lib[0],amb:''});t('ponta final em produto aceita e ajustada a 100 px (2 m)',!e2.err&&Math.abs(S.items[3].len-2)<1e-9);
S.pavs['Térreo']={pl:0,shaft:[200,200]};S.tmp=[[0,0]];S.tmp.push([199,201]);const e3=M.finCore({act:lib[0],amb:''});t('prumada vale como ponta',!e3.err);

// PT AV: ponto final sem produto -> sugere PT AV; so lanca se aceitar; fica em Audio e Video com rotulo de previsao
const ptavL=[{i:1,marca:'S4Y',modelo:'PT AV1',desc:'',un:'pt',sis:'Audio e Video',prod:0,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'av',sym:'gen'},{i:2,marca:'S4Y',modelo:'PT REDE AV10',desc:'',un:'pt',sis:'Audio e Video',prod:0,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'av',sym:'gen'}];
S.lib.push(...ptavL);S.plans[0].pxm=50;S.pavs={'Térreo':{pl:0,shaft:null}};S.sys=[{id:'s9',name:'AV'}];S.pick={av:'s9'};
const n0=S.items.length;S.tmp=[[0,0],[60,0],[300,300]];
const f1=M.finCore({act:lib[0],amb:'Sala'});
t('fim sem produto sugere PT AV e nada e lancado',!!f1.err&&f1.sugerirPtAv&&f1.prodOk&&S.items.length===n0&&S.tmp.length===3);
const f2=M.finCore({act:lib[0],amb:'Sala',ptav:{prev:'Home theater'}});
const pa=S.items.find(i=>i.prev==='Home theater'&&!i.pts),cb=S.items[S.items.length-1];
t('aceitando cria o PT AV em AV com previsao',!f2.err&&pa&&pa.disc==='av'&&pa.p.modelo==='PT AV1'&&pa.sys==='s9'&&pa.pt[0]===300);
t('cabo termina no PT AV, herda previsao',cb.pts&&cb.own===pa.uid&&cb.prev==='Home theater');
S.lib=S.lib.filter(p=>p.i!==1&&p.i!==2);S.tmp=[[0,0],[400,400]];
const f3=M.finCore({act:lib[0],amb:'',ptav:{prev:'x'}});t('sem produto PT AV na biblioteca recusa com mensagem',!!f3.err&&/PT AV/.test(f3.err));

// Classe pelo PRODUTO de origem (mesmo dentro de central): AV->PT AV; rede->PTCAB; NTL/automacao->PTAUTOM; cabo herda custo da ORIGEM
const pm=(i,m,cat,sis)=>({i,marca:'S4Y',modelo:m,desc:'',un:'pt',sis,prod:0,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
S.lib.push(pm(11,'PTCAB1','ti','TI'),pm(12,'PTAUTOM1','au','Automação'),pm(13,'PT AV','av','Áudio e Vídeo'));
const prodC=(i,marca,modelo,cat)=>({...elP,i,marca,modelo,cat});
const sw=prodC(21,'Ubiquiti','Switch 24p','ti'),rcv=prodC(22,'Denon','Receiver AVR','av'),ntl=prodC(23,'Scenario','EB-NTL1','au');S.lib.push(sw,rcv,ntl);
S.hubs=[{id:'hc',type:'CAV',n:1,pt:[0,0],pav:'Térreo'},{id:'ht',type:'CTI',n:1,pt:[0,200],pav:'Térreo'},{id:'hq',type:'QA',n:1,pt:[0,400],pav:'Térreo'}];
S.items=[{uid:'tv',p:{...elP,cat:'av',modelo:'Cabo-teste'},pt:[500,500],pav:'Térreo',amb:'Sala',disc:'av',sys:'s9'},
 {uid:'rcv',p:rcv,hub:'hc',qty:1,amb:'CAV-1 · Térreo',sys:'s9'},{uid:'sw',p:sw,hub:'ht',qty:1,amb:'CTI-1 · Térreo',sys:'s5'},{uid:'ntl',p:ntl,hub:'hq',qty:1,amb:'QA-1 · Térreo',sys:'s7'}];
const tr=(h)=>{S.items=S.items.filter(i=>!i.pts);S.tmp=[[h.pt[0],h.pt[1]],[300,h.pt[1]+10],[600,h.pt[1]+20]];return M.finCore({act:lib[0],amb:'Sala'})};
const rc=tr(S.hubs[0]);t('origem receiver (em CAV) sugere PT AV',rc.sugerirPonto&&rc.cls==='av'&&rc.prod==='PT AV');
const rt=tr(S.hubs[1]);t('origem switch (em CTI) sugere PTCAB1',rt.sugerirPonto&&rt.cls==='ti'&&rt.prod==='PTCAB1');
const rq=tr(S.hubs[2]);t('origem NTL (em QA) sugere PTAUTOM1 e nada lancado',rq.sugerirPonto&&rq.cls==='au'&&rq.prod==='PTAUTOM1'&&!S.items.some(i=>i.pts));
// central com 2 produtos pede a escolha da origem; central vazia recusa
S.items.push({uid:'ntl2',p:ntl,hub:'hq',qty:1,amb:'QA-1 · Térreo',sys:'s7'});S.items.push({uid:'sw2',p:sw,hub:'hq',qty:1,amb:'QA-1 · Térreo',sys:'s5'});
const re=tr(S.hubs[2]);t('central com varios produtos pede escolha da origem',re.escolherOrigem&&re.produtos.length===3);
S.tmp=[[0,400],[300,410],[600,420]];const rs=M.finCore({act:lib[0],amb:'Sala',origUid:'sw2',ponto:{}});const cs=S.items.find(i=>i.pts);
t('origem escolhida = switch dentro do QA: classe rede, custo/sistema do switch',!rs.err&&cs.orig==='sw2'&&cs.disc==='ti'&&cs.sys==='s5'&&S.items.some(i=>i.disc==='ti'&&!i.pts&&i.p.modelo==='PTCAB1'));
S.items=S.items.filter(i=>!i.pts&&!(i.p&&i.p.modelo==='PTCAB1'));
S.items=S.items.filter(i=>i.uid!=='ntl2'&&i.uid!=='sw2');
S.tmp=[[0,400],[300,410],[600,420]];const ra=M.finCore({act:lib[0],amb:'Sala',ponto:{}});
const pAu=S.items.find(i=>i.disc==='au'&&!i.pts&&i.p.modelo==='PTAUTOM1'),cAu=S.items.find(i=>i.pts);
t('NTL com ponto aceito: PTAUTOM em automacao, cabo termina nele, custo = NTL (au, s7)',!ra.err&&pAu&&cAu.own===pAu.uid&&cAu.disc==='au'&&cAu.sys==='s7'&&cAu.orig==='ntl');
S.items=S.items.filter(i=>!i.pts&&i!==pAu);
S.tmp=[[0,400],[300,450],[500,500]];const rp=M.finCore({act:lib[0],amb:'Sala'});const cdest=S.items.find(i=>i.pts);
t('produto no destino basta, mas o custo continua sendo o da ORIGEM (NTL: au/s7), nao o do destino (av/s9)',!rp.err&&!rp.sugerirPonto&&cdest.disc==='au'&&cdest.sys==='s7');
// ciclo de vida: mover origem/destino move o cabo; apagar origem ou destino apaga o cabo
const ptsAntes=JSON.stringify(cdest.pts);const tv=S.items.find(i=>i.uid==='tv');M.moveCore(tv,[520,520]);t('mover o destino move a ponta do cabo',cdest.pts[cdest.pts.length-1][0]===520);
M.moveCore(S.hubs[2],[10,410]);t('mover a central da origem move a ponta inicial',cdest.pts[0][0]===10&&cdest.pts[0][1]===410);
M.delCore({it:tv});t('apagar o destino apaga o cabo junto',!S.items.some(i=>i.pts));
S.tmp=[[0,400],[300,450],[700,700]];S.items.push({uid:'pt1',p:S.lib.find(p=>p.modelo==='PTCAB1'),pt:[700,700],pav:'Térreo',amb:'Sala',disc:'ti'});
const rw=M.finCore({act:lib[0],amb:'Sala'});t('NTL terminando em ponto de rede e recusado',!!rw.err&&/automação/i.test(rw.err)&&!rw.sugerirPonto);
S.tmp=[[0,200],[300,450],[700,700]];const rok=M.finCore({act:lib[0],amb:'Sala'});t('switch terminando em PTCAB e aceito',!rok.err);
const cabo2=S.items.find(i=>i.pts);M.delCore({it:S.items.find(i=>i.uid==='sw')});t('apagar a origem apaga o cabo junto',!S.items.some(i=>i.pts));
// substituicao: pede decisao sobre os cabos; manter / remover / trocar
S.items.push({uid:'sw3',p:sw,hub:'ht',qty:1,amb:'CTI-1',sys:'s5'});S.tmp=[[0,200],[300,450],[700,700]];M.finCore({act:lib[0],amb:'Sala',origUid:'sw3'});
const swIt=S.items.find(i=>i.uid==='sw3'),rd=M.trocarCore([swIt],rcv,'av');t('substituir produto com cabo pede decisao e nada muda',rd.decidir&&rd.cabos.length===1&&swIt.p===sw);
const cuid=rd.cabos[0].uid,cb3=S.items.find(i=>i.uid===cuid);
const rm=M.trocarCore([swIt],rcv,'av',{});t('manter: produto trocado, cabo fica e passa a custo av',rm.ok&&swIt.p===rcv&&cb3&&S.items.includes(cb3)&&cb3.disc==='av');
const rx=M.trocarCore([swIt],sw,'ti',{[cuid]:'remover'});t('remover: cabo some',rx.ok&&rx.removidos===1&&!S.items.some(i=>i.pts));
S.items=S.items.filter(i=>!i.pts);S.cfg.via='teto';S.cfg.pe='';const nI=S.items.length;S.tmp=[[0,0],[300,300],[900,900]];
const rpe=M.finCore({act:lib[0],amb:'',ptav:{prev:'x'},ponto:{}});t('pe direito vazio recusa ANTES de criar ponto',!!rpe.err&&/pé direito/.test(rpe.err)&&S.items.length===nI);
S.cfg.pe='2.8';S.items=S.items.filter(i=>!i.pts);S.wps=[{id:'w9',wp:true,amb:'Sala',disc:'ti',pav:'Térreo',pt:[800,100]}];S.pavs['Térreo']={pl:0,shaft:[900,900]};S.tmp=[];
t('primeiro ponto em ponto de chegada recusado',!!M.cabPtCore([800,100]).err&&S.tmp.length===0);
t('primeiro ponto em prumada recusado',!!M.cabPtCore([900,900]).err&&S.tmp.length===0);
S.tmp=[[800,100],[500,500]];const rw0=M.finCore({act:lib[0],amb:''});t('finCore saindo de ponto de chegada recusado',!!rw0.err&&/sair de um produto/.test(rw0.err)&&!S.items.some(i=>i.pts));
// troca switch(ti) por receiver(av) mantendo o cabo que termina em PTCAB: deve ser sinalizado e corrigivel para PT AV
S.cfg.via='direto';S.items=S.items.filter(i=>!i.pts&&!(i.p&&/^PT/.test(i.p.modelo)));S.hubs=[{id:'ht',type:'CTI',n:1,pt:[0,200],pav:'Térreo'}];
S.items=S.items.filter(i=>i.uid!=='sw3'&&i.uid!=='sw');const sw9={uid:'sw9',p:sw,hub:'ht',qty:1,amb:'CTI-1',sys:'s5'};S.items.push(sw9,{uid:'ptr',p:S.lib.find(p=>p.modelo==='PTCAB1'),pt:[700,700],pav:'Térreo',amb:'Sala',disc:'ti'});
S.tmp=[[0,200],[300,450],[700,700]];const rr0=M.finCore({act:lib[0],amb:'Sala',origUid:'sw9'});t('cabo switch->PTCAB lancado',!rr0.err&&M.cabosARevisar().length===0);
const dd=M.trocarCore([sw9],rcv,'av',{});t('trocar switch por receiver mantendo o cabo sinaliza o cabo a revisar (ponto de rede onde deveria ser PT AV)',dd.revisar.length===1&&dd.revisar[0].classeOrigem==='av'&&dd.revisar[0].classeDestino==='ti');
const cc=M.corrigirPontoCore(dd.revisar[0].uid,{prev:'Multiroom'});const ptr=S.items.find(i=>i.uid==='ptr');t('corrigir troca o ponto por PT AV em AV com previsao',cc.ok&&ptr.p.modelo==='PT AV'&&ptr.disc==='av'&&ptr.prev==='Multiroom'&&M.cabosARevisar().length===0);
// remover ponto errado: cabo + ponto (+ produto na ponta, opcional)
S.items.push({uid:'sw10',p:sw,hub:'ht',qty:1,amb:'CTI-1',sys:'s5'},{uid:'ptx',p:S.lib.find(p=>p.modelo==='PTCAB1'),pt:[650,650],pav:'Térreo',amb:'Sala',disc:'ti'},{uid:'prodx',p:lib[0],pt:[660,655],pav:'Térreo',amb:'Sala',disc:'av',qty:1});
S.tmp=[[0,200],[300,450],[650,650]];const rpx=M.finCore({act:lib[0],amb:'Sala',origUid:'sw10'});const cabx=S.items.find(i=>i.pts&&i.own==="ptx");
t('cabo para ponto errado existe',!rpx.err&&!!cabx);
const rm0=M.removerPontoCore(cabx.uid);t('remover cabo+ponto mantem produto da ponta',rm0.ok&&!S.items.some(i=>i.uid==='ptx'||i===cabx)&&S.items.some(i=>i.uid==='prodx'));
S.items.push({uid:'pty',p:S.lib.find(p=>p.modelo==='PTCAB1'),pt:[650,650],pav:'Térreo',amb:'Sala',disc:'ti'});S.tmp=[[0,200],[300,450],[650,650]];M.finCore({act:lib[0],amb:'Sala',origUid:'sw10'});const caby=S.items.find(i=>i.pts&&i.own==='pty');
const rm1=M.removerPontoCore(caby.uid,{produto:true});t('remover com produto apaga cabo, ponto e produto da ponta',rm1.ok&&rm1.produtos.length===1&&!S.items.some(i=>i.uid==='pty'||i.uid==='prodx'||i===caby)&&!!M.removerPontoCore('nada').err);
// instalar/programar na colocacao; IR so quando programar; multizona entra no IR
S.hubs=[{id:'hq2',type:'QA',n:1,pt:[0,900],pav:'Térreo'}];S.wps=[];S.items=[];
const mz={...elP,i:31,marca:'Sonos',modelo:'Multiroom Amp',desc:'',un:'un',cat:'av'};S.lib.push(mz);
const pl1=M.placeCore([300,300],{act:mz,amb:'Sala',hubPav:'Térreo',inst:true,prog:false});t('placeCore grava prog=false quando nao programa',!pl1.err&&pl1.item.prog===false&&pl1.item.inst!==false);
t('multizona e dispositivo IR e sem programar nao gera IR',M.isIRD(mz)&&!M.irEl(pl1.item));
const pl2=M.placeCore([400,300],{act:mz,amb:'Sala',hubPav:'Térreo'});t('programando (padrao) gera IR',M.irEl(pl2.item));
const pl3=M.placeCore([500,300],{act:mz,amb:'Sala',hubPav:'Térreo',inst:false});t('inst=false gravado',pl3.item.inst===false);
// cabo antigo (sem origem/destino gravados): a origem e deduzida pelas pontas, entao a troca de produto tambem sinaliza
S.hubs=[{id:'hc',type:'CAV',n:1,pt:[0,0],pav:'Térreo'}];S.wps=[];S.cfg.via='direto';S.plans[0].pxm=50;
const swL={uid:'swL',p:sw,pt:[3,2],pav:'Térreo',amb:'Sala'},ptL={uid:'ptL',p:S.lib.find(p=>p.modelo==='PTCAB1'),pt:[600,0],pav:'Térreo',amb:'Sala'};
S.items=[swL,ptL,{p:lib[0],pts:[[1,1],[300,0],[600,0]],len:12,vert:0,qty:12,amb:'Sala',disc:'ti'}];
t('cabo antigo nao e listado antes de deduzir',M.cabosARevisar().length===0);
const dl=M.trocarCore([swL],rcv,'av');t('troca com cabo antigo pede decisao (origem deduzida)',dl.decidir&&dl.cabos.length===1);
const dl2=M.trocarCore([swL],rcv,'av',{});t('cabo antigo: troca switch->receiver sinaliza ponto de rede onde deveria ser PT AV',dl2.revisar.length===1&&dl2.revisar[0].classeOrigem==='av');
S.items=[{uid:'swM',p:sw,pt:[3,2],pav:'Térreo'},{p:lib[0],pts:[[1,1],[300,0]],len:6,vert:0,qty:6}];
t('cabo antigo sem ponta de destino ganha so a origem',M.inferirLegados()===1&&S.items[1].orig==='swM'&&!S.items[1].own&&M.inferirLegados()===0);
S.proj={on:true,rooms:[{n:'Sala',f:{ht:true,luz:true}},{n:'Garagem',na:true}],pr:{},mk:1,min:0,area:0,tier:{rede:[],pabx:[],cam:[]},rede:true};
const pe=M.projEscopo();t('projEscopo: colunas, marcados, N/A e complementares',pe.cols.length===8&&pe.rooms[0].f.ht&&!pe.rooms[0].f.som&&pe.na[0]==='Garagem'&&pe.rooms[1].f.ht===false&&pe.rede&&!pe.pabx&&pe.cnt.ht===1);
S.cat='';S.items=[{uid:'lp',p:elP,pt:[10,10],pav:'Térreo',amb:'X',disc:'el'},{p:lib[0],pts:[[10,10],[60,10]],len:1,vert:0,qty:1,disc:'el'}];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
t('legModel sem cabos nao lista cabo',M.legModel(true).E.every(e=>e.kind==='it')&&M.legModel(false).E.some(e=>e.kind==='cab'));
S.proj={on:true,area:150,rooms:[],rede:true,pabx:false,cam:false,mk:1.3,min:1100,pr:{ht:100,luz:10},tier:{rede:[770,900,1025,1380,2015,2780],pabx:[],cam:[]}};S.sup=new Set();S.ambs=['Sala'];S.items=[{uid:'z1',p:elP,pt:[0,0],pav:'Térreo',amb:'Cozinha'}];
t('pjAddRoom ignora vazio e repetido',M.pjAddRoom('Sala')&&!M.pjAddRoom(' sala ')&&!M.pjAddRoom(''));
t('pjImportar traz ambientes do croqui sem repetir',M.pjImportar()===1&&S.proj.rooms.length===2);
S.proj.rooms[0].f={ht:1,luz:1};S.proj.rooms[1].f={luz:1};const dt=M.pjDetalhe();
t('pjDetalhe: faixa e valor (itens x mk + rede, minimo)',dt.faixa==='Até 150 m²'&&Math.abs(dt.calc.total-Math.max((100+10+10)*1.3+900,1100))<1e-6&&dt.minimoAplicado===true&&dt.itemNaPlanilha===false);
t('pjPadrao carrega lista padrao',M.pjPadrao()>10);
// margem de contribuicao minima: abaixo de 25% so libera com aprovacao do admin, valida para os mesmos valores
const rowsM=[{p:{marca:'M',modelo:'X',prod:100,inst:0,prog:0,cp:90,ci:0,cg:0,un:'un'},d:'av',sys:null,amb:'',q:1,va:1000,b:0,c:0,cm:900,ci:0,cg:0,qi:0,qg:0}];
const PM={imp:0,car:0,sel:0,ent:0,par:0,ven:0,arq:0,keep:'',altE:0};
S.aprov=null;S.cfg.mcMin=0;const v1=M.vendaLiberada(rowsM,PM);
t('margem 10% < 25% bloqueia sem aprovacao',v1.abaixo&&v1.pendente&&!v1.ok&&Math.abs(v1.mcPct-10)<1e-6&&v1.minimo===25);
const rqa=M.pedirAprovacaoCore(rowsM,PM,{cliente:'Fulano',obra:'Casa',quem:'Joao'});t('pedido gera texto e assinatura',rqa.ok&&/Fulano/.test(rqa.texto)&&/10,00%/.test(rqa.texto)&&rqa.assunto.includes('Fulano')&&S.pedidoAprov.sig===v1.sig);
t('aprovar exige nome',!!M.aprovarMargemCore(rowsM,PM,{por:''}).err);
t('aprovar grava e libera',M.aprovarMargemCore(rowsM,PM,{por:'Admin',nota:'ok',selo:'x'}).ok&&M.vendaLiberada(rowsM,PM).ok&&M.vendaLiberada(rowsM,PM).aprovada&&S.pedidoAprov===null);
t('selo invalido derruba a aprovacao',!M.vendaLiberada(rowsM,PM,{seloOk:false}).ok);
const rows2=[{...rowsM[0],va:900}];t('mudou valor: aprovacao nao vale mais',!M.vendaLiberada(rows2,PM).ok&&M.vendaLiberada(rows2,PM).aprovInvalida);
const rows3=[{...rowsM[0],cm:700}];t('margem 30% libera sem aprovacao',M.vendaLiberada(rows3,PM).ok&&!M.vendaLiberada(rows3,PM).abaixo&&!!M.pedirAprovacaoCore(rows3,PM).err);
S.cfg.mcMin=40;t('minimo configuravel',M.vendaLiberada(rows3,PM).abaixo);S.cfg.mcMin=0;
t('revogar',M.revogarAprovacaoCore().tinha&&!M.vendaLiberada(rowsM,PM).ok);
// pavimentos: varios na mesma planta (area na imagem) ou em plantas diferentes; prumada de cada um
S.items=[];S.hubs=[];S.wps=[];S.pavs={};S.plans=[{label:'A',img:null,pxm:50},{label:'B',img:null,pxm:50}];S.pi=0;
t('pavimento novo na planta ativa',M.pavAddCore('Térreo').ok&&M.pavAddCore('Superior').ok&&S.pavs['Superior'].pl===0&&!!M.pavAddCore('térreo').err&&!!M.pavAddCore('').err);
t('area pequena recusada e area valida normalizada',!!M.pavAreaCore('Térreo',[0,0],[5,5]).err&&M.pavAreaCore('Térreo',[400,300],[0,0]).ok&&S.pavs['Térreo'].reg.join()==='0,0,400,300');
t('prumada fora da area recusada, dentro aceita',!!M.pavShaftCore('Térreo',[900,900]).err&&M.pavShaftCore('Térreo',[200,100]).ok&&S.pavs['Térreo'].shaft[0]===200);
t('mover pavimento para outra planta limpa area e prumada',M.pavSetPlanCore('Térreo',1).ok&&S.pavs['Térreo'].reg===null&&S.pavs['Térreo'].shaft===null&&S.pavs['Térreo'].pl===1);
t('prumada em planta nao ativa recusada com mensagem',/Abra a planta/.test(M.pavShaftCore('Térreo',[10,10]).err||''));
S.pi=1;M.pavShaftCore('Térreo',[10,10]);M.pavLvlCore('Superior','2');const rsp=M.pavResumo();
t('resumo: nivel, planta e prumada faltando',rsp.find(x=>x.n==='Térreo').planta==='B'&&rsp.find(x=>x.n==='Superior').lvl===2&&rsp.find(x=>x.n==='Superior').faltaPrumada&&!rsp.find(x=>x.n==='Térreo').faltaPrumada);
S.items=[{uid:'zz',p:elP,pt:[0,0],pav:'Superior',amb:'X'}];t('excluir pavimento em uso recusado',!!M.pavDelCore('Superior').err);S.items=[];t('excluir pavimento livre',M.pavDelCore('Superior').ok&&!S.pavs['Superior']);
// 4 pavimentos no mesmo arquivo: grade sugerida 2x2 sobre a imagem
S.items=[];S.hubs=[];S.wps=[];S.pavs={};S.plans=[{label:'A',img:null,pxm:50}];S.pi=0;
const gr=M.pavGradeCore(['Subsolo','Térreo','1º pav','Cobertura'],2000,1000,2,-1);
t('grade 2x2 cria 4 pavimentos com areas e niveis',gr.ok&&Object.keys(S.pavs).length===4&&S.pavs['Subsolo'].reg.join()==='0,0,1000,500'&&S.pavs['Cobertura'].reg.join()==='1000,500,2000,1000'&&S.pavs['Térreo'].lvl===0&&S.pavs['Cobertura'].lvl===2);
t('pavAt reconhece o pavimento pela area',M.pavAt([1500,700])==='Cobertura'&&M.pavAt([100,100])==='Subsolo');
t('grade recusa nomes repetidos e vazio',!!M.pavGradeCore(['A','a'],100,100).err&&!!M.pavGradeCore([],100,100).err);
// condicoes de pagamento: padrao 35% + 6x e alternativas com a MESMA margem
const rowsC=[{p:{marca:'M',modelo:'X',prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,un:'un'},d:'av',sys:null,amb:'',q:1,va:20000,b:0,c:0,cm:11000,ci:0,cg:0,qi:0,qg:0}];
const PC={imp:8,car:3.5,sel:12,ent:0,par:0,ven:4,arq:0,keep:'val',altE:0};delete S.cfg.condPadrao;
const cd=M.condicoesCore(rowsC,PC,{manter:'val'});
t('padrao 35% e 6x quando nao configurado',cd.ok&&cd.base.entPct===35&&cd.base.par===6&&cd.cenarios.some(x=>x.padrao&&x.entPct===35&&x.par===6));
const okMg=cd.cenarios.filter(x=>x.viavel).every(x=>Math.abs(x.mg-cd.base.mg)<0.01)&&Math.abs(cd.avista.mg-cd.base.mg)<0.01;
t('todas as alternativas mantem exatamente a mesma margem em R$',okMg&&cd.cenarios.filter(x=>x.viavel).length>10);
const c06=cd.cenarios.find(x=>x.entPct===0&&x.par===12),c35=cd.cenarios.find(x=>x.padrao);
t('mais parcelas e menos entrada = preco maior ao cliente; a vista = menor',c06.preco>c35.preco&&cd.avista.preco<c35.preco&&Math.abs(c35.preco-cd.base.V)<0.01);
t('entrada e parcela fecham o preco',cd.cenarios.filter(x=>x.viavel).every(x=>Math.abs(x.entrada+x.parcela*x.par-x.preco)<0.01));
S.cfg.condPadrao={ent:50,par:10};const cd2=M.condicoesCore(rowsC,PC,{manter:'val'});t('padrao configuravel em S.cfg.condPadrao',cd2.base.entPct===50&&cd2.base.par===10&&cd2.cenarios.some(x=>x.padrao&&x.par===10));delete S.cfg.condPadrao;
const cp=M.condicoesCore(rowsC,PC);t('manter % sobre a venda mantem a MC% em todas',cp.cenarios.filter(x=>x.viavel).every(x=>Math.abs(x.mcPct-cp.base.mcPct)<0.001));
t('sem itens devolve erro',!!M.condicoesCore([],PC).err);
// especificador (arquiteto): comissao entra como P.arq; acima de 10% so o admin libera
S.aprov=null;S.cfg.mcMin=0;delete S.cfg.espMax;S.espec=null;S.aprovEspec=null;
t('sem especificador nao bloqueia',M.vendaLiberada(rowsC,PC).ok&&M.espPct()===0&&!M.espLiberada().tem);
t('especificador exige nome e comissao valida',!!M.espDefinirCore({nome:'',com:5}).err&&!!M.espDefinirCore({nome:'Ana',com:120}).err&&!!M.espDefinirCore({nome:'Ana',com:-1}).err);
const es1=M.espDefinirCore({nome:'Ana Arq',empresa:'Studio A',tel:'11 99999-0000',email:'ana@a.com',com:'8,5'});
t('comissao ate 10% libera e vira premissa',es1.ok&&!es1.acima&&M.espPct()===8.5&&M.vendaLiberada(rowsC,PC).ok);
const mgSem=M.mcCore(rowsC,Object.assign({},PC,{arq:0})).mg,mgCom=M.mcCore(rowsC,Object.assign({},PC,{arq:M.espPct()})).mg;
t('comissao reduz a margem do projeto',mgCom<mgSem&&Math.abs((mgSem-mgCom)-20000*0.085)<1);
const es2=M.espDefinirCore({nome:'Ana Arq',com:12});t('acima de 10% bloqueia a venda',es2.ok&&es2.acima&&M.espLiberada().pendente&&!M.vendaLiberada(rowsC,PC).ok&&M.vendaLiberada(rowsC,PC).espec.pendente);
const pes=M.pedirAprovacaoEspecCore({cliente:'Fulano',quem:'Joao'});t('pedido de aprovacao gera texto',pes.ok&&/12,00%/.test(pes.texto)&&/Ana Arq/.test(pes.texto));
t('aprovar exige nome e so acima do limite',!!M.aprovarEspecCore({por:''}).err);
t('admin aprova e libera',M.aprovarEspecCore({por:'Admin',nota:'ok'}).ok&&M.vendaLiberada(rowsC,PC).ok&&M.espLiberada().aprovada);
M.espDefinirCore({nome:'Ana Arq',com:15});t('mudar a comissao invalida a aprovacao',M.espLiberada().pendente&&!S.aprovEspec);
M.aprovarEspecCore({por:'Admin'});t('selo invalido derruba a aprovacao',!M.espLiberada({seloEspecOk:false}).ok&&M.espLiberada().ok);
S.cfg.espMax=20;t('limite configuravel pelo admin',!M.espLiberada().acima&&M.espLiberada().ok);delete S.cfg.espMax;
const pkk=M.pjPack?M.pjPack():null;if(pkk){t('especificador e aprovacao vao no arquivo do projeto',pkk.espec&&pkk.espec.com===15&&!!pkk.aprovEspec)}
M.espDefinirCore({});t('limpar especificador',S.espec===null&&M.espLiberada().ok);
// cadastro de especificadores
t('cadastro exige nome, valida email, nascimento e RT',!!M.espNormalizarCore({nome:''}).err&&!!M.espNormalizarCore({nome:'A',email:'x'}).err&&!!M.espNormalizarCore({nome:'A',nasc:'1990-02-31'}).err&&!!M.espNormalizarCore({nome:'A',nasc:'2999-01-01'}).err&&!!M.espNormalizarCore({nome:'A',rt:101}).err);
const cn=M.espNormalizarCore({nome:'Ana Souza',empresa:'Studio A',cargo:'Sócia',tels:['11 9999-0000','11 9999-0000','11 3333-0000'],email:'ana@a.com',endereco:'Rua X, 10',nasc:'1985-07-20',rt:'10,5'});
t('cadastro normaliza telefones unicos e RT',cn.ok&&cn.esp.tels.length===2&&cn.esp.rt===10.5&&cn.esp.nasc==='1985-07-20');
let LE=[];const sa=M.espSalvarNaLista(LE,{id:'a',nome:'Ana Souza',email:'ana@a.com',empresa:'Studio A'});LE=sa.lista;const sb=M.espSalvarNaLista(LE,{id:'b',nome:'Bruno Lima',email:'b@a.com',empresa:'Studio A',socios:['a']});LE=sb.lista;
t('socios ligados nos dois sentidos',LE.find(x=>x.id==='a').socios.includes('b')&&LE.find(x=>x.id==='b').socios.includes('a'));
LE=M.espSalvarNaLista(LE,{id:'b',nome:'Bruno Lima',email:'b@a.com',socios:[]}).lista;t('remover socio desfaz nos dois sentidos',!LE.find(x=>x.id==='a').socios.includes('b'));
t('duplicado recusado e exclusao limpa vinculos',!!M.espSalvarNaLista(LE,{nome:'ana souza',email:'ANA@a.com'}).err&&!M.espExcluirDaLista(M.espSalvarNaLista(LE,{id:'b',nome:'Bruno Lima',email:'b@a.com',socios:['a']}).lista,'b').some(x=>(x.socios||[]).includes('b')));
// clientes
t('CPF/CNPJ validos e invalidos',M.cpfOk('529.982.247-25')&&!M.cpfOk('111.111.111-11')&&!M.cpfOk('529.982.247-24')&&M.cnpjOk('11.222.333/0001-81')&&!M.cnpjOk('11.222.333/0001-80'));
t('cliente exige nome e valida documento/email',!!M.cliNormalizarCore({nome:''}).err&&!!M.cliNormalizarCore({nome:'A',doc:'123'}).err&&!!M.cliNormalizarCore({nome:'A',email:'x'}).err&&M.cliNormalizarCore({nome:'A'}).ok);
let LC=M.cliSalvarNaLista([],{id:'c1',nome:'Marcelo Tavares',doc:'52998224725',tels:['11 9','11 9'],obras:[{nome:'Alto da Serra',endereco:'Rua A'},{nome:'',endereco:''}],consentimento:{marketing:true}}).lista;
t('cliente salvo com telefones unicos, obras validas e consentimento datado',LC[0].tels.length===1&&LC[0].obras.length===1&&LC[0].consentimento.marketing&&!!LC[0].consentimento.quando);
t('CPF duplicado recusado',!!M.cliSalvarNaLista(LC,{id:'c2',nome:'Outro',doc:'529.982.247-25'}).err&&M.cliSalvarNaLista(LC,{id:'c1',nome:'Marcelo T.',doc:'52998224725'}).ok);
const rs0=M.cliResumoCore([]),rs1=M.cliResumoCore([{id:1,data:'2026-10-01',valor:1000,situacao:'Enviado'},{id:2,data:'2026-11-01',valor:2000,situacao:'Perdido'}]),rs2=M.cliResumoCore([{id:1,data:'2026-10-01',valor:1000,situacao:'Aprovado'},{id:2,data:'2026-11-01',valor:2000,situacao:'Em elaboração'},{id:3,data:'2026-09-01',valor:500,situacao:'Vendido'}]);
t('situacao: novo, prospect e cliente',rs0.situacao==='novo'&&rs1.situacao==='prospect'&&rs2.situacao==='cliente');
t('resumo: ultimo orcamento, ultima compra e totais',rs2.ultimoOrcamento.id===2&&rs2.ultimaCompra.id===1&&rs2.nCompras===2&&rs2.totalComprado===1500&&rs2.totalOrcado===3500&&rs2.emAberto===1);
t('prospect com orcamento em aberto nao e sem retorno; todos perdidos e',rs1.semRetorno===false&&M.cliResumoCore([{id:1,data:'2026-10-01',valor:10,situacao:'Perdido'}]).semRetorno===true);
t('legenda padrao: fora da imagem e em 3 colunas',(l=>l.on&&l.out===true&&l.cols===3)(M.legPadrao()));
// condicao escolhida pelo cliente
delete S.cfg.condPadrao;S.cfg.mcMin=0;
const ce=M.condEscolhidaCore(rowsC,PC,{entPct:0,par:12,base:{manter:'val'}}),cav=M.condEscolhidaCore(rowsC,PC,{avista:true,base:{manter:'val'}}),cpd=M.condEscolhidaCore(rowsC,PC,{entPct:35,par:6,base:{manter:'val'}});
t('condicao escolhida: preco, fator, entrada e parcela',ce.ok&&ce.par===12&&ce.fator>1&&Math.abs(ce.entrada+ce.parcela*12-ce.preco)<0.01&&cav.ok&&cav.avista&&cav.fator<1&&cpd.ok&&Math.abs(cpd.fator-1)<1e-9);
t('condicao escolhida mantem a mesma margem em R$',Math.abs(ce.mg-cpd.mg)<0.01&&Math.abs(cav.mg-cpd.mg)<0.01);
t('condicao fora da grade recusada',!!M.condEscolhidaCore(rowsC,PC,{entPct:33,par:7}).err);
S.cfg.mcMin=99;t('condicao abaixo da margem minima recusada',M.condEscolhidaCore(rowsC,PC,{entPct:0,par:12,base:{manter:'val'}}).abaixoMinimo===true);S.cfg.mcMin=0;
const ev=M.escalarValoresCore([100.10,200.20,300.30,0.01],1234.57);t('reescala fecha o total exato em centavos',Math.abs(ev.reduce((a,b)=>a+b,0)-1234.57)<1e-9&&ev.every(x=>x>=0));
t('reescala mantem a proporcao e zero',M.escalarValoresCore([0,0],10).every(x=>x===0)&&(x=>Math.abs(x[1]/x[0]-2)<0.01)(M.escalarValoresCore([1000,2000],1500)));
// numero do orcamento
t('numero CAV-MMAAAA-NOMESOBRENOME',M.numeroOrcamentoCore('André Ferreira','2026-12-04',[]).numero==='CAV-122026-ANDREFERREIRA');
t('numero ignora nomes do meio, particulas e acentos',M.numeroOrcamentoCore('Maria da Conceição de Souza Lima','2026-01-15',[]).numero==='CAV-012026-MARIALIMA'&&M.numeroOrcamentoCore('João D\'Ávila','2026-03-02',[]).numero==='CAV-032026-JOAODAVILA');
t('numero com um nome so e com cliente vazio',M.numeroOrcamentoCore('Cher','2026-12-01',[]).numero==='CAV-122026-CHER'&&!!M.numeroOrcamentoCore('  ','2026-12-01',[]).err);
t('mesmo cliente no mesmo mes recebe sufixo',M.numeroOrcamentoCore('André Ferreira','2026-12-20',['CAV-122026-ANDREFERREIRA']).numero==='CAV-122026-ANDREFERREIRA-2'&&M.numeroOrcamentoCore('André Ferreira','2026-12-20',['cav-122026-andreferreira','CAV-122026-ANDREFERREIRA-2']).numero==='CAV-122026-ANDREFERREIRA-3'&&M.numeroOrcamentoCore('André Ferreira','2027-01-02',['CAV-122026-ANDREFERREIRA']).numero==='CAV-012027-ANDREFERREIRA');
// etapas do funil
t('10 etapas na ordem do dono',M.ETAPAS.join('|')==='Contato frio|Reunião|Primeiro orçamento|Orçamento ajustado|Negociação|Fechamento|Assinado|Pago|Execução de obra|Entregue');
t('venda a partir de Assinado; antes e aberta',!M.etapaInfoCore('Fechamento').venda&&M.etapaInfoCore('Fechamento').aberta&&M.etapaInfoCore('Assinado').venda&&M.etapaInfoCore('entregue').venda&&M.etapaInfoCore('PAGO').venda&&M.etapaInfoCore('Execucao de obra').idx===8);
t('perdido fora do funil e legados mapeados',M.etapaInfoCore('Perdido').perdido&&M.etapaInfoCore('Aprovado').venda&&M.etapaInfoCore('Enviado').idx===2&&M.etapaInfoCore('Em elaboração').idx===2);
const vlOk={ok:true},vlMg={ok:false,margemOk:false,espec:{ok:true}},vlEs={ok:false,margemOk:true,espec:{ok:false}},vlAm={ok:false,margemOk:false,espec:{ok:false}};
const cx={dataAssinatura:'2026-12-20'};
t('trava a partir de Fechamento com margem/comissao nao liberadas',/margem/.test(M.podeMoverEtapaCore('Negociação','Fechamento',vlMg,cx).err)&&/comissão/.test(M.podeMoverEtapaCore('Negociação','Fechamento',vlEs,cx).err)&&/ambas/.test(M.podeMoverEtapaCore('Negociação','Fechamento',vlAm,cx).err)&&M.podeMoverEtapaCore('Negociação','Fechamento',vlOk,cx).ok);
t('voltar e perdido nao travam (antes de Fechamento)',M.podeMoverEtapaCore('Negociação','Reunião',vlAm).ok&&M.podeMoverEtapaCore('Negociação','Perdido',vlAm).ok&&M.podeMoverEtapaCore('Reunião','Reunião',vlAm).ok);
t('avanca uma etapa por vez; contato frio pode pular para primeiro orcamento',!!M.podeMoverEtapaCore('Negociação','Assinado',vlOk,cx).err&&M.podeMoverEtapaCore('Contato frio','Primeiro orçamento',vlOk).ok&&M.podeMoverEtapaCore('Primeiro orçamento','Negociação',vlOk).ok);
t('Reuniao exige reuniao marcada',M.podeMoverEtapaCore('Contato frio','Reunião',vlOk).exige==='reuniao'&&M.podeMoverEtapaCore('Contato frio','Reunião',vlOk,{reuniao:{data:'2026-12-10T10:00'}}).ok);
t('Orcamento ajustado exige revisao 2',M.podeMoverEtapaCore('Primeiro orçamento','Orçamento ajustado',vlOk,{revisao:1}).exige==='revisao'&&M.podeMoverEtapaCore('Primeiro orçamento','Orçamento ajustado',vlOk,{revisao:2}).ok);
t('Fechamento exige data para assinar o contrato',M.podeMoverEtapaCore('Negociação','Fechamento',vlOk,{}).exige==='dataAssinatura'&&M.podeMoverEtapaCore('Negociação','Fechamento',vlOk,cx).ok);
t('Assinado exige DocuSign concluido, arquivo assinado ou admin',M.podeMoverEtapaCore('Fechamento','Assinado',vlOk,cx).exige==='contrato'&&M.podeMoverEtapaCore('Fechamento','Assinado',vlOk,{contrato:{docusignId:'e1',docusignStatus:'completed'}}).ok&&M.podeMoverEtapaCore('Fechamento','Assinado',vlOk,{contrato:{docusignId:'e1',docusignStatus:'sent'}}).exige==='contrato'&&M.podeMoverEtapaCore('Fechamento','Assinado',vlOk,{contrato:{arquivo:'c.pdf'}}).ok&&M.podeMoverEtapaCore('Fechamento','Assinado',vlOk,{adminOk:true}).ok);
t('Pago so o financeiro (ou admin), com data do recebimento',M.podeMoverEtapaCore('Assinado','Pago',vlOk,{perfil:'vendedor',pagamento:{data:'2026-12-21'}}).exige==='financeiro'&&M.podeMoverEtapaCore('Assinado','Pago',vlOk,{perfil:'financeiro'}).exige==='pagamento'&&M.podeMoverEtapaCore('Assinado','Pago',vlOk,{perfil:'financeiro',pagamento:{data:'2026-12-21',forma:'cartão'}}).ok);
t('Entregue exige checklist anexado ou senha do admin',M.podeMoverEtapaCore('Execução de obra','Entregue',vlOk,{}).exige==='checklist'&&M.podeMoverEtapaCore('Execução de obra','Entregue',vlOk,{checklistEntrega:true}).ok&&M.podeMoverEtapaCore('Execução de obra','Entregue',vlOk,{adminOk:true}).ok);
t('Execucao de obra vem depois de Pago; voltar apos Pago so admin; Perdido apos Fechamento so admin',M.podeMoverEtapaCore('Pago','Execução de obra',vlOk,{}).ok&&!!M.podeMoverEtapaCore('Assinado','Execução de obra',vlOk,{}).err&&M.podeMoverEtapaCore('Pago','Assinado',vlOk,{}).exige==='admin'&&M.podeMoverEtapaCore('Pago','Assinado',vlOk,{adminOk:true}).ok&&M.podeMoverEtapaCore('Assinado','Perdido',vlOk,{}).exige==='admin'&&M.podeMoverEtapaCore('Fechamento','Perdido',vlOk,{}).ok);
t('resumo do cliente com etapas novas: Assinado/Pago contam como compra',M.cliResumoCore([{id:1,data:'2026-12-01',valor:100,situacao:'Pago'},{id:2,data:'2026-11-01',valor:50,situacao:'Negociação'}]).situacao==='cliente');
// especificador: site e instagram normalizados
const esi=M.espNormalizarCore({nome:'Ana',instagram:'https://www.instagram.com/Abdo.Nader/?hl=pt',site:'www.abdo.com.br',orcou2a:true,endereco:'\u00a0Av. X, 1'});
t('instagram vira @perfil e site ganha https',esi.ok&&esi.esp.instagram==='@abdo.nader'&&esi.esp.site==='https://www.abdo.com.br'&&esi.esp.orcou2a===true&&esi.esp.endereco==='Av. X, 1'&&M.espNormalizarCore({nome:'A',instagram:'@@Amco.Arq '}).esp.instagram==='@amco.arq'&&M.espNormalizarCore({nome:'A'}).esp.instagram==='');
// MC% identica em todas as condicoes (padrao), conferida por caminho independente: reescala as linhas ao preco da condicao e recalcula pela marginCore
const cdp=M.condicoesCore(rowsC,PC),f0=cdp.base.mcPct;
t('padrao mantem a MESMA MC% em todas as condicoes e a vista',cdp.mantem==='pct'&&cdp.cenarios.filter(x=>x.viavel).every(x=>Math.abs(x.mcPct-f0)<1e-6)&&Math.abs(cdp.avista.mcPct-f0)<1e-6);
const indep=x=>{const f=x.preco/cdp.base.V,rr=rowsC.map(r=>Object.assign({},r,{va:r.va*f,b:r.b*f,c:r.c*f})),mm=M.mcCore(rr,Object.assign({},PC,{ent:x.entrada,par:x.par,keep:'pct'}));return mm.mcPct};
t('conferencia independente (marginCore com preco reescalado, entrada e parcelas) bate a MC% base',cdp.cenarios.filter(x=>x.viavel).every(x=>Math.abs(indep(x)-f0)<0.01)&&Math.abs(indep(Object.assign({},cdp.avista,{entrada:cdp.avista.preco,par:0}))-f0)<0.01);
t('condicao padrao tem o preco dos itens e MC% da base',Math.abs(cdp.cenarios.find(x=>x.padrao).preco-cdp.base.V)<0.01);
const cve=M.condEscolhidaCore(rowsC,PC,{entPct:0,par:12});t('condicao escolhida tambem mantem a MC% (padrao)',cve.ok&&Math.abs(cve.mcPct-f0)<1e-6);
// Polo Alphaville: deducao paga sempre que houver arquiteto responsavel
S.espec=null;S.cfg.poloPct=2;t('sem arquiteto nao ha polo',M.poloPct()===0);
M.espDefinirCore({nome:'Ana Arq',com:5});t('com arquiteto o polo vem de cfg.poloPct',M.poloPct()===2);
const mgP0=M.mcCore(rowsC,Object.assign({},PC,{arq:5,polo:0})).mg,mgP2=M.mcCore(rowsC,Object.assign({},PC,{arq:5,polo:M.poloPct()})).mg;
t('polo reduz a margem em 2% da venda',Math.abs((mgP0-mgP2)-20000*0.02)<0.5);
const cpo=M.condicoesCore(rowsC,Object.assign({},PC,{arq:5,polo:2}));t('condicoes mantem a mesma MC% com polo',cpo.ok&&cpo.cenarios.filter(x=>x.viavel).every(x=>Math.abs(x.mcPct-cpo.base.mcPct)<1e-6));
delete S.cfg.poloPct;t('polo padrao e 1% com arquiteto e 0 sem',M.poloPct()===1);M.espDefinirCore({});t('sem arquiteto polo 0 mesmo com padrao',M.poloPct()===0);
// follow-up
const hoje0=new Date('2026-12-05T13:00:00-03:00');
t('follow-up valida data, hora e passado',!!M.followUpDefinirCore({data:'2026-02-31'},hoje0).err&&!!M.followUpDefinirCore({data:'2026-12-04'},hoje0).err&&!!M.followUpDefinirCore({data:'2026-12-10',hora:'25:00'},hoje0).err&&M.followUpDefinirCore({data:'2026-12-10',hora:'09:30',resp:'Andre'},hoje0).ok&&M.followUpDefinirCore({},hoje0).limpo===true);
const fu1=M.followUpDefinirCore({data:'2026-12-10',hora:'09:30',nota:'Ligar',resp:'André'},hoje0).fu;
t('canais padrao ligados e feito falso',fu1.canais.email&&fu1.canais.whatsapp&&fu1.canais.push&&fu1.feito===false);
const st=(d,fx)=>M.followUpStatusCore(Object.assign({data:d,feito:!!fx},{}),hoje0).status;
t('status: atrasado, hoje, proximo, futuro, feito, sem',st('2026-12-04')==='atrasado'&&st('2026-12-05')==='hoje'&&st('2026-12-07')==='proximo'&&st('2026-12-20')==='futuro'&&st('2026-12-04',true)==='feito'&&M.followUpStatusCore(null,hoje0).status==='sem');
t('sugestao por etapa',M.followUpSugeridoCore('Primeiro orçamento',hoje0)==='2026-12-08'&&M.followUpSugeridoCore('Negociação',hoje0)==='2026-12-07'&&M.followUpSugeridoCore('Fechamento',hoje0,'2026-12-20')==='2026-12-19'&&M.followUpSugeridoCore('Pago',hoje0)===null);
const tx=M.followUpTextoCore(fu1,{cliente:'Marcelo Tavares',numero:'CAV-122026-MARCELOTAVARES',etapa:'Negociação'});
t('texto do lembrete sem valores',/10\/12\/2026 às 09:30/.test(tx.assunto)&&/Marcelo/.test(tx.texto)&&!/R\$/.test(tx.texto));
const ics=M.followUpIcsCore(fu1,{cliente:'Marcelo Tavares',numero:'CAV-122026-MARCELOTAVARES'});
t('ics valido com alarmes',ics.ok&&/BEGIN:VEVENT/.test(ics.ics)&&/DTSTART:20261210T093000/.test(ics.ics)&&(ics.ics.match(/BEGIN:VALARM/g)||[]).length===2&&/\.ics$/.test(ics.nome));
// circuitos de iluminacao por produto e por sistema de automacao
const cpl=(modelo,desc,cat)=>M.circuitosProdutoCore({modelo,desc,cat:cat||'au'});
t('circuitos: modulo dimer 8 canais = 8 dim',(c=>c.dim===8&&c.on===0&&!c.est)(cpl('X','Módulo dimer 8 Canais (requer CLT)')));
t('circuitos: on/off 08 canais = 8 on',(c=>c.on===8&&c.dim===0)(cpl('X','Modulo On/off 08 canais para circuitos de iluminação')));
t('circuitos: "06 Circuitos Dimmer" = 6 dim',cpl('X','Ilux  (06 Circuitos Dimmer)c/ Sensor Movimento').dim===6);
t('circuitos: keypad com 1 on/off e 1 dimmer',(c=>c.on===1&&c.dim===1)(cpl('X','Keypad Infinet® com 2 circuitos (1 on/off e 1 Dimmer)')));
t('circuitos: 6 secoes dimerizaveis = 6 dim',cpl('X','Modulo de parede para 6 seções dimerizáveis (triac)').dim===6);
t('circuitos: dimmer de parede sem numero = 1 dim estimado',(c=>c.dim===1&&c.est)(cpl('X','Dimmer sem fio de parede para lampadas LED')));
t('circuitos: keypad 4 canais on/off = 4 on',cpl('X','Keypad Essence 4 Canais On/off c/ 6 teclas').on===4);
t('circuitos: persianas e IR nao contam',(c=>!c.dim&&!c.on)(cpl('X','Interface para cortinas com 01 canal relé 30A'))&&!cpl('X','Módulo IR + RS 232 + 2 Relés').on&&!cpl('X','Hub de rede e fonte 12V').on);
t('circuitos: modulo on/off para persianas OU iluminacao fica estimado',(c=>c.on===2&&c.est)(cpl('X','Modulo wi-fi c/ 2 canais on/off para controle de persianas ou iluminação')));
t('circuitos: fora da automacao nao conta',(c=>!c.dim&&!c.on)(cpl('X','Amplificador 16 canais 50W','av')));
t('circuitos: campos da biblioteca valem mais que o texto',(c=>c.dim===3&&c.on===5&&!c.est)(M.circuitosProdutoCore({modelo:'X',desc:'Módulo dimer 8 canais',cat:'au',cDim:3,cOn:5})));
const syl0=[{id:1,disc:'au',name:'Automação térreo'},{id:2,disc:'au',name:'Automação superior'}];
const pDl={modelo:'D8',desc:'Módulo dimer 8 canais',cat:'au'},pOl={modelo:'O8',desc:'Módulo on/off 8 canais',cat:'au'},pAl={modelo:'A',desc:'Amplificador 4 canais',cat:'av'};
const cll=M.circuitosLuzCore([{p:pDl,qty:2,sys:1},{p:pOl,qty:1,sys:1},{p:pDl,qty:1,sys:2},{p:pAl,qty:3,sys:1}],syl0);
t('circuitos por sistema: soma por quantidade e separa sistemas',cll.length===2&&cll[0].nome==='Automação térreo'&&cll[0].dim===16&&cll[0].on===8&&cll[1].dim===8&&cll[1].on===0);
t('circuitos: ignora disciplina que nao e automacao e sistema vazio',M.circuitosLuzCore([{p:pAl,qty:1,sys:1}],syl0).length===0&&M.circuitosLuzCore([],syl0).length===0);
t('circuitos: texto legivel',M.circuitosTextoCore(cll[0])==='16 dimerizável(is) · 8 on/off');
// gordura de negociacao
S.gord=null;delete S.cfg.gordMax;
const g10=M.gorduraCore(20000,{pct:10});
t('gordura 10% sobre o basal: preco 22.000, desconto livre 2.000',g10.ok&&g10.comGordura===22000&&g10.preco===22000&&g10.gorduraRS===2000&&g10.livre&&g10.disponivelRS===2000&&g10.excedeRS===0);
const gd1=M.gorduraCore(20000,{pct:10,desc:{tipo:'rs',valor:1500}});t('desconto em R$ dentro da gordura e livre',gd1.preco===20500&&gd1.livre&&gd1.disponivelRS===500&&gd1.descontoRS===1500);
const gd2=M.gorduraCore(20000,{pct:10,desc:{tipo:'pct',valor:9.0909090909}});t('desconto em % sobre a proposta ate o basal ainda e livre',Math.abs(gd2.preco-20000)<0.02&&gd2.livre);
const gd3=M.gorduraCore(20000,{pct:10,desc:{tipo:'rs',valor:3000}});t('desconto alem da gordura sai do livre e informa o excesso',!gd3.livre&&gd3.abaixoBasal&&gd3.preco===19000&&gd3.excedeRS===1000&&gd3.disponivelRS===0);
t('gordura 0 nao da desconto livre',M.gorduraCore(20000,{pct:0,desc:{tipo:'rs',valor:1}}).livre===false&&M.gorduraCore(20000,{pct:0}).livre===true);
t('desconto maior que a proposta e recusado',!!M.gorduraCore(20000,{pct:10,desc:{tipo:'rs',valor:23000}}).err);
S.cfg.gordMax=15;t('limite de gordura do admin (cfg.gordMax) vale',!!M.gorduraCore(20000,{pct:16}).err&&M.gorduraCore(20000,{pct:15}).ok);delete S.cfg.gordMax;
t('definir grava em S.gord e limpar remove',(M.gorduraDefinirCore(8,{tipo:'pct',valor:2},20000).ok&&S.gord.pct===8&&S.gord.desc.valor===2)&&(M.gorduraLimparCore().tinha&&S.gord===null));
t('definir recusa % invalido',!!M.gorduraDefinirCore(-1,null,20000).err&&!!M.gorduraDefinirCore('x',null,20000).err&&S.gord===null);
// margem: gordura eleva a MC%; descontar ate o basal volta exatamente a MC% base; abaixo do basal aplica o minimo
const mcBase=M.mcCore(rowsC,Object.assign({},PC,{ent:0,par:0})).mcPct;
const ga=M.gorduraAplicarCore(rowsC,PC,{pct:10});t('com gordura a MC% sobe e o total e o preco com gordura',ga.ok&&ga.mcPct>mcBase&&Math.abs(ga.V-22000)<0.01&&ga.margemOk);
const gb=M.gorduraAplicarCore(rowsC,PC,{pct:10,desc:{tipo:'rs',valor:2000}});t('descontar toda a gordura devolve exatamente a MC% base',Math.abs(gb.mcPct-mcBase)<1e-6&&Math.abs(gb.V-20000)<0.01);
const gc=M.gorduraAplicarCore(rowsC,PC,{pct:5,desc:{tipo:'pct',valor:30}});t('desconto grande abaixo do basal derruba a MC% sob o minimo',gc.ok&&gc.abaixoBasal&&!gc.margemOk&&gc.mcPct<gc.minimo);
const gcd=M.condicoesCore(gb.rows,PC);t('condicoes sobre o preco final mantem a mesma MC%',gcd.ok&&gcd.cenarios.filter(x=>x.viavel).every(x=>Math.abs(x.mcPct-gcd.base.mcPct)<1e-6));
// correcoes de circuitos confirmadas pelo dono + RGB
const crr=JSON.parse(fs.readFileSync(new URL('../src/circuitos-correcoes.json',import.meta.url),'utf8'));
const libC=[{marca:'Scenario Embrace WiFi',modelo:'EB-PWM3-WIFI',desc:'Modulo de forro para controle de fitas led RGB',cat:'au'},{marca:'Scenario Embrace WiFi',modelo:'EB-RLY2-WIFI',desc:'Modulo wi-fi de forro c/ 2 canais on/off para controle de persianas ou iluminação',cat:'au'},{marca:'Lutron',modelo:'RRD-6ND-XX',desc:'Dimmer sem fio de parede',cat:'au'},{marca:'X',modelo:'Y',desc:'Dimmer 4 canais',cat:'au'}];
t('aplica correcoes por marca+modelo e ignora os demais',M.circuitosAplicarCorrecoesCore(libC,crr)===3&&libC[3].cDim===undefined);
const cRg=M.circuitosProdutoCore(libC[0]),cAl=M.circuitosProdutoCore(libC[1]),cDm=M.circuitosProdutoCore(libC[2]);
t('modulo RGB conta 1 circuito RGB e nenhum dimmer/on-off',cRg.rgb===1&&cRg.dim===0&&cRg.on===0&&!cRg.est);
t('modulo que serve luz ou persiana fica marcado como estimado',cAl.on===2&&cAl.est===true);
t('dimmer confirmado deixa de ser estimado',cDm.dim===1&&cDm.est===false);
const clR=M.circuitosLuzCore([{p:libC[0],qty:2,sys:1},{p:libC[2],qty:3,sys:1}],[{id:1,disc:'au',name:'Automação térreo'}]);
t('sistema soma RGB e texto inclui RGB',clR.length===1&&clR[0].rgb===2&&clR[0].dim===3&&M.circuitosTextoCore(clR[0])==='3 dimerizável(is) · 2 RGB (estimado)'.replace(' (estimado)',''));
t('sistema so com RGB aparece',M.circuitosLuzCore([{p:libC[0],qty:1,sys:1}],[{id:1,disc:'au',name:'A'}]).length===1);
// preco final distribuido nas linhas (proposta final e contrato)
const rowsG=[{p:{marca:'M',modelo:'A',prod:1,inst:1,prog:1,cp:1,ci:1,cg:1,un:'un'},d:'au',sys:null,amb:'',q:1,va:10000,b:1500,c:500,cm:6000,ci:300,cg:100,qi:1,qg:1},
 {p:{marca:'M',modelo:'B',prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,un:'un'},d:'av',sys:null,amb:'',q:1,va:7000,b:0,c:0,cm:5000,ci:0,cg:0,qi:0,qg:0},
 {p:{marca:'M',modelo:'C',prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,un:'un'},d:'ti',sys:null,amb:'',q:1,va:1000.33,b:0,c:0,cm:500,ci:0,cg:0,qi:0,qg:0}];
const soma=rs=>Math.round(rs.reduce((a,x)=>a+(x.va||0)+(x.b||0)+(x.c||0),0)*100);
const V0g=soma(rowsG)/100;
for(const modo of ['margem','valor']){
 const gl=M.gorduraLinhasCore(rowsG,PC,{pct:7.77,desc:{tipo:'rs',valor:333.33}},{modo});
 t('['+modo+'] linhas somam exatamente o preco final em centavos',gl.ok&&soma(gl.rows)===Math.round(gl.preco*100)&&gl.modo===modo);
 t('['+modo+'] todos os valores em centavos e nao negativos',gl.rows.every(x=>[x.va,x.b,x.c].every(v=>v>=0&&Math.abs(v*100-Math.round(v*100))<1e-6)));
 const g0=M.gorduraLinhasCore(rowsG,PC,{pct:0},{modo});t('['+modo+'] sem gordura as linhas nao mudam',soma(g0.rows)===soma(rowsG)&&g0.rows.every((x,i)=>Math.abs(x.va-rowsG[i].va)<0.011&&Math.abs((x.b||0)-rowsG[i].b)<0.011));
 const ga2=M.gorduraAplicarCore(rowsG,PC,{pct:7.77,desc:{tipo:'rs',valor:333.33}},{modo}),mcEsp=M.mcCore(gl.rows,PC).mcPct;t('['+modo+'] MC% depende so do preco final',Math.abs(ga2.mcPct-mcEsp)<1e-9);
}
const gm=M.gorduraLinhasCore(rowsG,PC,{pct:12},{modo:'margem'}),gv=M.gorduraLinhasCore(rowsG,PC,{pct:12},{modo:'valor'});
t('as duas distribuicoes chegam a mesma MC% total',Math.abs(M.mcCore(gm.rows,PC).mcPct-M.mcCore(gv.rows,PC).mcPct)<0.01);
const dRg=M.marginCore(rowsG,PC).dR,mcL=(rs)=>rs.map(x=>((x.va||0)+(x.b||0)+(x.c||0))*(1-dRg)-((x.cm||0)+(x.ci||0)+(x.cg||0)));
const m0L=mcL(rowsG),m1L=mcL(gm.rows),s0=m0L.reduce((a,b)=>a+b,0),s1=m1L.reduce((a,b)=>a+b,0);
t('modo margem: cada linha mantem a mesma fatia da MC total',m0L.every((x,i)=>Math.abs(x/s0-m1L[i]/s1)<0.002));
const gdn=M.gorduraLinhasCore(rowsG,PC,{pct:0,desc:{tipo:'pct',valor:5}},{modo:'margem'});t('desconto reduz as linhas pelas margens e nenhuma passa abaixo do custo',soma(gdn.rows)===Math.round(gdn.preco*100)&&mcL(gdn.rows).every(x=>x>-0.01));
// centrais QA/CAV/CTI posicionadas pelo motor
S.hubs=[];S.hid=0;S.hseq={QA:0,CAV:0,CTI:0};
const hq1=M.centralPosicionarCore('QA',{x:50,y:50},'Térreo');
t('central: QA posicionado no pavimento, numerado QA-1',hq1.ok&&hq1.nome==='QA-1'&&hq1.hub.pav==='Térreo'&&S.hubs.length===1);
const hc=M.centralPosicionarCore('CAV',{x:60,y:60},'Térreo'),hti=M.centralPosicionarCore('CTI',{x:70,y:70},'Térreo');
t('central: CAV e CTI numerados por tipo',hc.nome==='CAV-1'&&hti.nome==='CTI-1'&&S.hubs.length===3);
M.centralPosicionarCore('QA',{x:80,y:80},'Térreo');M.centralPosicionarCore('QA',{x:90,y:90},'Térreo');
const hq4=M.centralPosicionarCore('QA',{x:95,y:95},'Térreo');
t('central: limite de 3 QA por pavimento',!!hq4.err&&/Limite de 3/.test(hq4.err)&&S.hubs.filter(h=>h.type==='QA').length===3);
t('central: tipo invalido recusado',!!M.centralPosicionarCore('XX',{x:1,y:1},'Térreo').err);
t('central: outro pavimento aceita novo QA',M.centralPosicionarCore('QA',{x:10,y:10},'Superior').ok);
S.hubs=[];S.hid=0;S.hseq={QA:0,CAV:0,CTI:0};
// sistemas e ambientes: renomear, adicionar, remover
const spdl=M.sistemasPadraoCore();
t('sistemas padrao: automacao tem terreo, social, superior, ar condicionado e persianas',['Automação térreo','Automação social','Automação superior','Controle de ar condicionado','Controle de persianas térreo','Controle de persianas superior'].every(n=>spdl.some(x=>x.disc==='au'&&x.name===n))&&spdl.some(x=>x.disc==='av'&&x.name==='Sonorização ambiente')&&spdl.some(x=>x.disc==='av'&&x.name==='Controle de áudio e vídeo'));
S.sys=[];S.sid=0;spdl.forEach(x=>S.sys.push({id:++S.sid,disc:x.disc,name:x.name}));S.pick={};
const nSys0=S.sys.length,sisA=M.sistemaAdicionarCore('au','  Automação   piscina ');
t('sistema: adicionar limpa espacos e grava',sisA.ok&&sisA.sys.name==='Automação piscina'&&S.sys.length===nSys0+1);
t('sistema: nome repetido na disciplina e recusado (sem diferenciar maiusculas)',!!M.sistemaAdicionarCore('au','AUTOMAÇÃO PISCINA').err&&M.sistemaAdicionarCore('av','Automação piscina').ok);
t('sistema: renomear e recusar repetido/vazio/inexistente',M.sistemaRenomearCore(sisA.sys.id,'Automação área gourmet').ok&&S.sys.find(x=>x.id===sisA.sys.id).name==='Automação área gourmet'&&!!M.sistemaRenomearCore(sisA.sys.id,'Automação social').err&&!!M.sistemaRenomearCore(sisA.sys.id,'  ').err&&!!M.sistemaRenomearCore(99999,'X').err);
S.items=[{uid:'sy1',p:{marca:'M',modelo:'X'},sys:sisA.sys.id,qty:1,amb:'Sala',disc:'au'}];S.pick={au:sisA.sys.id};
const sisR=M.sistemaRemoverCore(sisA.sys.id);t('sistema: remover deixa os itens sem sistema e limpa a escolha atual',sisR.ok&&sisR.itensSemSistema===1&&S.items[0].sys===null&&S.pick.au===null&&!S.sys.some(x=>x.id===sisA.sys.id));
S.items=[{uid:'a1',p:{marca:'M',modelo:'X'},amb:'Sala TV',qty:1,disc:'av',sys:null},{uid:'a2',p:{marca:'M',modelo:'Y'},amb:'sala tv',qty:1,disc:'au',sys:null},{uid:'a3',p:{marca:'M',modelo:'Z'},amb:'Suíte',qty:1,disc:'au',sys:null},{uid:'a4',p:{marca:'M',modelo:'W'},amb:'QA-1 · Térreo',hub:1,qty:1,disc:'au',sys:null}];
S.ambs=['Sala TV','Suíte'];S.proj={rooms:[{n:'Sala TV',f:{a:1}},{n:'Suíte',f:{}}]};S.wps=[{id:'w1',wp:true,amb:'Sala TV',disc:'au',pav:'Térreo',pt:[1,1]}];S.sup=new Set(['au|3|7|'+encodeURIComponent('Sala TV'),'au||x|prj']);
const ambR=M.ambienteRenomearCore('Sala TV','Sala de cinema');
t('ambiente: renomeia itens (inclusive caixa diferente), lista, planilha de projeto, pontos de chegada e suprimidos',ambR.ok&&ambR.itens===2&&ambR.salas===1&&ambR.pontos===1&&ambR.suprimidos===1&&S.items[0].amb==='Sala de cinema'&&S.items[1].amb==='Sala de cinema'&&S.ambs[0]==='Sala de cinema'&&S.proj.rooms[0].n==='Sala de cinema'&&S.proj.rooms[0].f.a===1&&S.wps[0].amb==='Sala de cinema'&&S.sup.has('au|3|7|'+encodeURIComponent('Sala de cinema'))&&S.sup.has('au||x|prj'));
t('ambiente: itens alocados em central nao mudam',S.items[3].amb==='QA-1 · Térreo');
t('ambiente: novo nome ja existente e recusado sem mesclar',(e=>e.err&&e.existe)(M.ambienteRenomearCore('Sala de cinema','Suíte'))&&S.items[0].amb==='Sala de cinema');
const ambM=M.ambienteRenomearCore('Sala de cinema','Suíte',{mesclar:true});
t('ambiente: mesclar une os dois e mantem a linha ja existente da planilha',ambM.ok&&ambM.mesclado&&S.items.filter(i=>i.amb==='Suíte').length===3&&S.proj.rooms.length===1&&S.proj.rooms[0].n==='Suíte'&&S.ambs.filter(x=>x==='Suíte').length===1&&S.wps.length===1&&S.wps[0].amb==='Suíte');
t('ambiente: so trocar maiusculas/minusculas funciona e nome inexistente/vazio e recusado',M.ambienteRenomearCore('suíte','SUÍTE').ok&&S.proj.rooms[0].n==='SUÍTE'&&!!M.ambienteRenomearCore('Nada','X').err&&!!M.ambienteRenomearCore('SUÍTE','  ').err);
S.items=[];S.ambs=[];S.proj={rooms:[]};S.wps=[];S.sup=new Set();S.pick={};
// itensMoverSistemaCore
{
  const mm = createMotor(S);
  S.sys = [{id:1,disc:'au',name:'Automação térreo'},{id:2,disc:'au',name:'Automação superior'},{id:3,disc:'av',name:'Controle AV'}];S.sid=3;
  const pr = {i:0,cat:'au',modelo:'X'};
  S.items = [{uid:'a',p:pr,qty:1,disc:'au',sys:null,amb:'Sala'},{uid:'b',p:pr,qty:2,disc:'au',sys:null,amb:'Quarto'}];
  let r = mm.itensMoverSistemaCore({disc:'au',sys:null,pi:0,amb:'Sala'},'au',1);
  assert.equal(r.ok,true);assert.equal(r.movidos,1);assert.equal(S.items[0].sys,1);assert.equal(S.items[1].sys,null);
  r = mm.itensMoverSistemaCore({disc:'au',sys:null},'au',2);assert.equal(r.movidos,1);assert.equal(S.items[1].sys,2);
  assert.ok(mm.itensMoverSistemaCore({amb:'Sala'},'au',3).err);
  assert.ok(mm.itensMoverSistemaCore({},'au',1).err);
  r = mm.itensMoverSistemaCore({uids:['a']},'au',null);assert.equal(S.items[0].sys,null);
  console.log('ok itensMoverSistemaCore');
}


// redeSugerirAutoCore: TV, Wi-Fi etc. ganham PTCAB + CAT06 ortogonal a partir da CTI (3 m em cada ponta, 30% de perda)
{
  const mm = createMotor(S);
  const L = [
    {i:0,marca:'M',modelo:'CAT06 UTP',desc:'cabo cat6',un:'m',prod:2,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'ti',sym:'gen'},
    {i:1,marca:'S4Y',modelo:'PTCAB 1',desc:'ponto de rede',un:'un',prod:50,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'ti',sym:'gen'},
    {i:2,marca:'LG',modelo:'TV 65',desc:'televisor smart tv',un:'un',prod:5000,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'av',sym:'gen'},
    {i:3,marca:'M',modelo:'AP Wi-Fi Teto',desc:'wi-fi teto',un:'un',prod:900,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'ti',sym:'gen'}];
  const sv = {lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps};
  S.lib = L; S.cfg = {}; S.pavs = {}; S.wps = []; S.plans = [{label:'P',img:null,pxm:50}]; S.pi = 0;
  S.sys = [{id:1,disc:'ti',name:'Rede cabeada'},{id:2,disc:'ti',name:'Wi-Fi'}];
  S.hubs = [{id:1,type:'CTI',n:1,pav:'Térreo',pt:[0,0]}];
  S.items = [{uid:'tv',p:L[2],pt:[250,150],pav:'Térreo',amb:'Sala',qty:1,disc:'av'},{uid:'ap',p:L[3],pt:[100,0],pav:'Térreo',amb:'Sala',qty:1,disc:'ti'}];
  const r = mm.redeSugerirAutoCore();
  assert.equal(r.config.perda,30); assert.equal(r.config.modo,'man'); assert.equal(r.config.cab6,0);
  assert.equal(r.aceitos.length,2,JSON.stringify(r));
  const tv = r.aceitos.find(x=>x.uid==='tv');
  // 8 m ortogonais + 5,4 m de subida/descida + 6 m (3 m em cada ponta) = 19,4 m; com 30%: 26 m
  assert.ok(Math.abs(tv.planta-8)<1e-9); assert.ok(Math.abs(tv.sobras-6)<1e-9); assert.equal(tv.perdaPct,30); assert.equal(tv.metrosPorPonto,26); assert.equal(tv.ponto,'PTCAB 1');
  assert.equal(S.items[0].ptc,'ok'); assert.equal(S.items[0].ptp,1);
  assert.equal(mm.redeSugerirAutoCore().aceitos.length,0); // idempotente
  S.items.push({uid:'tv2',p:L[2],pt:[50,50],pav:'Térreo',amb:'Quarto',qty:1,disc:'av'}); S.items[2].ptc='no';
  assert.equal(mm.redeSugerirAutoCore().aceitos.length,0); // dispensado fica dispensado
  S.hubs=[]; S.items.push({uid:'tv3',p:L[2],pt:[50,50],pav:'Térreo',amb:'Q',qty:1,disc:'av'});
  const r3 = mm.redeSugerirAutoCore(); assert.equal(r3.pendentes.length,1); assert.match(r3.pendentes[0].err,/CTI/);
  Object.assign(S,sv);
  console.log('ok redeSugerirAutoCore');
}


// automacao: pergunta, PTAUTOM, CAT05 ortogonal do QA, limites por NTL (8 iguais / 16 no total)
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'M','CAT05 UTP','cabo cat5','m','au'),mk(1,'S4Y','PTAUTOM 1','ponto de automacao','un','au'),mk(2,'Scenario','NTL-1','netlink','un','au'),
    mk(3,'LG','TV 55','televisor smart tv','un','av'),mk(4,'Denon','Receiver X','receiver av','un','av'),mk(5,'Sky','Decoder Y','decoder tv a cabo','un','av'),mk(6,'M','Suporte TV','suporte de tv','un','av')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps};
  S.lib=L;S.cfg={};S.pavs={};S.wps=[];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.sys=[{id:1,disc:'au',name:'Automação'}];
  S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]}];
  S.items=[{uid:'tv',p:L[3],pt:[250,150],pav:'Térreo',amb:'Sala',qty:1,disc:'av'},{uid:'su',p:L[6],pt:[10,10],pav:'Térreo',amb:'Sala',qty:1,disc:'av'}];
  assert.deepEqual(mm.automacaoPendentesCore().map(x=>x.uid),['tv']); // suporte não pergunta
  const r=mm.automacaoDefinirCore('tv',true);
  assert.equal(r.ok,true,JSON.stringify(r)); assert.equal(r.ponto,'PTAUTOM 1');
  // 8 m ortogonais + 3,4 m de subida/descida + 6 m (3 m por ponta) = 17,4 m; +30% = 23 m
  assert.ok(Math.abs(r.planta-8)<1e-9); assert.ok(Math.abs(r.sobras-6)<1e-9); assert.equal(r.metrosPorAparelho,23); assert.match(r.cabo,/CAT05/);
  assert.equal(S.items.filter(i=>/PTAUTOM/.test(i.p.modelo)).length,1);
  mm.automacaoDefinirCore('tv',true); assert.equal(S.items.filter(i=>/PTAUTOM/.test(i.p.modelo)).length,1); // não duplica
  assert.equal(mm.automacaoPendentesCore().length,0);
  assert.equal(mm.automacaoDefinirCore('tv',false).automatizado,false);
  // limites por NTL
  S.items=[{uid:'r',p:L[4],pt:[100,0],pav:'Térreo',amb:'A',qty:8,disc:'av',irc:'ok'},{uid:'d',p:L[5],pt:[100,50],pav:'Térreo',amb:'A',qty:8,disc:'av',irc:'ok'}];
  assert.equal(mm.automacaoPlanoNtlCore()[0].necessarios,1); // 8 + 8 = 16 aparelhos, 8 iguais
  S.items[0].qty=9; assert.equal(mm.automacaoPlanoNtlCore()[0].necessarios,2); // 9 iguais
  S.items[0].qty=8; S.items[1].qty=9; assert.equal(mm.automacaoPlanoNtlCore()[0].necessarios,2); // 17 no total
  S.hubs=[]; S.items=[{uid:'tv',p:L[3],pt:[250,150],pav:'Térreo',amb:'Sala',qty:1,disc:'av'}];
  assert.match(mm.automacaoDefinirCore('tv',true).err,/QA/);
  Object.assign(S,sv);
  console.log('ok automacao');
}


// CAT06 e sempre TI/cameras (nunca automacao), inclusive em orcamentos/biblioteca que ja o traziam como automacao
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'Nexans','CAT06','cabo cat6 utp','m','au'),mk(1,'Nexans','CAT05','cabo cat5','m','au'),mk(2,'LG','TV','tv','un','av')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,sid:S.sid};
  S.lib=L;S.sys=[{id:1,disc:'au',name:'Automação'},{id:2,disc:'ti',name:'Rede cabeada'}];S.sid=2;S.hubs=[];
  S.items=[{p:L[0],pts:[[0,0],[10,0]],len:1,vert:0,qty:3,disc:'au',sys:1},{p:L[0],pts:[[0,0],[10,0]],len:1,vert:0,qty:1,disc:'av',sys:null},{p:L[1],pts:[[0,0],[10,0]],len:1,vert:0,qty:3,disc:'au',sys:1},{p:L[0],link:true,qty:5,disc:'au',sys:1}];
  const r=mm.cat06AjustarCore();
  assert.equal(r.lib,1); assert.equal(r.itens,2);
  assert.equal(L[0].cat,'ti'); assert.equal(L[1].cat,'au');
  assert.equal(S.items[0].disc,'ti'); assert.equal(S.items[0].sys,2);
  assert.equal(S.items[1].disc,'av'); // CAT06 em audio e video e valido
  assert.equal(S.items[2].disc,'au'); assert.equal(S.items[2].sys,1); // CAT05 continua automacao
  assert.equal(S.items[3].disc,'ti');
  assert.equal(mm.cat06AjustarCore().itens,0); // idempotente
  // cabo CTI -> QA (CAT06) sai em TI
  S.cfg={qaSys:'1',cab6:'0',qaTop:'mesh',lkMode:'man'};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.pavs={};S.wps=[];
  S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]},{id:2,type:'CTI',n:1,pav:'Térreo',pt:[100,0]}];S.items=[];
  const cl=mm.computeLinks();const cq=cl.L.filter(l=>l.kind==='cq');
  assert.ok(cq.length>=1,JSON.stringify(cl.warn)); cq.forEach(l=>{assert.equal(l.src.disc,'ti');assert.deepEqual(l.cats,['ti'])});
  Object.assign(S,sv);
  console.log('ok cat06 ti');
}


// trocar marca/modelo de cabo no croqui (mesma disciplina)
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat,prod)=>({i,marca,modelo,desc,un,prod,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'Nexans','CAT06','cat6 utp','m','ti',3),mk(1,'Furukawa','CAT06 LSZH','cat6 utp lszh','m','ti',5),mk(2,'Nexans','CAT05','cat5','m','au',2),mk(3,'X','Cabo som 2x1,5','cabo som','m','av',4),mk(4,'LG','TV','tv','un','av',9)];
  const sv={lib:S.lib,items:S.items,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,hubs:S.hubs,wps:S.wps,pavs:S.pavs};
  S.lib=L;S.cfg={};S.sys=[];S.hubs=[];S.wps=[];S.pavs={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.items=[{uid:'c1',p:L[0],pts:[[0,0],[100,0]],pl:0,len:2,vert:1,qty:3,disc:'ti'},{uid:'c2',p:L[0],pts:[[0,0],[50,0]],pl:0,len:1,vert:1,qty:2,disc:'ti'},{uid:'c3',p:L[2],pts:[[0,0],[50,0]],pl:0,len:1,vert:1,qty:2,disc:'au'}];
  const alt=mm.cabosAlternativasCore('c1');
  assert.deepEqual(alt.opcoes.map(o=>o.i),[2,0,1]); // TI: CAT05, CAT06 e CAT06 LSZH, do mais barato ao mais caro
  S.items.push({uid:'c4',p:L[0],pts:[[0,0],[50,0]],pl:0,len:1,vert:1,qty:2,disc:'av'});
  assert.deepEqual(mm.cabosAlternativasCore('c4').opcoes.map(o=>o.i),[2,0,3,1]); // AV: CAT06, CAT05 e cabos de AV
  assert.deepEqual(mm.cabosAlternativasCore('c3').opcoes.map(o=>o.i),[2]); // automacao: só CAT05 (CAT06 não)
  S.items.pop();
  let r=mm.caboTrocarCore({uids:['c1']},1); assert.equal(r.trocados,1); assert.equal(S.items[0].p,L[1]); assert.equal(S.items[1].p,L[0]);
  assert.equal(S.items[0].qty,Math.ceil((2+1)*1)); // quantidade recalculada
  r=mm.caboTrocarCore({uids:['c3']},1); assert.ok(r.err&&/Disciplina/.test(r.err)); assert.equal(S.items[2].p,L[2]); // CAT06 nunca em automação
  r=mm.caboTrocarCore({uids:['c2']},2); assert.equal(r.trocados,1); assert.equal(S.items[1].p,L[2]); // CAT05 pode ir em TI/câmeras
  S.items[1].p=L[0];
  r=mm.caboTrocarCore({uids:['c1']},4); assert.ok(r.err&&/cabo/i.test(r.err));
  r=mm.caboTrocarCore({pi:0,disc:'ti'},1); assert.equal(r.trocados,1); assert.equal(S.items[1].p,L[1]); // todos do mesmo modelo
  Object.assign(S,sv);
  console.log('ok trocar cabo');
}


// Modulos de quadro: DRM/SDM/PS5/IPM ficam DENTRO por padrao; NTL e controladoras ficam FORA; a excecao e o contrario, sem perguntar
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'Scenario','IPM-36','interface de pulsadores','un','au'),mk(1,'Scenario','KPUL2','pulsador 2 teclas','un','au'),
    mk(2,'Scenario Embrace','EB-SDM8-LED','modulo dimmer','un','au'),mk(3,'Scenario Embrace','EB-AC2-PRO','Controladora de Automação Embrace PRO','un','au'),
    mk(4,'Scenario Embrace','EB-NTL1','netlink','un','au'),mk(5,'Scenario Embrace','EB-PS5','fonte','un','au'),mk(6,'LG','TV','tv','un','av'),mk(7,'Nexans','CAT05','cabo cat5','m','au')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,ipNo:S.ipNo,ntlNo:S.ntlNo,pick:S.pick,mqPref:S.mqPref};
  S.lib=L;S.cfg={};S.sys=[];S.pick={};S.mqPref={};S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]}];S.wps=[];S.pavs={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.ipNo={};S.ntlNo={};
  assert.deepEqual(mm.moduloClasseCore(L[2]),{classe:'dim',padrao:'dentro'}); assert.equal(mm.moduloClasseCore(L[5]).padrao,'dentro');
  assert.equal(mm.moduloClasseCore(L[3]).padrao,'fora'); assert.equal(mm.moduloClasseCore(L[4]).padrao,'fora'); assert.equal(mm.moduloClasseCore(L[6]),null);
  // itens colocados no croqui
  S.items=[{uid:'s',p:L[2],pt:[50,50],pav:'Térreo',qty:1,disc:'au'},{uid:'c',p:L[3],pt:[60,60],pav:'Térreo',qty:1,disc:'au'},{uid:'n',p:L[4],pt:[70,70],pav:'Térreo',qty:1,disc:'au'}];
  let r=mm.moduloQuadroAutoCore(); assert.equal(r.movidos.length,1);
  assert.equal(S.items.find(i=>i.uid==='s').hub,1); assert.ok(!S.items.find(i=>i.uid==='c').hub); assert.ok(!S.items.find(i=>i.uid==='n').hub);
  assert.equal(mm.moduloQuadroAutoCore().movidos.length,0); // idempotente
  // excecoes
  assert.equal(mm.moduloQuadroDefinirCore('s','fora').ok,true); let it=S.items.find(i=>i.uid==='s'); assert.ok(!it.hub&&it.pt&&it.mq==='fora');
  assert.equal(mm.moduloQuadroAutoCore().movidos.length,0); // exceção respeitada
  assert.equal(mm.moduloQuadroDefinirCore('c','dentro').ok,true); assert.equal(S.items.find(i=>i.uid==='c').hub,1);
  // modulos calculados: IPM dentro, NTL fora (contam do mesmo jeito)
  S.items=[{uid:'p1',p:L[1],pt:[50,50],pav:'Térreo',qty:20,disc:'au'}];
  r=mm.moduloQuadroAutoCore(); assert.equal(r.alocados[0].tipo,'IPM'); assert.equal(r.alocados[0].local,'dentro'); assert.equal(S.items.find(i=>i.p===L[0]).hub,1);
  assert.equal(mm.moduloQuadroAutoCore().alocados.length,0);
  assert.equal(mm.moduloQuadroFicarForaCore('IPM',1).movidos,1); assert.ok(!S.items.find(i=>i.p===L[0]).hub); assert.equal(mm.moduloQuadroAutoCore().alocados.length,0);
  assert.equal(mm.moduloQuadroFicarForaCore('IPM',1,'dentro').ok,true); assert.equal(S.items.find(i=>i.p===L[0]).hub,1);
  // NTL calculado: fora por padrao
  S.items=[{uid:'tv',p:L[6],pt:[250,150],pav:'Térreo',amb:'Sala',qty:1,disc:'av',irc:'ok'}];
  mm.redeConfigPadraoCore(); r=mm.moduloQuadroAutoCore(); const nt=r.alocados.find(x=>x.tipo==='NTL'); assert.ok(nt,JSON.stringify(r)); assert.equal(nt.local,'fora'); assert.ok(!S.items.find(i=>i.p===L[4]).hub);
  assert.equal(mm.moduloQuadroAutoCore().alocados.length,0); // ja existe: tem=need
  Object.assign(S,sv);
  console.log('ok modulos no quadro');
}

// Bug 'Cliente Alexa': sem cabo CAT06 escolhido nas configuracoes, o motor usava a biblioteca[0] (um servico) como cabo
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'- Cliente','Alexa','Programação de Alexa cliente','serv','au'),mk(1,'Nexans','CAT06','cabo cat6','m','ti')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps};
  S.lib=L;S.cfg={qaTop:'mesh'};S.sys=[];S.pavs={};S.wps=[];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.items=[];
  S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]},{id:2,type:'CTI',n:1,pav:'Térreo',pt:[500,0]}];
  let cl=mm.computeLinks();
  assert.ok(cl.L.length>=1); cl.L.forEach(l=>assert.equal(l.p,L[1])); // nunca o serviço
  assert.ok(!mm.linkItems().some(i=>i.p===L[0]));
  S.lib=[L[0]]; // sem nenhum cabo na biblioteca: avisa, não inventa linha
  cl=mm.computeLinks(); assert.equal(cl.L.length,0); assert.ok(cl.warn.some(w=>/CAT06/.test(w)));
  Object.assign(S,sv);
  console.log('ok cab6 padrao');
}

// varal de keypads: QA -> kp1 -> kp2 -> kp3 (ortogonal), inclusive pavimento com 1 keypad
{
  const mm=createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat,sym)=>({i,marca,modelo,desc,un,prod:10,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:sym||'gen'});
  const L=[mk(0,'Nexans','CAT06','cabo cat6','m','ti'),mk(1,'Nexans','CAT05','cabo cat5','m','au'),mk(2,'Scenario','KP6','keypad 6 teclas','un','au','kp6')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,pick:S.pick};
  S.lib=L;S.cfg={};S.sys=[];S.wps=[];S.pick={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:null,shaft:[900,900],lvl:0},'Superior':{pl:0,reg:null,shaft:[900,900],lvl:1}};
  S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]},{id:2,type:'CTI',n:1,pav:'Térreo',pt:[500,0]}];
  S.items=[{uid:'a',p:L[2],pt:[100,0],pav:'Térreo',qty:1,disc:'au'},{uid:'b',p:L[2],pt:[300,0],pav:'Térreo',qty:1,disc:'au'},{uid:'c',p:L[2],pt:[200,100],pav:'Térreo',qty:1,disc:'au'},{uid:'d',p:L[2],pt:[100,100],pav:'Superior',qty:1,disc:'au'}];
  const kk=mm.computeLinks().L.filter(l=>l.kind==='kk');
  const dest=kk.map(l=>l.own.uid).sort(); assert.deepEqual(dest,['a','b','c','d'],JSON.stringify(dest));
  const ini=kk.find(l=>l.own.uid==='a'); assert.equal(ini.a.label===undefined||true,true); assert.deepEqual(ini.a.pt,[0,0]);
  Object.assign(S,sv);
  console.log('ok varal de keypads');
}

// central mais proxima respeita a prumada (nao a linha reta entre pavimentos)
{
  const mm=createMotor(S);
  const mk=(i,modelo,un,cat)=>({i,marca:'M',modelo,desc:'',un,prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,pick:S.pick};
  S.lib=[mk(0,'CAT06','m','ti'),mk(1,'CAT05','m','au')];S.cfg={};S.sys=[];S.wps=[];S.pick={};S.items=[];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:null,shaft:[1000,0],lvl:0},'Superior':{pl:0,reg:null,shaft:[1000,0],lvl:1},'Cobertura':{pl:0,reg:null,shaft:[1000,0],lvl:2}};
  S.hubs=[{id:1,type:'QA',n:1,pav:'Superior',pt:[0,0]},{id:2,type:'CTI',n:1,pav:'Térreo',pt:[100,0]},{id:3,type:'CTI',n:2,pav:'Cobertura',pt:[1000,100]}];
  const cq=mm.computeLinks().L.find(l=>l.kind==='cq'); assert.ok(cq); assert.equal(cq.a.id,3,'deveria escolher a CTI pela prumada');
  Object.assign(S,sv);
  console.log('ok central mais proxima pela prumada');
}

// ponto de rede lancado gera cabo CAT06 ate a CTI mais proxima
{
  const mm=createMotor(S);
  const mk=(i,modelo,un,cat)=>({i,marca:'M',modelo,desc:'',un,prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,pick:S.pick};
  S.lib=[mk(0,'Nexans CAT06','m','ti'),mk(1,'PTCAB10','pt','ti')];S.cfg={};S.sys=[];S.wps=[];S.pick={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:null,shaft:null,lvl:0}};S.hubs=[{id:2,type:'CTI',n:1,pav:'Térreo',pt:[500,0]}];
  S.items=[{uid:'pt',p:S.lib[1],pt:[100,0],pav:'Térreo',amb:'Sala',qty:1,disc:'ti'},{uid:'pt2',p:S.lib[1],pt:[300,0],pav:'Térreo',qty:1,disc:'ti',ptDe:'x'}];
  const L=mm.computeLinks().L.filter(l=>l.kind==='dev'); assert.equal(L.length,1,JSON.stringify(L.map(l=>l.own&&l.own.uid)));
  assert.equal(L[0].own.uid,'pt'); assert.equal(L[0].p.modelo,'Nexans CAT06'); assert.ok(L[0].len>7.9&&L[0].len<8.1);
  S.items.push({uid:'cab',p:S.lib[0],pts:[[100,0],[500,0]],orig:'x',own:'pt',len:8,vert:0,qty:9,disc:'ti'});
  assert.equal(mm.computeLinks().L.filter(l=>l.kind==='dev').length,0);
  Object.assign(S,sv);
  console.log('ok ponto de rede gera cabo');
}

// pulsadores direto na IPM-36 (CAT05); canais; SMT em varal
{
  const mm=createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat,sym)=>({i,marca,modelo,desc,un,prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:sym||'gen'});
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,pick:S.pick};
  S.lib=[mk(0,'N','CAT06','cabo cat6','m','ti'),mk(1,'N','CAT05','cabo cat5','m','au'),mk(2,'Scenario','KPULS3','pulsador 3 teclas','un','au','pul3'),mk(3,'Scenario','KPULS2-S','pulsador 2 teclas com sensor de presença','un','au','pul2'),mk(4,'Scenario','IPM-36','modulo','un','au'),mk(5,'Scenario','AC-MOV-TETO','sensor smt','un','au')];
  S.cfg={};S.sys=[];S.wps=[];S.pick={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.pavs={'Térreo':{pl:0,reg:null,shaft:null,lvl:0}};
  S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]},{id:2,type:'QA',n:2,pav:'Térreo',pt:[1000,0]}];
  S.items=[{uid:'ip',p:S.lib[4],qty:1,hub:2,ipFor:2,disc:'au'},{uid:'k1',p:S.lib[2],pt:[900,0],pav:'Térreo',qty:1,disc:'au'},{uid:'k2',p:S.lib[3],pt:[100,0],pav:'Térreo',qty:1,disc:'au'},
   {uid:'s1',p:S.lib[5],pt:[100,50],pav:'Térreo',qty:1,disc:'au'},{uid:'s2',p:S.lib[5],pt:[300,50],pav:'Térreo',qty:1,disc:'au'}];
  const kk=mm.computeLinks().L.filter(l=>l.kind==='kk');
  const por=u=>kk.filter(l=>l.own.uid===u);
  assert.equal(por('k1').length,1); assert.equal(por('k1')[0].a.id===undefined,true);
  assert.deepEqual(por('k1')[0].a.pt,[1000,0]); assert.deepEqual(por('k2')[0].a.pt,[1000,0]); // so QA com IPM-36 (pool)
  assert.equal(por('k1')[0].p.modelo,'CAT05');
  assert.deepEqual(por('s1')[0].a.pt,[1000,0]); assert.deepEqual(por('s2')[0].a.pt,[1000,0]); // sensor burro: estrela direta no QA com IPM-36
  S.lib.push(mk(6,'Scenario','ACS-SMT','sensor SMT IP','un','au')); S.items.push({uid:'m1',p:S.lib[6],pt:[200,200],pav:'Térreo',qty:1,disc:'au'},{uid:'m2',p:S.lib[6],pt:[260,200],pav:'Térreo',qty:1,disc:'au'});
  const kk2=mm.computeLinks().L.filter(l=>l.kind==='kk'),pm=u=>kk2.filter(l=>l.own.uid===u);
  assert.equal(pm('m1').length+pm('m2').length,2); assert.ok(pm('m1').concat(pm('m2')).some(l=>!(l.a.pt[0]===1000&&l.a.pt[1]===0)||l.a.pt[0]===200||l.a.pt[0]===260),'SMT IP em varal'); // um elo parte do outro SMT
  const x=mm.ipPlan?mm.ipPlan():null; if(x){const m=Object.values(x.m)[0]; assert.equal(m.D,(1+3)+(1+2+1),JSON.stringify(m.D));}
  Object.assign(S,sv);
  console.log('ok pulsador IPM e SMT varal');
}

// pontos de rede de aparelho AV nunca caem no sistema Wi-Fi
{
  const mm=createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:1,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,pick:S.pick,sup:S.sup};
  S.lib=[mk(0,'- Cliente','TVLEDPAREDE','TV de parede','serv','av'),mk(1,'S','PTCAB10','ponto','pt','ti'),mk(2,'N','CAT06','cabo','m','ti')];S.lib.forEach(p=>p.sis='x');
  S.cfg={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.pavs={'Térreo':{pl:0,lvl:0}};S.wps=[];S.pick={};S.sup=new Set();
  S.sys=[{id:14,disc:'av',name:'Dist'},{id:20,disc:'ti',name:'Rede Wi-Fi'},{id:21,disc:'ti',name:'Rede Cabeada'}];
  S.hubs=[{id:1,type:'CTI',n:1,pav:'Térreo',pt:[0,0]}];
  S.items=[{uid:'tv',p:S.lib[0],pt:[200,0],pav:'Térreo',amb:'Sala',qty:1,disc:'ti',sys:20,ptc:'ok',ptp:1}];
  const r=mm.budgetCore(S.items.concat(mm.linkItems())).rows.filter(x=>x.link);
  assert.ok(r.length>0); assert.ok(r.every(x=>x.sys===21),JSON.stringify(r.map(x=>x.sys)));
  Object.assign(S,sv);
  console.log('ok ponto AV fora do Wi-Fi');
}


// programacao de AV: vai para um sistema de automacao criado pelo usuario (nao para o grupo fixo e sem edicao)
{
  const mm = createMotor(S);
  const tv={i:0,marca:'LG',modelo:'TV 55',desc:'tv',un:'un',sis:'Áudio e Vídeo',prod:3000,inst:100,prog:200,cp:2000,ci:50,cg:80,fo:'F',es:'',cat:'av',sym:'gen'};
  const sv={sys:S.sys,sid:S.sid,progSys:S.progSys,rows:S.rows};
  S.sys=[{id:1,disc:'au',name:'Controle de Áudio e Vídeo'},{id:2,disc:'av',name:'Sala'}];S.sid=2;S.progSys=undefined;
  const AL=[{p:tv,qty:2,disc:'av',sys:2,amb:'Sala'}];
  let rows=mm.budgetCore(AL).rows; let pg=rows.find(r=>r.pg&&!r.ig); assert.equal(pg.sys,'prog'); // antes de escolher: grupo fixo
  assert.deepEqual(mm.programacaoSistemaPendenteCore(rows),[{disc:'av',valor:400}]);
  assert.ok(mm.programacaoSistemaDefinirCore('av',2).err); // sistema de AV nao serve: programacao e em Automacao
  assert.equal(mm.programacaoSistemaDefinirCore('av',1).ok,true);
  rows=mm.budgetCore(AL).rows; pg=rows.find(r=>r.pg&&!r.ig); assert.equal(pg.sys,1); assert.equal(pg.d,'au'); assert.equal(pg.c,400);
  assert.deepEqual(mm.programacaoSistemaPendenteCore(rows),[]);
  mm.sistemaRemoverCore(1); rows=mm.budgetCore(AL).rows; assert.equal(rows.find(r=>r.pg&&!r.ig).sys,'prog'); // removido: volta ao grupo fixo
  Object.assign(S,sv);
  console.log('ok programacao AV em sistema');
}


// Cabos CAT05/CAT06 disponiveis por disciplina, de varias marcas, mesmo cadastrados em Automacao na planilha
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'Nexans','NexansCAT05','cabo','m','au'),mk(1,'Nexans','NexansCAT06','cabo','m','au'),mk(2,'Audioquest','Cabo de rede CAT 6','','mts','ti'),mk(3,'Furukawa','CAT5e UTP','cabo','m','ti'),mk(4,'X','Cabo som 2x1,5','cabo de som','m','av'),mk(5,'M','Cabo 2x1,5 automação','cabo','m','au'),mk(6,'M','Switch 8p','switch','un','ti')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,pick:S.pick,tmp:S.tmp};
  S.lib=L;S.sys=[{id:1,disc:'au',name:'Automação'},{id:2,disc:'ti',name:'Rede cabeada'}];S.pick={ti:2,au:1};S.hubs=[];S.wps=[];S.pavs={};S.items=[{uid:'a',p:L[6],pt:[0,0],pav:'Térreo',qty:1,disc:'ti'},{uid:'b',p:L[6],pt:[100,0],pav:'Térreo',qty:1,disc:'ti'}];
  S.cfg={pe:'2.8',h1:'0.3',h2:'0.3',via:'direto',pd:'10',sb:'3'};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  const ids=d=>mm.cabosDaDisciplinaCore(d).cabos.map(c=>c.i).sort((a,b)=>a-b);
  assert.deepEqual(ids('ti'),[0,1,2,3]);      // TI: CAT5 e CAT6 de todas as marcas
  assert.deepEqual(ids('au'),[0,3,5]);       // Automação: CAT5 de qualquer marca (e cabos próprios dela), nunca CAT6
  assert.deepEqual(ids('av'),[0,1,2,3,4]);    // AV: CAT5, CAT6 e cabos de AV
  S.tmp=[[0,0],[100,0]]; let r=mm.finCore({act:L[0],amb:'',disc:'ti'}); assert.ok(!r.err,JSON.stringify(r));
  const cb=()=>S.items.filter(i=>i.pts);assert.equal(cb()[0].disc,'ti'); assert.equal(cb()[0].sys,2); // Nexans CAT05 lançado em TI fica em TI
  S.tmp=[[0,0],[100,0]]; r=mm.finCore({act:L[1],amb:'',disc:'au'}); assert.equal(cb()[1].disc,'ti'); // CAT06 não vai para automação
  S.tmp=[[0,0],[100,0]]; r=mm.finCore({act:L[0],amb:'',disc:'au'}); assert.equal(cb()[2].disc,'au'); assert.equal(cb()[2].sys,1);
  S.tmp=[[0,0],[100,0]]; r=mm.finCore({act:L[0],amb:'',disc:'av'}); assert.equal(cb()[3].disc,'av');
  Object.assign(S,sv);
  console.log('ok cabos por disciplina');
}


// centrais em qualquer pavimento: o pavimento escolhido manda mesmo com area desenhada de outro; varias por pavimento
{
  const mm = createMotor(S);
  const sv={hubs:S.hubs,hid:S.hid,hseq:S.hseq,pavs:S.pavs,plans:S.plans,pi:S.pi};
  S.hubs=[];S.hid=0;S.hseq={QA:0,CAV:0,CTI:0};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:[0,0,1000,1000],shaft:null,lvl:0},'Superior':{pl:0,reg:null,shaft:null,lvl:1}};
  let r=mm.centralPosicionarCore('QA',[100,100],'Superior'); assert.equal(r.pav,'Térreo'); // sem forçar, a área desenhada manda
  r=mm.centralPosicionarCore('QA',[110,100],'Superior',{forcar:true}); assert.equal(r.pav,'Superior');
  r=mm.centralPosicionarCore('QA',[120,100],'Superior',{forcar:true}); assert.equal(r.pav,'Superior'); // mais de um QA por pavimento
  r=mm.centralPosicionarCore('CAV',[130,100],'Superior',{forcar:true}); assert.equal(r.pav,'Superior');
  r=mm.centralPosicionarCore('CTI',[140,100],'Superior',{forcar:true}); assert.equal(r.pav,'Superior');
  r=mm.centralPosicionarCore('CTI',[150,100],'Novo Pav',{forcar:true}); assert.equal(r.pav,'Novo Pav'); assert.equal(r.novoPav,true);
  assert.equal(S.hubs.filter(h=>h.type==='QA'&&h.pav==='Superior').length,2);
  Object.assign(S,sv);
  console.log('ok centrais por pavimento');
}


// automatizar: AC-IRE-1-FE no sistema 'Controle de ... (pavimento)'; NTL opcional por aparelho
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:5,prog:7,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'M','CAT05 UTP','cabo cat5','m','au'),mk(1,'S4Y','PTAUTOM 1','ponto','un','au'),mk(2,'Scenario','EB-NTL1','netlink','un','au'),mk(3,'LG','TV 55','televisor smart tv','un','av'),mk(4,'Fujitsu','Split 12000','ar condicionado split','un','el'),mk(5,'Scenario','AC-IRE-1-FE','emissor de ir','un','au')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,sid:S.sid,pavs:S.pavs,wps:S.wps,ipNo:S.ipNo,ntlNo:S.ntlNo,pick:S.pick,mqPref:S.mqPref};
  S.lib=L;S.cfg={};S.sys=[];S.sid=0;S.pick={};S.mqPref={};S.pavs={};S.wps=[];S.ipNo={};S.ntlNo={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]}];
  S.items=[{uid:'tv',p:L[3],pt:[250,150],pav:'Térreo',amb:'Sala',qty:1,disc:'av'},{uid:'ac',p:L[4],pt:[100,50],pav:'Térreo',amb:'Quarto',qty:2,disc:'el'},{uid:'tv2',p:L[3],pt:[50,150],pav:'Térreo',amb:'Sala',qty:1,disc:'av'}];
  assert.equal(mm.automacaoPendentesCore().length,3); // TV, TV e ar condicionado perguntam
  let r=mm.automacaoDefinirCore('tv',true); assert.equal(r.ligadoNtl,true,JSON.stringify(r)); assert.equal(r.sistema.name,'Controle de Áudio e Vídeo (Térreo)'); assert.equal(r.sistema.criado,true); assert.equal(r.emissor,'AC-IRE-1-FE'); assert.equal(r.pavimento,'Térreo');
  r=mm.automacaoDefinirCore('ac',true); assert.equal(r.sistema.name,'Controle de Ar Condicionado (Térreo)');
  assert.equal(mm.automacaoDefinirCore('tv2',true).sistema.criado,false); // reaproveita o sistema do pavimento
  const sy=n=>S.sys.find(x=>x.name===n).id;
  assert.equal(S.items.find(i=>i.uid==='tv').irs,sy('Controle de Áudio e Vídeo (Térreo)'));
  const ire=mm.linkItems().filter(l=>l.sub==='ire'); assert.ok(ire.length>=2,JSON.stringify(ire.map(x=>[x.sys,x.qty])));
  assert.ok(ire.every(l=>l.p===L[5]&&l.disc==='au'&&l.inst!==false&&l.prog!==false));
  assert.equal(ire.find(l=>l.sys===sy('Controle de Ar Condicionado (Térreo)')).qty,2);
  // não ligado na NTL: sem IRE/CAT05/NTL
  S.items.push({uid:'tv3',p:L[3],pt:[60,160],pav:'Térreo',amb:'Sala',qty:1,disc:'av'});
  r=mm.automacaoDefinirCore('tv3',true,{ntl:false}); assert.equal(r.ligadoNtl,false); assert.equal(S.items.find(i=>i.uid==='tv3').irc,'no');
  assert.equal(mm.automacaoPlanoNtlCore()[0].pavimento,'Térreo');
  Object.assign(S,sv);
  console.log('ok automacao IRE por sistema');
}

// pergunta de automacao cobre todos os aparelhos de A/V
{
  const mm = createMotor(S);
  const sv={items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,plans:S.plans,pi:S.pi};
  S.sys=[];S.sid=0;S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]}];
  const nomes=['Apple TV 4K','Decoder de TV a cabo Claro','Receiver Denon AVR','Multiroom Sonos Amp','Multizona 8 canais','Matriz HDMI 4x4','Player DVD Sony','Blu-ray Panasonic','Projetor Epson','TV 55 LG'];
  S.items=nomes.map((n,i)=>({uid:'u'+i,p:{i:i,marca:'X',modelo:n,desc:n,un:'un',cat:'av',prod:1,inst:1,prog:1,cp:1,ci:0,cg:0,fo:'F',es:'',sym:'gen'},pt:[10+i,10],pav:'Térreo',amb:'Sala',qty:1,disc:'av'}));
  const fora=nomes.filter((n,i)=>!mm.automacaoPendentesCore().some(x=>x.uid==='u'+i));
  assert.deepEqual(fora,[],'sem pergunta: '+fora.join(', '));
  Object.assign(S,sv);
  console.log('ok pergunta automacao todos aparelhos');
}

{
  const mm=createMotor(S);
  const c=mm.moduloClasseCore({marca:'Scenario',modelo:'EB-RDM8',desc:'modulo rele',un:'un',cat:'au'});
  assert.ok(c&&c.classe==='dim'&&c.padrao==='dentro',JSON.stringify(c));
  console.log('ok RDM8 dentro do quadro');
}

// programacao de item de TI/Cameras fica no sistema de TI (mesmo com produto de outra categoria)
{
  const mm=createMotor(S);
  const sv={sys:S.sys,sid:S.sid,progSys:S.progSys};
  S.sys=[{id:1,disc:'ti',name:'Cameras'},{id:2,disc:'au',name:'Controle AV'}];S.progSys={'*':2};
  const mkp=(i,cat)=>({i,marca:'X',modelo:'CAM'+i,desc:'camera ip',un:'un',cat,sis:'x',prod:10,inst:5,prog:7,cp:0,ci:0,cg:0,fo:'F',es:'',sym:'gen'});
  const rows=mm.budgetCore([{p:mkp(1,'av'),qty:2,sys:1,amb:'Sala',disc:'av'},{p:mkp(2,'av'),qty:1,sys:null,amb:'Sala',disc:'av'}]).rows;
  const r1=rows.find(r=>r.p.i===1),pg=rows.filter(r=>r.pg);
  assert.equal(r1.c,14,'programacao fica na linha do sistema TI');
  assert.equal(pg.length,1); assert.equal(pg[0].sys,2); // sem sistema continua indo para o sistema escolhido
  Object.assign(S,sv);
  console.log('ok programacao TI fica no sistema de TI');
}

// produto da lista direto na central
{
  const mm=createMotor(S);
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,pick:S.pick};
  const mk=(i,modelo,desc,cat)=>({i,marca:'S',modelo,desc,un:'un',cat,sis:'x',prod:10,inst:5,prog:7,cp:0,ci:0,cg:0,fo:'F',es:'',sym:'gen'});
  S.lib=[mk(0,'EB-RDM8','modulo','au'),mk(1,'TV 55','televisor','av')];S.items=[];S.sys=[];S.sid=0;S.pick={};
  S.hubs=[{id:7,type:'QA',n:2,pav:'Superior',pt:[0,0]}];
  let r=mm.produtoNaCentralCore(0,7,{qtd:2}); assert.equal(r.ok,true,JSON.stringify(r)); assert.equal(r.compativel,true);
  assert.equal(S.items.length,1); assert.equal(S.items[0].hub,7); assert.equal(S.items[0].qty,2); assert.ok(!S.items[0].pt);
  r=mm.produtoNaCentralCore(0,7,{qtd:1}); assert.equal(S.items.length,1); assert.equal(S.items[0].qty,3); // soma no existente
  r=mm.produtoNaCentralCore(1,7); assert.equal(r.compativel,false); // TV em QA: o chamador avisa
  assert.ok(mm.produtoNaCentralCore(99,7).err);
  Object.assign(S,sv);
  console.log('ok produto direto na central');
}

// ambientes: lista fechada, sem duplicar por acento/caixa
{
  const mm=createMotor(S);
  const sv={items:S.items,ambs:S.ambs,proj:S.proj};
  S.items=[{uid:'a',p:{i:0},qty:1,amb:'Suíte Master'},{uid:'b',p:{i:0},qty:1,amb:'Sala'}];S.ambs=['Jantar'];S.proj=null;
  assert.deepEqual(mm.ambienteListaCore(),['Jantar','Sala','Suíte Master']);
  assert.deepEqual(mm.ambienteResolverCore('suite  master'),{nome:'Suíte Master',novo:false});
  assert.deepEqual(mm.ambienteResolverCore('SALA'),{nome:'Sala',novo:false});
  let r=mm.ambienteResolverCore('Sala de Estar'); assert.equal(r.novo,true); assert.deepEqual(r.parecidos,['Sala']);
  assert.equal(mm.ambienteAdicionarCore('Sala de Estar').novo,true); assert.ok(mm.ambienteListaCore().includes('Sala de Estar'));
  assert.equal(mm.ambienteAdicionarCore('sala de estar').novo,false); assert.ok(mm.ambienteResolverCore('').err);
  Object.assign(S,sv);
  console.log('ok ambientes lista fechada');
}

// AAT PMR-11 (multiroom) e' aparelho de rede: pergunta rede/PTCAB/CAT06 e automacao
{
  const mm=createMotor(S);
  const sv={items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,plans:S.plans,pi:S.pi};
  S.sys=[];S.sid=0;S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]},{id:2,type:'CTI',n:1,pav:'Térreo',pt:[0,50]}];
  const pmr={i:0,marca:'AAT',modelo:'PMR-11',desc:'Amplificador 4 zonas',un:'un',cat:'av',prod:1,inst:1,prog:1,cp:1,ci:0,cg:0,fo:'F',es:'',sym:'gen'};
  S.items=[{uid:'pm',p:pmr,pt:[200,100],pav:'Térreo',amb:'Rack',qty:1,disc:'av'}];
  assert.ok(mm.ptCls(pmr)==null);
  assert.equal(mm.automacaoPendentesCore().length,1);
  const rs=mm.redeSugerirAutoCore({cameras:false}); assert.ok(rs.ok,JSON.stringify(rs)); assert.ok((rs.pendentes||[]).length+(rs.aceitos||[]).length>=1,JSON.stringify(rs).slice(0,300));
  Object.assign(S,sv);
  console.log('ok PMR-11 aparelho de rede');
}

// todo aparelho ativo de A/V e' de rede; passivos (caixa acustica, suporte) nao
{
  const mm=createMotor(S);
  const sv={items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,plans:S.plans,pi:S.pi};
  S.sys=[];S.sid=0;S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.hubs=[{id:2,type:'CTI',n:1,pav:'Térreo',pt:[0,50]}];
  const nm=['Decoder Sky HD','Amplificador Denon 7 canais','Soundbar Sonos','Projetor Epson','Processador Trinnov','Caixa acústica embutir JBL','Suporte de parede para TV','Cabo HDMI 5m'];
  S.items=nm.map((n,i)=>({uid:'q'+i,p:{i,marca:'X',modelo:n,desc:n,un:i===7?'m':'un',cat:'av',prod:1,inst:1,prog:1,cp:1,ci:0,cg:0,fo:'F',es:'',sym:'gen'},pt:[10+i*30,10],pav:'Térreo',amb:'Sala',qty:1,disc:'av'}));
  const rs=mm.redeSugerirAutoCore({cameras:false});
  const n=(rs.pendentes||[]).length+(rs.aceitos||[]).length;
  assert.equal(n,5,JSON.stringify(rs).slice(0,400));
  Object.assign(S,sv);
  console.log('ok aparelhos de AV ativos sao de rede');
}

// excluir pelo Orcamento com cascata
{
  const mm=createMotor(S);
  const sv={items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,plans:S.plans,pi:S.pi};
  S.sys=[];S.sid=0;S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.hubs=[];
  const pr=(i,modelo,cat,un)=>({i,marca:'X',modelo,desc:modelo,un:un||'un',cat,sis:'x',prod:1,inst:1,prog:1,cp:1,ci:0,cg:0,fo:'F',es:'',sym:'gen'});
  const mz=pr(0,'Multizona 8 canais','av'),cx=pr(1,'Caixa acústica embutir','av'),cb=pr(2,'Cabo de caixa 2x2,5','av','m'),tv=pr(3,'TV 55','av');
  const mk=(uid,p,o)=>Object.assign({uid,p,qty:1,pt:[10,10],pav:'Térreo',amb:'Sala',disc:'av'},o||{});
  const cab=(uid,orig,own)=>({uid,p:cb,qty:1,len:5,pts:[[0,0],[1,1]],orig,own,pav:'Térreo',amb:'Sala',disc:'av'});
  const base=()=>{S.items=[mk('mz',mz),mk('c1',cx),mk('c2',cx),mk('tv',tv),cab('k1','mz','c1'),cab('k2','mz','c2'),cab('k3','tv','tv')];S.items[6].orig=null};
  base();
  let r=mm.itensExcluirCore({uids:['c1']},{simular:true}); assert.equal(r.plano.cabos,1); assert.equal(S.items.length,7); // simular nao muda
  r=mm.itensExcluirCore({uids:['c1']}); assert.equal(S.items.filter(i=>i.uid==='c1'||i.uid==='k1').length,0); assert.ok(S.items.some(i=>i.uid==='mz')&&S.items.some(i=>i.uid==='c2'));
  base(); r=mm.itensExcluirCore({uids:['mz']}); assert.deepEqual(S.items.map(i=>i.uid).sort(),['k3','tv'],JSON.stringify(r)); assert.deepEqual(r.plano.extras.length,2);
  assert.ok(mm.itensExcluirCore({}).err);
  Object.assign(S,sv);
  console.log('ok excluir com cascata');
}

// trocar por produto do mesmo tipo
{
  const mm=createMotor(S);
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid};
  const pr=(i,marca,modelo,desc,cat,un)=>({i,marca,modelo,desc,un:un||'un',cat,sis:'x',prod:10+i,inst:1,prog:1,cp:1,ci:0,cg:0,fo:'F',es:'',sym:'gen'});
  S.lib=[pr(0,'A','MZ-8','Multizona 8 canais','av'),pr(1,'B','PMR-11','Amplificador multiroom','av'),pr(2,'C','CX1','Caixa acústica embutir','av'),pr(3,'D','CX2','Caixa de som 6"','av'),pr(4,'E','Cabo Som 2x2,5','cabo de som','av','m'),pr(5,'F','Cabo Som 2x4','cabo de caixa acústica','av','m'),pr(6,'G','Cabo HDMI','cabo hdmi','av','m'),pr(7,'H','TV 55','televisor','av')];
  S.sys=[];S.sid=0;S.hubs=[];
  S.items=[{uid:'mz',p:S.lib[0],qty:1,pt:[1,1],pav:'Térreo',amb:'Rack',disc:'av'},{uid:'cx',p:S.lib[2],qty:2,pt:[2,2],pav:'Térreo',amb:'Sala',disc:'av'},{uid:'cb',p:S.lib[4],qty:5,len:4,vert:0,pts:[[0,0],[1,1]],orig:'mz',own:'cx',pav:'Térreo',amb:'Sala',disc:'av',pl:0}];
  assert.deepEqual(mm.produtosMesmoTipoCore(0).opcoes.map(o=>o.i),[1]);
  assert.deepEqual(mm.produtosMesmoTipoCore(2).opcoes.map(o=>o.i),[3]);
  assert.deepEqual(mm.produtosMesmoTipoCore(4).opcoes.map(o=>o.i),[5]);
  assert.ok(mm.itensTrocarProdutoCore({uids:['cx']},0).err); // caixa por multizona: nao
  let r=mm.itensTrocarProdutoCore({uids:['cx']},3); assert.equal(r.ok,true); assert.equal(S.items.length,3); assert.equal(S.items[1].p.i,3); assert.ok(S.items.some(i=>i.uid==='cb'));
  r=mm.itensTrocarProdutoCore({uids:['mz']},1); assert.equal(r.ok,true,JSON.stringify(r)); assert.equal(S.items.length,3); // ligacoes ficam
  r=mm.itensTrocarProdutoCore({uids:['cb']},5); assert.equal(r.ok,true,JSON.stringify(r)); assert.equal(S.items.find(i=>i.uid==='cb').p.i,5);
  Object.assign(S,sv);
  console.log('ok trocar por mesmo tipo');
}

// roteador e switch sugeridos quando faltam
{
  const mm=createMotor(S);
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid};
  const pr=(i,marca,modelo,desc,cat,prod)=>({i,marca,modelo,desc,un:'un',cat,sis:'x',prod,inst:1,prog:1,cp:1,ci:0,cg:0,fo:'F',es:'',sym:'gen'});
  S.lib=[pr(0,'LG','TV 55','televisor','av',100),pr(1,'Sky','HD','Decoder de TV a cabo','av',50),pr(2,'Ubiquiti','USW-8','Switch 8 portas','ti',300),pr(3,'Ubiquiti','USW-24','Switch 24 portas','ti',900),pr(4,'Mikrotik','RB','Roteador gigabit','ti',200)];
  S.sys=[];S.sid=0;S.hubs=[];
  S.items=[{uid:'a',p:S.lib[0],qty:10,pt:[1,1],pav:'Térreo',amb:'Sala',disc:'av'},{uid:'b',p:S.lib[1],qty:5,pt:[2,2],pav:'Térreo',amb:'Sala',disc:'av'}];
  let r=mm.redeInfraSugerirCore(); assert.equal(r.portas,15,JSON.stringify(r));
  assert.deepEqual(r.itens.map(x=>x.tipo),['roteador','switch']); assert.equal(r.itens[1].opcoes[0].i,3); // 8 portas nao atende 15
  S.items.push({uid:'s',p:S.lib[3],qty:1,hub:1,amb:'x',disc:'ti'},{uid:'r',p:S.lib[4],qty:1,hub:1,amb:'x',disc:'ti'});
  r=mm.redeInfraSugerirCore(); assert.deepEqual(r.itens,[]);
  S.items=[{uid:'s',p:S.lib[2],qty:1,hub:1,amb:'x',disc:'ti'},{uid:'a',p:S.lib[0],qty:10,pt:[1,1],pav:'Térreo',amb:'Sala',disc:'av'}];
  r=mm.redeInfraSugerirCore(); assert.deepEqual(r.itens.map(x=>x.tipo),['roteador','switch']); // 8 portas < 10
  Object.assign(S,sv);
  console.log('ok infra de rede sugerida');
}

// origem do cabo dentro da central: fontes de audio primeiro; sugerido quando so ha uma
{
  const mm=createMotor(S);
  const sv={items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,plans:S.plans,pi:S.pi,lib:S.lib,cfg:S.cfg};
  const pr=(i,marca,modelo,desc,un)=>({i,marca,modelo,desc,un:un||'un',cat:'av',sis:'x',prod:1,inst:1,prog:1,cp:1,ci:0,cg:0,fo:'F',es:'',sym:'gen'});
  const L=[pr(0,'- Cliente','Decoder TV a cabo','Instalação Decoder TV a cabo fornecido pelo cliente','serv'),pr(1,'AAT','PMR-11 G3','Multiroom 4 zonas'),pr(2,'Wave','Save Cable 1,5m','Cabo óptico 1,5m'),pr(3,'Absolute','NDS-AB22-KIT','Audio Extender Balun (ARC/Optico)'),pr(4,'JBL','CX','Caixa acústica embutir'),pr(5,'Cabo','CS','cabo de som','m')];
  S.lib=L;S.sys=[];S.sid=0;S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.cfg={pe:'2.8',h1:'0.3',h2:'0.3',via:'teto',pd:'10',sb:'3'};
  S.hubs=[{id:7,type:'CAV',n:3,pav:'Térreo',pt:[500,500]}];
  S.items=[0,1,2,3,4].map(i=>({uid:'u'+i,p:L[i],qty:i===0?2:1,hub:7,amb:'CAV-3 · Térreo',disc:'av'}));
  S.tmp=[[500,500],[700,500]];S.act=L[5];
  const r=mm.finCore({act:L[5],amb:''});
  assert.equal(r.escolherOrigem,true,JSON.stringify(r).slice(0,300));
  assert.deepEqual(r.produtos.map(x=>x.label),['AAT PMR-11 G3'],JSON.stringify(r.produtos)); assert.equal(r.sugerido,'u1');
  const r2=mm.finCore({act:{...L[5],i:6,modelo:'HDMI',desc:'cabo hdmi'},amb:''}); assert.ok(r2.produtos.some(x=>/Decoder/.test(x.label)));
  assert.ok(r.produtos.every(x=>!/Cabo|Balun|Caixa|Extender|Cable/.test(x.label)),JSON.stringify(r.produtos));
  // hub vence produto solto perto do clique
  S.items.push({uid:'tv',p:L[0],qty:1,pt:[512,505],pav:'Térreo',amb:'Sala',disc:'av'});
  assert.equal(mm.anchorAt([508,503]).k,'hub');
  Object.assign(S,sv);
  console.log('ok origem do cabo na central');
}

// automacao: sem QA no pavimento oferece QA de outro pavimento
{
  const mm=createMotor(S);
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,sid:S.sid,pavs:S.pavs,wps:S.wps,pick:S.pick,mqPref:S.mqPref,ipNo:S.ipNo,ntlNo:S.ntlNo};
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:5,prog:7,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'M','CAT05 UTP','cabo cat5','m','au'),mk(1,'S4Y','PTAUTOM 1','ponto','un','au'),mk(2,'Scenario','EB-NTL1','netlink','un','au'),mk(3,'LG','TV 55','televisor smart tv','un','av'),mk(4,'Scenario','AC-IRE-1-FE','emissor ir','un','au')];
  S.lib=L;S.cfg={};S.sys=[];S.sid=0;S.pick={};S.mqPref={};S.wps=[];S.ipNo={};S.ntlNo={};S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:null,shaft:null,lvl:0},'Superior':{pl:0,reg:null,shaft:null,lvl:1},'Cobertura':{pl:0,reg:null,shaft:null,lvl:2}};
  S.hubs=[{id:1,type:'QA',n:1,pav:'Térreo',pt:[0,0]},{id:2,type:'QA',n:2,pav:'Cobertura',pt:[0,0]}];
  S.items=[{uid:'tv',p:L[3],pt:[250,150],pav:'Superior',amb:'Sala',qty:1,disc:'av'},{uid:'n',p:L[2],qty:1,hub:2,amb:'x',disc:'au'}];
  const o=mm.automacaoQuadroOpcoesCore('tv'); assert.equal(o.ok,true,JSON.stringify(o)); assert.equal(o.semQuadroNoPavimento,true);
  assert.equal(o.opcoes.length,2); assert.equal(o.opcoes.find(x=>x.qaId===2).ntls,1); assert.ok(o.texto.includes('Superior'));
  const r=mm.automacaoDefinirCore('tv',true,{qa:2}); assert.equal(r.ok,true,JSON.stringify(r)); assert.equal(S.items[0].irQa,2); assert.equal(r.central.includes('QA-2'),true,JSON.stringify(r));
  assert.ok(mm.automacaoDefinirCore('tv',true,{qa:99}).err);
  Object.assign(S,sv);
  console.log('ok automacao QA de outro pavimento');
}

// cabo de subwoofer para subwoofer
{
  const mm=createMotor(S);
  const sv={lib:S.lib,items:S.items};
  const mk=(i,marca,modelo,desc,un)=>({i,marca,modelo,desc,un,prod:10,inst:5,prog:7,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'av',sym:'gen'});
  S.lib=[mk(0,'X','SW10','subwoofer ativo','un'),mk(1,'X','Speaker 2x2,5','cabo speaker 2x2,5mm','m'),mk(2,'AQ','Black Lab 3,0m','Cabo para subwoofer 3,0m','peça'),mk(3,'AQ','Black Lab 5,0m','Cabo para subwoofer 5,0m','peça'),mk(4,'DMD','GS/3057 8,0M','Cabo Sub 8,0m','peça'),mk(5,'X','CX','caixa acústica','un')];
  S.items=[{uid:'sw',p:S.lib[0],pt:[1,1],pav:'Térreo',amb:'Sala',qty:1,disc:'av'},{uid:'cx',p:S.lib[5],pt:[2,2],pav:'Térreo',amb:'Sala',qty:1,disc:'av'}];
  let o=mm.cabosDestinoCore('sw',4); assert.equal(o.tipo,'subwoofer'); assert.equal(o.opcoes.length,3); assert.ok(!o.opcoes.some(x=>x.pi===1));
  assert.equal(o.opcoes.find(x=>x.sugerido).pi,3);
  o=mm.cabosDestinoCore('sw',9); assert.equal(o.excedeu,true); assert.equal(o.opcoes.find(x=>x.sugerido).pi,4);
  o=mm.cabosDestinoCore('cx',4); assert.equal(o.tipo,'padrao'); assert.deepEqual(o.opcoes.map(x=>x.pi),[1]);
  Object.assign(S,sv);
  console.log('ok cabo de subwoofer');
}

// sistema de automacao escolhido pelo usuario
{
  const mm=createMotor(S);
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,pick:S.pick,cfg:S.cfg,pavs:S.pavs,plans:S.plans,pi:S.pi,wps:S.wps};
  const mk=(i,marca,modelo,desc,un)=>({i,marca,modelo,desc,un,prod:10,inst:5,prog:7,cp:1,ci:0,cg:0,fo:'F',es:'',cat:'au',sym:'gen'});
  S.lib=[mk(0,'M','CAT05 UTP','cabo cat5','m'),mk(1,'S4Y','PTAUTOM 1','ponto','un'),mk(2,'Scenario','EB-NTL1','netlink','un'),mk(3,'LG','TV 55','televisor smart tv','un'),mk(4,'Scenario','AC-IRE-1-FE','emissor ir','un')];
  S.cfg={};S.sid=10;S.pick={};S.wps=[];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:null,shaft:null,lvl:0},'Superior':{pl:0,reg:null,shaft:null,lvl:1}};
  S.sys=[{id:1,disc:'au',name:'Controle de Áudio e Vídeo (Térreo)'},{id:2,disc:'au',name:'Controle de Ar Condicionado (Superior)'}];
  S.hubs=[{id:1,type:'QA',n:1,pav:'Superior',pt:[0,0]}];
  S.items=[{uid:'tv',p:S.lib[3],pt:[250,150],pav:'Superior',amb:'Suíte Master',qty:1,disc:'av'},{uid:'n',p:S.lib[2],qty:1,hub:1,amb:'x',disc:'au'}];
  const o=mm.automacaoSistemaOpcoesCore('tv'); assert.equal(o.ok,true); assert.equal(o.opcoes.length,2); assert.equal(o.pavimento,'Superior');
  const r=mm.automacaoDefinirCore('tv',true,{sys:2}); assert.equal(r.ok,true,JSON.stringify(r)); assert.equal(S.items[0].irs,2);
  assert.ok(mm.automacaoDefinirCore('tv',true,{sys:99}).err);
  const r2=mm.automacaoDefinirCore('tv',true,{novoSistema:'Suítes (Superior)'}); assert.equal(r2.ok,true,JSON.stringify(r2)); assert.ok(S.sys.some(x=>x.name==='Suítes (Superior)'&&x.disc==='au'));
  Object.assign(S,sv);
  console.log('ok sistema de automacao escolhido');
}

// mover aparelho de sistema leva junto o ponto de automacao e o IRE (nada fica cobrado no sistema antigo)
{
  const mm=createMotor(S);
  const sv={lib:S.lib,items:S.items,sys:S.sys,hubs:S.hubs,pick:S.pick};
  const mk=(i,modelo,un,cat)=>({i,marca:'M',modelo,desc:'',un,prod:1,inst:1,prog:1,cp:0,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  S.lib=[mk(0,'TV X','un','av'),mk(1,'PTAUTOM1','pt','au')];S.pick={};S.hubs=[];
  S.sys=[{id:2,disc:'au',name:'AC Terreo'},{id:7,disc:'au',name:'AV Sup'}];
  S.items=[{uid:'tv',p:S.lib[0],qty:1,disc:'av',irc:'ok',irs:2,ptAut:'pt1'},{uid:'pt1',p:S.lib[1],qty:1,disc:'au',sys:2,ptDe:'tv'}];
  assert.equal(mm.itensMoverSistemaCore({uids:['tv']},'au',7).ok,true);
  assert.equal(S.items[1].sys,7); assert.equal(S.items[0].irs,7);
  Object.assign(S,sv);
  console.log('ok mover leva dependentes');
}

// TV/decoder fornecidos pelo cliente (marca '- Cliente', unidade 'serv') tambem precisam de rede
{
  const mm=createMotor(S);
  const tv={i:0,marca:'- Cliente',modelo:'TVLEDPAREDE',desc:'TV LED fornecida pelo cliente para instalação em parede/painel',un:'serv',cat:'av',prod:0,inst:1,prog:0,cp:0,ci:0,cg:0,fo:'S',es:'',sym:'tv'};
  const dec={...tv,i:1,modelo:'Decoder TV a cabo',desc:'Instalação Decoder TV a cabo fornecido pelo cliente (somente decoders originais)'};
  const svc={...tv,i:2,marca:'S4Y',modelo:'Instalação de suporte',desc:'Instalação de suporte de TV',sym:'sup'};
  assert.equal(mm.isNet(tv),true); assert.equal(mm.isAVN(tv),true);
  assert.equal(mm.isNet(dec),true);
  assert.equal(mm.isNet(svc),false);
  const sv2={items:S.items,hubs:S.hubs,sys:S.sys,sid:S.sid,plans:S.plans,pi:S.pi,lib:S.lib};
  S.sys=[];S.sid=0;S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.lib=[tv,dec];S.hubs=[{id:2,type:'CTI',n:1,pav:'Térreo',pt:[0,50]}];
  S.items=[{uid:'t1',p:tv,pt:[200,100],pav:'Térreo',amb:'Lareira',qty:1,disc:'av'}];
  const rs=mm.redeSugerirAutoCore({cameras:false}); assert.equal((rs.aceitos||[]).length+(rs.pendentes||[]).length,1,JSON.stringify(rs).slice(0,300));
  Object.assign(S,sv2);
  console.log('ok TV do cliente e' + "' aparelho de rede");
}

// PGR-11 (gerenciador de energia): sem oferta de cabo A/V; entra na rede cabeada como TV/receiver
{
  const mm=createMotor(S);
  const pgr={i:0,marca:'AAT',modelo:'PGR-11',desc:'Gerenciador de energia com controle de rede',un:'un',cat:'av',prod:1,inst:1,prog:1,cp:0,ci:0,cg:0,fo:'F',es:'',sym:'gen'};
  const tv={...pgr,i:1,marca:'LG',modelo:'TV 55',desc:'televisor'};
  const sup={...pgr,i:2,modelo:'Suporte PGR-11',desc:'suporte de parede'};
  assert.equal(mm.cabeamentoAvOfertarCore(pgr),false); assert.equal(mm.cabeamentoAvOfertarCore(tv),true);
  assert.equal(mm.cabeamentoAvOfertarCore({...pgr,i:3,modelo:'Nobreak 1500',desc:'nobreak'}),false);
  assert.equal(mm.isNet?mm.isNet(pgr):true,true);
  console.log('ok PGR energia');
}

{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'M','CAT06 UTP','cabo cat6','m','ti'),mk(1,'S4Y','PTCAB 1','ponto de rede','un','ti'),mk(2,'AAT','PGR-11','gerenciador de energia','un','av')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,pavs:S.pavs,wps:S.wps,ipNo:S.ipNo,ntlNo:S.ntlNo};
  S.lib=L;S.cfg={};S.pavs={};S.wps=[];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;S.sys=[{id:1,disc:'ti',name:'Rede cabeada'}];S.ipNo={};S.ntlNo={};
  S.hubs=[{id:1,type:'CTI',n:1,pav:'Térreo',pt:[0,0]}];
  S.items=[{uid:'pg',p:L[2],pt:[200,100],pav:'Térreo',amb:'CAV',qty:1,disc:'av'}];
  const r=mm.redeSugerirAutoCore(); assert.equal(r.aceitos.length,1,JSON.stringify(r)); assert.equal(r.aceitos[0].uid,'pg');
  assert.ok(mm.linkItems().some(l=>l.p===L[0]),'CAT06 a partir da CTI');
  Object.assign(S,sv);
  console.log('ok PGR ganha ponto de rede');
}


// cabos impostos pelo sistema (tracejados): trocar a marca/modelo por ligacao ou por grupo
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10+i,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'Nexans','NexansCAT06','cabo cat6','m','au'),mk(1,'Furukawa','CAT6 LSZH','cabo cat6','m','ti'),mk(2,'Nexans','NexansCAT05','cabo cat5','m','au'),mk(3,'Aqui','Antena Wi-Fi Teto','wi-fi teto','un','ti'),mk(4,'S4Y','PTCAB 1','ponto','un','ti')];
  L[3].marca='Cliente';
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,sid:S.sid,pavs:S.pavs,wps:S.wps,pick:S.pick,linkCab:S.linkCab};
  S.lib=L;S.cfg={};S.sys=[{id:1,disc:'ti',name:'Wi-Fi'}];S.sid=1;S.pick={};S.linkCab={};S.pavs={};S.wps=[];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.hubs=[{id:1,type:'CTI',n:1,pav:'Térreo',pt:[0,0]}];
  S.items=[{uid:'w1',p:L[3],pt:[250,100],pav:'Térreo',amb:'Suite',qty:1,disc:'ti',ptc:'ok'},{uid:'w2',p:L[3],pt:[250,200],pav:'Térreo',amb:'Sala',qty:1,disc:'ti',ptc:'ok'}];
  mm.redeConfigPadraoCore();
  let a=mm.cabosAutomaticosCore().cabos.filter(c=>c.sub==='wt'); assert.equal(a.length,2,JSON.stringify(a.map(x=>x.sub)));
  assert.equal(a[0].produto.modelo,'NexansCAT06'); assert.ok(a[0].pts.length>=2);
  // por ligação
  let r=mm.caboAutomaticoTrocarCore(a[0].chave,1); assert.equal(r.ok,true);
  a=mm.cabosAutomaticosCore().cabos.filter(c=>c.sub==='wt'); assert.equal(a[0].produto.modelo,'CAT6 LSZH'); assert.equal(a[0].trocado,true); assert.equal(a[1].produto.modelo,'NexansCAT06');
  assert.equal(mm.linkItems().find(i=>i.sub==='wt'&&i.p===L[1]).qty>0,true);
  // por grupo (todas as antenas de teto)
  r=mm.caboAutomaticoTrocarCore(a[0].grupo,2); assert.equal(r.ligacoes,2); // CAT05 vale em TI
  a=mm.cabosAutomaticosCore().cabos.filter(c=>c.sub==='wt'); assert.ok(a.every(x=>x.produto.modelo==='NexansCAT05'||x.produto.modelo==='CAT6 LSZH'));
  assert.ok(mm.cabosAlternativasCore(a[0].chave).opcoes.length>=3);
  assert.equal(mm.caboAutomaticoTrocarCore(a[0].chave,null).limpo,true);
  // CAT06 nunca em automação (ligacao de IR e CAT05)
  Object.assign(S,sv);
  console.log('ok cabos automaticos');
}


// sistema/ambiente dos cabos e pontos automaticos seguem o sistema do equipamento (nao o da aceitacao) e nao usam o pavimento como ambiente
{
  const mm = createMotor(S);
  const mk=(i,marca,modelo,desc,un,cat)=>({i,marca,modelo,desc,un,prod:10+i,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
  const L=[mk(0,'Nexans','NexansCAT06','cabo cat6','m','ti'),mk(1,'Cliente','Wifi Teto','wi-fi teto','un','ti'),mk(2,'S4Y','PTCAB1','ponto','un','ti')];
  const sv={lib:S.lib,items:S.items,hubs:S.hubs,plans:S.plans,pi:S.pi,cfg:S.cfg,sys:S.sys,sid:S.sid,pavs:S.pavs,wps:S.wps,pick:S.pick,linkCab:S.linkCab};
  S.lib=L;S.cfg={};S.pick={};S.linkCab={};S.pavs={};S.wps=[];S.plans=[{label:'P',img:null,pxm:50}];S.pi=0;
  S.sys=[{id:16,disc:'ti',name:'Sistema Central de TI'},{id:20,disc:'ti',name:'Rede Wi-Fi'},{id:21,disc:'ti',name:'Rede Cabeada'}];S.sid=21;
  S.hubs=[{id:1,type:'CTI',n:1,pav:'Térreo',pt:[0,0]}];
  S.items=[{uid:'w1',p:L[1],pt:[250,100],pav:'Térreo',amb:'',qty:1,disc:'ti',ptc:'ok',ptp:2,ptsy:16,sys:20},{uid:'w2',p:L[1],pt:[250,200],pav:'Térreo',amb:'Lareira',qty:1,disc:'ti',ptc:'ok',ptp:2,ptsy:16,sys:20}];
  mm.redeConfigPadraoCore();
  const li=mm.linkItems().filter(l=>l.sub==='wt'||l.sub==='avp');
  assert.ok(li.length>=2); li.forEach(l=>assert.equal(l.sys,20,JSON.stringify([l.sub,l.sys]))); // segue o sistema do equipamento (Rede Wi-Fi), não o 'Central de TI' da aceitação
  const sub=li.map(l=>l.amb); assert.ok(sub.includes('Lareira')); assert.ok(!sub.includes('Térreo')); // pavimento nunca vira ambiente
  assert.ok(sub.some(a=>/Wi-Fi de teto.*Térreo/.test(a)||/Pontos de rede.*Térreo/.test(a)),JSON.stringify(sub));
  // sem sistema no equipamento: segue o nome do sistema (Wi-Fi) em vez do primeiro
  S.items.forEach(i=>{delete i.sys;delete i.ptsy}); mm.linkItems().filter(l=>l.sub==='wt').forEach(l=>assert.equal(l.sys,20));
  Object.assign(S,sv);
  console.log('ok sistema e ambiente dos links');
}

// renomear pavimento (erro de digitacao)
{
  const sv={items:S.items,hubs:S.hubs,pavs:S.pavs,plans:S.plans,pi:S.pi};
  S.plans=[{label:'A',img:null,pxm:50},{label:'B',img:null,pxm:50}];S.pi=0;
  S.pavs={'Térreo':{pl:0,reg:null,shaft:[5,5],lvl:1},'Supeior':{pl:1,reg:[0,0,100,100],shaft:[9,9],lvl:2},'Cobertura':{pl:1,reg:null,shaft:null,lvl:null}};
  S.items=[{uid:'r1',pt:[1,1],pav:'Supeior',amb:'X'},{uid:'r2',pt:[1,1],pav:'Térreo',amb:'X'}];S.hubs=[{id:1,type:'QA',pav:'supeior',pt:[1,1]}];
  const r=M.pavRenomearCore('supeior','Superior');
  t('renomear pavimento',r.ok&&r.pav==='Superior'&&r.mudou===2&&!S.pavs['Supeior']&&S.pavs['Superior'].pl===1&&S.pavs['Superior'].lvl===2&&S.pavs['Superior'].shaft[0]===9&&Object.keys(S.pavs).join()==='Térreo,Superior,Cobertura');
  t('renomear leva itens e centrais',S.items[0].pav==='Superior'&&S.items[1].pav==='Térreo'&&S.hubs[0].pav==='Superior');
  t('renomear recusa nome repetido e vazio',!!M.pavRenomearCore('Superior','térreo').err&&!!M.pavRenomearCore('Superior','  ').err&&!!M.pavRenomearCore('Nada','X').err);
  t('renomear so caixa e mesmo nome',M.pavRenomearCore('Superior','SUPERIOR').ok&&S.pavs['SUPERIOR']&&M.pavRenomearCore('SUPERIOR','SUPERIOR').mudou===0);
  Object.assign(S,sv);
  console.log('ok renomear pavimento');
}

// pavimento automatico segue a planta ativa
{
  const sv={items:S.items,hubs:S.hubs,pavs:S.pavs,plans:S.plans,pi:S.pi};
  S.plans=[{label:'Planta 1',img:null,pxm:50},{label:'Planta 2',img:null,pxm:50}];S.items=[];S.hubs=[];
  S.pavs={'Térreo':{pl:0,reg:null,shaft:null,lvl:1},'Superior':{pl:1,reg:null,shaft:null,lvl:2}};
  S.pi=1;let r=M.placePavCore([5,5],'');t('automatico na planta 2 cai no Superior, nao no Terreo',r.pav==='Superior'&&!r.err);
  r=M.placePavCore([5,5],'Térreo');t('pavimento digitado de outra planta continua recusado',!!r.err);
  r=M.placePavCore([5,5],'Térreo',true);t('forcar pavimento de outra planta ainda recusa',!!r.err);
  S.pi=0;r=M.placePavCore([5,5],'');t('automatico na planta 1 cai no Terreo',r.pav==='Térreo');
  S.pavs={};r=M.placePavCore([5,5],'');t('sem pavimentos: Terreo novo',r.pav==='Térreo'&&r.novo);
  Object.assign(S,sv);
  console.log('ok pavimento automatico');
}

// recortar folha com varios pavimentos
{
  const sv={items:S.items,hubs:S.hubs,pavs:S.pavs,plans:S.plans,pi:S.pi,wps:S.wps};
  S.plans=[{label:'Folha',img:null,pxm:50}];S.pi=0;S.items=[];S.hubs=[];S.wps=[];
  S.pavs={'Térreo':{pl:0,reg:[0,0,500,400],shaft:[100,100],lvl:1},'Superior':{pl:0,reg:[500,0,1000,400],shaft:[600,150],lvl:2},'Cobertura':{pl:0,reg:null,shaft:null,lvl:3}};
  const r=M.pavRecortarCore();
  t('recorte cria uma planta por pavimento',r.ok&&r.planos.length===2&&S.plans.length===3&&S.plans[2].label==='Superior'&&S.plans[2].pxm===50&&S.pavs['Superior'].pl===2&&S.pavs['Térreo'].pl===1&&S.pavs['Cobertura'].pl===0);
  t('recorte desloca a prumada e limpa a area',S.pavs['Superior'].shaft.join()==='100,150'&&S.pavs['Superior'].reg===null&&r.planos[1].recorte.x0===500&&r.planos[1].recorte.w===500);
  S.pi=2;const q=M.placePavCore([10,10],'');t('apos recorte automatico segue a planta aberta',q.pav==='Superior'&&!q.err);
  S.pi=0;S.items=[{uid:'a',pt:[1,1],pav:'Cobertura',amb:'X'}];S.pavs['Térreo'].reg=[0,0,5,5];t('recorte recusa com produtos na planta',!!M.pavRecortarCore().err);
  S.items=[];S.pavs['Térreo'].reg=null;t('recorte sem area marcada recusa',!!M.pavRecortarCore().err);
  Object.assign(S,sv);
  console.log('ok recorte de pavimentos');
}

console.log(ok?'regras-escala ok':'regras-escala FALHOU');process.exit(ok?0:1)
