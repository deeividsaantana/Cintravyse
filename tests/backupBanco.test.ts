import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, statSync } from 'node:fs';

// Backup diário do banco (Fase 0, 03/12/2026): o repositório é público, então
// a cópia só pode sair cifrada, e fica guardada 7 dias.
const workflow = readFileSync(new URL('../.github/workflows/backup-banco.yml', import.meta.url), 'utf8');
const script = readFileSync(new URL('../scripts/backup-banco.sh', import.meta.url), 'utf8');

test('backup roda uma vez por dia e também na mão', () => {
  assert.match(workflow, /schedule:\s*\n\s*- cron: '0 6 \* \* \*'/);
  assert.match(workflow, /workflow_dispatch:/);
});

test('backup guarda só o arquivo cifrado, por 7 dias', () => {
  assert.match(workflow, /path: backup\/\*\.dump\.gpg/);
  assert.match(workflow, /retention-days: 7/);
  assert.match(workflow, /if-no-files-found: error/);
});

test('backup usa pg_dump da mesma versão do Supabase (17)', () => {
  assert.match(workflow, /postgresql-client-17/);
});

test('script cifra antes de gravar e confere a cópia', () => {
  assert.match(script, /set -euo pipefail/);
  assert.match(script, /pg_dump[^|]*\|\s*gpg[^\n]*--symmetric --cipher-algo AES256/s);
  assert.doesNotMatch(script, /pg_dump[^\n|]*(--file|-f )/);
  assert.match(script, /pg_restore --list/);
  assert.match(script, /BACKUP_PASSPHRASE:\?/);
  assert.match(script, /SUPABASE_DB_URL:\?/);
});

test('script é executável', () => {
  assert.ok((statSync(new URL('../scripts/backup-banco.sh', import.meta.url)).mode & 0o111) !== 0);
});
