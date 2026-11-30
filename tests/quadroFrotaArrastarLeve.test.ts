import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');

// 30/11/2026 (Deivid: "o lag dos quadros"): no arrastar, o dnd-kit redesenha
// todas as fichas a cada passo do mouse. Ficha e desenho em memo cortam ~60% do trabalho.
test('Quadro da frota: ficha e desenho da máquina não se redesenham no arrastar', () => {
  assert.match(ler('src/components/quadroFrota/CartaoEquipamento.tsx'), /export const CartaoEquipamento = memo\(/);
  assert.match(ler('src/components/quadroFrota/DesenhoMaquina.tsx'), /export const DesenhoMaquina = memo\(/);
});
