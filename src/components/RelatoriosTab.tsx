import { useEffect, useMemo, useRef, useState, type KeyboardEvent as TeclaReact } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  CalendarRange,
  ClipboardList,
  CloudRain,
  FileSignature,
  FileText,
  Fuel,
  Gauge,
  Hammer,
  Search,
  ShoppingCart,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { PageHeader, type ModoDoPainel } from '../shared/ui';
import { TelaCheia } from '../shared/ui/TelaCheia';
import { CAMPO } from './cadastros/estilos';

export interface RelatorioDoCatalogo {
  id: string;
  nome: string;
  descricao: string;
  area: string;
  icone: LucideIcon;
  aba: string;
  parte: string;
  formatos: string[];
  /** Sem arquivo para gerar: aparece só na guia Dashboards (Por área). */
  soPainel?: boolean;
}

export const CATALOGO_DE_RELATORIOS: RelatorioDoCatalogo[] = [
  { id: 'chuva-mensal', nome: 'Mapa de chuvas do mês', descricao: 'Chuva de cada dia, dias impraticáveis e horas paradas. Serve para pedir prorrogação de prazo.', area: 'Operação', icone: CloudRain, aba: 'pluviometro', parte: 'resumo', formatos: ['PDF'] },
  { id: 'avanco-fisico', nome: 'Avanço físico', descricao: 'Quanto de cada atividade foi feito contra o previsto, por frente.', area: 'Operação', icone: CalendarRange, aba: 'programacao', parte: 'avanco', formatos: ['PDF', 'Excel'] },
  { id: 'apontamentos', nome: 'Apontamentos de produção', descricao: 'O que foi produzido em cada dia, por atividade e responsável.', area: 'Operação', icone: ClipboardList, aba: 'programacao', parte: 'producao', formatos: ['Excel'] },
  { id: 'estacas', nome: 'Relatório de estacas', descricao: 'Estacas cravadas, faltantes e metros por cortina.', area: 'Operação', icone: Hammer, aba: 'estacas', parte: 'relatorios', formatos: ['PDF', 'Excel'] },
  { id: 'compras-periodo', nome: 'Pedidos de compra do período', descricao: 'Pedidos abertos, entregues e atrasados, com prazo e valor.', area: 'Suprimentos', icone: ShoppingCart, aba: 'solicitacoes', parte: 'relatorio', formatos: ['PDF', 'Excel'] },
  { id: 'frota-dia', nome: 'Relatórios da frota', descricao: 'Relatório do dia, quem faltou lançar e resumo da semana das máquinas.', area: 'Frota', icone: Truck, aba: 'controle-equipamentos', parte: 'fechamento', formatos: ['PDF', 'Excel'] },
  { id: 'manutencao-dia', nome: 'Manutenção do dia', descricao: 'Máquinas paradas, horas paradas e ordens de serviço do dia.', area: 'Frota', icone: Wrench, aba: 'manutencao', parte: 'manutencao-dia', formatos: ['Excel'] },
  { id: 'diesel', nome: 'Fornecimento de diesel', descricao: 'Litros por comboio e por dia, com o total do período.', area: 'Frota', icone: Fuel, aba: 'lancamentos', parte: 'resumo', formatos: ['PDF', 'Excel'] },
  { id: 'consumo-maquina', nome: 'Consumo por máquina', descricao: 'Litros e média de consumo de cada máquina no período.', area: 'Frota', icone: Gauge, aba: 'lancamentos', parte: 'consumo', formatos: ['Excel'] },
  { id: 'presenca', nome: 'Relatório de presença', descricao: 'Presentes, faltas e atestados por equipe e por pessoa.', area: 'Pessoas', icone: Users, aba: 'presenca', parte: 'relatorios', formatos: ['PDF', 'Excel'] },
  { id: 'contratacao', nome: 'Resumo de contratações', descricao: 'Pedidos de contratação, promoção e desligamento por etapa de assinatura.', area: 'Pessoas', icone: FileSignature, aba: 'contratacao', parte: 'painel', formatos: [], soPainel: true },
];

const CHAVE_ULTIMO: Record<ModoDoPainel, string> = { gerar: 'renea_relatorio_aberto', ver: 'renea_painel_aberto' };

const lerUltimo = (modo: ModoDoPainel) => {
  try { return window.localStorage.getItem(CHAVE_ULTIMO[modo]); } catch { return null; }
};
const guardarUltimo = (modo: ModoDoPainel, id: string) => {
  try { window.localStorage.setItem(CHAVE_ULTIMO[modo], id); } catch { /* sem armazenamento: só não lembra */ }
};

/** Acha, no painel, o botão que gera o formato pedido (PDF ou Excel). */
export function botaoDoFormato(painel: HTMLElement, formato: 'pdf' | 'excel') {
  const padrao = formato === 'pdf' ? /pdf/i : /excel|planilha|xlsx/i;
  return Array.from(painel.querySelectorAll<HTMLButtonElement>('button'))
    .find(botao => !botao.disabled && padrao.test(`${botao.textContent ?? ''} ${botao.getAttribute('aria-label') ?? ''} ${botao.dataset.testid ?? ''}`));
}

export interface ListaComPainelProps {
  podeVer: (tab: string) => boolean;
  /** Relatório aberto no painel à direita. */
  aberto: RelatorioDoCatalogo | null;
  onAbrir: (relatorio: RelatorioDoCatalogo) => void;
  /** Recebe o painel onde a tela do módulo desenha o relatório. */
  onPainel: (painel: HTMLElement | null) => void;
}

/**
 * Guia Relatórios (30/11/2026, pedido do Deivid: "o relatório é só apertar e
 * gera relatório"): escolhe o relatório na lista, ajusta o período e aperta
 * PDF ou Excel. Números, gráficos e tabelas ficam na guia Dashboards.
 */
export default function RelatoriosTab(props: ListaComPainelProps) {
  return (
    <TelaCheia id="relatorios-tab" rotulo="Relatórios" cabecalho={<PageHeader title="Relatórios" />}>
      <ListaComPainel {...props} modo="gerar" />
    </TelaCheia>
  );
}

/**
 * Lista à esquerda e o escolhido à direita (28/11/2026). Serve à guia
 * Relatórios (modo 'gerar') e à guia Dashboards > Por área (modo 'ver').
 * Atalhos: "/" busca, setas andam na lista, Enter abre; no modo 'gerar',
 * Ctrl+P gera o PDF e Ctrl+E gera o Excel do relatório aberto.
 */
export function ListaComPainel({ podeVer, aberto, onAbrir, onPainel, modo }: ListaComPainelProps & { modo: ModoDoPainel }) {
  const [busca, setBusca] = useState('');
  const buscaRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const telaRef = useRef<HTMLDivElement>(null);
  const gerar = modo === 'gerar';

  const disponiveis = useMemo(
    () => CATALOGO_DE_RELATORIOS.filter(r => podeVer(r.aba) && (gerar ? !r.soPainel : true)),
    [podeVer, gerar],
  );

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    if (!termo) return disponiveis;
    return disponiveis.filter(r => `${r.nome} ${r.descricao} ${r.area}`.toLocaleLowerCase('pt-BR').includes(termo));
  }, [busca, disponiveis]);

  const grupos = useMemo(() => {
    const porArea = new Map<string, RelatorioDoCatalogo[]>();
    for (const r of visiveis) porArea.set(r.area, [...(porArea.get(r.area) ?? []), r]);
    return [...porArea.entries()];
  }, [visiveis]);

  // Abre o último relatório usado (ou o primeiro da lista) ao entrar na guia.
  useEffect(() => {
    if ((aberto && disponiveis.some(r => r.id === aberto.id)) || !disponiveis.length) return;
    const ultimo = lerUltimo(modo);
    onAbrir(disponiveis.find(r => r.id === ultimo) ?? disponiveis[0]);
  }, [aberto, disponiveis, onAbrir, modo]);

  useEffect(() => { if (aberto) guardarUltimo(modo, aberto.id); }, [aberto, modo]);

  useEffect(() => {
    onPainel(painelRef.current);
    return () => onPainel(null);
  }, [onPainel]);

  // Atalhos que valem em toda a guia.
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      const alvo = evento.target as HTMLElement | null;
      const digitando = !!alvo && (['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName) || alvo.isContentEditable);
      if (gerar && (evento.ctrlKey || evento.metaKey) && !evento.altKey) {
        const tecla = evento.key.toLowerCase();
        const formato = tecla === 'p' ? 'pdf' : tecla === 'e' ? 'excel' : null;
        if (!formato || !painelRef.current) return;
        const botao = botaoDoFormato(painelRef.current, formato);
        if (!botao) return;
        evento.preventDefault();
        botao.click();
        return;
      }
      if (evento.key === '/' && !digitando) {
        evento.preventDefault();
        buscaRef.current?.focus();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [gerar]);

  const andarNaLista = (evento: TeclaReact<HTMLElement>) => {
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
    const itens = Array.from(listaRef.current?.querySelectorAll<HTMLButtonElement>('[data-relatorio-item]') ?? []);
    if (!itens.length) return;
    evento.preventDefault();
    const atual = itens.indexOf(document.activeElement as HTMLButtonElement);
    const proximo = atual === -1
      ? (evento.key === 'ArrowDown' ? 0 : itens.length - 1)
      : Math.min(itens.length - 1, Math.max(0, atual + (evento.key === 'ArrowDown' ? 1 : -1)));
    itens[proximo].focus();
  };

  const abrirPelaBusca = (evento: TeclaReact<HTMLInputElement>) => {
    if (evento.key === 'Enter' && visiveis[0]) {
      evento.preventDefault();
      onAbrir(visiveis[0]);
    } else andarNaLista(evento);
  };

  // Entrada curta do relatório escolhido; some com movimento reduzido.
  useGSAP(() => {
    if (!telaRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(telaRef.current.querySelectorAll('[data-relatorio-entrada]'), { opacity: 0.6, y: 4 }, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out', clearProps: 'transform,opacity' });
  }, { scope: telaRef, dependencies: [aberto?.id] });

  const Icone = aberto?.icone ?? FileText;
  const nomeDoItem = gerar ? 'relatório' : 'painel';

  return (
      <div ref={telaRef} className="grid h-full min-h-0 gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* Celular e tablet: a lista vira um seletor no topo. */}
        <label className="lg:hidden">
          <span className="sr-only">Escolher {nomeDoItem}</span>
          <select
            value={aberto?.id ?? ''}
            onChange={evento => {
              const escolhido = disponiveis.find(r => r.id === evento.target.value);
              if (escolhido) onAbrir(escolhido);
            }}
            className={CAMPO}
            data-testid="relatorio-seletor"
          >
            {disponiveis.map(r => <option key={r.id} value={r.id}>{r.area} · {r.nome}</option>)}
          </select>
        </label>

        <aside className="hidden min-h-0 flex-col gap-3 lg:flex" aria-label={gerar ? 'Lista de relatórios' : 'Lista de painéis'}>
          <label className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 size-4 text-slate-500" aria-hidden="true" />
            <input
              ref={buscaRef}
              type="search"
              value={busca}
              onChange={evento => setBusca(evento.target.value)}
              onKeyDown={abrirPelaBusca}
              placeholder={`Buscar ${nomeDoItem}`}
              aria-label={`Buscar ${nomeDoItem}`}
              className={`${CAMPO} pl-9 pr-10`}
              data-testid="relatorio-busca"
            />
            <kbd className="pointer-events-none absolute right-2 rounded border border-slate-200 px-1.5 text-xs text-slate-500" aria-hidden="true">/</kbd>
          </label>

          <nav className="min-h-0 flex-1 overflow-y-auto" aria-label={gerar ? 'Relatórios disponíveis' : 'Painéis disponíveis'}>
            {grupos.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-slate-500">Nenhum {nomeDoItem} com esse nome.</p>
            ) : (
              <ul ref={listaRef} className="space-y-4" onKeyDown={andarNaLista}>
                {grupos.map(([area, itens]) => (
                  <li key={area}>
                    <span className="block px-2 pb-1 text-xs font-semibold text-slate-500">{area}</span>
                    <ul className="space-y-0.5">
                      {itens.map(r => {
                        const ativo = aberto?.id === r.id;
                        const IconeItem = r.icone;
                        return (
                          <li key={r.id}>
                            <button
                              type="button"
                              data-relatorio-item
                              data-testid={`${gerar ? 'relatorio' : 'painel'}-${r.id}`}
                              aria-current={ativo ? 'page' : undefined}
                              onClick={() => onAbrir(r)}
                              className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176b4d] ${
                                ativo ? 'bg-emerald-50 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <IconeItem className={`size-4 shrink-0 ${ativo ? 'text-[#176b4d]' : 'text-slate-500'}`} aria-hidden="true" />
                              <span className="min-w-0 truncate">{r.nome}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </nav>

          <p className="border-t border-slate-200 pt-2 text-xs leading-relaxed text-slate-500">
            <kbd className="font-sans font-semibold">↑ ↓</kbd> escolhe{gerar && <> · <kbd className="font-sans font-semibold">Ctrl P</kbd> PDF · <kbd className="font-sans font-semibold">Ctrl E</kbd> Excel</>}
          </p>
        </aside>

        <section className={gerar ? 'flex min-w-0 flex-col gap-4 self-start rounded-2xl border border-slate-200 bg-white p-4 sm:p-5' : 'flex min-h-0 min-w-0 flex-col gap-3'} aria-label={aberto ? `${gerar ? 'Relatório' : 'Painel'}: ${aberto.nome}` : nomeDoItem} data-testid={gerar ? 'relatorio-aberto' : 'painel-aberto'} data-modo={modo}>
          {aberto && (
            <header data-relatorio-entrada className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#176b4d]">
                  <Icone className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900">{aberto.nome}</h2>
                  <p className="text-sm text-slate-500">{aberto.descricao}</p>
                  {gerar && <p className="mt-1 text-sm font-semibold text-[#176b4d]">Ajuste o período, se precisar, e aperte {aberto.formatos.join(' ou ')} para gerar o arquivo.</p>}
                </div>
              </div>
            </header>
          )}
          <div ref={painelRef} className={gerar ? 'relative flex min-w-0 flex-col' : 'relative flex min-h-0 min-w-0 flex-1 flex-col'} data-testid={gerar ? 'relatorio-painel' : 'painel-area'} />
          {!disponiveis.length && (
            <p className="py-10 text-center text-sm text-slate-500">Você ainda não tem acesso a nenhum {nomeDoItem}.</p>
          )}
        </section>
      </div>
  );
}
