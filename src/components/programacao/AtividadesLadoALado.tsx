import type { ReactNode } from 'react';
import { ListChecks, Plus } from 'lucide-react';
import { BOTAO_PRIMARIO } from '../cadastros/estilos';

interface Props {
  tabela: ReactNode;
  aberta: boolean;
  podeEditar: boolean;
  onNova: () => void;
  /** Ficha da atividade (AtividadeForm em modo painel). */
  children: ReactNode;
}

/**
 * Atividades no computador largo (30/11/2026, padrão Pedra & Floresta): a
 * lista fica à esquerda e a atividade escolhida à direita, com o lançamento
 * da produção e a edição do prazo, sem cobrir a tela.
 */
export function AtividadesLadoALado({ tabela, aberta, podeEditar, onNova, children }: Props) {
  return (
    <div className="grid h-full min-h-0 gap-4 xl:grid-cols-[minmax(0,1fr)_30rem]" data-testid="programacao-lado-a-lado">
      <div className="flex min-h-0 min-w-0 flex-col">{tabela}</div>
      <div className="flex min-h-0 flex-col" data-testid="programacao-painel">
        {aberta ? children : (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <ListChecks className="size-6 text-[#5b6870]" aria-hidden="true" />
            <p className="max-w-xs text-sm text-[#5b6870]">Escolha uma atividade na lista para lançar a produção do dia ou ajustar o prazo.</p>
            {podeEditar && (
              <button type="button" onClick={onNova} className={BOTAO_PRIMARIO}>
                <Plus className="size-4" aria-hidden="true" /> Nova atividade
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
