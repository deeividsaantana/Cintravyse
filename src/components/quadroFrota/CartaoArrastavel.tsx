/**
 * Envolve a ficha da máquina em drag do dnd-kit. A ficha continua sendo o
 * botão que abre o lançamento; o arrastar mora numa alça separada à direita
 * (A12 da auditoria de 21/10/2026: botão dentro de botão confunde o leitor de
 * tela e o teclado). A alça funciona com mouse, com o dedo (sem rolar a tela
 * junto) e com o teclado: Espaço pega, setas trocam de canteiro, Espaço solta.
 *
 * No modo de seleção o arrastar fica desligado: tocar na ficha marca ou
 * desmarca, para mover/excluir várias máquinas de uma vez pela barra de ações.
 */
import { memo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Check, GripVertical } from 'lucide-react';
import { CartaoEquipamento } from './CartaoEquipamento';
import type { CartaoFrota } from '../../modules/frota/quadroFrota';
import { FOCO } from '../cadastros/estilos';

interface Props {
  cartao: CartaoFrota;
  podeArrastar: boolean;
  onAbrir: () => void;
  modoSelecao?: boolean;
  selecionado?: boolean;
  onAlternarSelecao?: () => void;
}

/**
 * A ficha que está sendo arrastada é a própria que segue o dedo: em vez de
 * apagada, ela "levanta" (maior, inclinada, com sombra e contorno verde) para
 * ficar claro o que está na mão. Quem pede menos movimento não vê a inclinação.
 */
export const ARRASTANDO = 'scale-[1.04] rotate-[1.5deg] motion-reduce:rotate-0 cursor-grabbing shadow-[0_24px_40px_-18px_rgba(15,40,31,0.5)] ring-2 ring-emerald-400';

/**
 * Ícone da alça criado uma vez só. No arrastar o dnd-kit redesenha todas as
 * fichas a cada passo do mouse; com a frota real (~316 máquinas) o ícone
 * redesenhado em cada uma era o maior custo do arrastar (01/12/2026).
 */
const ICONE_ALCA = <GripVertical className="size-4" aria-hidden="true" />;

export function CartaoArrastavel({ cartao, podeArrastar, onAbrir, modoSelecao, selecionado, onAlternarSelecao }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({
    id: cartao.equipamentoId,
    disabled: !podeArrastar || modoSelecao,
  });
  if (modoSelecao) {
    return (
      <div data-testid={`quadro-arrastar-${cartao.prefixo}`} className="relative">
        <CartaoEquipamento cartao={cartao} onAbrir={onAlternarSelecao ?? onAbrir} selecionado={selecionado} />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute right-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full ring-2 transition ${selecionado ? 'bg-[#176b4d] text-white ring-[#176b4d]' : 'bg-white ring-slate-300'}`}
        >
          {selecionado && <Check className="size-3" />}
        </span>
      </div>
    );
  }
  return (
    <FichaArrastavel
      cartao={cartao} onAbrir={onAbrir} podeArrastar={podeArrastar} isDragging={isDragging}
      x={transform?.x} y={transform?.y} setNodeRef={setNodeRef} setActivatorNodeRef={setActivatorNodeRef} attributes={attributes} listeners={listeners}
    />
  );
}

type Arraste = ReturnType<typeof useDraggable>;

/**
 * A ficha em si, em memo: a cada passo do mouse o dnd-kit redesenha todas as
 * fichas, mas só a que está na mão muda (posição). Com a frota real (~316
 * máquinas) as outras deixam de se redesenhar (01/12/2026).
 */
const FichaArrastavel = memo(function FichaArrastavel({ cartao, onAbrir, podeArrastar, isDragging, x, y, setNodeRef, setActivatorNodeRef, attributes, listeners }: {
  cartao: CartaoFrota; onAbrir: () => void; podeArrastar: boolean; isDragging: boolean; x?: number; y?: number;
  setNodeRef: Arraste['setNodeRef']; setActivatorNodeRef: Arraste['setActivatorNodeRef']; attributes: Arraste['attributes']; listeners: Arraste['listeners'];
}) {
  // will-change: a ficha na mão vira camada própria e só desliza; sem ele o
  // navegador repintava e remontava as camadas do quadro inteiro a cada passo.
  const style = x !== undefined && y !== undefined ? { transform: `translate3d(${x}px, ${y}px, 0)`, zIndex: 30, willChange: 'transform' } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative rounded-lg transition-[scale,rotate,box-shadow] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] ${isDragging ? ARRASTANDO : ''}`}
      data-arrastando={isDragging || undefined}
      data-testid={`quadro-arrastar-${cartao.prefixo}`}
    >
      <CartaoEquipamento cartao={cartao} onAbrir={onAbrir} />
      {podeArrastar && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Arrastar ${cartao.prefixo} para outro canteiro`}
          title="Segure e arraste para outro canteiro"
          data-testid={`quadro-alca-${cartao.prefixo}`}
          className={`absolute inset-y-0 right-0 grid w-6 cursor-grab sm:w-7 touch-none place-items-center rounded-r-lg text-slate-500 transition hover:bg-emerald-50 hover:text-[#176b4d] active:cursor-grabbing ${FOCO}`}
        >
          {ICONE_ALCA}
        </button>
      )}
    </div>
  );
});
