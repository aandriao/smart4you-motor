
## parseLib (v80)
`parseLib(rows, hdr)` converte as linhas da aba “Biblioteca” (já lidas do Excel, ex.: `XLSX.utils.sheet_to_json(ws,{defval:null})`) e a linha de cabeçalho em produtos normalizados (`lib`). Teste: `tests/equivalencia-planilha.cjs`.
