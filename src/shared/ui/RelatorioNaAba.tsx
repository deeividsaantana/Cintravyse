import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { EmbutirNaTelaCheia } from './TelaCheia';

/**
 * Relatório aberto pela guia Relatórios (pedido do Deivid em 25/11/2026:
 * "só essa aba é responsável por gerar o relatório"). A tela do módulo
 * recebe isto e mostra só a parte do relatório, com os filtros e os botões
 * de PDF e Excel dela.
 *
 * 28/11/2026: o relatório passou a aparecer ao lado da lista, na própria guia
 * Relatórios ("quero clicar no relatório e ele gerar ali mesmo"). A lista
 * fica sempre à vista, então não há mais caminho de volta a desenhar.
 */
export interface ModoRelatorio {
  nome: string;
  onVoltar: () => void;
}

/**
 * Ocupava o lugar das subtelas com "‹ Relatórios / Nome". Com a lista ao lado
 * e o nome no topo do painel, não desenha nada; fica para as telas seguirem
 * trocando as subtelas por ele no modo relatório.
 */
export function VoltarAosRelatorios(_props: { relatorio: ModoRelatorio }) {
  return null;
}

/**
 * Desenha a tela do módulo dentro do painel da guia Relatórios quando o
 * relatório dela está aberto; fora disso, desenha no lugar de sempre.
 */
export function NoPainelDoRelatorio({ ativo, alvo, children }: { ativo: boolean; alvo: HTMLElement | null; children: ReactNode }) {
  if (!ativo) return <>{children}</>;
  if (!alvo) return null;
  return createPortal(<EmbutirNaTelaCheia>{children}</EmbutirNaTelaCheia>, alvo);
}
