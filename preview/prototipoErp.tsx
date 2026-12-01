import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Bell,
  Building2,
  CalendarRange,
  ChevronDown,
  Fuel,
  Gauge,
  HardHat,
  Menu,
  Plus,
  Search,
  Truck,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '../src/components/ui/badge';
import { Button } from '../src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../src/components/ui/card';
import { Input } from '../src/components/ui/input';

// Protótipo para escolher a direção visual de um ERP de obra civil, SaaS, em estilo de gestão (TOTVS).
// Dados de exemplo. Nenhuma função nova: só a casca visual e a forma de organizar as telas.
// Temas: ?dir=navy (padrão), ?dir=grafite, ?dir=claro

type Tema = {
  nome: string;
  topo: string;
  topoTexto: string;
  arvore: string;
  arvoreSel: string;
  fundo: string;
  cartao: string;
  acao: string;
  acaoTexto: string;
  linha: string;
  mut: string;
  ink: string;
  dark: boolean;
};

const TEMAS: Record<string, Tema> = {
  navy: {
    nome: 'J · Azul-marinho',
    topo: 'bg-[#0b2e59]', topoTexto: 'text-white', arvore: 'bg-[#f4f6f9]', arvoreSel: 'bg-[#dbe7f5]',
    fundo: 'bg-[#eef1f5]', cartao: 'bg-white', acao: 'bg-[#f0820f]', acaoTexto: 'text-white',
    linha: 'border-slate-200', mut: 'text-slate-500', ink: 'text-slate-900', dark: false,
  },
  grafite: {
    nome: 'K · Grafite',
    topo: 'bg-[#1f2327]', topoTexto: 'text-white', arvore: 'bg-[#262b30]', arvoreSel: 'bg-[#34404a]',
    fundo: 'bg-[#15181c]', cartao: 'bg-[#1d2227]', acao: 'bg-[#14b8a6]', acaoTexto: 'text-[#06201d]',
    linha: 'border-[#333b44]', mut: 'text-[#98a2ad]', ink: 'text-[#e8edf2]', dark: true,
  },
  claro: {
    nome: 'L · Claro e verde',
    topo: 'bg-white border-b border-[#d5e0d8]', topoTexto: 'text-[#14532d]', arvore: 'bg-[#f7f9f7]', arvoreSel: 'bg-[#dcefe3]',
    fundo: 'bg-[#f3f6f4]', cartao: 'bg-white', acao: 'bg-[#15803d]', acaoTexto: 'text-white',
    linha: 'border-[#d5e0d8]', mut: 'text-[#55675c]', ink: 'text-[#18271f]', dark: false,
  },
};

type Tela = 'painel' | 'equipamentos' | 'cronograma';

const ITENS: { id: Tela; rotulo: string; icone: LucideIcon; grupo: string }[] = [
  { id: 'painel', rotulo: 'Painel da obra', icone: Gauge, grupo: 'Obra' },
  { id: 'equipamentos', rotulo: 'Equipamentos', icone: Truck, grupo: 'Obra' },
  { id: 'cronograma', rotulo: 'Cronograma e frentes', icone: CalendarRange, grupo: 'Obra' },
];

const EQUIPAMENTOS = [
  { codigo: 'EX-01', nome: 'Escadeira 320', local: 'Frente km 12+000', horimetro: '4.218 h', situacao: 'op' },
  { codigo: 'TR-07', nome: 'Trator de esteira D6', local: 'Frente km 13+400', horimetro: '2.906 h', situacao: 'op' },
  { codigo: 'CA-03', nome: 'Caminhão basculante', local: 'Sem apontamento', horimetro: '1.742 h', situacao: 'sem' },
  { codigo: 'RL-02', nome: 'Rolo compactador', local: 'Oficina · OS 0412', horimetro: '3.301 h', situacao: 'man' },
  { codigo: 'MN-05', nome: 'Motoniveladora', local: 'Frente km 14+100', horimetro: '5.017 h', situacao: 'op' },
  { codigo: 'CA-09', nome: 'Caminhão pipa', local: 'Sem apontamento', horimetro: '2.260 h', situacao: 'sem' },
  { codigo: 'PA-01', nome: 'Pá carregadeira', local: 'Oficina · OS 0415', horimetro: '6.144 h', situacao: 'man' },
  { codigo: 'RT-04', nome: 'Retroescavadeira', local: 'Frente km 12+000', horimetro: '1.588 h', situacao: 'op' },
] as const;

const SITUACAO: Record<string, { rotulo: string; tom: 'ok' | 'alerta' | 'neutro' }> = {
  op: { rotulo: 'Em operação', tom: 'ok' },
  sem: { rotulo: 'Sem apontamento', tom: 'alerta' },
  man: { rotulo: 'Em manutenção', tom: 'neutro' },
};

const FRENTES = [
  { frente: 'Terraplanagem', trecho: 'km 12+000 a 13+400', executado: 1120, meta: 1400, prazo: '14/12' },
  { frente: 'Bueiros', trecho: 'km 13+400 a 14+100', executado: 480, meta: 600, prazo: '05/12' },
  { frente: 'Pavimentação', trecho: 'km 14+100 a 15+000', executado: 900, meta: 900, prazo: '20/12' },
  { frente: 'Contenção', trecho: 'km 15+000 a 15+350', executado: 210, meta: 500, prazo: '03/12' },
];

const EQUIPES = [
  { equipe: 'Equipe 01', frente: 'Trecho km 12+000', presentes: 18, maquinas: 3, ok: true },
  { equipe: 'Equipe 02', frente: 'Trecho km 13+400', presentes: 12, maquinas: 2, ok: true },
  { equipe: 'Equipe 03', frente: 'Trecho km 14+100', presentes: 0, maquinas: 0, ok: false },
  { equipe: 'Equipe 04', frente: 'Trecho km 15+000', presentes: 5, maquinas: 1, ok: true },
];

function Situacao({ chave }: { chave: string }) {
  const s = SITUACAO[chave];
  return (
    <Badge
      variant="outline"
      className={
        s.tom === 'ok'
          ? 'border-transparent bg-emerald-100 text-emerald-800'
          : s.tom === 'alerta'
            ? 'border-transparent bg-amber-100 text-amber-900'
            : 'border-transparent bg-slate-100 text-slate-600'
      }
    >
      {s.rotulo}
    </Badge>
  );
}

function Indicador({ rotulo, valor, alerta }: { rotulo: string; valor: string; alerta?: boolean }) {
  return (
    <Card className="gap-1 rounded-lg py-3 shadow-none">
      <CardContent className="px-4">
        <p className="text-xs text-slate-500">{rotulo}</p>
        <p className={`text-xl font-bold tabular-nums ${alerta ? 'text-amber-700' : ''}`}>{valor}</p>
      </CardContent>
    </Card>
  );
}

function Painel({ tema }: { tema: Tema }) {
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <Indicador rotulo="Equipamentos em operação" valor="38 / 44" />
        <Indicador rotulo="Operários no canteiro" valor="212" />
        <Indicador rotulo="Diesel do dia" valor="1.840 L" />
        <Indicador rotulo="OS de manutenção" valor="7" alerta />
      </div>
      <Card className={`rounded-lg shadow-none ${tema.cartao}`}>
        <CardHeader className="flex-row items-center justify-between gap-2 border-b py-3">
          <CardTitle className="text-sm">Equipes no canteiro</CardTitle>
          <span className="text-xs text-slate-500">9 de 11 com apontamento</span>
        </CardHeader>
        <CardContent className="px-0">
          <table className="w-full text-sm tabular-nums">
            <thead className="hidden text-left text-xs text-slate-500 md:table-header-group">
              <tr>
                <th className="px-4 py-2 font-medium">Equipe</th>
                <th className="px-4 py-2 font-medium">Frente</th>
                <th className="px-4 py-2 font-medium">Presentes</th>
                <th className="px-4 py-2 font-medium">Equipamentos</th>
                <th className="px-4 py-2 font-medium">Situação</th>
              </tr>
            </thead>
            <tbody>
              {EQUIPES.map((e) => (
                <tr key={e.equipe} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-3 md:table-row md:p-0">
                  <td className="px-0 font-semibold md:px-4 md:py-2">{e.equipe}</td>
                  <td className="px-0 text-slate-600 md:px-4 md:py-2">{e.frente}</td>
                  <td className="px-0 md:px-4 md:py-2">{e.presentes} presentes</td>
                  <td className="px-0 md:px-4 md:py-2">{e.maquinas} máquinas</td>
                  <td className="px-0 md:px-4 md:py-2">
                    <Badge
                      variant="outline"
                      className={e.ok ? 'border-transparent bg-emerald-100 text-emerald-800' : 'border-transparent bg-amber-100 text-amber-900'}
                    >
                      {e.ok ? 'Em dia' : 'Sem apontamento'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function Equipamentos({ tema }: { tema: Tema }) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<'todas' | 'op' | 'sem' | 'man'>('todas');
  const linhas = useMemo(
    () =>
      EQUIPAMENTOS.filter(
        (e) =>
          (filtro === 'todas' || e.situacao === filtro) &&
          `${e.codigo} ${e.nome}`.toLowerCase().includes(busca.trim().toLowerCase()),
      ),
    [busca, filtro],
  );
  const filtros: { id: typeof filtro; rotulo: string }[] = [
    { id: 'todas', rotulo: 'Todas' },
    { id: 'op', rotulo: 'Em operação' },
    { id: 'sem', rotulo: 'Sem apontamento' },
    { id: 'man', rotulo: 'Em manutenção' },
  ];
  return (
    <Card className={`rounded-lg shadow-none ${tema.cartao}`}>
      <CardHeader className="flex-col items-stretch gap-2 border-b py-3 md:flex-row md:items-center">
        <div className="relative min-w-0 flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por código ou nome"
            aria-label="Buscar equipamento"
            className="h-9 pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
          {filtros.map((f) => (
            <Button
              key={f.id}
              size="sm"
              variant={filtro === f.id ? 'default' : 'outline'}
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
            >
              {f.rotulo}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="px-0">
        {linhas.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-slate-500">Nenhum equipamento neste filtro.</p>
        ) : (
          <ul className="divide-y">
            {linhas.map((e) => (
              <li key={e.codigo} className="grid cursor-pointer gap-1 px-4 py-3 hover:bg-slate-50 md:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)_7rem_auto] md:items-center md:gap-4">
                <span className="text-xs font-semibold text-slate-500">{e.codigo}</span>
                <span className="font-semibold">{e.nome}</span>
                <span className="text-sm text-slate-600">{e.local}</span>
                <span className="text-sm tabular-nums text-slate-600">{e.horimetro}</span>
                <span><Situacao chave={e.situacao} /></span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function Cronograma({ tema }: { tema: Tema }) {
  return (
    <div className="grid gap-2">
      {FRENTES.map((f) => {
        const pct = Math.min(100, Math.round((f.executado / f.meta) * 100));
        const atrasada = pct < 100 && f.prazo === '05/12' || f.prazo === '03/12';
        return (
          <Card key={f.frente} className={`rounded-lg shadow-none ${tema.cartao}`}>
            <CardContent className="grid gap-2 px-4 py-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center md:gap-4">
              <div className="min-w-0">
                <p className="font-semibold">{f.frente}</p>
                <p className="text-xs text-slate-500">{f.trecho}</p>
              </div>
              <div className="grid gap-1">
                <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                  <div className={`h-full rounded-full ${atrasada ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs tabular-nums text-slate-600">
                  {f.executado} de {f.meta} m ({pct}%)
                </p>
              </div>
              <p className="text-sm text-slate-600">Prazo {f.prazo}</p>
              <Badge
                variant="outline"
                className={atrasada ? 'border-transparent bg-amber-100 text-amber-900' : 'border-transparent bg-emerald-100 text-emerald-800'}
              >
                {atrasada ? 'Atrasada' : 'No prazo'}
              </Badge>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default function PrototipoErp() {
  const params = new URLSearchParams(window.location.search);
  const tema = TEMAS[params.get('dir') ?? 'navy'] ?? TEMAS.navy;
  const telaInicial = (window.location.hash.slice(1) as Tela) || (params.get('tela') as Tela) || 'painel';
  const [tela, setTela] = useState<Tela>(ITENS.some((i) => i.id === telaInicial) ? telaInicial : 'painel');
  const [menuAberto, setMenuAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!raiz.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(raiz.current.querySelectorAll('[data-bloco]'), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.2, stagger: 0.03, ease: 'power2.out', clearProps: 'transform,opacity' });
    },
    { scope: raiz, dependencies: [tela] },
  );

  const itemAtual = ITENS.find((i) => i.id === tela)!;
  const grupos = Array.from(new Set(ITENS.map((i) => i.grupo)));

  const Arvore = (
    <nav aria-label="Menu de módulos" className={`${tema.arvore} h-full overflow-auto py-3`}>
      {grupos.map((g) => (
        <div key={g} className="mb-3">
          <p className="px-4 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{g}</p>
          {ITENS.filter((i) => i.grupo === g).map((i) => (
            <button
              key={i.id}
              type="button"
              aria-current={tela === i.id ? 'page' : undefined}
              onClick={() => {
                setTela(i.id);
                setMenuAberto(false);
              }}
              className={`flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-black/5 ${tela === i.id ? `${tema.arvoreSel} font-bold` : ''}`}
            >
              <i.icone className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
              {i.rotulo}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );

  return (
    <div ref={raiz} className={`${tema.fundo} ${tema.ink} ${tema.dark ? 'dark' : ''} min-h-dvh`}>
      <header className={`${tema.topo} sticky top-0 z-20 flex h-13 items-center gap-3 px-3 md:px-4`}>
        <button type="button" className={`${tema.topoTexto} md:hidden`} aria-label="Abrir menu" onClick={() => setMenuAberto(true)}>
          <Menu className="size-5" />
        </button>
        <div className={`flex items-center gap-2 font-extrabold ${tema.topoTexto}`}>
          <span className={`grid size-6 place-items-center rounded-md ${tema.acao} ${tema.acaoTexto}`}>
            <HardHat className="size-3.5" aria-hidden="true" />
          </span>
          Cintravyse
        </div>
        <button type="button" className={`hidden items-center gap-1 rounded-md bg-white/10 px-2.5 py-1.5 text-sm md:flex ${tema.topoTexto}`}>
          <Building2 className="size-4" aria-hidden="true" /> Obra Eixo Norte <ChevronDown className="size-3.5" aria-hidden="true" />
        </button>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          <Input type="search" placeholder="Buscar no sistema" aria-label="Buscar no sistema" className="h-8 w-36 border-transparent !bg-white/10 !text-white placeholder:text-white/70 sm:w-64" />
          <button type="button" aria-label="Avisos" className={`grid size-8 place-items-center rounded-md hover:bg-white/10 ${tema.topoTexto}`}>
            <Bell className="size-4" />
          </button>
        </div>
      </header>

      {menuAberto && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setMenuAberto(false)}>
          <div className="h-full w-72 max-w-[85vw]" onClick={(e) => e.stopPropagation()}>
            <div className={`flex items-center justify-between px-4 py-3 ${tema.arvore}`}>
              <span className="font-bold">Menu</span>
              <button type="button" aria-label="Fechar menu" onClick={() => setMenuAberto(false)}><X className="size-5" /></button>
            </div>
            {Arvore}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="sticky top-13 hidden h-[calc(100dvh-3.25rem)] border-r border-black/10 md:block">{Arvore}</aside>

        <main className="min-w-0 pb-24 md:pb-10">
          <div className={`${tema.cartao} flex flex-wrap items-center gap-3 border-b px-4 py-3 ${tema.linha}`} data-bloco>
            <div className="min-w-0">
              <h1 className="text-base font-bold">{itemAtual.rotulo}</h1>
              <p className={`text-xs ${tema.mut}`}>Obra · dados de exemplo</p>
            </div>
            <div className="ml-auto flex w-full gap-2 md:w-auto">
              <Button variant="outline" size="sm" className="flex-1 md:flex-none">Exportar</Button>
              <Button size="sm" className={`flex-1 md:flex-none ${tema.acao} ${tema.acaoTexto} hover:opacity-90`}>
                <Plus className="size-4" /> Novo apontamento
              </Button>
            </div>
          </div>

          <div className="grid gap-3 p-3 md:p-4" data-bloco>
            {tela === 'painel' && <Painel tema={tema} />}
            {tela === 'equipamentos' && <Equipamentos tema={tema} />}
            {tela === 'cronograma' && <Cronograma tema={tema} />}
          </div>
        </main>
      </div>

      <nav className={`${tema.topo} fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-1 p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden`} aria-label="Atalhos">
        {ITENS.map((i) => (
          <button
            key={i.id}
            type="button"
            aria-current={tela === i.id ? 'page' : undefined}
            onClick={() => setTela(i.id)}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] ${tema.topoTexto} ${tela === i.id ? 'bg-white/15 font-bold' : 'opacity-80'}`}
          >
            <i.icone className="size-4" aria-hidden="true" />
            {i.rotulo.split(' ')[0]}
          </button>
        ))}
      </nav>
    </div>
  );
}

// Ícones usados só nas direções; mantidos para não quebrar o tree-shaking do preview.
export const _icones = { Fuel, Users, Wrench };
