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
t('cabo termina no PT AV, herda previsao e disciplina av',cb.pts&&cb.own===pa.uid&&cb.prev==='Home theater'&&cb.disc==='av');
S.lib=S.lib.filter(p=>p.i!==1&&p.i!==2);S.tmp=[[0,0],[400,400]];
const f3=M.finCore({act:lib[0],amb:'',ptav:{prev:'x'}});t('sem produto PT AV na biblioteca recusa com mensagem',!!f3.err&&/PT AV/.test(f3.err));

// Regras por classe da origem: CAV/AV -> PT AV; CTI/rede -> PTCAB; QA/NTL -> PTAUTOM; produto no destino da o centro de custo
const pm=(i,m,cat,sis)=>({i,marca:'S4Y',modelo:m,desc:'',un:'pt',sis,prod:0,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'',cat,sym:'gen'});
S.lib.push(pm(11,'PTCAB1','ti','TI'),pm(12,'PTAUTOM1','au','Automação'),pm(13,'PT AV','av','Áudio e Vídeo'));
S.items=[{uid:'tv',p:{...elP,cat:'av',modelo:'Cabo-teste'},pt:[500,500],pav:'Térreo',amb:'Sala',disc:'av',sys:'s9'}];
S.hubs=[{id:'hc',type:'CAV',n:1,pt:[0,0],pav:'Térreo'},{id:'ht',type:'CTI',n:1,pt:[0,200],pav:'Térreo'},{id:'hq',type:'QA',n:1,pt:[0,400],pav:'Térreo'}];
const tryCls=(hub,ptoF)=>{S.items=S.items.filter(i=>!i.pts);S.tmp=[[hub.pt[0],hub.pt[1]],[300,hub.pt[1]+10],[600,hub.pt[1]+20]];const r=M.finCore({act:lib[0],amb:'Sala'});return r};
const rc=tryCls(S.hubs[0]);t('origem CAV sem ponto sugere PT AV',rc.sugerirPonto&&rc.cls==='av'&&rc.prod==='PT AV');
const rt=tryCls(S.hubs[1]);t('origem CTI sugere ponto de rede PTCAB1',rt.sugerirPonto&&rt.cls==='ti'&&rt.prod==='PTCAB1');
const rq=tryCls(S.hubs[2]);t('origem QA sugere PTAUTOM1',rq.sugerirPonto&&rq.cls==='au'&&rq.prod==='PTAUTOM1'&&!S.items.some(i=>i.pts));
S.tmp=[[0,400],[300,410],[600,420]];const ra=M.finCore({act:lib[0],amb:'Sala',ponto:{}});
const pAu=S.items.find(i=>i.disc==='au'&&!i.pts),cAu=S.items.find(i=>i.pts);
t('QA com ponto aceito cria PTAUTOM em automacao e cabo termina nele',!ra.err&&pAu&&pAu.p.modelo==='PTAUTOM1'&&cAu.own===pAu.uid&&cAu.disc==='au');
S.items=S.items.filter(i=>!i.pts&&i!==pAu);
S.tmp=[[0,400],[300,450],[500,500]];const rp=M.finCore({act:lib[0],amb:'Sala'});
t('produto no destino ja basta: lanca direto sem ponto',!rp.err&&!rp.sugerirPonto&&S.items.filter(i=>!i.pts).length===1);
const rp2=rp;const cdest=S.items.find(i=>i.pts);
t('cabo assume centro de custo do produto destino (av/s9)',!rp2.err&&cdest.disc==='av'&&cdest.sys==='s9');
S.items=S.items.filter(i=>!i.pts);S.items.push({uid:'pt1',p:S.lib.find(p=>p.modelo==='PTCAB1'),pt:[700,700],pav:'Térreo',amb:'Sala',disc:'ti'});
S.tmp=[[0,400],[300,450],[700,700]];const rw=M.finCore({act:lib[0],amb:'Sala'});t('QA terminando em ponto de rede e recusado',!!rw.err&&/PTAUTOM|automação/i.test(rw.err)&&!rw.sugerirPonto);
S.tmp=[[0,200],[300,450],[700,700]];const rok=M.finCore({act:lib[0],amb:'Sala'});t('CTI terminando em PTCAB e aceito',!rok.err);
S.items=S.items.filter(i=>!i.pts);S.cfg.via='teto';S.cfg.pe='';const nI=S.items.length;S.tmp=[[0,0],[300,300],[900,900]];
const rpe=M.finCore({act:lib[0],amb:'',ptav:{prev:'x'},ponto:{}});t('pe direito vazio recusa ANTES de criar ponto',!!rpe.err&&/pé direito/.test(rpe.err)&&S.items.length===nI);
console.log(ok?'regras-escala ok':'regras-escala FALHOU');process.exit(ok?0:1)
