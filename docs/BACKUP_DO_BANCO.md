# Backup do banco

Decisão de 03/12/2026 (Fase 0 da auditoria): uma cópia do banco por dia, guardada por 7 dias, fora do Supabase.

## Como funciona

- O GitHub Actions roda `.github/workflows/backup-banco.yml` todo dia às 03:00 (Brasília). Também dá para rodar na hora em **Actions → Backup do banco → Run workflow**.
- O script `scripts/backup-banco.sh` faz o `pg_dump` dos esquemas `public`, `auth` e `storage` (só a lista de arquivos, não os arquivos em si), compacta e **cifra com senha** (AES256).
- O repositório é público. Por isso só o arquivo cifrado `.gpg` é guardado. Sem a senha, ninguém abre.
- Antes de guardar, o script abre a cópia de novo e confere que há tabelas com dados. Se algo falhar, a execução fica vermelha e o GitHub avisa por e-mail.
- Cada cópia fica 7 dias na execução do Actions e depois some sozinha.

## O que precisa estar configurado (uma vez só)

Em **GitHub → Cintravyse → Settings → Secrets and variables → Actions → New repository secret**:

| Nome | O que colocar |
|---|---|
| `SUPABASE_DB_URL` | No Supabase: **Connect → Session pooler**, copiar o endereço `postgresql://postgres.<projeto>:<SENHA>@...pooler.supabase.com:5432/postgres` com a senha do banco no lugar de `[YOUR-PASSWORD]`. Use o Session pooler, porque o endereço direto não funciona no GitHub. |
| `BACKUP_PASSPHRASE` | Uma senha longa criada por você. **Guarde num lugar seguro**: sem ela, as cópias não abrem. |

## Como restaurar

1. Baixar o arquivo da execução em **Actions → Backup do banco → (dia) → Artifacts**.
2. Descompactar o `.zip` baixado; dentro está `banco-AAAA-MM-DD.dump.gpg`.
3. Abrir e restaurar num banco de teste (nunca direto em produção sem combinar antes):

```bash
gpg --decrypt banco-AAAA-MM-DD.dump.gpg > banco.dump      # pede a BACKUP_PASSPHRASE
pg_restore --list banco.dump | head                       # confere o conteúdo
pg_restore --no-owner --no-privileges -d "<endereço do banco de teste>" banco.dump
```

O aviso `schema "public" already exists` é normal e pode ser ignorado.

## Teste feito

Em 03/12/2026 o caminho completo foi testado num PostgreSQL local: cópia, cifra, senha errada recusada, restauração num banco novo com o mesmo número de linhas e a mesma soma dos valores do original. A primeira execução contra o Supabase real só roda depois que os dois segredos forem cadastrados.
