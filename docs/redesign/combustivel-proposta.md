# Proposta de redesign — Aba Combustível (`lancamentos`)

Documento de diagnóstico e proposta para `src/components/LancamentosTab.tsx`, `src/components/CombustivelOperacionalTab.tsx` e `src/components/combustivel/*`, seguindo o modelo lado a lado adotado em `src/components/RelatoriosTab.tsx`.

**Regras visuais obrigatórias:**
- Paleta exclusiva: `#176b4d`, `#f26a2e`, `#718087`, `#f7f8f6`, `#5b6870`, `#c2410c` (além de branco e neutros estruturais).
- Nenhum texto menor que `12px` (`text-xs` no mínimo).
- GSAP mantido apenas onde já existe, sempre respeitando `prefers-reduced-motion: reduce`.

---

## 1. Como a aba é usada hoje

### Telas e subabas atuais
- **Invólucro duplo (`LancamentosTab.tsx` → `CombustivelOperacionalTab.tsx`):**
  - `LancamentosTab` alterna `mode = 'abastecimentos' | 'lubrificacoes'` e concentra a importação da planilha Excel (`SpreadsheetImportReview`) e o CRUD de lubrificações em tabela/modal separado.
  - Em `mode = 'abastecimentos'`, delega a tela inteira para `CombustivelOperacionalTab.tsx`.
- **Histórico de abastecimentos (`view = 'historico'` em `CombustivelOperacionalTab` + `HistoricoCombustivel.tsx`):**
  - Abre por padrão na competência do mês atual (ciclo `21 a 20`), ordenado do mais antigo para o mais novo na última página (`pagina = Infinity`, 100 por página).
  - Linha de busca (`/`), botão `Filtros` (gaveta com datas início/fim, comboio, equipamento, empresa, combustível, `Só a conferir` e `Só repetidos`), botões `Excel` e `PDF`, menu `Mais ações` (`Importar planilha`, `Lubrificação`) e botão principal `+ Lançar abastecimento` (`N`).
  - Clicar numa linha abre uma ficha lateral de leitura (`abertoId`) com `Editar`, `Repetir` e `Excluir`; marcar várias linhas libera `Trocar data` (`TrocarDataLote`) e `Excluir` em lote com `Desfazer`.
- **Folha de lançamento (`view = 'novo'` → `LancamentoCombustivel.tsx`):**
  - Substitui a tela inteira (`data-lancamento`, esconde sidebar e topbar via CSS): 3 etapas empilhadas (`Qual máquina`, `Quanto abasteceu`, `De onde saiu o diesel`) + coluna lateral `Conferencia` (`20rem`) mostrando bomba inicial/final calculadas, consumo médio e trava de lançamento repetido no dia.
- **Lubrificações (`mode = 'lubrificacoes'` em `LancamentosTab.tsx`):**
  - Sai completamente de `CombustivelOperacionalTab`, muda o `PageHeader` e abre outra grade com modal próprio para lançar óleo/graxa.
- **Modo Relatórios (`view = 'relatorios'` → `RelatorioDiesel.tsx`):**
  - Usado exclusivamente quando montado dentro da guia `Relatórios` (`relatorio` prop, partes `resumo` e `consumo`), com `VoltarAosRelatorios`.

### Quantos cliques leva lançar um abastecimento hoje
- **1º abastecimento da sessão (comboio já lembrado em `localStorage`):**
  1. `1` clique em `Lançar abastecimento` (ou tecla `N`) — abre `LancamentoCombustivel` com foco em `Prefixo`.
  2. Digitar prefixo + `1` clique/Enter na sugestão da máquina (foco pula para `Litros`).
  3. Digitar litros + horímetro/KM (opcional) + `1` clique em `Salvar abastecimento` (ou `Ctrl+S`).
  4. `1` clique em `Fechar` (`Esc`) para voltar à lista e conferir a linha gravada.
  - **Total: 3 a 4 cliques + digitação de prefixo e litros** (porém trocando de tela inteira na ida e na volta).
- **Corrigir ou repetir um abastecimento da lista:**
  - `1` clique na linha (abre ficha de leitura) + `1` clique em `Editar`/`Repetir` (troca para tela cheia) + alterar valor + `1` clique em `Salvar` = **3 cliques e 2 trocas completas de tela**.

---

## 2. Atritos

### Atalhos que jogam para outra tela ou quebram o contexto
- `Lubrificação` em `Mais ações` desmonta toda a `CombustivelOperacionalTab` e troca para outro módulo legado dentro de `LancamentosTab.tsx` (1.061 linhas), com cabeçalho, filtros e modal diferentes.
- Abrir `Lançar abastecimento` (`view = 'novo'`) esconde a lista do dia/mês e o menu lateral inteiro (`data-lancamento`); quem está digitando uma pilha de fichas de comboio perde a visão dos últimos lançamentos daquele comboio na tabela.

### O que está duplicado
- **Dois gerenciadores de estado e avisos sobrepostos:** `LancamentosTab.tsx` tem busca, erro, importação e atalhos `keydown` próprios, enquanto `CombustivelOperacionalTab.tsx` + `HistoricoCombustivel.tsx` mantêm outro conjunto paralelo de busca, avisos e atalhos.
- **Conferência em duas etapas para editar:** clicar na linha abre uma ficha somente leitura; para corrigir um dígito de horímetro ou litros é preciso clicar de novo em `Editar` e carregar a folha inteira.
- **Exportações repetidas:** `Excel` e `PDF` na barra de `HistoricoCombustivel` competem com os relatórios `Fornecimento de diesel` e `Consumo por máquina` já centralizados na guia `Relatórios`.

### O que poderia ser feito ali mesmo
- Lançar em sequência (pilha de fichas do comboio) num **painel fixo de lançamento rápido** ao lado da lista do comboio/competência, vendo cada linha entrar na hora sem piscar nem esconder o menu do ERP.
- Editar ou repetir um abastecimento diretamente no painel lateral ao selecionar a linha com clique ou setas + `Enter`.

### Campos e blocos que pesam sem ajudar na digitação rápida
- Três caixas `Etapa` grandes + coluna extra `Conferencia` em `LancamentoCombustivel.tsx` espalham 7 campos curtos (`Data`, `Hora`, `Prefixo`, `Litros`, `Horímetro/KM`, `Comboio`, `Bomba inicial`) em mais de uma dobra de altura.
- Gaveta de 8 filtros separados quando 90% da conferência diária é **Comboio + Competência (21 a 20) + Busca por prefixo**.

---

## 3. Proposta (modelo `RelatoriosTab.tsx`)

1. **Unificar `Abastecimentos` e `Lubrificações` em `AbasDaTela` limpas:** manter no topo apenas `Abastecimentos` e `Lubrificação` (`<= 4` opções, sem subaba `Lançar` nem `Relatórios`), eliminando a troca brusca de cabeçalho entre `LancamentosTab` e `CombustivelOperacionalTab` e preservando `Importar planilha` em `Mais ações`.
2. **Lista de competências/comboios + operação na mesma tela (`lg:grid-cols-[minmax(0,1fr)_24rem]`):** em `Abastecimentos`, manter à esquerda a `TabelaPadrao` da competência (`21 a 20`) com busca e seletor rápido de comboio/mês; à direita, o **painel permanente de Lançamento / Edição rápida** (sem esconder a sidebar nem trocar de página). No celular (`lg:hidden`), a lista fica em cartões e o botão `+ Lançar` (`N`) abre o painel em folha limpa com botão `Salvar` fixo no rodapé.
3. **Formulário de diesel compacto em 1 bloco de digitação contínua:** reunir no painel direito `Comboio` (fixado da última vez), `Data` + `Hora`, `Prefixo` (com autocomplete imediato), `Litros`, `Horímetro` / `KM` e o resumo calculado de `Bomba inicial → Bomba final` + trava de repetido logo abaixo, sem caixas numeradas gigantes.
4. **Digitação em série para frentista/apontador:** `Enter` avança campo a campo (`Prefixo → Litros → Horímetro → Salvar`); `Ctrl+S` salva, mantém `Comboio` e `Data`, atualiza automaticamente a `Bomba inicial` com a `Bomba final` anterior, limpa `Prefixo`/`Litros`/`Horímetro` e devolve o foco para `Prefixo` em menos de 50 ms.
5. **Edição e repetição em 1 clique na própria tela:** clicar numa linha da tabela (ou navegar com `↑`/`↓` + `Enter`) carrega o registro no painel lateral já pronto para corrigir (`Ctrl+S`), `Duplicar para hoje` ou `Excluir` (apenas admin, com `Desfazer`), eliminando a ficha intermediária somente leitura.
6. **Faixa enxuta de resumo da competência:** exibir acima da grade apenas 4 indicadores compactos em `#f7f8f6` (`Litros no período`, `Abastecimentos`, `Máquinas atendidas` e `Para conferir / repetidos` em `#c2410c` quando `> 0`), respeitando texto `>= 12px` e a paleta oficial.
7. **Ações em lote preservadas na barra da tabela:** quando houver linhas marcadas na `TabelaPadrao`, exibir na barra contextual `Trocar data` (`TrocarDataLote`) e `Excluir marcados` (admin) com `Desfazer`, mantendo `Excel` e `PDF` discretos à direita.
8. **Modo `relatorio` intacto e GSAP contido:** preservar integralmente a renderização de `RelatorioDiesel` (`resumo` e `consumo`) com `VoltarAosRelatorios` para a guia `Relatórios`, e limitar o `useGSAP` à transição curta já existente, respeitando `prefers-reduced-motion: reduce`.

---

## 4. Atalhos de teclado propostos

| Atalho | Onde funciona | O que faz |
| --- | --- | --- |
| `N` | Toda a aba (fora de campos de texto) | Limpa eventual edição aberta, prepara um **novo abastecimento** mantendo comboio/data e foca `Prefixo`. |
| `Ctrl+S` (`Cmd+S`) | Painel de lançamento ou edição | Salva o abastecimento (ou lubrificação), avança a bomba do comboio e já foca `Prefixo` para o próximo lançamento. |
| `Enter` | Campos do lançamento (`[data-campo]`) | Seleciona a máquina sugerida no autocomplete ou avança para o próximo campo; no último campo, aciona salvar. |
| `/` | Toda a aba (fora de campos de texto) | Foca o campo de busca da tabela (`Prefixo`, empresa, comboio ou observação). |
| `↑` / `↓` | Busca e linhas da tabela / lista de sugestões | Navega entre sugestões de prefixo (quando aberta) ou entre os abastecimentos da tabela. |
| `Enter` | Linha focada na tabela | Carrega o abastecimento no painel lateral para conferência/edição imediata. |
| `Esc` | Busca, autocomplete ou edição aberta | Fecha sugestões, limpa a busca focada ou cancela a edição voltando ao modo de novo lançamento. |

---

## 5. Riscos — testes em `tests/` que travam o comportamento atual

| Arquivo de teste | O que verifica hoje | Risco / o que precisa de cuidado |
| --- | --- | --- |
| `tests/padraoLancamento.test.ts` | Verifica em `['CombustivelOperacionalTab.tsx', 'combustivel/LancamentoCombustivel.tsx']`: `data-lancamento` ou `Modal lancamento`, tecla `n`, `=== 's'` (`Ctrl+S`) e `<VoltarAosRelatorios` sem `rotulo: 'Relatórios'`. Também trava que `body:has([data-lancamento])` esconde sidebar/topbar. | **Alto.** Se o lançamento passar a ser lado a lado sem esconder a sidebar no desktop, **não** usar `data-lancamento` fixo no desktop; atualizar `padraoLancamento.test.ts` (assim como feito na Presença) mantendo `N`, `Ctrl+S` e `VoltarAosRelatorios`. |
| `tests/opcoesNoTopo.test.ts` | Procura `const vistas` em `CombustivelOperacionalTab.tsx`, exige `<= 4` opções e proíbe `rotulo: 'Lançar'` e `rotulo: 'Relatórios'`. | **Médio.** Manter a assinatura `const vistas` (ou ajustar a entrada em `TELAS` de `opcoesNoTopo.test.ts`) com no máximo 4 opções. |
| `tests/fuelUiContract.test.ts` | Verifica contratos textuais de importação de planilha, leitura de bomba e colunas da planilha `FORNECIMENTO DIESEL`. | **Médio.** Preservar intactos `SpreadsheetImportReview`, `buildMacroFuelingRecord`, `resolveMacroPumpReadings` e `COLUNAS_HISTORICO`. |
| `tests/lancamentosLubrificacaoAtalhos.test.ts` | Verifica atalhos de teclado e foco automático no modo de lubrificação em `LancamentosTab.tsx`. | **Médio.** Manter os mesmos atalhos (`N`, `Ctrl+S`, `Esc`) e foco inicial também na subtela `Lubrificação`. |
| `tests/dieselPrefixoSemCadastro.test.ts`, `tests/repetidosDiesel.test.ts`, `tests/dieselNumeroBombaExclusao.test.ts`, `tests/historicoCombustivel.test.ts` | Validam regras de domínio em `src/modules/frota/*` e `src/utils/*` (máquina não cadastrada, trava de repetido no dia, sequência de bomba, exclusão/lixeira e competência 21–20). | **Baixo/Médio.** Não alterar as funções puras de `src/modules/frota/` nem `src/utils/`; manter no formulário o aviso de prefixo sem cadastro e o botão de aceitar/abrir repetido. |
| `tests/moldeTelaCheia.test.ts` e `tests/sidebarScreenStandard.test.ts` | Exigem `TelaCheia` com `id="combustivel-tab"` sem `max-w-[...]` nem botão de tela cheia. | **Baixo.** Mantido integralmente na proposta. |
| `tests/e2e/telas.spec.ts` | Testa montagem de `/?screen=combustivel` sem erro/estouro horizontal e o molde `1366x768` sem rolar a página (`#combustivel-tab`). | **Médio.** Garantir que o grid lado a lado respeite `min-h-0` e role apenas internamente em `1366x768`. |
