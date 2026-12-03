#!/usr/bin/env bash
# Cópia de segurança do banco (Fase 0 da auditoria de 03/12/2026).
#
# Faz o pg_dump do Supabase, compacta e cifra com senha (AES256). Só o arquivo
# cifrado .gpg é gravado: o repositório é público, então nada sai daqui em texto
# aberto. Antes de terminar, abre a cópia de novo e lista o conteúdo, para não
# guardar um arquivo quebrado achando que está tudo certo.
#
# Uso: SUPABASE_DB_URL=... BACKUP_PASSPHRASE=... scripts/backup-banco.sh [pasta]
set -euo pipefail

: "${SUPABASE_DB_URL:?Falta SUPABASE_DB_URL (endereço de conexão do Supabase, Session pooler).}"
: "${BACKUP_PASSPHRASE:?Falta BACKUP_PASSPHRASE (senha que cifra a cópia).}"

PASTA="${1:-backup}"
mkdir -p "$PASTA"
umask 077
ARQUIVO="$PASTA/banco-$(date -u +%Y-%m-%d).dump.gpg"

pg_dump "$SUPABASE_DB_URL" --format=custom --compress=9 --no-owner --no-privileges \
  --schema=public --schema=auth --schema=storage \
  | gpg --batch --yes --quiet --symmetric --cipher-algo AES256 --pinentry-mode loopback \
      --passphrase-fd 3 --output "$ARQUIVO" 3<<<"$BACKUP_PASSPHRASE"

# Conferência: decifra e pede a lista de tabelas. Falha aqui derruba o backup.
TABELAS=$(gpg --batch --quiet --decrypt --pinentry-mode loopback --passphrase-fd 3 "$ARQUIVO" 3<<<"$BACKUP_PASSPHRASE" \
  | pg_restore --list | grep -c ' TABLE DATA ' || true)
if [ "${TABELAS:-0}" -lt 1 ]; then
  echo "A cópia não tem nenhuma tabela com dados. Backup recusado." >&2
  exit 1
fi

echo "Cópia pronta: $ARQUIVO ($(du -h "$ARQUIVO" | cut -f1), $TABELAS tabelas com dados)."
