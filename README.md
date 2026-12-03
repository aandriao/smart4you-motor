
## parseLib (v80)
`parseLib(rows, hdr)` converte as linhas da aba “Biblioteca” (já lidas do Excel, ex.: `XLSX.utils.sheet_to_json(ws,{defval:null})`) e a linha de cabeçalho em produtos normalizados (`lib`). Teste: `tests/equivalencia-planilha.cjs`.

## Margens, compras e comparativo (v81)
- `marginCore(rows,P)`: margem de contribuição, DRE e alternativas de pagamento. `P` = `{imp,car,sel,ent,par,ven,arq,altE,keep}` (percentuais; `ent` em R$; `keep` = 'pct' | 'val'). Retorna números e `priceFor(entrada,parcelas)`.
- `purchList(rows)` + `purchCore(L, porFornecedor)`: pedido de compras agrupado por fornecedor/estágio.
- `cmpMap` / `cmpDiff` / `cmpTot`: comparativo com a versão anterior do orçamento.
- Teste: `tests/equivalencia-margens.cjs`. A senha de administrador continua só na interface (não faz parte do motor).
