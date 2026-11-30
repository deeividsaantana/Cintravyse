import { useEffect, useRef, type KeyboardEvent as TeclaReact, type ReactNode } from "react";
import { Filter, Search } from "lucide-react";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, CAMPO_SELECT, CARTAO, FOCO } from "../cadastros/estilos";
import { rastreioDe, type SituacaoSolicitacao, type Solicitacao } from "../../utils/solicitacoes";
import { SeloSituacao } from "./SeloSituacao";

type Linha = { sol: Solicitacao; situacao: SituacaoSolicitacao };

interface Props {
  pedidos: Linha[];
  hoje: string;
  abertaId: string | null;
  onSelecionar: (id: string) => void;
  busca: string;
  onBusca: (texto: string) => void;
  filtro: string;
  filtros: { id: string; rotulo: string; total: number }[];
  onFiltro: (id: string) => void;
  filtrosAbertos: boolean;
  filtrosLigados: number;
  onAlternarFiltros: () => void;
  /** Ficha do pedido escolhido, sempre aberta à direita. */
  children: ReactNode;
}

const formatarPrazo = (iso?: string) => (iso ? iso.slice(0, 10).split("-").reverse().slice(0, 2).join("/") : "");

/**
 * Computador (30/11/2026, padrão Pedra & Floresta): a fila de pedidos fica à
 * esquerda e o pedido escolhido fica aberto à direita, com a ação da etapa.
 * Não precisa abrir e fechar o pedido para passar ao próximo.
 */
export function PedidosLadoALado({
  pedidos, hoje, abertaId, onSelecionar, busca, onBusca, filtro, filtros, onFiltro,
  filtrosAbertos, filtrosLigados, onAlternarFiltros, children,
}: Props) {
  const buscaRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const teclar = (evento: KeyboardEvent) => {
      const alvo = evento.target as HTMLElement | null;
      if (alvo?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (evento.key === "/") {
        evento.preventDefault();
        buscaRef.current?.focus();
      }
    };
    window.addEventListener("keydown", teclar);
    return () => window.removeEventListener("keydown", teclar);
  }, []);

  // Sempre há um pedido aberto; lembra o último escolhido.
  useEffect(() => {
    if (abertaId && pedidos.some(({ sol }) => sol.id === abertaId)) {
      try { localStorage.setItem("renea_solicitacao_aberta", abertaId); } catch { /* sem armazenamento */ }
      return;
    }
    let lembrado: string | null = null;
    try { lembrado = localStorage.getItem("renea_solicitacao_aberta"); } catch { /* sem armazenamento */ }
    const proximo = pedidos.find(({ sol }) => sol.id === lembrado) ?? pedidos[0];
    if (proximo) onSelecionar(proximo.sol.id);
  }, [abertaId, pedidos, onSelecionar]);

  // Mantém o pedido escolhido à vista quando a lista muda de filtro.
  useEffect(() => {
    listaRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [abertaId]);

  const andarNaLista = (evento: TeclaReact<HTMLElement>) => {
    if (evento.key !== "ArrowDown" && evento.key !== "ArrowUp") return;
    if (!pedidos.length) return;
    evento.preventDefault();
    const atual = pedidos.findIndex(({ sol }) => sol.id === abertaId);
    const passo = evento.key === "ArrowDown" ? 1 : -1;
    const proximo = pedidos[Math.min(pedidos.length - 1, Math.max(0, atual + passo))];
    onSelecionar(proximo.sol.id);
    listaRef.current?.querySelector<HTMLButtonElement>(`[data-pedido="${proximo.sol.id}"]`)?.focus();
  };

  const teclarNaBusca = (evento: TeclaReact<HTMLInputElement>) => {
    if (evento.key === "Escape" && busca) {
      evento.preventDefault();
      onBusca("");
      return;
    }
    if (evento.key === "Enter" && pedidos[0]) {
      evento.preventDefault();
      onSelecionar(pedidos[0].sol.id);
      listaRef.current?.querySelector<HTMLButtonElement>("[data-pedido]")?.focus();
      return;
    }
    andarNaLista(evento);
  };

  return (
    <div className="grid h-full min-h-0 gap-4 lg:grid-cols-[21rem_minmax(0,1fr)]" data-testid="solicitacoes-lado-a-lado">
      <aside className="flex min-h-0 flex-col gap-2.5" aria-label="Fila de pedidos">
        <label className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 size-4 text-[#5b6870]" aria-hidden="true" />
          <input
            ref={buscaRef}
            type="search"
            value={busca}
            onChange={(evento) => onBusca(evento.target.value)}
            onKeyDown={teclarNaBusca}
            placeholder="Pedido, SC, item, solicitante"
            aria-label="Buscar pedido"
            className={`${CAMPO} pl-9 pr-9`}
            data-testid="solicitacoes-busca"
          />
          <kbd className="pointer-events-none absolute right-2 rounded border border-slate-200 px-1.5 text-xs text-[#5b6870]" aria-hidden="true">/</kbd>
        </label>
        <div className="flex gap-2">
          <select
            value={filtro}
            onChange={(evento) => onFiltro(evento.target.value)}
            aria-label="Filtrar por situação"
            data-testid="solicitacoes-situacao"
            className={`${CAMPO_SELECT} min-w-0 flex-1`}
          >
            {filtros.map((item) => (
              <option key={item.id} value={item.id}>{item.rotulo} ({item.total})</option>
            ))}
          </select>
          <button
            type="button"
            onClick={onAlternarFiltros}
            aria-expanded={filtrosAbertos}
            aria-controls="filtros-solicitacoes"
            className={`${filtrosAbertos ? BOTAO_PRIMARIO : BOTAO_SECUNDARIO} shrink-0 px-3`}
            data-testid="solicitacoes-filtros"
          >
            <Filter className="size-4" aria-hidden="true" />
            <span>Filtros{filtrosLigados > 0 ? ` (${filtrosLigados})` : ""}</span>
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-[#d5ddd8] bg-white p-1.5" aria-label="Pedidos">
          {pedidos.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-[#5b6870]">Nenhum pedido neste filtro.</p>
          ) : (
            <ul ref={listaRef} className="space-y-0.5" onKeyDown={andarNaLista}>
              {pedidos.map(({ sol, situacao }) => {
                const ativo = sol.id === abertaId;
                const rastreio = rastreioDe(sol, hoje);
                const primeiro = sol.itens[0]?.descricao ?? "Sem item";
                const extras = sol.itens.length - 1;
                return (
                  <li key={sol.id}>
                    <button
                      type="button"
                      data-pedido={sol.id}
                      data-testid="solicitacao-item-fila"
                      aria-current={ativo ? "true" : undefined}
                      onClick={() => onSelecionar(sol.id)}
                      className={`grid w-full gap-0.5 rounded-lg border-l-2 px-2.5 py-2 text-left transition-colors ${FOCO} ${
                        ativo ? "border-[#176b4d] bg-emerald-50" : "border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <strong className="truncate text-[13px] font-semibold text-slate-900">{sol.numero}</strong>
                        <SeloSituacao situacao={situacao} />
                      </span>
                      <span className="truncate text-[13px] text-slate-700">
                        {primeiro}{extras > 0 ? ` +${extras}` : ""}
                      </span>
                      <span className="flex items-center justify-between gap-2 text-xs text-[#5b6870]">
                        <span className="truncate">{sol.solicitante}</span>
                        <span className={`shrink-0 tabular-nums ${rastreio.tom === "atraso" ? "font-semibold text-[#c2410c]" : ""}`}>
                          {rastreio.passo + 1}/5{sol.janelaFim ? ` · até ${formatarPrazo(sol.janelaFim)}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
        <p className="text-xs text-[#5b6870]">
          <kbd className="font-sans font-semibold">/</kbd> buscar · <kbd className="font-sans font-semibold">↑ ↓</kbd> pedido · <kbd className="font-sans font-semibold">N</kbd> nova
        </p>
      </aside>

      <section className={`${CARTAO} min-h-0 overflow-y-auto p-4`} aria-label="Pedido aberto" data-testid="solicitacoes-painel-pedido">
        {children}
      </section>
    </div>
  );
}
