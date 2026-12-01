import '@fontsource-variable/geist';
import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  Fuel,
  Gauge,
  HardHat,
  Menu,
  Plus,
  Search,
  Truck,
  TriangleAlert,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '../src/components/ui/badge';
import { Button } from '../src/components/ui/button';
import { Input } from '../src/components/ui/input';

// Protótipo, direção A (claro e arejado), no stack do projeto.
// Dados de exemplo de uma obra rodoviária. Nenhuma regra ou dado real muda.

type Tela = 'painel' | 'equipamentos' | 'cronograma';

const MENU: { grupo: string; itens: { id: Tela | 'pessoas' | 'combustivel' | 'compras'; rotulo: string; icone: LucideIcon; contagem?: number }[] }[] = [
  {
    grupo: 'Obra',
    itens: [
      { id: 'painel', rotulo: 'Painel da obra', icone: Gauge },
      { id: 'equipamentos', rotulo: 'Equipamentos', icone: Truck, contagem: 44 },
      { id: 'cronograma', rotulo: 'Cronograma e frentes', icone: CalendarRange, contagem: 4 },
    ],
  },
  {
    grupo: 'Equipes',
    itens: [{ id: 'pessoas', rotulo: 'Presença', icone: Users }],
  },
  {
    grupo: 'Suprimentos',
    itens: [
      { id: 'combustivel', rotulo: 'Combustível', icone: Fuel },
      { id: 'compras', rotulo: 'Solicitações de compra', icone: ClipboardList, contagem: 3 },
    ],
  },
];

const TITULOS: Record<Tela, { titulo: string; resumo: string }> = {
  painel: { titulo: 'Painel da obra', resumo: 'Rodovia Eixo Norte · Lote 2 · quarta-feira, 2 de dezembro' },
  equipamentos: { titulo: 'Equipamentos', resumo: '44 equipamentos cadastrados · atualizado às 17:50' },
  cronograma: { titulo: 'Cronograma e frentes', resumo: 'Metas da semana por frente · trechos em km' },
};

const EQUIPAMENTOS = [
  { codigo: 'EX-01', nome: 'Escavadeira hidráulica 320', local: 'Frente km 12+000', horimetro: '4.218,4 h', situacao: 'op' },
  { codigo: 'TR-07', nome: 'Trator de esteira D6', local: 'Frente km 13+400', horimetro: '2.906,0 h', situacao: 'op' },
  { codigo: 'CA-03', nome: 'Caminhão basculante 6x4', local: 'Sem apontamento hoje', horimetro: '1.742,9 h', situacao: 'sem' },
  { codigo: 'RL-02', nome: 'Rolo compactador liso', local: 'Oficina · OS 0412', horimetro: '3.301,7 h', situacao: 'man' },
  { codigo: 'MN-05', nome: 'Motoniveladora', local: 'Frente km 14+100', horimetro: '5.017,2 h', situacao: 'op' },
  { codigo: 'CA-09', nome: 'Caminhão pipa 10.000 L', local: 'Sem apontamento hoje', horimetro: '2.260,5 h', situacao: 'sem' },
  { codigo: 'PA-01', nome: 'Pá carregadeira 950', local: 'Oficina · OS 0415', horimetro: '6.144,8 h', situacao: 'man' },
  { codigo: 'RT-04', nome: 'Retroescavadeira', local: 'Frente km 12+000', horimetro: '1.588,3 h', situacao: 'op' },
] as const;

const SITUACAO = {
  op: { rotulo: 'Em operação', classe: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' },
  sem: { rotulo: 'Sem apontamento', classe: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
  man: { rotulo: 'Em manutenção', classe: 'bg-slate-100 text-slate-600 ring-slate-500/15' },
} as const;

const EQUIPES = [
  { equipe: 'Equipe 01 · Terraplanagem', frente: 'km 12+000 a 13+400', presentes: 18, maquinas: 3, status: 'ok' },
  { equipe: 'Equipe 02 · Drenagem', frente: 'km 13+400 a 14+100', presentes: 12, maquinas: 2, status: 'ok' },
  { equipe: 'Equipe 03 · Pavimentação', frente: 'km 14+100 a 15+000', presentes: 0, maquinas: 0, status: 'pendente' },
  { equipe: 'Equipe 04 · Contenção', frente: 'km 15+000 a 15+350', presentes: 5, maquinas: 1, status: 'ok' },
] as const;

const FRENTES = [
  { frente: 'Terraplanagem', trecho: 'km 12+000 a 13+400', executado: 1120, meta: 1400, prazo: '14/12', atrasada: false },
  { frente: 'Bueiros e drenagem', trecho: 'km 13+400 a 14+100', executado: 480, meta: 600, prazo: '05/12', atrasada: true },
  { frente: 'Base e pavimentação', trecho: 'km 14+100 a 15+000', executado: 900, meta: 900, prazo: '20/12', atrasada: false },
  { frente: 'Muro de contenção', trecho: 'km 15+000 a 15+350', executado: 210, meta: 500, prazo: '03/12', atrasada: true },
];

function Situacao({ chave }: { chave: keyof typeof SITUACAO }) {
  const s = SITUACAO[chave];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.classe}`}>{s.rotulo}</span>
  );
}

function Kpi({ rotulo, valor, detalhe, alerta }: { rotulo: string; valor: string; detalhe: string; alerta?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <p className="text-[13px] font-medium text-slate-500">{rotulo}</p>
      <p className={`mt-1 text-2xl font-semibold tracking-tight tabular-nums ${alerta ? 'text-amber-700' : 'text-slate-900'}`}>{valor}</p>
      <p className="mt-0.5 text-xs text-slate-500">{detalhe}</p>
    </div>
  );
}

function Painel() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi rotulo="Equipamentos em operação" valor="38 de 44" detalhe="86% disponíveis · 2 a mais que ontem" />
        <Kpi rotulo="Operários no canteiro" valor="212" detalhe="9 de 11 equipes lançaram" />
        <Kpi rotulo="Diesel do dia" valor="1.840 L" detalhe="4 abastecimentos · média 460 L" />
        <Kpi rotulo="Manutenções abertas" valor="7" detalhe="3 com previsão para amanhã" alerta />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]" data-bloco>
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Equipes no canteiro</h2>
              <p className="text-xs text-slate-500">Apontamento de hoje, até 17:50</p>
            </div>
            <Button variant="outline" size="sm">Ver todas</Button>
          </header>
          <ul className="divide-y divide-slate-100">
            {EQUIPES.map((e) => (
              <li key={e.equipe} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-slate-50 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_90px_100px_150px]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{e.equipe}</p>
                  <p className="truncate text-xs text-slate-500 md:hidden">{e.frente}</p>
                </div>
                <p className="hidden truncate text-sm text-slate-600 md:block">{e.frente}</p>
                <p className="hidden text-sm tabular-nums text-slate-700 md:block">{e.presentes} presentes</p>
                <p className="hidden text-sm tabular-nums text-slate-700 md:block">{e.maquinas} máquinas</p>
                <div className="justify-self-end">
                  {e.status === 'ok' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><CheckCircle2 className="size-3.5" aria-hidden="true" />Lançado</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800"><TriangleAlert className="size-3.5" aria-hidden="true" />Falta lançar</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="grid content-start gap-3" data-bloco>
          <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="text-sm font-semibold text-slate-900">Pendências</h2>
            <ul className="mt-3 grid gap-2">
              <li className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
                <span>3 máquinas sem apontamento</span>
                <Button variant="ghost" size="sm" className="h-8 text-blue-700">Abrir</Button>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
                <span>2 pedidos de compra atrasados</span>
                <Button variant="ghost" size="sm" className="h-8 text-blue-700">Abrir</Button>
              </li>
            </ul>
          </section>
          <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="text-sm font-semibold text-slate-900">Chuva de hoje</h2>
            <p className="mt-2 text-sm text-slate-600">Pluviômetro ainda não lançado.</p>
            <Button variant="outline" size="sm" className="mt-3 w-full">Registrar pluviômetro</Button>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Equipamentos() {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<'todas' | 'op' | 'sem' | 'man'>('todas');
  const linhas = useMemo(
    () =>
      EQUIPAMENTOS.filter(
        (e) => (filtro === 'todas' || e.situacao === filtro) && `${e.codigo} ${e.nome}`.toLowerCase().includes(busca.trim().toLowerCase()),
      ),
    [busca, filtro],
  );
  const opcoes: { id: typeof filtro; rotulo: string; n: number }[] = [
    { id: 'todas', rotulo: 'Todas', n: EQUIPAMENTOS.length },
    { id: 'op', rotulo: 'Em operação', n: EQUIPAMENTOS.filter((e) => e.situacao === 'op').length },
    { id: 'sem', rotulo: 'Sem apontamento', n: EQUIPAMENTOS.filter((e) => e.situacao === 'sem').length },
    { id: 'man', rotulo: 'Em manutenção', n: EQUIPAMENTOS.filter((e) => e.situacao === 'man').length },
  ];
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
          {opcoes.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={filtro === o.id}
              onClick={() => setFiltro(o.id)}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors ${
                filtro === o.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {o.rotulo}
              <span className={`tabular-nums ${filtro === o.id ? 'text-blue-100' : 'text-slate-500'}`}>{o.n}</span>
            </button>
          ))}
        </div>
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por código ou nome" aria-label="Buscar equipamento" className="h-9 pl-9" />
        </div>
      </div>
      {linhas.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">Nenhum equipamento neste filtro.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {linhas.map((e) => (
            <li key={e.codigo} className="grid cursor-pointer gap-1.5 px-5 py-3.5 hover:bg-slate-50 md:grid-cols-[88px_minmax(0,1.3fr)_minmax(0,1fr)_120px_150px] md:items-center md:gap-4">
              <span className="text-xs font-semibold tracking-wide text-slate-500">{e.codigo}</span>
              <span className="text-sm font-medium text-slate-900">{e.nome}</span>
              <span className="text-sm text-slate-600">{e.local}</span>
              <span className="text-sm tabular-nums text-slate-600">{e.horimetro}</span>
              <span className="justify-self-start md:justify-self-end"><Situacao chave={e.situacao} /></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Cronograma() {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <header className="border-b border-slate-200 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-900">Metas do mês por frente</h2>
        <p className="text-xs text-slate-500">Metros executados em relação à meta</p>
      </header>
      <ul className="divide-y divide-slate-100">
        {FRENTES.map((f) => {
          const pct = Math.min(100, Math.round((f.executado / f.meta) * 100));
          return (
            <li key={f.frente} className="grid gap-2.5 px-5 py-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_120px_auto] md:items-center md:gap-6">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{f.frente}</p>
                <p className="text-xs text-slate-500">{f.trecho}</p>
              </div>
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${f.frente}: ${pct}%`}>
                  <div className={`h-full rounded-full ${f.atrasada ? 'bg-amber-500' : 'bg-blue-600'}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1.5 text-xs tabular-nums text-slate-600">{f.executado.toLocaleString('pt-BR')} de {f.meta.toLocaleString('pt-BR')} m · {pct}%</p>
              </div>
              <p className="text-sm text-slate-600 md:text-right">Prazo {f.prazo}</p>
              <span className="justify-self-start md:justify-self-end">
                {f.atrasada ? (
                  <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">Atrasada</Badge>
                ) : (
                  <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800">No prazo</Badge>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function PrototipoErp() {
  const telaInicial = (window.location.hash.slice(1) as Tela) || 'painel';
  const [tela, setTela] = useState<Tela>(telaInicial in TITULOS ? telaInicial : 'painel');
  const [menuAberto, setMenuAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!raiz.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        raiz.current.querySelectorAll('[data-bloco]'),
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.32, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' },
      );
    },
    { scope: raiz, dependencies: [tela] },
  );

  const ir = (id: string) => {
    if (id in TITULOS) setTela(id as Tela);
    setMenuAberto(false);
  };

  const Navegacao = (
    <nav aria-label="Menu de módulos" className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      {MENU.map((g) => (
        <div key={g.grupo}>
          <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.08em] text-slate-400 uppercase">{g.grupo}</p>
          <ul className="grid gap-0.5">
            {g.itens.map((i) => {
              const ativo = i.id === tela;
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    aria-current={ativo ? 'page' : undefined}
                    onClick={() => ir(i.id)}
                    className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors ${
                      ativo ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <i.icone className={`size-4 shrink-0 ${ativo ? 'text-blue-600' : 'text-slate-400'}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{i.rotulo}</span>
                    {i.contagem !== undefined && <span className="text-xs tabular-nums text-slate-400">{i.contagem}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div
      ref={raiz}
      className="min-h-dvh bg-slate-50 font-[Geist_Variable,ui-sans-serif,system-ui] text-slate-900 antialiased"
    >
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-3 backdrop-blur md:px-5">
        <button type="button" className="grid size-9 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden" aria-label="Abrir menu" onClick={() => setMenuAberto(true)}>
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-lg bg-blue-600 text-white"><HardHat className="size-4" aria-hidden="true" /></span>
          <span className="text-[15px] font-semibold tracking-tight">Cintravyse</span>
        </div>
        <button type="button" className="ml-2 hidden h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50 md:flex">
          Rodovia Eixo Norte · Lote 2 <ChevronDown className="size-4 text-slate-400" aria-hidden="true" />
        </button>
        <div className="ml-auto flex items-center gap-2">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input type="search" placeholder="Buscar no sistema" aria-label="Buscar no sistema" className="h-9 w-56 bg-slate-50 pl-9" />
          </div>
          <span className="grid size-9 place-items-center rounded-full bg-blue-100 text-xs font-semibold text-blue-800" aria-label="Usuário de exemplo">DS</span>
        </div>
      </header>

      {menuAberto && (
        <div className="fixed inset-0 z-30 bg-slate-900/30 md:hidden" onClick={() => setMenuAberto(false)}>
          <div className="h-full w-72 max-w-[85vw] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="font-semibold">Menu</span>
              <button type="button" aria-label="Fechar menu" onClick={() => setMenuAberto(false)} className="grid size-9 place-items-center rounded-lg hover:bg-slate-100"><X className="size-5" aria-hidden="true" /></button>
            </div>
            {Navegacao}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] border-r border-slate-200 bg-white md:block">{Navegacao}</aside>

        <main className="min-w-0 px-4 pt-5 pb-28 md:px-8 md:pt-7 md:pb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4" data-bloco>
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight">{TITULOS[tela].titulo}</h1>
              <p className="mt-1 text-sm text-slate-500">{TITULOS[tela].resumo}</p>
            </div>
            <div className="flex w-full gap-2 md:w-auto">
              <Button variant="outline" className="flex-1 md:flex-none"><Download className="size-4" aria-hidden="true" />Exportar</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700 md:flex-none"><Plus className="size-4" aria-hidden="true" />Novo apontamento</Button>
            </div>
          </div>
          <div data-bloco>
            {tela === 'painel' && <Painel />}
            {tela === 'equipamentos' && <Equipamentos />}
            {tela === 'cronograma' && <Cronograma />}
          </div>
        </main>
      </div>

      <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-1 border-t border-slate-200 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        {MENU[0].itens.map((i) => (
          <button
            key={i.id}
            type="button"
            aria-current={tela === i.id ? 'page' : undefined}
            onClick={() => ir(i.id)}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium ${tela === i.id ? 'bg-blue-50 text-blue-700' : 'text-slate-500'}`}
          >
            <i.icone className="size-5" aria-hidden="true" />
            {i.rotulo.split(' ')[0]}
          </button>
        ))}
      </nav>
    </div>
  );
}
