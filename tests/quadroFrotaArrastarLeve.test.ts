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

// 02/12/2026: os 316 desenhos SVG soltos na página faziam o navegador repintar
// tudo a cada passo do arraste (~20 ms). Cada tipo vira uma imagem pronta,
// com as mesmas formas e cores; a ficha mostra <img>, não <svg>.
test('Quadro da frota: desenho da máquina é imagem pronta, com as cores escritas', async () => {
  const { svgDaMaquina, DesenhoMaquina } = await import('../src/components/quadroFrota/DesenhoMaquina');
  const tipos = ['escavadeira', 'rolo', 'trator', 'retro', 'caminhao', 'cavalo', 'pipa', 'motoniveladora', 'carregadeira', 'agricola', 'implemento', 'veiculo', 'guindaste', 'gerador', 'outro'] as const;
  for (const tipo of tipos) {
    const svg = svgDaMaquina(tipo);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 96 56">/, tipo);
    assert.doesNotMatch(svg, /class(Name)?=|undefined|NaN|\[object/, `${tipo}: imagem não lê classe do Tailwind`);
    assert.match(svg, /fill="url\(#c\)"|fill="url\(#t\)"|fill="url\(#s\)"/, `${tipo}: pintura com degradê`);
  }
  // Classe do Tailwind vale mais que o atributo, como no CSS; opacidade vira fill-opacity.
  assert.match(svgDaMaquina('escavadeira'), /fill="oklch\(27\.9% 0\.041 260\.031\)" fill-opacity="0\.25"/);
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createElement } = await import('react');
  const html = renderToStaticMarkup(createElement(DesenhoMaquina, { tipo: 'rolo', className: 'h-6 w-7' }));
  assert.match(html, /^<img src="data:image\/svg\+xml,/);
  assert.doesNotMatch(html, /<svg/);
});
