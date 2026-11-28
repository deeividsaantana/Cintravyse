# Proposta de redesign — Aba Solicitações e Compras

Documento de diagnóstico e proposta para `src/components/SolicitacoesTab.tsx` e `src/components/solicitacoes/*`, seguindo o modelo lado a lado adotado em `src/components/RelatoriosTab.tsx`.

**Regras visuais obrigatórias:**
- Paleta exclusiva: `#176b4d`, `#f26a2e`, `#718087`, `#f7f8f6`, `#5b6870`, `#c2410c` (além de branco e neutros estruturais).
- Nenhum texto menor que `12px` (`text-xs` no mínimo).
- GSAP mantido apenas onde já existe, sempre respeitando `prefers-reduced-motion: reduce`.

---

## 1. Como a aba é usada hoje

### Telas e subabas atuais (`src/components/SolicitacoesTab.tsx` — 1.565 linhas)
- **Pedidos (`subtela = 'pedidos'`):**
  - Linha de busca + seletor de estágio (`Em aberto`, `Na fila`, `Em cotação`, `Aprovação`, `A caminho`, `Atrasados`, `Entregues`, `Cancelados`, `Todos`) + botão `Filtros` (solicitante e datas) + alternador `Tabela / Cartões`.
  - No computador abre em `TabelaPadrao`; clicar numa linha define `abertaId` e abre `DetalheSolicitacao` (em modal/gaveta ou coluna condicional).
- **Aprovação (`subtela = 'aprovacao'`):**
  - Subaba separada que lista apenas os pedidos em `Aguardando Aprovação` para o aprovador decidir.
- **Conferência (`subtela = 'conferencia'`):**
  - Tabela item a item (`linhasDeConferencia`) com filtros `A conferir`, `Faltando`, `Parcial`, `Chegou`, `Todos`; clicar num item abre o pedido para apontar chegada ou falta.
- **Histórico (`subtela = 'historico'`):**
  - Linha do tempo consolidada (`historicoGeral`) de todas as transições dos pedidos.
- **Fora das subabas principais:**
  - **Nova solicitação (`subtela = 'nova'` → `NovaSolicitacao.tsx`):** formulário em tela cheia (`data-lancamento`) com 3 etapas (`Quem está solicitando`, `Onde vai ser usado`, `O que precisa`) + painel `Conferencia` (`20rem`) e rascunho em `localStorage`.
  - **Planilha de compras (`subtela = 'planilha'` → `PlanilhaCompras.tsx`):** aberta por `Mais ações`, sincroniza/importa planilha externa.
  - **Relatório (`subtela = 'relatorio'` → `RelatorioDoPeriodo.tsx`):** usado apenas quando montado pela guia `Relatórios` (`relatorio` prop), com `VoltarAosRelatorios`.

### Quantos cliques leva operar hoje
- **Abrir uma nova solicitação com 1 item:**
  1. `1` clique em `Nova solicitação` (ou tecla `N`).
  2. `2` cliques para escolher `Solicitante` (quando não pré-selecionado), digitar `Frente` e `Estaca`.
  3. Digitar `Descrição`, `Quantidade`, escolher `Prazo de entrega` (`1` clique) + marcar `Permite entrega parcial` (`Sim`/`Não`, `1` clique obrigatório).
  4. `1` clique em `Enviar solicitação` (ou `Ctrl+S`).
  - **Total: 5 a 6 cliques + 4 campos digitados**, trocando a tela inteira.
- **Cotar, aprovar ou dar entrada em 5 pedidos seguidos:**
  - Para cada pedido: `1` clique na linha da tabela → rolar `DetalheSolicitacao` até o bloco de ação no fim → preencher/clicar em `Aprovar` (que ainda tem `setTimeout` artificial de `650ms` em `DetalheSolicitacao.tsx`) → fechar detalhe → clicar no próximo = **3 a 4 cliques por pedido**, perdendo a posição visual na fila.

---

## 2. Atritos

### Atalhos que quebram o contexto ou separam o mesmo fluxo
- **Subaba `Aprovação` duplicada com `Pedidos` filtrados por `Aprovação`:** é exatamente a mesma coleção `Aguardando Aprovação` já disponível no filtro de `Pedidos`, forçando o gestor a alternar subabas para ver contexto vs. aprovar.
- **Alternador `Tabela / Cartões` no computador:** fere a regra de ouro do `PADRAO_DO_SITE.md` ("Computador: tabela; Celular: cartões") e adiciona botão extra na barra de filtros.
- **`Nova solicitação` esconde toda a carteira aberta (`data-lancamento`):** quem abre pedido não consegue consultar ao lado se aquela frente/estaca já tem SC aberta para o mesmo material (causa clássica de pedido em duplicidade na obra).

### O que está duplicado
- Dois lugares para filtrar por etapa (`subtela = 'aprovacao'` no topo e seletor de etapa `Aprovação` dentro de `Pedidos`).
- Dois fluxos de conferência de chegada: a subaba `Conferência` (por item) apenas redireciona para abrir o `DetalheSolicitacao` do pedido inteiro.
- `SolicitacoesTab.tsx` acumula **1.565 linhas** (arquivo legado congelado no teto de `check-standards`), misturando importação de planilha, tabelas de 4 subtelas e modais.

### O que poderia ser feito ali mesmo
- Navegar na fila de pedidos à esquerda (`↑`/`↓`) vendo e executando imediatamente à direita a ação da etapa atual (`Assumir/Cotar`, `Aprovar/Recusar`, `Registrar chegada`, `Reagendar`) sem abrir/fechar modal a cada pedido.
- Abrir nova solicitação no painel direito mantendo a lista de pedidos da obra visível à esquerda para evitar pedidos repetidos.
- Remover o atraso artificial de `650ms` ao aprovar em `DetalheSolicitacao.tsx`.

---

## 3. Proposta (modelo `RelatoriosTab.tsx`)

1. **Enxugar o topo para 3 subabas reais (`Pedidos`, `Conferência`, `Histórico`):** absorver a antiga subaba `Aprovação` como recorte de 1 clique (`Aguardando aprovação (N)`) na coluna lateral de `Pedidos`, mantendo `<= 3` subabas em `AbasDaTela`, `Planilha de compras` / `Importar` em `Mais ações` e `+ Nova solicitação` (`N`) no cabeçalho.
2. **Fila à esquerda + ficha acionável à direita (`lg:grid-cols-[21rem_minmax(0,1fr)]`):** em `Pedidos`, exibir à esquerda busca (`/`), pílulas enxutas de fila (`Em aberto`, `Aprovação`, `Atrasados`, `Todos` + botão `Filtros` para solicitante/datas) e a lista compacta ordenada por urgência/atraso; à direita, exibir sempre aberto o `DetalheSolicitacao` do pedido selecionado (ou o formulário inline de `NovaSolicitacao` quando `N` é acionado). No celular (`lg:hidden`), manter lista de cartões que abre o detalhe em tela limpa com voltar.
3. **Ação da etapa no topo do detalhe, sem rolagem desnecessária:** em `DetalheSolicitacao.tsx`, destacar logo abaixo do cabeçalho/rastreio o bloco de ação que cabe ao papel da pessoa logada (`Solicitante`, `Suprimentos`, `Aprovador`, `Recebedor`), deixando o histórico completo recolhido/abaixo e removendo o `setTimeout` artificial de `650ms` na aprovação.
4. **Abertura de pedido sem duplicidade e em menos cliques:** ao clicar em `+ Nova solicitação` (`N`), abrir `NovaSolicitacao` no painel direito mantendo a lista de pedidos à esquerda (filtrável na hora para checar se já pediram o item), pré-selecionar automaticamente o solicitante logado quando autorizado e definir `Permite entrega parcial = Sim` como padrão editável (poupando 2 cliques por item).
5. **Conferência de almoxarifado lado a lado:** na subaba `Conferência`, manter os itens pendentes/faltantes à esquerda e abrir o registro de chegada/falta do pedido selecionado imediatamente à direita, sem saltar de subtela.
6. **Remover o alternador manual `Tabela / Cartões`:** seguir estritamente `PADRAO_DO_SITE.md` — lista densa no computador e cartões responsivos no celular, limpando a barra de ferramentas e dividindo `SolicitacoesTab.tsx` em subcomponentes menores abaixo do teto de linhas.
7. **Faixa superior com no máximo 4 números de decisão:** exibir em `#f7f8f6` apenas `Em aberto`, `Aguardando aprovação` (`#c2410c` se `> 0`), `Em atraso` (`#c2410c` se `> 0`) e `Itens com falta`, todos clicáveis para recortar a lista e com fonte `>= 12px` na paleta restrita.
8. **Memória do último pedido, modo `relatorio` e GSAP sutil:** lembrar o último pedido selecionado em `localStorage` (`renea_solicitacao_aberta`), preservar `RelatorioDoPeriodo` com `VoltarAosRelatorios` para a guia `Relatórios`, e manter apenas a entrada curta via `useGSAP` respeitando `prefers-reduced-motion: reduce`.

---

## 4. Atalhos de teclado propostos

| Atalho | Onde funciona | O que faz |
| --- | --- | --- |
| `/` | Toda a aba (fora de campos de texto) | Foca o campo de busca de pedidos/itens (número SC, material, frente ou fornecedor). |
| `↑` / `↓` | Busca e lista lateral de pedidos | Move a seleção entre os pedidos da fila (em tela larga já atualiza o detalhe à direita). |
| `Enter` | Busca ou item da lista | Abre/foca o painel de detalhe do pedido selecionado. |
| `N` | Toda a aba (solicitante autorizado, fora de inputs) | Abre o formulário de `Nova solicitação` no painel direito e foca `Frente de trabalho`. |
| `Ctrl+S` (`Cmd+S`) | `Nova solicitação` ou formulário de ação aberto no detalhe | Envia a nova solicitação ou grava a cotação/recebimento preenchido no detalhe. |
| `Esc` | Busca, diálogos ou `Nova solicitação` | Limpa a busca focada, fecha confirmações ou sai de `Nova solicitação` voltando ao pedido anterior. |

---

## 5. Riscos — testes em `tests/` que travam o comportamento atual

| Arquivo de teste | O que verifica hoje | Risco / o que precisa de cuidado |
| --- | --- | --- |
| `tests/padraoLancamento.test.ts` | Verifica em `['SolicitacoesTab.tsx', 'solicitacoes/NovaSolicitacao.tsx']`: `data-lancamento` ou `Modal lancamento`, tecla `n`, `=== 's'` (`Ctrl+S`) e `<VoltarAosRelatorios` sem `rotulo: 'Relatórios'`. | **Alto.** Se `NovaSolicitacao` passar a abrir no painel direito sem esconder o menu lateral, ajustar `padraoLancamento.test.ts` (como na Presença) mantendo `N`, `Ctrl+S` e `VoltarAosRelatorios`. |
| `tests/pedidosEnxutos.test.ts` | Trava a exibição em tabela/colunas dos pedidos no computador (incluindo coluna `Etapa`) e ausência de excessos nos cartões. | **Alto.** Revisar as asserções de `pedidosEnxutos.test.ts` caso a lista lateral compacta substitua ou conviva com `TabelaPadrao`, preservando a visibilidade da etapa e do prazo. |
| `tests/opcoesNoTopo.test.ts` | Procura literalmente `const subtelas: ItemDasAbas<Subtela>[] = [` em `SolicitacoesTab.tsx` e exige `<= 4` opções sem `Lançar` nem `Relatórios`. | **Médio.** Manter exatamente a declaração `const subtelas: ItemDasAbas<Subtela>[] = [` com as 3 subabas propostas. |
| `tests/apagarSolicitacoes.test.ts` | Verifica que exclusão permanente (`onExcluir` / `podeApagar`) só aparece para o dono (`dev`) e pede confirmação, além de respeitar `apagadas` na sincronia da planilha. | **Médio.** Preservar intactos os guards `podeApagar`, `ConfirmDialog` de exclusão e filtro de `apagadas`. |
| `tests/semNotificacoes.test.ts` | Garante ausência de toasts flutuantes ou sinos na aba. | **Baixo.** Manter avisos inline na faixa superior/detalhe. |
| `tests/solicitacoes.test.ts`, `tests/procurementKpis.test.ts`, `tests/planilhaDuasVias.test.ts`, `tests/relatorioSolicitacoes.test.ts` | Testam regras puras em `src/utils/solicitacoes.ts`, sincronização de planilha e `RelatorioDoPeriodo`. | **Baixo.** Não alterar assinaturas nem regras de transição em `src/utils/solicitacoes.ts`. |
| `scripts/check-standards.mjs` (`ARCH-SIZE`) | Trava `src/components/SolicitacoesTab.tsx` no teto congelado de `1565` linhas. | **Médio.** Ao refatorar, extrair a lista lateral e a conferência para `src/components/solicitacoes/*`, reduzindo drasticamente o tamanho de `SolicitacoesTab.tsx`. |
