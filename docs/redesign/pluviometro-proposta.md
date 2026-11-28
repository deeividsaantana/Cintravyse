# Proposta de redesign — Aba Pluviômetro

Documento de diagnóstico e proposta para `src/components/PluviometroTab.tsx` e `src/components/MapaChuva.tsx`, seguindo o modelo lado a lado adotado em `src/components/RelatoriosTab.tsx`.

**Regras visuais obrigatórias:**
- Paleta exclusiva: `#176b4d`, `#f26a2e`, `#718087`, `#f7f8f6`, `#5b6870`, `#c2410c` (além de branco e neutros estruturais).
- Nenhum texto menor que `12px` (`text-xs` no mínimo).
- GSAP mantido apenas onde já existe, sempre respeitando `prefers-reduced-motion: reduce`.

---

## 1. Como a aba é usada hoje

### Telas e subabas atuais (`src/components/PluviometroTab.tsx`)
- **Lançamentos (`aba = 'lancamentos'`, única opção no topo):**
  - `PageHeader` com uma única aba `Lançamentos (N)`, seletor `Mês e ano` e botão `+ Novo lançamento` (`N`).
  - Faixa de 4 números (`Chuva acumulada`, `Dias com chuva`, `Horas paradas`, `Dias sem registro`).
  - Cartão `Lançamentos do mês` listando apenas os dias que **já têm** registro salvo; dias sem leitura não aparecem na lista.
- **Modal de lançamento (`Modal lancamento`):**
  - Abre em tela cheia (`aberto = true`, esconde sidebar e topbar) para preencher `Data`, `Obra`, `Clima manhã`, `Clima tarde`, `Precipitação (mm)`, `Horas paradas`, `Visitas` e `Observação`.
- **Modo Relatórios (`relatorio` prop → `aba = 'resumo'`):**
  - Renderiza `MapaChuva.tsx` quando aberto pela guia `Relatórios` (`Mapa de chuvas do mês`), com `VoltarAosRelatorios`.

### Quantos cliques leva registrar a chuva hoje
- **Registrar a leitura de hoje:**
  1. `1` clique em `Novo lançamento` (ou tecla `N`) — abre modal tela cheia.
  2. Escolher `Clima manhã` (`1` clique) + `Clima tarde` (`1` clique) + digitar `mm` e `horas paradas`.
  3. `1` clique em `Salvar` (`Ctrl+S`).
  - **Total: 4 cliques + digitação**, com troca de tela inteira.
- **Preencher 5 dias atrasados do mês (ex.: segunda-feira preenchendo sexta/sábado/domingo ou dias sem chuva `0 mm`):**
  - Como os **dias sem registro não aparecem na lista**, a pessoa precisa descobrir de cabeça quais datas estão faltando no mês, abrir `Novo lançamento`, trocar o `<input type="date">` manualmente a cada vez e salvar um por um (**5 aberturas de modal tela cheia**).

---

## 2. Atritos

### O que falta ou gera retrabalho na rotina real
- **Dias sem leitura ficam invisíveis na lista:** a faixa mostra `Dias sem registro: 18`, mas a lista só exibe os dias já lançados — obrigando o apontador a caçar no calendário quais dias ficaram em branco (quando em contrato de obra cada dia útil/corrido precisa distinguir `0 mm / Bom` de `sem leitura`).
- **Subaba única inútil (`Lançamentos` sozinha em `AbasDaTela`):** ocupa uma faixa inteira no cabeçalho com `onTrocar={() => undefined}` sem alternar nada.
- **Classes truncadas `text-` em `PluviometroTab.tsx` (linhas 155–204):** há classes `text-` incompletas deixadas por edições anteriores que precisam ser limpas para `text-[#5b6870]`.
- **Modal em tela cheia para 4 campos rápidos:** esconder todo o ERP apenas para informar `0 mm · Bom / Bom` é pesado demais.

---

## 3. Proposta (modelo `RelatoriosTab.tsx`)

1. **Lista completa dos dias do mês à esquerda + leitura do dia à direita (`lg:grid-cols-[18rem_minmax(0,1fr)]`):** à esquerda, seletor de `Mês e ano`, filtro rápido (`Todos`, `Sem registro`, `Com chuva`) e a lista de **todos os dias do mês até hoje**, destacando claramente em `#c2410c` os dias `Sem leitura` e em `#176b4d` / neutro os já registrados (`mm` + condição); à direita, o formulário aberto do dia selecionado. No celular (`lg:hidden`), a lista de dias vira um `<select>` no topo, idêntico ao `RelatoriosTab.tsx`.
2. **Ação direta na própria tela (sem modal cobrindo o ERP):** ao entrar na aba, já abrir automaticamente o **dia de hoje** (ou o último dia sem leitura do mês) no painel direito, pronto para clicar na condição e salvar com `Ctrl+S`.
3. **Atalho de 1 clique `"Dia bom (0 mm)"`:** adicionar no topo do painel direito o botão rápido `Dia sem chuva (0 mm)` que preenche `Manhã = Bom`, `Tarde = Bom`, `Precipitação = 0` e `Horas paradas = 0`, permitindo fechar dias secos em 2 cliques (`Dia sem chuva` + `Salvar` / `Ctrl+S`) e já avançar automaticamente para o próximo dia sem registro.
4. **Remover a subaba única morta quando não há outra visão:** igualar o cabeçalho ao de `RelatoriosTab.tsx` (`<PageHeader title="Pluviômetro" />` com seletor de `Mês e ano` em `actions`, mantendo `VoltarAosRelatorios` quando em modo `relatorio`), limpando uma linha inteira de altura desperdiçada.
5. **Faixa enxuta de 4 números corrigida:** manter no topo em `#f7f8f6` `Chuva acumulada (mm)`, `Dias com chuva` (`#176b4d`), `Horas paradas (h)` (`#c2410c` quando `> 0`) e `Dias sem registro` (`#c2410c` quando `> 0`), corrigindo todas as classes `text-` quebradas para `text-[#5b6870]` e respeitando `>= 12px`.
6. **Seletor de obra só quando houver mais de 1 obra ativa:** se a empresa opera uma única obra ativa no contexto, pré-selecionar sem exigir escolha repetitiva; com múltiplas obras, manter o seletor compacto no cabeçalho do detalhe.
7. **Observações, visitas e fotos recolhidas sem poluir o lançamento rápido:** manter `Clima manhã/tarde`, `Chuva (mm)` e `Horas paradas` na primeira dobra visível do painel direito, e deixar `Visitas / Observação do diário` logo abaixo sem empurrar o botão `Salvar` (`Ctrl+S`).
8. **Modo `relatorio` (`MapaChuva`) e GSAP preservados:** manter intacta a renderização de `MapaChuva` com `VoltarAosRelatorios` quando aberto pela guia `Relatórios` (`chuva-mensal`), e usar apenas o `useGSAP` existente respeitando `prefers-reduced-motion: reduce`.

---

## 4. Atalhos de teclado propostos

| Atalho | Onde funciona | O que faz |
| --- | --- | --- |
| `↑` / `↓` | Lista lateral de dias do mês | Navega entre os dias do mês selecionado, carregando a leitura à direita. |
| `N` | Toda a aba (`podeEditar`, fora de inputs) | Seleciona o dia de hoje (ou o próximo dia sem registro no mês) e foca `Precipitação (mm)`. |
| `/` | Toda a aba (fora de campos de texto) | Foca o filtro/busca de dias ou observações do mês. |
| `Enter` | Lista de dias ou campo numérico | Foca o formulário do dia selecionado; em `Horas paradas`, salva a leitura. |
| `Ctrl+S` (`Cmd+S`) | Subaba principal (`podeEditar`) | Salva a leitura do dia aberto e, se havia dias pendentes, avança o foco para o próximo dia sem registro. |
| `Esc` | Campos editados com rascunho | Descarta alterações não salvas (`rascunho`) do dia aberto, restaurando o valor salvo. |

---

## 5. Riscos — testes em `tests/` que travam o comportamento atual

| Arquivo de teste | O que verifica hoje | Risco / o que precisa de cuidado |
| --- | --- | --- |
| `tests/padraoLancamento.test.ts` | Verifica em `['PluviometroTab.tsx']`: `Modal lancamento` ou `data-lancamento`, `useAtalhoNovo(`, `Ctrl+S` (`=== 's'` ou `onSubmit=`) e `<VoltarAosRelatorios` sem `rotulo: 'Relatórios'`. | **Alto.** Ao trocar o `Modal lancamento` pelo painel inline lado a lado, atualizar `padraoLancamento.test.ts` para aceitar o painel inline do Pluviômetro mantendo `useAtalhoNovo`, `Ctrl+S` e `VoltarAosRelatorios`. |
| `tests/moldeDemaisTelas.test.ts` | Verifica `id="pluviometro-tab"` e se `PluviometroTab.tsx` usa ou não `AbasDaTela` conforme configurado no mapa do teste. | **Médio.** Conferir a flag `abas` de `PluviometroTab.tsx` em `tests/moldeDemaisTelas.test.ts` caso a subaba única morta seja removida. |
| `tests/mapaChuva.test.ts` e `tests/e2e/telas.spec.ts` (`mapa de chuvas soma o pluviômetro...`) | Validam `montarMesDeChuva`, `mesesComDiario`, `#mapa-de-chuvas`, células `sem diário lançado` e botão `PDF` em `/?screen=diario-obra`. | **Baixo/Médio.** Não alterar `MapaChuva.tsx` nem `src/utils/mapaChuva.ts`; preservar o modo `relatorio` e a rota de preview `diario-obra`. |
| `tests/padraoAbas.test.ts` e `tests/padraoErp.test.ts` | Exigem paleta restrita, `PageHeader`, GSAP com `prefers-reduced-motion`, texto `>= 12px` e uso de `CAMPO`/`CARTAO`. | **Baixo.** A limpeza das classes `text-` truncadas e o uso de `CAMPO`/`CARTAO` deixam o arquivo 100% aderente. |
