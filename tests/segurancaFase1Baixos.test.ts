import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

const walkSrc = (dir: string, out: string[] = []): string[] => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSrc(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
};

test('AG-02 (3): nenhum arquivo .env* nem src/ cita VITE_BYPASS_AUTH e check-standards barra', () => {
  for (const entry of fs.readdirSync(ROOT)) {
    if (!entry.startsWith('.env')) continue;
    const full = path.join(ROOT, entry);
    if (!fs.statSync(full).isFile()) continue;
    assert.doesNotMatch(fs.readFileSync(full, 'utf8'), /VITE_BYPASS_AUTH/, `${entry} não pode citar VITE_BYPASS_AUTH`);
  }
  for (const file of walkSrc(path.join(ROOT, 'src'))) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /VITE_BYPASS_AUTH/, `${file} não pode citar VITE_BYPASS_AUTH`);
  }
  const checkStandards = fs.readFileSync(path.join(ROOT, 'scripts/check-standards.mjs'), 'utf8');
  assert.match(checkStandards, /VITE_BYPASS_AUTH/);
  assert.match(checkStandards, /SEC-BYPASS/);
});

test('AG-02 (1, 2 e 5): /health responde apenas {"ok":true}, CSP restringe img-src e erro de corpo devolve JSON genérico sem stack', async () => {
  const serverSource = fs.readFileSync(path.join(ROOT, 'server/index.js'), 'utf8');
  assert.doesNotMatch(serverSource, /supabaseConfigured|sentryConfigured/);
  assert.match(serverSource, /img-src 'self' data: blob: https:\/\/\*\.supabase\.co/);
  assert.doesNotMatch(serverSource, /img-src[^"]*https:\s*["']/);

  const porta = String(42000 + Math.floor(Math.random() * 1000));
  const servidor = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: porta, PROCUREMENT_SPREADSHEET_URL: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const base = `http://127.0.0.1:${porta}`;
    const prazo = Date.now() + 25_000;
    while (Date.now() < prazo) {
      const ok = await fetch(`${base}/health`).then(r => r.ok).catch(() => false);
      if (ok) break;
      await new Promise(resolve => setTimeout(resolve, 120));
    }

    // Item 1: /health responde estritamente {"ok":true}
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });

    // Item 2: CSP restringe img-src ao domínio do Supabase
    const csp = health.headers.get('content-security-policy') || '';
    assert.match(csp, /img-src 'self' data: blob: https:\/\/\*\.supabase\.co/);

    // Item 5: erro de leitura do corpo (ex.: Content-Encoding inválido) devolve JSON genérico sem stack
    const erroCorpo = await fetch(`${base}/api/master-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'Content-Encoding': 'codificacao-invalida',
      },
      body: 'payload',
    });
    assert.ok(erroCorpo.status >= 400 && erroCorpo.status < 500, `status esperado 4xx, veio ${erroCorpo.status}`);
    assert.match(erroCorpo.headers.get('content-type') || '', /application\/json/);
    const textoErro = await erroCorpo.text();
    assert.doesNotMatch(textoErro, /at\s+\w+|UnsupportedMediaTypeError|node_modules|<html/i);
    const jsonErro = JSON.parse(textoErro);
    assert.equal(jsonErro.success, false);
    assert.equal(typeof jsonErro.message, 'string');
  } finally {
    servidor.kill();
  }
});
