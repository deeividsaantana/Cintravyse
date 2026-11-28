# Proposta de redesign — Aba Presença

Documento de diagnóstico e proposta para `src/components/ControlePresencaTab.tsx`, seguindo o modelo lado a lado adotado na guia Relatórios (`src/components/RelatoriosTab.tsx`).

**Regras visuais obrigatórias:**
- Paleta exclusiva: `#176b4d`, `#f26a2e`, `#718087`, `#f7f8f6`, `#5b6870`, `#c2410c` (além de branco/neutros estruturais de fundo e texto).
- Nenhum texto menor que `12px` (`text-xs` no mínimo).
- GSAP mantido apenas onde já existe, sempre respeitando `prefers-reduced-motion: reduce`.

---

## 1. Como a aba é usada hoje

### Telas e subabas atuais (`src/components/ControlePresencaTab.tsx`)

- **Ao vivo (`view = 'ao-vivo'`) — subaba padrão:**
  - Faixa de topo com busca de pessoa, seletor de data (`referenceDate`) e botão `Filtros` (abre gaveta com 6 seletores: Empresa, Equipe, Função, Situação, Ramo e Canteiro).
  - Hero escuro (`cv-hero-floresta`) com total de presentes, barra de percentual confirmado e hora do último envio.
  - 4 cartões indicadores: `Ausentes`, `Justificados`, `Equipes pendentes` e `Equipes ativas`.
  - Cartão **Atenção agora**: lista até 5 equipes pendentes com botão `Lançar presença` e um atalho de ausências que troca para `Registros`.
  - 3 cartões de resumo clicáveis (que aplicam filtros): `Efetivo por função`, `Situações registradas no dia` e `Efetivo por equipe`.
  - Cartão condicional **Quem não está em campo hoje**: até 8 ausentes com botão `Revisar` (abre modal de edição individual).
  - Cartão **Situação do dia**: lista todas as equipes ativas com `presentes/total`, outro seletor de data, botões `Excel`, `PDF` e link `Gerenciar equipes` (leva a `Cadastros > Equipes`).
  - Cartões **Onde falta gente** (por frente), **Quem entregou efetivo** (por empresa) e **Quem falta sempre** (últimos 30 dias, com seletor de mínimo de faltas; clicar no nome troca para `Registros`).
- **Registros (`view = 'registros'`):**
  - Tabela (`TabelaPadrao`) com barra própria de 4 filtros (`Dia`, `Equipe`, `Situação`, `Buscar`), seleção em lote (`Marcar os N`), `Inativar` / `Reativar`, alternância para `Inativados`, `Recuperar histórico`, `Zerar o dia`, `PDF`, `CSV`, `Baixar Excel` (no cabeçalho) e ação `Corrigir` por linha (abre modal exigindo status, observação e motivo obrigatório).
- **Histórico (`view = 'historico'`):**
  - Tabela somente leitura de auditoria das correções feitas em `Registros` (dia, colaborador, alteração `anterior → novo`, motivo, quem alterou e quando).
- **Vistas fora das subabas:**
  - **Link de presença (`view = 'link'`, só admin):** aberta pelo menu `Mais ações` no topo; renderiza `LinkPresenca`.
  - **Relatórios (`view = 'relatorios'`):** usada somente quando montada dentro da guia `Relatórios` (`relatorio` prop), renderizando `RelatoriosPresenca` com `VoltarAosRelatorios`.
- **Modais:**
  - **Lançamento manual (`lancamento`):** modal em tela cheia (`Modal` com `lancamento`), aberto pelo botão `Lançar presença` em "Atenção agora" ou pela tecla `N`.
  - **Atualizar presença (`editingRecord`):** modal via `createPortal` para corrigir 1 colaborador com motivo obrigatório.
  - **Escala para sábado (`mostrarEscalaSabado`):** modal declarado no fim do arquivo, mas sem nenhum botão que o abra (estado morto).

### Quantos cliques leva lançar a presença de uma equipe hoje

- **Equipe pendente entre as 5 primeiras de "Atenção agora":**
  1. `1` clique em `Lançar presença` (abre o modal já com a equipe selecionada).
  2. `N` cliques (1 para cada colaborador, pois ninguém vem pré-marcado e não há botão "Todos presentes").
  3. `1` clique em `Lançar presença` para salvar.
  - **Total: `N + 2` cliques** (ex.: equipe de 10 pessoas = **12 cliques**; 20 pessoas = **22 cliques**).
- **Equipe fora das 5 primeiras pendentes ou já enviada (para ajustar/relançar):**
  - Não existe botão `Lançar presença` no cabeçalho nem nas linhas de "Situação do dia".
  - A pessoa precisa descobrir o atalho `N` + `2` cliques para escolher a equipe no `<select>` + `N` cliques nas situações + `1` clique para salvar (**`N + 3` cliques + tecla `N`**), ou ir em `Registros` e corrigir um por um no modal (5 cliques + digitação de motivo por pessoa).

---

## 2. Atritos

### Atalhos que jogam para outra tela ou quebram o contexto
- `Gerenciar equipes` em "Situação do dia" sai da Presença e vai para `Cadastros > Equipes` (regra A29 — manter o destino, mas sem competir com a ação principal).
- O botão de ausências em "Atenção agora", `Ver todos os N registros` em "Quem não está em campo hoje" e cada nome em "Quem falta sempre" apenas saltam para a subaba `Registros`, tirando a pessoa de onde estava.
- `Link de presença` em `Mais ações` troca a vista inteira (`view = 'link'`) sem deixar nenhuma subaba marcada como ativa.

### O que está duplicado
- **Data repetida 3 vezes:** um `input[type="date"]` na faixa de topo da `Ao vivo`, outro no cabeçalho de "Situação do dia" (ambos alteram `referenceDate`) e um terceiro separado em `Registros` (`recordDate`).
- **Exportações espalhadas:** `Excel` e `PDF` em "Situação do dia", `Baixar Excel` no cabeçalho de `Registros`, `PDF` e `CSV` na barra de `Registros`, além da guia `Relatórios` (`RelatoriosPresenca`).
- **Informação repetida na mesma tela `Ao vivo`:** pendentes aparecem no KPI, em "Atenção agora" (top 5) e em "Situação do dia"; ausentes aparecem no KPI, no botão de "Atenção agora" e em "Quem não está em campo hoje"; equipes aparecem em "Efetivo por equipe" (top 7) e em "Situação do dia".
- **Dois conjuntos paralelos de filtros:** filtros do painel (`dashboard*`) separados dos filtros da tabela (`record*`).

### O que poderia ser feito ali mesmo
- Lançar, conferir e corrigir a presença de **qualquer equipe** (pendente ou enviada) diretamente no painel de detalhe ao lado da lista de equipes, sem abrir modal tela cheia nem depender do atalho oculto `N`.
- Marcar toda a equipe como `Presente` em 1 clique e alterar só as exceções.
- Corrigir a situação de um ausente direto na lista da equipe, sem ir para `Registros`.

### Campos, botões e blocos que ninguém precisa na rotina diária
- **Modal `EscalaSabado` (`mostrarEscalaSabado`):** código morto dentro de `ControlePresencaTab.tsx` (nenhum controle chama `setMostrarEscalaSabado(true)`).
- **Hero verde escuro (`cv-hero-floresta`) + 10 cartões empilhados:** empurram a lista operacional das equipes para baixo da dobra.
- **Botão `CSV` em `Registros`:** redundante com `Baixar Excel` e `PDF`.
- **Botão `Recuperar histórico` na barra principal:** ação de contingência/suporte; deve ficar em `Mais ações`.
- **12 botões de situação abertos por colaborador no lançamento:** poluem a tela; no dia a dia quase tudo é `Presente`, `Ausente`, `Atestado` ou `Falta justificada`.
- **Gaveta com 6 filtros na `Ao vivo`:** excesso de recortes quando a lista lateral de equipes já resolve busca e filtro por pendência/falta.

---

## 3. Proposta (modelo `RelatoriosTab.tsx`)

1. **Lista e detalhe lado a lado em `TelaCheia`:** na subaba `Ao vivo`, usar o grid `lg:grid-cols-[17rem_minmax(0,1fr)]` — à esquerda, busca de equipes e lista agrupada em `Pendentes` e `Enviadas` (com contador `presentes/total`); à direita, o detalhe e lançamento da equipe selecionada. No celular/tablet (`lg:hidden`), a lista vira um `<select>` no topo, como em `RelatoriosTab.tsx`.
2. **Ação acontece na própria tela (sem modal de lançamento):** ao escolher uma equipe na lista, o painel direito já exibe a data do dia, a observação do dia e os colaboradores prontos para marcar ou corrigir, salvando ali mesmo no botão `Salvar presença` ou com `Ctrl+S`.
3. **Lançamento em ~2–3 cliques com "Todos presentes":** adicionar botão `Marcar todos presentes` no topo da equipe e manter botões diretos apenas para as 4 situações mais usadas (`Presente`, `Ausente`, `Atestado`, `Falta justificada`), movendo as demais (`Atraso`, `Férias`, `Baixada`, `Recesso`, `Afastado`, `Desligado`, `Outro`) para um seletor compacto `Outra situação` por colaborador.
4. **Topo enxuto sem hero escuro:** substituir o `cv-hero-floresta` e os cartões empilhados por uma faixa compacta de 4 números do dia (`Presentes/Previstos`, `Ausentes`, `Justificados`, `Pendentes`) no fundo `#f7f8f6`, com destaque apenas em `#176b4d` (presentes/ação), `#f26a2e` / `#c2410c` (pendências e faltas) e `#5b6870` / `#718087` (apoio), mantendo todo texto `>= 12px`.
5. **Subabas e integração com Relatórios preservadas:** manter `AbasDaTela` com `Ao vivo`, `Registros` e `Histórico` (`<= 4` opções, sem subaba `Relatórios` nem `Lançar`), e preservar o modo `relatorio` com `VoltarAosRelatorios` para a guia `Relatórios`.
6. **Limpeza de redundâncias e ações secundárias em `Mais ações`:** unificar a data do dia em um único campo, remover o botão `CSV` redundante e o modal morto de `EscalaSabado`, mover `Recuperar histórico` para `Mais ações` (ao lado de `Link de presença` para admin) e manter `Zerar o dia` + `Inativar/Reativar/Desfazer` na subaba `Registros`.
7. **Memória da última equipe e GSAP sutil:** lembrar a última equipe aberta em `localStorage` (`renea_presenca_equipe_aberta`, mesmo padrão de `renea_relatorio_aberto`) e reutilizar apenas o `useGSAP` já existente para a entrada curta do painel direito (`opacity`/`y`), sempre respeitando `prefers-reduced-motion: reduce`.
8. **Navegação completa por teclado:** adotar o mesmo padrão de atalhos da guia `Relatórios` (`/`, `↑`/`↓`, `Enter`), somado a `Ctrl+S` para salvar na própria tela e `N` para ir direto à primeira equipe pendente.

---

## 4. Atalhos de teclado propostos

| Atalho | Onde funciona | O que faz |
| --- | --- | --- |
| `/` | Toda a aba (fora de campos de texto) | Foca o campo de busca (equipes em `Ao vivo` ou registros em `Registros`). |
| `↑` / `↓` | Campo de busca e lista de equipes | Move o foco entre as equipes da lista à esquerda. |
| `Enter` | Lista de equipes ou campo de busca | Abre no painel direito a equipe focada (ou a primeira equipe filtrada, quando pressionado na busca). |
| `Ctrl+S` (`Cmd+S`) | Subaba `Ao vivo` (equipe aberta) | Salva o lançamento ou as correções da equipe selecionada sem abrir o diálogo de salvar do navegador. |
| `N` | Toda a aba (fora de campos de texto) | Seleciona a primeira equipe pendente do dia e foca o painel de lançamento (mantém compatibilidade com `useAtalhoNovo`). |
| `Esc` | Busca ou diálogos abertos | Limpa o texto da busca (quando focada) ou fecha confirmações (`ConfirmDialog` / correção individual) devolvendo o foco à lista. |
| `←` / `→` / `Home` / `End` | Barra de subabas (`AbasDaTela`) | Alterna entre `Ao vivo`, `Registros` e `Histórico` (comportamento já nativo do componente). |

---

## 5. Riscos — testes em `tests/` que travam o comportamento atual

| Arquivo de teste | O que verifica hoje | Risco / o que precisa de cuidado |
| --- | --- | --- |
| `tests/padraoLancamento.test.ts` | Exige em `ControlePresencaTab.tsx`: (1) `Modal` com prop `lancamento` **ou** atributo `data-lancamento`, (2) `useAtalhoNovo(` ou tecla `n`, (3) `onSubmit=` no modal **ou** atalho `=== 's'`, e (4) `<VoltarAosRelatorios` sem `rotulo: 'Relatórios'`. Também trava no CSS que `body:has([data-lancamento])` esconde sidebar e topbar. | **Alto.** Ao tirar o modal de lançamento e lançar na própria tela, colocar `data-lancamento` fixo esconderia o menu lateral e o topo. Será preciso atualizar `padraoLancamento.test.ts` para aceitar o padrão lado a lado na Presença (mantendo `useAtalhoNovo`, `Ctrl+S` e `VoltarAosRelatorios`). |
| `tests/e2e/telas.spec.ts` | 4 testes tocam Presença: (1) `molde` valida `#presenca-tab` cabendo em `1366x768` sem rolagem da página; (2) `presença: a equipe que não enviou pode ser lançada pelo painel` clica em `Lançar presença` e espera `getByRole('dialog')` com texto `/marcado como feito pelo painel/i` e botão `Lançar presença` desabilitado antes de marcar; (3) `clicar numa frente recorta o painel` procura `<article>` com `'Onde falta gente'` e botão `Filtros` com `'1'`; (4) `quem falta sempre` procura `<article>` com `'Quem falta sempre'` e um `combobox`. | **Alto.** Os testes (2), (3) e (4) dependem diretamente do modal de lançamento e dos cartões antigos da `Ao vivo`. Precisam ser reescritos junto com o redesign para validar o novo fluxo lado a lado. |
| `tests/modalViewport.test.ts` | Verifica por regex `createPortal\s*\(` dentro de `src/components/ControlePresencaTab.tsx`. | **Médio.** Se a correção individual em `Registros` deixar de usar `createPortal` diretamente no arquivo (ou migrar para `Modal`), esse teste falha a menos que seja atualizado. |
| `tests/opcoesNoTopo.test.ts` | Procura literalmente `const navItems: ReadonlyArray<ItemDasAbas<View>> = [` em `ControlePresencaTab.tsx`, conta `<= 4` itens e proíbe `rotulo: 'Lançar'` e `rotulo: 'Relatórios'`. | **Baixo/Médio.** Manter o nome/assinatura de `navItems` e no máximo 4 subabas. |
| `tests/moldeTelaCheia.test.ts` | Exige `<TelaCheia id="presenca-tab">` e `<AbasDaTela` em `ControlePresencaTab.tsx`; proíbe `max-w-[1...px]`, `telaCheia`, `CHAVE_TELA_CHEIA`, `Maximize2` e `<main`. | **Baixo.** A proposta mantém `TelaCheia` com `id="presenca-tab"` e `AbasDaTela`. |
| `tests/presencaInativarDeVerdade.test.ts` | Exige os `data-testid` `presenca-ver-inativos`, `presenca-reativar`, `presenca-desfazer` e `presenca-gerenciar-equipes`; proíbe `exclusão permanente`, `onDeleteGrupoEquipe`, `onSaveGrupoEquipe` e `view === 'equipes'`. | **Médio.** Não remover os 3 controles de inativação em `Registros` nem o link `Gerenciar equipes` com `data-testid="presenca-gerenciar-equipes"`. |
| `tests/hierarquia.test.ts` | Verifica que `ControlePresencaTab.tsx` não tem `rotulo: 'Equipes'` e mantém `onGerenciarEquipes`. | **Baixo.** Mantido na proposta. |
| `tests/sidebarScreenStandard.test.ts` | Verifica que `ControlePresencaTab.tsx` expõe `id="presenca-tab"`. | **Baixo.** Mantido na proposta. |
| `tests/relatoriosLadoALado.test.ts` | Verifica que `App.tsx` continua renderizando `presenca` dentro de `<NoPainelDoRelatorio>` quando `relAberto?.aba === 'presenca'`. | **Baixo.** Mantido ao preservar o modo `relatorio` em `ControlePresencaTab.tsx`. |
| `tests/stackPadrao.test.tsx` e `tests/vitest/stackAiFirst.test.tsx` | Importam e testam `src/components/presenca/EscalaSabado.tsx` diretamente. | **Médio.** Pode-se remover o modal morto de `ControlePresencaTab.tsx`, mas **não** apagar `src/components/presenca/EscalaSabado.tsx` sem ajustar esses testes. |
