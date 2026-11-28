# Proposta de redesign — Aba Controle de Estacas

Documento de diagnóstico e proposta para `src/components/EstacasTab.tsx` e `src/components/estacas/*`, seguindo o modelo lado a lado adotado em `src/components/RelatoriosTab.tsx`.

**Regras visuais obrigatórias:**
- Paleta exclusiva: `#176b4d`, `#f26a2e`, `#718087`, `#f7f8f6`, `#5b6870`, `#c2410c` (além de branco e neutros estruturais).
- Nenhum texto menor que `12px` (`text-xs` no mínimo).
- GSAP mantido apenas onde já existe, sempre respeitando `prefers-reduced-motion: reduce`.

---

## 1. Como a aba é usada hoje

### Telas e subabas atuais (`src/components/EstacasTab.tsx`)
- **Visão geral (`secao = 'visao'` → `VisaoEstacas.tsx`):**
  - Quando vazio, exibe banner escuro (`cv-hero-floresta`) + 3 cartões de passo a passo.
  - Quando há dados, mostra números gerais, seletor de frente e o desenho visual da cortina de estacas prancha (clicável por estaca), além de botão para definir o `Total previsto` (`PlanejarFrente`).
- **Estacas (`secao = 'estacas'` → `ListaEstacas.tsx`):**
  - `TabelaPadrao` com todas as estacas previstas/cravadas, busca, seleção múltipla para inativar (`inativarEstacas`) e clique para editar.
- **Recebimentos (`secao = 'recebimentos'` → `RecebimentosEstacas.tsx`):**
  - Conferência de lotes recebidos por nota fiscal (`reconcileStakeInvoice`) contra o material aplicado.
- **Vistas fora das subabas:**
  - **Lançar cravação (`secao = 'cravar'` → `FormCravacao.tsx`):** esconde o cabeçalho da aba e toda a casca do ERP (`data-lancamento`) para registrar ou corrigir uma cravação.
  - **Importar planilha (`secao = 'importar'` → `EstacasImportacoesPanel.tsx`):** aberta por `Mais ações`.
  - **Relatórios (`secao = 'relatorios'` → `RelatoriosEstacas.tsx`):** usada quando aberta pela guia `Relatórios` (`relatorio` prop), com `VoltarAosRelatorios`.

### Quantos cliques leva cravar estacas hoje
- **Registrar a cravação de 1 estaca:**
  1. `1` clique em `Lançar cravação` (`N`) ou clique numa estaca pendente no desenho da cortina.
  2. A tela inteira muda para `FormCravacao` (escondendo o desenho da cortina).
  3. Escolher/confirmar frente e identificador da estaca, preencher data/comprimento/ficha + `1` clique em `Salvar` (`Ctrl+S`) + `1` clique em `Voltar/Fechar` para ver a cortina atualizada.
  - **Total: 3 a 4 cliques e 2 trocas completas de tela por estaca** — lento quando a equipe crava 6 a 12 estacas no mesmo turno.

---

## 2. Atritos

### Atalhos que tiram o contexto visual da cortina
- **Cravar esconde o diagrama da cortina (`secao = 'cravar'`):** o desenho da cortina em `VisaoEstacas` existe justamente para mostrar qual estaca vem em seguida e onde há falha/interferência, mas ao clicar numa estaca para lançar a cravação o diagrama desaparece.
- **`Importar planilha` troca `secao = 'importar'` sem subaba ativa:** deixa o usuário numa subtela órfã.

### O que está duplicado ou fora do padrão novo
- **Hero verde escuro (`cv-hero-floresta`) no estado vazio de `VisaoEstacas.tsx`:** destoa do padrão enxuto adotado em `Painel` (`#318`) e `Relatórios` (`#319`).
- **Botão `Total previsto` muda de lugar conforme a subaba:** aparece dentro do cartão na `Visão geral` e pula para o `PageHeader` nas outras subabas (`secao !== 'visao'`).
- **Duas telas para achar a mesma estaca (`Visão geral` e `Estacas`):** na maioria das vezes o engenheiro só quer escolher a frente à esquerda, ver a cortina/lista no centro e lançar a cravação ao lado.

---

## 3. Proposta (modelo `RelatoriosTab.tsx`)

1. **Lista de frentes/cortinas à esquerda + cortina e lançamento lado a lado (`lg:grid-cols-[16rem_minmax(0,1fr)_22rem]`):** na subaba principal `Cortinas` (`visao`), exibir à esquerda a busca (`/`) e a lista de frentes com contador `cravadas/previstas`; no centro, o diagrama visual da cortina; e à direita, o painel inline de **Lançar / Editar cravação** da estaca clicada (sem esconder a cortina nem o menu do ERP). No celular (`lg:hidden`), a frente vira `<select>` no topo e tocar na estaca abre a folha de cravação.
2. **Cravação em série sem sair da cortina:** ao salvar uma estaca com `Ctrl+S` (ou botão `Salvar e próxima`), gravar a cravação, pintar a estaca de `#176b4d` na cortina imediatamente e já selecionar a próxima estaca pendente da mesma frente mantendo data e lote sugeridos.
3. **Remover o hero escuro do estado vazio:** substituir o bloco `cv-hero-floresta` de `VisaoEstacas.tsx` por um estado vazio limpo em fundo branco/`#f7f8f6` com botão direto `Definir total previsto da 1ª frente` e `Importar planilha`.
4. **Manter 3 subabas enxutas em `abasEstacas.ts`:** `Cortinas` (visão + lançamento ao lado), `Lista` (`TabelaPadrao` completa com filtro e inativação em lote) e `Recebimentos` (notas fiscais e lotes com conciliação lateral), mantendo `Importar planilha` e `Total previsto` consistentes no topo/`Mais ações`.
5. **Faixa única de 4 números no topo:** exibir em `#f7f8f6` `Previstas`, `Cravadas` (`#176b4d`), `Faltantes` (`#c2410c` quando `> 0`) e `Avanço (%)`, todos com fonte `>= 12px`.
6. **Recebimentos por NF também lado a lado:** em `Recebimentos`, listar as notas fiscais/lotes à esquerda (destacando divergências em `#c2410c`) e abrir a conferência/cadastro do lote à direita na própria tela.
7. **Memória da última frente e estaca:** lembrar a última frente aberta em `localStorage` (`renea_estacas_frente_aberta`) e preservar integralmente o modo `relatorio` (`RelatoriosEstacas` + `VoltarAosRelatorios`) para a guia `Relatórios`.
8. **GSAP apenas onde já existe:** manter somente o `useGSAP` de `EstacasTab.tsx` com duração curta e respeito estrito a `prefers-reduced-motion: reduce`.

---

## 4. Atalhos de teclado propostos

| Atalho | Onde funciona | O que faz |
| --- | --- | --- |
| `/` | Toda a aba (fora de campos de texto) | Foca a busca de frente/estaca (em `Cortinas` ou `Lista`) ou de nota fiscal (em `Recebimentos`). |
| `↑` / `↓` | Lista lateral de frentes ou lista de estacas | Alterna a frente ativa ou navega entre estacas. |
| `←` / `→` | Diagrama da cortina focado | Anda para a estaca vizinha na cortina e carrega seus dados no painel lateral. |
| `Enter` | Frente ou estaca focada | Abre a estaca no painel direito e foca o campo de comprimento/data para cravar. |
| `N` | Toda a aba (fora de campos de texto) | Seleciona a próxima estaca pendente da frente atual e foca o formulário de cravação. |
| `Ctrl+S` (`Cmd+S`) | Painel de cravação ou planejamento de frente | Salva a cravação (avançando para a próxima pendente) ou aplica o plano da frente. |
| `Esc` | Busca, modal de plano ou edição | Limpa a busca focada ou cancela a edição atual. |

---

## 5. Riscos — testes em `tests/` que travam o comportamento atual

| Arquivo de teste | O que verifica hoje | Risco / o que precisa de cuidado |
| --- | --- | --- |
| `tests/padraoLancamento.test.ts` | Verifica em `['EstacasTab.tsx', 'estacas/FormCravacao.tsx', 'estacas/abasEstacas.ts']`: `data-lancamento` ou `Modal lancamento`, `useAtalhoNovo(`, `=== 's'` e `<VoltarAosRelatorios` sem `rotulo: 'Relatórios'`. | **Alto.** Ao embutir `FormCravacao` lado a lado sem esconder a casca do ERP, atualizar `padraoLancamento.test.ts` para aceitar o painel inline de Estacas mantendo `useAtalhoNovo`, `Ctrl+S` e `VoltarAosRelatorios`. |
| `tests/cadastrosEstacasMolde.test.ts` | Verifica que `EstacasTab` usa `TelaCheia` com `id="estacas-tab"`, `AbasDaTela` e cabeçalho padronizado. | **Médio.** Manter `id="estacas-tab"`, `testId="estacas-tab"` e `AbasDaTela` sempre visíveis (inclusive durante o lançamento inline, o que até simplifica o molde). |
| `tests/opcoesNoTopo.test.ts` | Importa `abasEstacas(...)` diretamente e valida `<= 4` opções e ausência de `Lançar` e `Relatórios`. | **Baixo.** Manter a função exportada `abasEstacas` em `src/components/estacas/abasEstacas.ts` retornando as 3 opções. |
| `tests/avancoEstacas.test.ts`, `tests/stakeImportApplication.test.ts`, `tests/inativacao.test.ts` | Testam cálculos de avanço por frente, conciliação de NF (`reconcileStakeInvoice`), importação rastreável e inativação sem perda de histórico. | **Baixo.** Preservar intactos `src/modules/estacas/avancoEstacas.ts`, `src/utils/stakeOperations.ts` e `inativarEstacas`. |
| `tests/padraoErp.test.ts` | Contém exceção explícita `TABELA_DE_OUTRO_TIPO = new Set(['estacas/RelatoriosEstacas.tsx'])` e exige zero `campo-fora` / `cartao-fora` nos componentes. | **Médio.** Usar sempre `CAMPO` e `CARTAO` de `src/components/cadastros/estilos.ts` nos novos blocos. |
