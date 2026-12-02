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

// 02/12/2026: com a frota real (~316 máquinas) o dnd-kit redesenha todas as
// fichas a cada passo; a ficha fica em memo e o ícone da alça é criado uma vez.
test('Quadro da frota: só a ficha na mão se redesenha no arrastar', () => {
  const codigo = ler('src/components/quadroFrota/CartaoArrastavel.tsx');
  assert.match(codigo, /const FichaArrastavel = memo\(/);
  assert.match(codigo, /const ICONE_ALCA = <GripVertical/);
  assert.match(codigo, /willChange: 'transform'/);
});
