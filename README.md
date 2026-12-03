# Motor Smart4You (v0.1)

Parte "cérebro" da ferramenta de orçamento por croqui, separada da interface.

## O que já está aqui
| Módulo | Funções | Situação |
|---|---|---|
| Projeto executivo | `projCalc`, `projItem`, `pjTier` | extraído e igual ao app |
| Núcleo do orçamento | `budgetCore` (linhas, subtotais, custos) | extraído e igual ao app |
| Cabeamento automático | `computeLinks`, `linkItems` (QA↔QA, central, keypads, prumadas) | extraído e igual ao app |

## Como usar
```js
import {createMotor} from './src/motor.generated.mjs';
const S = { lib:[...], items:[...], hubs:[...], sys:[...], proj:{...}, sup:new Set(),
            plans:[...], pavs:{...}, cfg:{cab6, devH, flH, hubH, lkMode, pd, pe, qaSys, qaTop, sb, via} };
const m = createMotor(S);
const cabos  = m.computeLinks();
const linhas = m.budgetCore(S.items.concat(m.linkItems(), m.projItem() ? [m.projItem()] : []));
```
`S.cfg` substitui os campos que hoje ficam na tela (tipo de cabo, altura de teto, via etc.).

## Regras do projeto
1. O arquivo `src/motor.generated.mjs` é GERADO. Não editar à mão: a regra muda no app de referência e o extrator regera (`npm run extrair`).
2. Todo ajuste de regra passa por `npm run teste` (compara motor x app com os mesmos orçamentos).
3. No Lovable: usar o motor; nunca reescrever as contas.

## Ainda por extrair
Leitura da planilha Excel (biblioteca), compras, margens, dados da proposta (tabelas analítica/sintética) e salvar/abrir.
Ficam em tarefas próprias porque hoje misturam conta e desenho de tela.

## DWG e RVT (planejado)
O navegador não abre DWG/RVT. Plano: um serviço no servidor (função do Supabase) converte o arquivo
(Autodesk Platform Services para RVT e DWG; LibreDWG/ODA como alternativa para DWG) e devolve um JSON:
`{pavimentos:[{nome, unidade, escala_m_por_unidade, paredes:[[x1,y1,x2,y2]], ambientes:[{nome, poligono}], imagem_base?}]}`.
O motor/UI usa esse JSON como planta (medidas já calibradas, sem precisar calibrar escala).
