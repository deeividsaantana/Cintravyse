# Cintravyse

ERP de gestão de obras (cliente atual: RENEA). Controla frota e manutenção, combustível, programação, estacas, pluviômetro, presença, solicitações e compras, contratação e cadastros.

## Módulos principais

- Combustível inteligente com digitação rápida por prefixo, auditoria contínua, importação e exportação em Excel.
- Dashboard de consumo, qualidade dos dados, sequência de bomba e desvios de KM/horímetro.
- Parte diária de equipamentos com lançamento, indicadores, filtros, edição e PDF no padrão do formulário físico.
- Consulta e migração controlada do legado SGE, preservando os dados dos bancos Access antigos.
- Tickets de liberação e recebimento vinculados, assinatura digital, histórico e impressão em duas vias.
- Links públicos operacionais para tickets, apontamentos e presença, com rascunhos isolados por aparelho.
- Dados no Supabase (PostgreSQL + Auth), com RLS por organização, trava de versão e recusa de envio que apagaria registros.
- Backup diário cifrado do banco (`docs/BACKUP_DO_BANCO.md`).

## Executar localmente

Requisitos: Node.js 22.

```bash
npm install
npm run dev
```

Para validar a versão de produção:

```bash
npm run build
```

## Publicação

O deploy de produção roda no Render (`server/index.js` serve o build do frontend e a API de `api/` em `/api/...`, adaptada para Express).

Variáveis de ambiente em `render.yaml`. Banco: `docs/ARQUITETURA_MIGRACAO_SUPABASE.md` (histórico da migração) e `docs/BACKUP_DO_BANCO.md`.

## Estrutura do repositório

- `src/`: aplicação React (telas em `src/components`, regras em `src/utils` e `src/modules`).
- `preview/`: harness de telas sem login, usado pelos testes E2E.
- `server/`: servidor Express do Render.
- `api/`: handlers HTTP da API (links públicos, presença, cadastros), servidos em `/api/`.
- `supabase/migrations/`: migrations versionadas do PostgreSQL.
- `tests/`: contratos operacionais (`npm test`) e E2E (`npm run e2e`).
- `scripts/`: utilitários de manutenção e testes.

## Documentação

- `docs/ARQUITETURA_SISTEMA_INTEGRADO_V3_5.md`: arquitetura atual.
- `docs/ARQUITETURA_MIGRACAO_SUPABASE.md`: migração gradual para Supabase.
- `docs/SAAS_DESIGN_SYSTEM.md` e `docs/superpowers/`: padrão visual das telas.
- `docs/LEGADO_SGE_CONVERSAO.md` e `docs/ANALISE_BANCOS_ACCESS_SGE.md`: legado SGE.
- `docs/historico/`: notas de alteração de versões antigas, relatórios de fases antigas (`raiz-antiga/`) e documentos da época do Firebase.
