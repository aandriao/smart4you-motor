// Regras novas (nao existiam no app original): sem escala nao se lanca cabo; recalibrar recalcula os cabos ja lancados
import {createMotor} from '../src/motor.generated.mjs';
const lib=[{i:0,marca:'M',modelo:'Cabo UTP',desc:'',un:'m',sis:'TI',prod:1,inst:0,prog:0,cp:1,ci:0,cg:0,fo:'F',es:'I. FINA',cat:'ti',sym:'gen'}];
const S={cfg:{pe:'2.8',h1:'0.3',h2:'0.3',via:'direto',pd:'10',sb:'3'},lib,plans:[{label:'P',img:null,pxm:0,pdf:false}],pi:0,pavs:{},items:[],hubs:[],wps:[],tmp:[],cal:[],sys:[],pick:{},ambs:[],sup:new Set(),leg:{on:true}};
const M=createMotor(S);let ok=true;const t=(n,c)=>{if(!c){ok=false;console.log('FALHOU:',n)}};
S.tmp=[[0,0],[100,0]];const r=M.finCore({act:lib[0],amb:''});
t('sem escala devolve erro',!!r.err&&/escala/i.test(r.err));t('sem escala nada lancado',S.items.length===0);
S.plans[0].pxm=50;S.tmp=[[0,0],[100,0]];const r2=M.finCore({act:lib[0],amb:''});
t('com escala lanca cabo de 2 m',!r2.err&&Math.abs(S.items[0].len-2)<1e-9);
S.cal=[[0,0],[200,0]];t('recalibrar',M.calApply(4));t('pxm novo 50',S.plans[0].pxm===50);
S.cal=[[0,0],[100,0]];M.calApply(4);t('pxm 25',S.plans[0].pxm===25);t('cabo recalculado para 4 m',Math.abs(S.items[0].len-4)<1e-9);
console.log(ok?'regras-escala ok':'regras-escala FALHOU');process.exit(ok?0:1)
