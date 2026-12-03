
## parseLib (v80)
`parseLib(rows, hdr)` converte as linhas da aba “Biblioteca” (já lidas do Excel, ex.: `XLSX.utils.sheet_to_json(ws,{defval:null})`) e a linha de cabeçalho em produtos normalizados (`lib`). Teste: `tests/equivalencia-planilha.cjs`.

## Margens, compras e comparativo (v81)
- `marginCore(rows,P)`: margem de contribuição, DRE e alternativas de pagamento. `P` = `{imp,car,sel,ent,par,ven,arq,altE,keep}` (percentuais; `ent` em R$; `keep` = 'pct' | 'val'). Retorna números e `priceFor(entrada,parcelas)`.
- `purchList(rows)` + `purchCore(L, porFornecedor)`: pedido de compras agrupado por fornecedor/estágio.
- `cmpMap` / `cmpDiff` / `cmpTot`: comparativo com a versão anterior do orçamento.
- Teste: `tests/equivalencia-margens.cjs`. A senha de administrador continua só na interface (não faz parte do motor).

## Proposta e projeto salvo (v82)
- `propBlocks()`: blocos da proposta analítica (sistema → linhas com ambiente, qtd, marca, descrição, instalação, programação, valor; marca itens alterados/removidos quando há comparativo). `syCore(blocos)`: totais da visão sintética por bloco e disciplina. `scopeCore()`: matriz de escopo ambiente × tipo de aparelho.
- `pjPack(inp, plans)`: monta o arquivo de projeto (`.orcamento.json`, formato v2). `pjRestore(d, plantas)`: restaura o estado a partir dele (plantas já decodificadas pela interface).
- Teste: `tests/equivalencia-proposta.cjs`. O texto/HTML da proposta e a paginação de impressão continuam na interface.
