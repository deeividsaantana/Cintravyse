# RENEA ERP: guia para agentes de código

## Antes de alterar

1. Leia `README.md` e o documento de arquitetura relacionado à tarefa.
2. Confirme `git status`, branch e remote. Há outros checkouts RENEA na máquina.
3. Preserve dados reais, rotas, cálculos, permissões e links públicos.
4. Rode `npm run verify` antes de entregar.

## Stack e limites

- Frontend: React 19, TypeScript, Vite 6 e Tailwind CSS 4.
- Dados: Supabase (PostgreSQL + Auth) é o banco oficial desde a migração. O
  Firebase não é mais usado; não proponha voltar a ele nem migrar de novo.
- O navegador guarda uma cópia de trabalho (localStorage) e envia ao Supabase
  pelo gateway `src/cloud/cloudSyncGateway.ts`. A maior parte dos módulos mora
  no bloco único `erp_snapshots`; lançamentos de volume (abastecimentos,
  controle diário, presenças) já têm linha própria em `erp_registros`.
- Hospedagem: Render, plano grátis (decisão do dono em 03/12/2026). Backup
  diário cifrado em `.github/workflows/backup-banco.yml`
  (`docs/BACKUP_DO_BANCO.md`).
- Guia da visão do ERP e plano em fases: auditoria de 03/12/2026 na pasta do
  projeto (`frontend-erp/auditoria-03-12/`).
- Não migre framework nem reescreva o app inteiro.
- Não importe SDKs de banco diretamente em componentes de tela.
- Nunca exponha conta de serviço, `service_role`, token privado ou credencial em
  código cliente, arquivo versionado ou variável `VITE_*`.

## Invariantes operacionais

- Um registro fornecido nunca deve sumir silenciosamente.
- Ausência de dado não pode virar zero, status ou horário inventado.
- Exclusão operacional é inativação quando o domínio exige histórico.
- Escritas concorrentes devem preservar novidades dos dois lados e respeitar a
  base de sincronização que diferencia exclusão de criação.
- Links públicos precisam manter token, idempotência, limite de requisições e
  caminho leve sem carregar o ERP administrativo.

## Mudanças no banco

- Toda tabela nova precisa de `organization_id`, RLS, autoria, migration
  versionada em `supabase/migrations`, tipo TypeScript e teste.
- Tirar uma coleção do bloco único é incremental: um módulo por vez, mantendo
  a leitura antiga funcionando até a nova estar conferida.
- Nenhuma migration roda em produção sem o ok do dono.

## Organização do código

- `src/components`: telas e fluxos de interface.
- `src/utils`: regras de domínio puras e testáveis.
- `src/cloud`: contratos e gateway independente de provedor.
- `src/supabase`: implementação exclusiva do Supabase.
- `src/modules`: regras de cada módulo (frota, estacas, compras); módulos
  novos ou refeitos entram aqui.
- `supabase/migrations`: evolução versionada do banco PostgreSQL.
- `tests`: contratos operacionais e redes de proteção.

