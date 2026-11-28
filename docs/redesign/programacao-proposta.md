# Proposta de redesign — Aba Programação

Documento de diagnóstico e proposta para `src/components/ProgramacaoTab.tsx` e `src/components/programacao/*`, seguindo o modelo lado a lado adotado em `src/components/RelatoriosTab.tsx`.

**Regras visuais obrigatórias:**
- Paleta exclusiva: `#176b4d`, `#f26a2e`, `#718087`, `#f7f8f6`, `#5b6870`, `#c2410c` (além de branco e neutros estruturais).
- Nenhum texto menor que `12px` (`text-xs` no mínimo).
- GSAP mantido apenas onde já existe, sempre respeitando `prefers-reduced-motion: reduce`.

---

## 1. Como a aba é usada hoje

### Telas e subabas atuais (`src/components/ProgramacaoTab.tsx`)
- **Quadro (`aba = 'quadro'`, padrão no desktop → `QuadroProgramacao.tsx`):**
  - Grade de 14 dias (`DIAS_NO_QUADRO = 14`) com navegação de semana, mostrando as atividades planejadas por frente e situação (`Atrasada`, `Em dia`, `Não iniciada`, `Concluída`).
- **Hoje (`aba = 'hoje'`, padrão no celular → `CartoesDoDia.tsx`):**
  - Cartões das atividades previstas para o `dia` selecionado, com campo para lançar a quantidade produzida no dia e botão de copiar resumo para WhatsApp (`copiarDia`).
- **Lista (`aba = 'lista'`):**
  - `TabelaPadrao` de todas as atividades planejadas com barra de avanço, datas, frente e encarregado; clicar na linha abre o modal de edição (`AtividadeForm`).
- **Produção (`aba = 'producao'`):**
  - `TabelaPadrao` dos apontamentos diários realizados (`RegistroProducao`), com edição/exclusão individual em modal.
- **Modo Relatórios (`relatorio` prop → `aba = 'avanco' | 'producao' | 'lista'`):**
  - Renderiza `AvancoFisico` ou a grade de produção dentro da guia `Relatórios`, com `VoltarAosRelatorios`.
- **Modais:**
  - `AtividadeForm` (`Modal lancamento`): criar ou editar atividade planejada (`N` abre nova).
  - Modal de edição/exclusão de um `RegistroProducao`.

### Quantos cliques leva apontar produção ou ajustar atividade hoje
- **Apontar a produção do dia de uma atividade pelo computador (onde a aba abre em `Quadro`):**
  1. `1` clique na subaba `Hoje` (pois no PC abre em `Quadro`).
  2. Localizar o cartão na lista rolável, digitar a quantidade realizada + `1` clique em `Lançar` (**3 cliques + troca de subaba**).
- **Criar ou reprogramar prazo de uma atividade:**
  - `1` clique em `+ Nova atividade` (ou na linha de `Lista`/`Quadro`) → abre `AtividadeForm` cobrindo a tela inteira → preencher campos → `1` clique em `Salvar` (**3 cliques + perda visual do cronograma de 14 dias ao lado**).

---

## 2. Atritos

### Atalhos que quebram o contexto e subabas redundantes
- **`Hoje`, `Quadro` e `Lista` mostram as mesmas atividades em três formatos separados:** no computador, quem vê uma atividade atrasada no `Quadro` não consegue apontar a produção do dia ali mesmo sem trocar para `Hoje`, nem editar datas vendo o conflito da frente no cronograma.
- **Abrir `AtividadeForm` em tela cheia esconde o `Quadro`:** ao planejar ou reprogramar uma frente, o engenheiro perde de vista quais equipes/equipamentos já estão alocados naquela semana.

### O que está duplicado
- Dois seletores de tempo concorrentes (`dia` na aba `Hoje` e `inicioQuadro` na aba `Quadro`) e barra de filtros (`Frente`, `Encarregado`, `Situação`) que se repete entre subtelas.
- Exportações `Excel` e `PDF` na barra da aba duplicam os relatórios `Avanço físico` e `Apontamentos de produção` já disponíveis na guia `Relatórios`.

### O que poderia ser feito ali mesmo
- Clicar numa atividade (na lista por frente ou no cronograma de 14 dias) e ter imediatamente no painel direito **tanto o lançamento rápido da produção de hoje quanto a edição de datas/meta/encarregado**, sem abrir modal em tela cheia.

---

## 3. Proposta (modelo `RelatoriosTab.tsx`)

1. **Reduzir subabas para 3 visões claras (`Cronograma`, `Do dia`, `Apontamentos`):** unificar `Lista` + `Quadro` em `Cronograma` (lista lateral de atividades + linha de 14 dias e detalhe), manter `Do dia` focada no apontamento rápido e WhatsApp da programação diária, e `Apontamentos` (`TabelaPadrao` do histórico produzido), preservando `<= 3` itens em `AbasDaTela`.
2. **Lista lateral de atividades + painel direito de ação (`lg:grid-cols-[19rem_minmax(0,1fr)]`):** à esquerda, busca (`/`), filtro rápido por frente/situação (`Atrasadas` primeiro em `#c2410c`) e lista das atividades com `%` de avanço; à direita, o detalhe da atividade selecionada com o recorte de 14 dias, lançamento inline de produção do dia e edição do planejamento na mesma tela. No celular (`lg:hidden`), seletor/lista compacta com folha de detalhe.
3. **Apontamento de produção em 1 passo no painel direito:** ao selecionar qualquer atividade (ou pressionar `Enter`), o topo do painel direito já traz o campo `Quantidade realizada hoje` (`unidade`), `Observação` e botão `Lançar produção` (`Ctrl+S`), atualizando a barra de avanço na hora sem trocar de aba.
4. **Criar/editar atividade sem perder a visão da frente:** `+ Nova atividade` (`N`) abre `AtividadeForm` diretamente no painel direito (em vez de modal cobrindo o sistema), permitindo conferir na coluna esquerda as demais atividades da mesma frente antes de salvar com `Ctrl+S`.
5. **Faixa superior enxuta de 4 números:** mostrar em `#f7f8f6` apenas `Atividades ativas`, `Em dia` (`#176b4d`), `Atrasadas` (`#c2410c` se `> 0`) e `Avanço geral (%)`, mais o botão discreto `Copiar dia p/ WhatsApp` quando em `Do dia`.
6. **Limpeza de exportações duplicadas:** deixar a geração formal de `Avanço físico` e `Apontamentos de produção` na guia `Relatórios` (preservando `relatorio` prop com `VoltarAosRelatorios`), limpando botões extras da barra de filtro.
7. **Memória da última atividade e atalhos de teclado:** guardar a última atividade aberta em `localStorage` (`renea_programacao_atividade_aberta`) e habilitar `/`, `↑`/`↓`, `Enter`, `N`, `Ctrl+S` e `Esc`.
8. **GSAP sutil e acessível:** manter apenas o `useGSAP` existente para entrada leve do detalhe/linhas, respeitando `prefers-reduced-motion: reduce` e texto `>= 12px` na paleta restrita.

---

## 4. Atalhos de teclado propostos

| Atalho | Onde funciona | O que faz |
| --- | --- | --- |
| `/` | Toda a aba (fora de campos de texto) | Foca a busca de atividades (serviço, frente, estaca ou encarregado). |
| `↑` / `↓` | Busca e lista lateral de atividades | Move a seleção entre as atividades planejadas. |
| `Enter` | Lista de atividades ou campo de quantidade | Abre a atividade no painel direito e foca `Quantidade realizada`; no campo de quantidade, lança a produção. |
| `N` | Toda a aba (`podeEditar`, fora de inputs) | Abre nova atividade no painel direito com frente atual sugerida. |
| `Ctrl+S` (`Cmd+S`) | Painel de nova/edição de atividade ou apontamento | Salva o apontamento de produção ou as alterações da atividade planejada. |
| `Esc` | Busca, diálogos ou criação de nova atividade | Limpa a busca focada ou cancela o formulário de nova atividade voltando à seleção anterior. |

---

## 5. Riscos — testes em `tests/` que travam o comportamento atual

| Arquivo de teste | O que verifica hoje | Risco / o que precisa de cuidado |
| --- | --- | --- |
| `tests/padraoLancamento.test.ts` | Verifica em `['ProgramacaoTab.tsx', 'programacao/AtividadeForm.tsx']`: `Modal lancamento` ou `data-lancamento`, `useAtalhoNovo(`, `Ctrl+S` (`=== 's'` ou `onSubmit=`) e `<VoltarAosRelatorios` sem `rotulo: 'Relatórios'`. | **Alto.** Ao mover `AtividadeForm` de `Modal lancamento` para painel inline lado a lado, atualizar `padraoLancamento.test.ts` para reconhecer o painel inline da Programação, mantendo `useAtalhoNovo`, `Ctrl+S` e `VoltarAosRelatorios`. |
| `tests/opcoesNoTopo.test.ts` | Verifica que `ProgramacaoTab.tsx` não possui `rotulo: 'Lançar'` nem `rotulo: 'Relatórios'`. | **Baixo.** Mantido integralmente. |
| `tests/apagarSolicitacoes.test.ts` | Verifica regras de exclusão restrita ao dono (`podeApagar` / `onApagarProducao`) também na Programação. | **Médio.** Preservar o guard `podeApagar && onApagarProducao` com `ConfirmDialog` na aba `Apontamentos`. |
| `tests/programacao.test.ts` e `tests/avancoObra.test.ts` | Testam cálculos puros em `src/utils/programacao.ts` (`resumirAtividade`, `avancoGeral`, `textoDoDia`, `inicioDaSemana`). | **Baixo.** Não alterar contratos das funções em `src/utils/programacao.ts`. |
| `tests/relatoriosLadoALado.test.ts` | Garante que `App.tsx` monta `ProgramacaoTab` dentro de `<NoPainelDoRelatorio>` quando `relAberto?.aba === 'programacao'`. | **Baixo.** Preservar prop `relatorio` (`parte: 'avanco' | 'producao' | 'lista'`). |
