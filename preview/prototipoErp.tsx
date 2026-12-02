import '@fontsource-variable/geist';
import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  CalendarRange,
  ChartPie,
  CloudRain,
  FilePen,
  FileText,
  FolderPlus,
  Hammer,
  LayoutGrid,
  LogOut,
  ShieldCheck,
  ShoppingCart,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  Fuel,
  Gauge,
  Menu,
  Plus,
  Search,
  Truck,
  TriangleAlert,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '../src/components/ui/button';
import { MarcaProduto } from '../src/shared/ui/MarcaProduto';
import { Input } from '../src/components/ui/input';

// Protótipo do ERP de obras (direção A, clara), no stack do projeto.
// Dados de exemplo de uma obra rodoviária. Nenhuma regra ou dado real muda.
// Cada aba é clicável: linhas abrem a ficha ao lado (ou embaixo, no celular) com ações.

type Aba = string;

// Menu real do Cintravyse (print enviado pelo Deivid em 02/12/2026). Só as telas com protótipo abrem conteúdo.
const IMPLEMENTADAS = ['painel', 'equipamentos', 'cronograma', 'presenca', 'combustivel', 'compras', 'pluviometro', 'estacas', 'contratacao', 'cadastros', 'relatorios', 'dashboards', 'dev'];
const TELAS_EXTRA = ['estacas', 'contratacao', 'cadastros', 'relatorios', 'dashboards', 'dev'];
const NAV: { id: string; rotulo: string; icone: LucideIcon; grupo: string }[] = [
  { id: 'painel', rotulo: 'Painel', icone: LayoutGrid, grupo: 'Operação' },
  { id: 'presenca', rotulo: 'Presença', icone: Users, grupo: 'Operação' },
  { id: 'cronograma', rotulo: 'Programação', icone: CalendarRange, grupo: 'Operação' },
  { id: 'estacas', rotulo: 'Estacas', icone: Hammer, grupo: 'Operação' },
  { id: 'pluviometro', rotulo: 'Pluviômetro', icone: CloudRain, grupo: 'Operação' },
  { id: 'equipamentos', rotulo: 'Frotas e Manutenção', icone: Truck, grupo: 'Frotas' },
  { id: 'combustivel', rotulo: 'Combustível', icone: Fuel, grupo: 'Frotas' },
  { id: 'compras', rotulo: 'Solicitações e Compras', icone: ShoppingCart, grupo: 'Suprimentos' },
  { id: 'contratacao', rotulo: 'Contratação', icone: FilePen, grupo: 'Pessoas' },
  { id: 'cadastros', rotulo: 'Cadastros', icone: FolderPlus, grupo: 'Pessoas' },
  { id: 'relatorios', rotulo: 'Relatórios', icone: FileText, grupo: 'Gestão' },
  { id: 'dashboards', rotulo: 'Dashboards', icone: ChartPie, grupo: 'Gestão' },
  { id: 'dev', rotulo: 'Dev', icone: ShieldCheck, grupo: 'Desenvolvimento' },
];

const ABAS: { id: Aba; rotulo: string; icone: LucideIcon; grupo: string; resumo: string; oQueFazer: string }[] = [
  { id: 'pluviometro', rotulo: 'Pluviômetro', icone: CloudRain, grupo: 'Operação', resumo: 'Chuva, clima e horas paradas, dia a dia', oQueFazer: 'Lance a chuva de hoje em quatro perguntas. Para consultar, toque em um dia do calendário.' },
  { id: 'estacas', rotulo: 'Estacas', icone: Hammer, grupo: 'Operação', resumo: 'Estacas cravadas por trecho, em relação ao planejado', oQueFazer: 'Marque a estaca quando ela estiver concluída.' },
  { id: 'contratacao', rotulo: 'Contratação', icone: FilePen, grupo: 'Pessoas', resumo: 'Quem está entrando na obra, etapa por etapa', oQueFazer: 'Avance cada pessoa pelas etapas até ela estar no canteiro.' },
  { id: 'cadastros', rotulo: 'Cadastros', icone: FolderPlus, grupo: 'Pessoas', resumo: 'Pessoas, equipamentos, fornecedores e acessos', oQueFazer: 'Escolha o tipo de cadastro e toque em um item para editar.' },
  { id: 'relatorios', rotulo: 'Relatórios', icone: FileText, grupo: 'Gestão', resumo: 'Relatórios prontos para gerar e exportar', oQueFazer: 'Escolha um relatório e toque em Gerar relatório.' },
  { id: 'dashboards', rotulo: 'Dashboards', icone: ChartPie, grupo: 'Gestão', resumo: 'Números da obra em gráficos', oQueFazer: 'Passe o toque nas barras para ver o valor de cada semana.' },
  { id: 'dev', rotulo: 'Dev', icone: ShieldCheck, grupo: 'Desenvolvimento', resumo: 'Estado dos serviços do sistema', oQueFazer: 'Veja se algum serviço precisa de atenção.' },
  { id: 'painel', rotulo: 'Painel da obra', icone: Gauge, grupo: 'Obra', resumo: 'Rodovia Eixo Norte · Lote 2 · quarta-feira, 2 de dezembro', oQueFazer: 'Veja o que aconteceu hoje e toque em uma equipe pendente para lançar.' },
  { id: 'equipamentos', rotulo: 'Equipamentos', icone: Truck, grupo: 'Obra', resumo: '44 equipamentos cadastrados', oQueFazer: 'Escolha um equipamento para ver o horímetro e a situação.' },
  { id: 'cronograma', rotulo: 'Cronograma e frentes', icone: ClipboardList, grupo: 'Obra', resumo: 'Metas do mês por frente, em metros', oQueFazer: 'Toque em uma frente para registrar os metros feitos hoje.' },
  { id: 'presenca', rotulo: 'Presença', icone: Users, grupo: 'Equipes', resumo: 'Quem está no canteiro hoje, por equipe', oQueFazer: 'Toque em um nome para marcar presente ou faltou.' },
  { id: 'combustivel', rotulo: 'Combustível', icone: Fuel, grupo: 'Suprimentos', resumo: 'Diesel retirado do tanque hoje', oQueFazer: 'Registre cada abastecimento: equipamento e litros.' },
  { id: 'compras', rotulo: 'Solicitações de compra', icone: ClipboardList, grupo: 'Suprimentos', resumo: 'Pedidos da obra e onde cada um está', oQueFazer: 'Toque em um pedido para ver a etapa e avançar.' },
];

const ETAPAS = ['Pedido enviado', 'Aprovado', 'Cotado', 'Entregue'];

const EQUIPAMENTOS_INICIAIS = [
  { codigo: 'EX-01', nome: 'Escavadeira hidráulica 320', local: 'Frente km 12+000', horimetro: 4218.4, situacao: 'op' as Situacao },
  { codigo: 'TR-07', nome: 'Trator de esteira D6', local: 'Frente km 13+400', horimetro: 2906.0, situacao: 'op' as Situacao },
  { codigo: 'CA-03', nome: 'Caminhão basculante 6x4', local: 'Sem apontamento hoje', horimetro: 1742.9, situacao: 'sem' as Situacao },
  { codigo: 'RL-02', nome: 'Rolo compactador liso', local: 'Oficina · OS 0412', horimetro: 3301.7, situacao: 'man' as Situacao },
  { codigo: 'MN-05', nome: 'Motoniveladora', local: 'Frente km 14+100', horimetro: 5017.2, situacao: 'op' as Situacao },
  { codigo: 'CA-09', nome: 'Caminhão pipa 10.000 L', local: 'Sem apontamento hoje', horimetro: 2260.5, situacao: 'sem' as Situacao },
  { codigo: 'PA-01', nome: 'Pá carregadeira 950', local: 'Oficina · OS 0415', horimetro: 6144.8, situacao: 'man' as Situacao },
  { codigo: 'RT-04', nome: 'Retroescavadeira', local: 'Frente km 12+000', horimetro: 1588.3, situacao: 'op' as Situacao },
];

type Situacao = 'op' | 'sem' | 'man';
const SITUACAO: Record<Situacao, { rotulo: string; classe: string }> = {
  op: { rotulo: 'Em operação', classe: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' },
  sem: { rotulo: 'Sem apontamento', classe: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
  man: { rotulo: 'Em manutenção', classe: 'bg-slate-100 text-slate-600 ring-slate-500/15' },
};

const EQUIPES_INICIAIS = [
  { id: 'e1', equipe: 'Equipe 01 · Terraplanagem', frente: 'km 12+000 a 13+400', presentes: 18, maquinas: 3, lancada: true },
  { id: 'e2', equipe: 'Equipe 02 · Drenagem', frente: 'km 13+400 a 14+100', presentes: 12, maquinas: 2, lancada: true },
  { id: 'e3', equipe: 'Equipe 03 · Pavimentação', frente: 'km 14+100 a 15+000', presentes: 0, maquinas: 0, lancada: false },
  { id: 'e4', equipe: 'Equipe 04 · Contenção', frente: 'km 15+000 a 15+350', presentes: 5, maquinas: 1, lancada: true },
];

const FRENTES_INICIAIS = [
  { id: 'f1', frente: 'Terraplanagem', trecho: 'km 12+000 a 13+400', executado: 1120, meta: 1400, prazo: '14/12' },
  { id: 'f2', frente: 'Bueiros e drenagem', trecho: 'km 13+400 a 14+100', executado: 480, meta: 600, prazo: '05/12' },
  { id: 'f3', frente: 'Base e pavimentação', trecho: 'km 14+100 a 15+000', executado: 900, meta: 900, prazo: '20/12' },
  { id: 'f4', frente: 'Muro de contenção', trecho: 'km 15+000 a 15+350', executado: 210, meta: 500, prazo: '03/12' },
];

const PRESENCA_INICIAL = [
  { equipe: 'Equipe 01 · Terraplanagem', pessoas: ['Carlos Mendes · operador', 'Renan Costa · operador', 'Joana Lima · servente', 'Paulo Reis · servente', 'Iago Souza · motorista'] },
  { equipe: 'Equipe 02 · Drenagem', pessoas: ['Marcos Viana · encarregado', 'Lucas Prado · armador', 'Diego Ramos · servente'] },
];

const COMBUSTIVEL_INICIAL = [
  { id: 'c1', hora: '06:40', equipamento: 'EX-01 · Escavadeira 320', litros: 220 },
  { id: 'c2', hora: '07:15', equipamento: 'TR-07 · Trator D6', litros: 180 },
  { id: 'c3', hora: '09:05', equipamento: 'MN-05 · Motoniveladora', litros: 150 },
  { id: 'c4', hora: '11:30', equipamento: 'CA-09 · Caminhão pipa', litros: 260 },
];

const COMPRAS_INICIAIS = [
  { id: 'p1', item: 'Brita graduada 1 · 40 m³', fornecedor: 'Pedreira Serra Alta', etapa: 2, prazo: '05/12', atrasado: true },
  { id: 'p2', item: 'Tubo de concreto DN 600 · 24 un', fornecedor: 'Artefatos Norte', etapa: 1, prazo: '09/12', atrasado: false },
  { id: 'p3', item: 'Óleo diesel S10 · 6.000 L', fornecedor: 'Posto Anel Viário', etapa: 3, prazo: '02/12', atrasado: false },
  { id: 'p4', item: 'Cimento CP II · 180 sacos', fornecedor: 'Distribuidora Centro', etapa: 0, prazo: '12/12', atrasado: false },
];

const nf = (n: number, casas = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

function Badge({ tom, children }: { tom: 'ok' | 'alerta' | 'neutro' | 'info'; children: React.ReactNode }) {
  const c = {
    ok: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
    alerta: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    neutro: 'bg-slate-100 text-slate-600 ring-slate-500/15',
    info: 'bg-green-50 text-green-800 ring-green-600/20',
  }[tom];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${c}`}>{children}</span>;
}

function Cartao({ children, className = '', blocoAnimado = false }: { children: React.ReactNode; className?: string; blocoAnimado?: boolean }) {
  return (
    <section data-bloco={blocoAnimado ? '' : undefined} className={`overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${className}`}>
      {children}
    </section>
  );
}

function Kpi({ rotulo, valor, detalhe, alerta, onClick }: { rotulo: string; valor: string; detalhe: string; alerta?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} data-card className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] will-change-transform transition-colors hover:border-green-300">
      <p className="text-[13px] font-medium text-slate-500">{rotulo}</p>
      <p className={`mt-1 text-2xl font-semibold tracking-tight tabular-nums ${alerta ? 'text-amber-700' : 'text-slate-900'}`}>{valor}</p>
      <p className="mt-0.5 text-xs text-slate-500">{detalhe}</p>
    </button>
  );
}

function Dica({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-green-50 px-3.5 py-2.5 text-sm text-green-900">{children}</p>;
}

type Selecao = { tipo: Aba; id: string } | null;


const CLIMAS = ['Bom', 'Chuvoso', 'Nublado', 'Ruim'];

// Pluviômetro, refeito do zero. Lançar a chuva de hoje é um passo a passo de uma pergunta por vez;
// consultar é um calendário do mês com o total de chuva, os dias com chuva e as horas paradas.
type DiaChuva = { mm: number | null; manha: string; tarde: string; horas: number };

const DIAS_SEMANA_CURTO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const ATALHOS_MM = ['0', '2', '5', '10', '20'];
const DIA_HOJE = 2;
const MES_DIAS = 31;

function corDiaChuva(mm: number | null): string {
  if (mm === null) return 'bg-white';
  if (mm === 0) return 'bg-slate-50';
  if (mm < 5) return 'bg-green-100';
  if (mm < 15) return 'bg-green-300';
  return 'bg-green-600 text-white';
}

function EscolhaClima({ rotulo, valor, onChange }: { rotulo: string; valor: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium text-slate-700">{rotulo}</p>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={`Clima ${rotulo.toLowerCase()}`}>
        {CLIMAS.map((c) => (
          <button key={c} type="button" aria-pressed={valor === c} onClick={() => onChange(c)} className={`h-11 rounded-lg text-sm font-medium ring-1 ring-inset transition-colors ${valor === c ? 'bg-green-600 text-white ring-green-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'}`}>{c}</button>
        ))}
      </div>
    </div>
  );
}

function PluviometroTela() {
  const [dias, setDias] = useState<Record<number, DiaChuva>>({
    1: { mm: 12.4, manha: 'Chuvoso', tarde: 'Nublado', horas: 3 },
  });
  const [passo, setPasso] = useState(0);
  const [mmTexto, setMmTexto] = useState('');
  const [manha, setManha] = useState('Bom');
  const [tarde, setTarde] = useState('Bom');
  const [horas, setHoras] = useState(0);
  const [diaSel, setDiaSel] = useState(DIA_HOJE);
  const [aviso, setAviso] = useState<string | null>(null);

  const mm = Number(mmTexto.replace(',', '.'));
  const mmValido = mmTexto.trim() !== '' && !Number.isNaN(mm) && mm >= 0 && mm <= 500;
  const lancadoHoje = dias[DIA_HOJE] !== undefined;
  const lancados = Object.values(dias);
  const totalMm = lancados.reduce((s, d) => s + (d.mm ?? 0), 0);
  const diasComChuva = lancados.filter((d) => (d.mm ?? 0) > 0).length;
  const horasParadas = lancados.reduce((s, d) => s + d.horas, 0);
  const deslocamento = (new Date(2026, 11, 1).getDay() + 6) % 7;
  const detalhe = dias[diaSel];

  const comecar = () => {
    const d = dias[DIA_HOJE];
    setMmTexto(d && d.mm !== null ? String(d.mm).replace('.', ',') : '');
    setManha(d?.manha ?? 'Bom');
    setTarde(d?.tarde ?? 'Bom');
    setHoras(d?.horas ?? 0);
    setPasso(1);
  };

  const salvar = () => {
    if (!mmValido) return;
    setDias((l) => ({ ...l, [DIA_HOJE]: { mm, manha, tarde, horas } }));
    setPasso(0);
    setAviso('Chuva de hoje salva.');
    window.setTimeout(() => setAviso(null), 2400);
  };

  const cabecalhoPasso = (n: number, titulo: string) => (
    <div className="grid gap-1">
      <p className="text-xs font-medium text-slate-500">Passo {n} de 4</p>
      <h3 className="text-base font-semibold text-slate-900">{titulo}</h3>
    </div>
  );

  const navegacao = (podeAvancar: boolean, proximo: () => void, textoProximo: string) => (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 pt-1">
      <Button variant="outline" className="h-12 px-5" onClick={() => setPasso(passo > 1 ? passo - 1 : 0)}>Voltar</Button>
      <Button className="h-12 bg-green-600 text-white hover:bg-green-700" disabled={!podeAvancar} onClick={proximo}>{textoProximo}</Button>
    </div>
  );

  const linhasConferencia = [
    { rotulo: 'Chuva', valor: mmValido ? `${nf(mm, 1)} mm` : '—' },
    { rotulo: 'Clima de manhã', valor: manha },
    { rotulo: 'Clima à tarde', valor: tarde },
    { rotulo: 'Horas paradas', valor: `${nf(horas, 1)} h` },
  ];

  return (
    <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
      <div className="grid content-start gap-4">
        <Cartao blocoAnimado>
          <div className="grid gap-4 p-5">
            {passo === 0 && (
              <>
                <div className="grid gap-1">
                  <p className="text-xs font-medium text-slate-500">Hoje · quarta-feira, 2 de dezembro</p>
                  <h2 className="text-base font-semibold text-slate-900">{lancadoHoje ? 'Chuva de hoje lançada' : 'Falta lançar a chuva de hoje'}</h2>
                </div>
                {lancadoHoje ? (
                  <p className="text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">{nf(dias[DIA_HOJE].mm ?? 0, 1)} mm</p>
                ) : (
                  <p className="text-sm text-slate-600">São quatro perguntas simples. Leva menos de um minuto.</p>
                )}
                <Button className="h-12 bg-green-600 text-white hover:bg-green-700" onClick={comecar}>
                  <CloudRain className="size-4" aria-hidden="true" />
                  {lancadoHoje ? 'Corrigir lançamento' : 'Começar lançamento'}
                </Button>
              </>
            )}

            {passo === 1 && (
              <>
                {cabecalhoPasso(1, 'Quanto choveu hoje?')}
                <div className="grid grid-cols-5 gap-2" role="group" aria-label="Atalhos de chuva em mm">
                  {ATALHOS_MM.map((v) => (
                    <button key={v} type="button" aria-pressed={mmTexto === v} onClick={() => setMmTexto(v)} className={`h-12 rounded-lg text-sm font-semibold tabular-nums ring-1 ring-inset transition-colors ${mmTexto === v ? 'bg-green-600 text-white ring-green-600' : 'bg-white text-slate-800 ring-slate-200 hover:bg-slate-50'}`}>{v}</button>
                  ))}
                </div>
                <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                  Ou digite outro valor, em mm
                  <Input inputMode="decimal" value={mmTexto} onChange={(e) => setMmTexto(e.target.value)} placeholder="Ex.: 3,5" aria-invalid={mmTexto !== '' && !mmValido} className="h-12 text-base" />
                  {mmTexto !== '' && !mmValido && <span className="text-xs font-normal text-rose-700">Digite um número entre 0 e 500.</span>}
                </label>
                {navegacao(mmValido, () => setPasso(2), 'Próximo')}
              </>
            )}

            {passo === 2 && (
              <>
                {cabecalhoPasso(2, 'Como foi o tempo?')}
                <EscolhaClima rotulo="De manhã" valor={manha} onChange={setManha} />
                <EscolhaClima rotulo="À tarde" valor={tarde} onChange={setTarde} />
                {navegacao(true, () => setPasso(3), 'Próximo')}
              </>
            )}

            {passo === 3 && (
              <>
                {cabecalhoPasso(3, 'Parou por causa do clima?')}
                <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                  <Button variant="outline" className="h-12 w-12 p-0 text-lg" aria-label="Diminuir horas" disabled={horas <= 0} onClick={() => setHoras((h) => Math.max(0, h - 0.5))}>−</Button>
                  <div className="text-center">
                    <p className="text-3xl font-semibold tabular-nums text-slate-900">{nf(horas, 1)}</p>
                    <p className="text-xs text-slate-500">horas paradas</p>
                  </div>
                  <Button variant="outline" className="h-12 w-12 p-0 text-lg" aria-label="Aumentar horas" disabled={horas >= 24} onClick={() => setHoras((h) => Math.min(24, h + 0.5))}>+</Button>
                </div>
                <p className="text-xs text-slate-500">Toque em + ou − de meia em meia hora. Se não parou, deixe em 0.</p>
                {navegacao(true, () => setPasso(4), 'Próximo')}
              </>
            )}

            {passo === 4 && (
              <>
                {cabecalhoPasso(4, 'Confira e salve')}
                <dl className="grid gap-px overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-200">
                  {linhasConferencia.map((l) => (
                    <div key={l.rotulo} className="flex items-center justify-between bg-white px-4 py-3 text-sm">
                      <dt className="text-slate-500">{l.rotulo}</dt>
                      <dd className="font-semibold text-slate-900 tabular-nums">{l.valor}</dd>
                    </div>
                  ))}
                </dl>
                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 pt-1">
                  <Button variant="outline" className="h-12 px-5" onClick={() => setPasso(3)}>Voltar</Button>
                  <Button className="h-12 bg-green-600 text-white hover:bg-green-700" disabled={!mmValido} onClick={salvar}>
                    <Check className="size-4" aria-hidden="true" />Salvar chuva de hoje
                  </Button>
                </div>
              </>
            )}
          </div>
        </Cartao>
        {aviso && <p role="status" className="text-sm text-green-800">{aviso}</p>}
      </div>

      <div className="grid content-start gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Kpi rotulo="Chuva no mês" valor={`${nf(totalMm, 1)} mm`} detalhe="Dezembro até hoje" />
          <Kpi rotulo="Dias com chuva" valor={String(diasComChuva)} detalhe="Desde o dia 1" />
          <Kpi rotulo="Horas paradas" valor={`${nf(horasParadas, 1)} h`} detalhe="Por clima" />
        </div>

        <Cartao blocoAnimado>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Dezembro de 2026</h2>
              <p className="text-xs text-slate-500">Toque em um dia para ver o detalhe</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500" aria-label="Legenda">
              <span className="size-3 rounded-sm bg-slate-50 ring-1 ring-slate-200" />0
              <span className="size-3 rounded-sm bg-green-100" />menos de 5
              <span className="size-3 rounded-sm bg-green-300" />5 a 15
              <span className="size-3 rounded-sm bg-green-600" />mais de 15
            </div>
          </header>
          <div className="grid gap-1.5 p-4">
            <div className="grid grid-cols-7 gap-1.5">
              {DIAS_SEMANA_CURTO.map((s) => (
                <p key={s} className="text-center text-xs font-medium text-slate-500">{s}</p>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: deslocamento }).map((_, i) => (
                <span key={`vazio-${i}`} aria-hidden="true" />
              ))}
              {Array.from({ length: MES_DIAS }).map((_, i) => {
                const dia = i + 1;
                const futuro = dia > DIA_HOJE;
                const d = dias[dia];
                const selecionado = diaSel === dia;
                return (
                  <button
                    key={dia}
                    type="button"
                    disabled={futuro}
                    aria-pressed={selecionado}
                    aria-label={`Dia ${dia}${d ? `, ${d.mm === null ? 'sem leitura' : `${nf(d.mm, 1)} mm`}` : ''}`}
                    onClick={() => setDiaSel(dia)}
                    className={`grid h-14 content-between rounded-lg p-1.5 text-left transition-colors ${futuro ? 'bg-slate-50/60 text-slate-300' : corDiaChuva(d?.mm ?? null)} ${selecionado ? 'ring-2 ring-slate-900' : 'ring-1 ring-inset ring-slate-200'} ${dia === DIA_HOJE ? 'font-semibold' : ''}`}
                  >
                    <span className="text-xs tabular-nums">{dia}</span>
                    <span className="text-xs font-medium tabular-nums">{futuro || !d ? '' : d.mm === null ? '—' : nf(d.mm, 1)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Cartao>

        <Cartao>
          <div className="grid gap-2 p-5">
            <h2 className="text-sm font-semibold text-slate-900">Dia {diaSel} de dezembro</h2>
            {detalhe ? (
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-slate-500">Chuva</dt><dd className="font-semibold tabular-nums">{detalhe.mm === null ? 'Sem leitura' : `${nf(detalhe.mm, 1)} mm`}</dd></div>
                <div><dt className="text-xs text-slate-500">Manhã</dt><dd className="font-semibold">{detalhe.manha}</dd></div>
                <div><dt className="text-xs text-slate-500">Tarde</dt><dd className="font-semibold">{detalhe.tarde}</dd></div>
                <div><dt className="text-xs text-slate-500">Horas paradas</dt><dd className="font-semibold tabular-nums">{nf(detalhe.horas, 1)} h</dd></div>
              </dl>
            ) : (
              <p className="text-sm text-slate-500">Nenhum lançamento neste dia.</p>
            )}
          </div>
        </Cartao>
      </div>
    </div>
  );
}

// Telas do menu que faltavam: Estacas, Contratação, Cadastros, Relatórios, Dashboards e Dev.
// Os dados são de exemplo e aparecem assim escritos na tela.
const ESTACAS_INICIAIS = [
  { id: 'e1', numero: 'E-101', trecho: 'Ponte km 12+300', planejadas: 40, cravadas: 40, concluida: true },
  { id: 'e2', numero: 'E-102', trecho: 'Ponte km 12+300', planejadas: 40, cravadas: 26, concluida: false },
  { id: 'e3', numero: 'E-201', trecho: 'Viaduto km 18+050', planejadas: 36, cravadas: 0, concluida: false },
  { id: 'e4', numero: 'E-202', trecho: 'Viaduto km 18+050', planejadas: 36, cravadas: 12, concluida: false },
];
const ETAPAS_CONTRATO = ['Documentos', 'Assinatura', 'No canteiro'];
const CONTRATOS_INICIAIS = [
  { id: 'k1', nome: 'Operador de escavadeira', setor: 'Terraplanagem', etapa: 0 },
  { id: 'k2', nome: 'Armador', setor: 'Estruturas', etapa: 1 },
  { id: 'k3', nome: 'Motorista de caminhão', setor: 'Frotas', etapa: 2 },
];
const CADASTROS_ABAS: { id: string; rotulo: string; itens: string[] }[] = [
  { id: 'pessoas', rotulo: 'Pessoas', itens: ['Carlos Mendes · Encarregado', 'Ana Paula Souza · Topógrafa', 'Jorge Lima · Operador'] },
  { id: 'equipamentos', rotulo: 'Equipamentos', itens: ['EQ-01 Escavadeira 320', 'EQ-02 Rolo compactador', 'EQ-03 Caminhão basculante'] },
  { id: 'fornecedores', rotulo: 'Fornecedores', itens: ['Distribuidora Centro', 'Posto Estrada Norte'] },
  { id: 'acessos', rotulo: 'Acessos', itens: ['Administrador · Deivid', 'Encarregado · Carlos'] },
];
const RELATORIOS_LISTA = [
  { id: 'rp', nome: 'Produção por frente', periodo: 'Semana 48' },
  { id: 'rf', nome: 'Horas e consumo de máquinas', periodo: 'Novembro' },
  { id: 'rc', nome: 'Pedidos de compra em aberto', periodo: 'Hoje' },
  { id: 'rpr', nome: 'Presença por equipe', periodo: 'Semana 48' },
];
const SEMANAS_METROS = [
  { rotulo: 'S44', m: 120 },
  { rotulo: 'S45', m: 138 },
  { rotulo: 'S46', m: 95 },
  { rotulo: 'S47', m: 150 },
  { rotulo: 'S48', m: 132 },
];
const SERVICOS_DEV = [
  { nome: 'Banco de dados', ok: true, detalhe: 'Respondendo normalmente' },
  { nome: 'Sincronização do canteiro', ok: true, detalhe: 'Atualizado há 2 min' },
  { nome: 'E-mail de situação de pedido', ok: false, detalhe: 'Falta a conta de envio' },
  { nome: 'Planilha de compras', ok: false, detalhe: 'Falta ligar o script do Google' },
];

function TelaExtra({ aba }: { aba: string }) {
  const [estacas, setEstacas] = useState(ESTACAS_INICIAIS);
  const [filtroEst, setFiltroEst] = useState<'todas' | 'pendentes' | 'concluidas'>('todas');
  const [contratos, setContratos] = useState(CONTRATOS_INICIAIS);
  const [cadastro, setCadastro] = useState('pessoas');
  const [gerados, setGerados] = useState<Record<string, boolean>>({});
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);
  const avisar = (texto: string) => {
    setAvisoLocal(texto);
    window.setTimeout(() => setAvisoLocal(null), 2400);
  };
  const exemplo = <Dica>Dados de exemplo, para revisar o layout antes de ligar ao banco.</Dica>;
  const aviso = avisoLocal && <p role="status" className="text-sm text-green-800">{avisoLocal}</p>;

  if (aba === 'estacas') {
    const lista = estacas.filter((e) => filtroEst === 'todas' || (filtroEst === 'concluidas') === e.concluida);
    const feitas = estacas.filter((e) => e.concluida).length;
    const cravados = estacas.reduce((s, e) => s + e.cravadas, 0);
    const opcoes: { id: typeof filtroEst; rotulo: string }[] = [
      { id: 'todas', rotulo: 'Todas' },
      { id: 'pendentes', rotulo: 'Pendentes' },
      { id: 'concluidas', rotulo: 'Concluídas' },
    ];
    return (
      <div className="grid gap-4" data-bloco>
        {exemplo}
        <div className="grid grid-cols-2 gap-3">
          <Kpi rotulo="Estacas concluídas" valor={`${feitas} de ${estacas.length}`} detalhe="No lote atual" />
          <Kpi rotulo="Metros cravados" valor={`${nf(cravados)} m`} detalhe="Soma de todas as estacas" />
        </div>
        <Cartao blocoAnimado>
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 p-4" role="group" aria-label="Filtrar estacas">
            {opcoes.map((o) => (
              <button key={o.id} type="button" aria-pressed={filtroEst === o.id} onClick={() => setFiltroEst(o.id)} className={`inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors ${filtroEst === o.id ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{o.rotulo}</button>
            ))}
          </div>
          {lista.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">Nenhuma estaca neste filtro.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lista.map((e) => {
                const pct = Math.min(100, Math.round((e.cravadas / e.planejadas) * 100));
                return (
                  <li key={e.id} className="grid gap-2.5 px-5 py-4 md:grid-cols-[88px_minmax(0,1fr)_minmax(0,1.2fr)_auto] md:items-center md:gap-5">
                    <span className="text-xs font-semibold tracking-wide text-slate-500">{e.numero}</span>
                    <span className="text-sm text-slate-700">{e.trecho}</span>
                    <div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div data-barra className={`h-full origin-left rounded-full ${pct === 100 ? 'bg-emerald-600' : 'bg-green-600'}`} style={{ width: `${pct}%` }} /></div>
                      <p className="mt-1.5 text-xs tabular-nums text-slate-600">{e.cravadas} de {e.planejadas} estacas · {pct}%</p>
                    </div>
                    <Button variant="outline" className="h-9 justify-self-start md:justify-self-end" onClick={() => {
                      setEstacas((l) => l.map((x) => (x.id === e.id ? { ...x, concluida: !x.concluida, cravadas: x.concluida ? x.cravadas : x.planejadas } : x)));
                      avisar(e.concluida ? `${e.numero} voltou para pendente.` : `${e.numero} marcada como concluída.`);
                    }}>{e.concluida ? 'Reabrir' : 'Marcar concluída'}</Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Cartao>
        {aviso}
      </div>
    );
  }

  if (aba === 'contratacao') {
    return (
      <div className="grid gap-4" data-bloco>
        {exemplo}
        <Cartao blocoAnimado>
          <header className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Contratações em andamento</h2>
            <p className="text-xs text-slate-500">Cada pessoa passa pelas três etapas, da documentação até o canteiro</p>
          </header>
          <ul className="divide-y divide-slate-100">
            {contratos.map((c) => (
              <li key={c.id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] md:items-center md:gap-6">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{c.nome}</p>
                  <p className="text-xs text-slate-500">{c.setor}</p>
                </div>
                <ol className="grid grid-cols-3 gap-2" aria-label={`Etapas de ${c.nome}`}>
                  {ETAPAS_CONTRATO.map((t, i) => (
                    <li key={t} className="grid gap-1.5">
                      <span className={`h-1.5 rounded-full ${i <= c.etapa ? 'bg-green-600' : 'bg-slate-200'}`} />
                      <span className={`text-xs ${i === c.etapa ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{t}</span>
                    </li>
                  ))}
                </ol>
                {c.etapa < ETAPAS_CONTRATO.length - 1 ? (
                  <Button variant="outline" className="h-9 justify-self-start md:justify-self-end" onClick={() => {
                    setContratos((l) => l.map((x) => (x.id === c.id ? { ...x, etapa: x.etapa + 1 } : x)));
                    avisar(`${c.nome} avançou para ${ETAPAS_CONTRATO[c.etapa + 1].toLowerCase()}.`);
                  }}>Avançar etapa</Button>
                ) : (
                  <Badge tom="ok">Ativo</Badge>
                )}
              </li>
            ))}
          </ul>
        </Cartao>
        {aviso}
      </div>
    );
  }

  if (aba === 'cadastros') {
    const grupo = CADASTROS_ABAS.find((g) => g.id === cadastro) ?? CADASTROS_ABAS[0];
    return (
      <div className="grid gap-4" data-bloco>
        {exemplo}
        <Cartao blocoAnimado>
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 p-4" role="group" aria-label="Tipo de cadastro">
            {CADASTROS_ABAS.map((g) => (
              <button key={g.id} type="button" aria-pressed={cadastro === g.id} onClick={() => setCadastro(g.id)} className={`inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors ${cadastro === g.id ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{g.rotulo}</button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-3.5">
            <p className="text-sm text-slate-600">{grupo.itens.length} cadastrados</p>
            <Button className="h-9 bg-green-600 text-white hover:bg-green-700" onClick={() => avisar(`Novo item em ${grupo.rotulo.toLowerCase()} (exemplo).`)}>Novo cadastro</Button>
          </div>
          <ul className="divide-y divide-slate-100 border-t border-slate-200">
            {grupo.itens.map((item) => (
              <li key={item} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm text-slate-900">{item}<span className="text-xs font-medium text-green-700">Editar</span></li>
            ))}
          </ul>
        </Cartao>
        {aviso}
      </div>
    );
  }

  if (aba === 'relatorios') {
    return (
      <div className="grid gap-4" data-bloco>
        {exemplo}
        <Cartao blocoAnimado>
          <header className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Relatórios disponíveis</h2>
            <p className="text-xs text-slate-500">Gere o relatório aqui e exporte quando quiser</p>
          </header>
          <ul className="divide-y divide-slate-100">
            {RELATORIOS_LISTA.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{r.nome}</p>
                  <p className="text-xs text-slate-500">{r.periodo}</p>
                </div>
                {gerados[r.id] ? (
                  <Button variant="outline" className="h-9 self-start md:self-auto" onClick={() => avisar(`${r.nome} exportado (exemplo).`)}><Download className="size-4" aria-hidden="true" />Exportar</Button>
                ) : (
                  <Button className="h-9 self-start bg-green-600 text-white hover:bg-green-700 md:self-auto" onClick={() => {
                    setGerados((m) => ({ ...m, [r.id]: true }));
                    avisar(`${r.nome} gerado.`);
                  }}>Gerar relatório</Button>
                )}
              </li>
            ))}
          </ul>
        </Cartao>
        {aviso}
      </div>
    );
  }

  if (aba === 'dashboards') {
    const maior = Math.max(...SEMANAS_METROS.map((s) => s.m));
    const total = SEMANAS_METROS.reduce((s, x) => s + x.m, 0);
    return (
      <div className="grid gap-4" data-bloco>
        {exemplo}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          <Kpi rotulo="Metros nas últimas 5 semanas" valor={`${nf(total)} m`} detalhe="Todas as frentes" />
          <Kpi rotulo="Melhor semana" valor="S47" detalhe={`${nf(150)} m feitos`} />
        </div>
        <Cartao blocoAnimado>
          <header className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Metros por semana</h2>
            <p className="text-xs text-slate-500">Passe o toque em uma barra para ver o número</p>
          </header>
          <div className="flex h-56 items-end gap-4 px-5 pt-6 pb-3" role="img" aria-label="Gráfico de barras com metros por semana">
            {SEMANAS_METROS.map((s) => (
              <div key={s.rotulo} className="grid h-full min-w-0 flex-1 grid-rows-[1fr_auto] gap-2 text-center">
                <div className="flex items-end justify-center">
                  <div data-barra title={`${s.m} m`} className="w-full max-w-14 origin-bottom rounded-t-md bg-green-600 transition-colors hover:bg-green-700" style={{ height: `${Math.round((s.m / maior) * 100)}%` }} />
                </div>
                <div><p className="text-xs font-medium text-slate-900 tabular-nums">{s.m}</p><p className="text-xs text-slate-500">{s.rotulo}</p></div>
              </div>
            ))}
          </div>
        </Cartao>
      </div>
    );
  }

  // Dev: estado dos serviços que só o administrador vê.
  return (
    <div className="grid gap-4" data-bloco>
      {exemplo}
      <Cartao blocoAnimado>
        <header className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Serviços do sistema</h2>
          <p className="text-xs text-slate-500">Só o administrador vê esta tela</p>
        </header>
        <ul className="divide-y divide-slate-100">
          {SERVICOS_DEV.map((s) => (
            <li key={s.nome} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{s.nome}</p>
                <p className="text-xs text-slate-500">{s.detalhe}</p>
              </div>
              <Badge tom={s.ok ? 'ok' : 'alerta'}>{s.ok ? 'Ok' : 'Pendente'}</Badge>
            </li>
          ))}
        </ul>
      </Cartao>
    </div>
  );
}

export default function PrototipoErp() {
  const inicial = (window.location.hash.slice(1) as Aba) || 'painel';
  const [aba, setAba] = useState<Aba>(NAV.some((n) => n.id === inicial) ? inicial : "painel");
  const [selecao, setSelecao] = useState<Selecao>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const [equipes, setEquipes] = useState(EQUIPES_INICIAIS);
  const [equipamentos, setEquipamentos] = useState(EQUIPAMENTOS_INICIAIS);
  const [frentes, setFrentes] = useState(FRENTES_INICIAIS);
  const [presentes, setPresentes] = useState<Record<string, boolean>>({});
  const [filtroEq, setFiltroEq] = useState<'todas' | Situacao>('todas');
  const [buscaEq, setBuscaEq] = useState('');
  const [combustivel, setCombustivel] = useState(COMBUSTIVEL_INICIAL);
  const [compras, setCompras] = useState(COMPRAS_INICIAIS);

  const raiz = useRef<HTMLDivElement>(null);
  const atual = ABAS.find((a) => a.id === aba) ?? { id: aba, rotulo: NAV.find((n) => n.id === aba)?.rotulo ?? 'Cintravyse', resumo: 'Tela do menu real', oQueFazer: 'Esta tela entra numa próxima etapa do redesenho, no mesmo padrão.', icone: LayoutGrid, grupo: '' };

  useGSAP(
    () => {
      const r = raiz.current;
      if (!r || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .fromTo(r.querySelectorAll('[data-bloco]'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.04, clearProps: 'transform,opacity' }, 0)
        .fromTo(r.querySelectorAll('[data-card]'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, clearProps: 'transform,opacity' }, 0.05)
        .fromTo(r.querySelectorAll('[data-barra]'), { scaleX: 0 }, { scaleX: 1, duration: 0.8, stagger: 0.08 }, 0.2);
    },
    { scope: raiz, dependencies: [aba] },
  );

  // Confirma uma ação com um aviso curto que some sozinho.
  const confirmar = (texto: string) => {
    setAviso(texto);
    window.setTimeout(() => setAviso(null), 2600);
  };

  const irPara = (id: Aba) => {
    setAba(id);
    setSelecao(null);
    setMenuAberto(false);
  };

  const equipamentosFiltrados = useMemo(
    () =>
      equipamentos.filter(
        (e) => (filtroEq === 'todas' || e.situacao === filtroEq) && `${e.codigo} ${e.nome}`.toLowerCase().includes(buscaEq.trim().toLowerCase()),
      ),
    [equipamentos, filtroEq, buscaEq],
  );

  const pendentesEquipes = equipes.filter((e) => !e.lancada).length;
  const semApontamento = equipamentos.filter((e) => e.situacao === 'sem').length;
  const litrosHoje = combustivel.reduce((s, c) => s + c.litros, 0);
  const comprasAtrasadas = compras.filter((c) => c.atrasado && c.etapa < 3).length;

  // ---------- Fichas (painel lateral ou gaveta no celular) ----------
  const Ficha = (() => {
    if (!selecao) return null;
    const fechar = <button type="button" onClick={() => setSelecao(null)} aria-label="Fechar ficha" className="grid size-9 place-items-center rounded-lg hover:bg-slate-100"><X className="size-5" aria-hidden="true" /></button>;
    const bloco = (titulo: string, subtitulo: string, corpo: React.ReactNode) => (
      <div className="grid gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
            <p className="text-sm text-slate-500">{subtitulo}</p>
          </div>
          {fechar}
        </div>
        {corpo}
      </div>
    );

    if (selecao.tipo === 'painel') {
      const e = equipes.find((x) => x.id === selecao.id)!;
      return bloco(
        e.equipe,
        e.frente,
        <>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Presentes hoje</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums">{e.presentes}</dd></div>
            <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Máquinas</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums">{e.maquinas}</dd></div>
          </dl>
          {e.lancada ? (
            <Dica>Esta equipe já está lançada hoje.</Dica>
          ) : (
            <Button className="h-11 w-full bg-green-600 text-white hover:bg-green-700" onClick={() => { setEquipes((l) => l.map((x) => (x.id === e.id ? { ...x, lancada: true } : x))); confirmar(`${e.equipe} lançada.`); }}>
              <Check className="size-4" aria-hidden="true" /> Marcar como lançada
            </Button>
          )}
        </>,
      );
    }

    if (selecao.tipo === 'equipamentos') {
      const m = equipamentos.find((x) => x.codigo === selecao.id)!;
      const proxima: Situacao = m.situacao === 'man' ? 'op' : 'man';
      return bloco(
        m.nome,
        `${m.codigo} · ${m.local}`,
        <>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Horímetro</dt><dd className="mt-0.5 font-semibold tabular-nums">{nf(m.horimetro, 1)} h</dd></div>
            <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Situação</dt><dd className="mt-1"><Badge tom={m.situacao === 'op' ? 'ok' : m.situacao === 'sem' ? 'alerta' : 'neutro'}>{SITUACAO[m.situacao].rotulo}</Badge></dd></div>
          </dl>
          <div className="grid gap-2">
            <Button variant="outline" className="h-11" onClick={() => { setEquipamentos((l) => l.map((x) => (x.codigo === m.codigo ? { ...x, situacao: 'op', horimetro: x.horimetro + 8 } : x))); confirmar(`Apontamento de ${m.codigo} lançado.`); }}>
              Lançar apontamento de hoje
            </Button>
            <Button variant="ghost" className="h-11 text-green-700" onClick={() => { setEquipamentos((l) => l.map((x) => (x.codigo === m.codigo ? { ...x, situacao: proxima } : x))); confirmar(proxima === 'man' ? `${m.codigo} enviado para manutenção.` : `${m.codigo} voltou para operação.`); }}>
              {proxima === 'man' ? 'Enviar para manutenção' : 'Voltar para operação'}
            </Button>
          </div>
        </>,
      );
    }

    if (selecao.tipo === 'cronograma') {
      const f = frentes.find((x) => x.id === selecao.id)!;
      const pct = Math.min(100, Math.round((f.executado / f.meta) * 100));
      return bloco(
        f.frente,
        f.trecho,
        <>
          <div className="grid gap-2">
            <div className="flex justify-between text-sm"><span className="text-slate-500">Feito</span><span className="font-semibold tabular-nums">{nf(f.executado)} de {nf(f.meta)} m</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-green-600" style={{ width: `${pct}%` }} /></div>
            <p className="text-xs text-slate-500">Prazo: {f.prazo}</p>
          </div>
          <Button className="h-11 bg-green-600 text-white hover:bg-green-700" onClick={() => { setFrentes((l) => l.map((x) => (x.id === f.id ? { ...x, executado: Math.min(x.meta, x.executado + 50) } : x))); confirmar(`+50 m lançados em ${f.frente}.`); }}>
            <Plus className="size-4" aria-hidden="true" /> Registrar 50 m de hoje
          </Button>
        </>,
      );
    }

    if (selecao.tipo === 'compras') {
      const p = compras.find((x) => x.id === selecao.id)!;
      return bloco(
        p.item,
        p.fornecedor,
        <>
          <ol className="grid gap-2" aria-label="Etapas do pedido">
            {ETAPAS.map((nome, i) => (
              <li key={nome} className="flex items-center gap-3 text-sm">
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${i <= p.etapa ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {i < p.etapa ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                </span>
                <span className={i <= p.etapa ? 'font-medium text-slate-900' : 'text-slate-500'}>{nome}</span>
                {i === p.etapa && <span className="ml-auto text-xs text-green-700">etapa atual</span>}
              </li>
            ))}
          </ol>
          {p.etapa < 3 ? (
            <Button className="h-11 bg-green-600 text-white hover:bg-green-700" onClick={() => { setCompras((l) => l.map((x) => (x.id === p.id ? { ...x, etapa: x.etapa + 1, atrasado: false } : x))); confirmar(`Pedido avançou para: ${ETAPAS[p.etapa + 1]}.`); }}>
              Avançar para “{ETAPAS[p.etapa + 1]}”
            </Button>
          ) : (
            <Dica>Pedido entregue.</Dica>
          )}
        </>,
      );
    }
    return null;
  })();

  // ---------- Telas ----------
  const Conteudo = (() => {
    if (!IMPLEMENTADAS.includes(aba)) {
      return (
        <Cartao blocoAnimado>
          <div className="grid gap-2 p-6 text-center">
            <p className="text-sm font-semibold text-slate-900">{atual.rotulo} entra na próxima etapa</p>
            <p className="text-sm text-slate-500">Esta tela ainda não tem protótipo aprovado. Quando for redesenhada, ela segue o mesmo padrão das outras.</p>
          </div>
        </Cartao>
      );
    }
    if (aba === 'pluviometro') return <PluviometroTela />;
    if (TELAS_EXTRA.includes(aba)) return <TelaExtra aba={aba} />;
    if (aba === 'painel') {
      return (
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi rotulo="Equipamentos em operação" valor={`${equipamentos.filter((e) => e.situacao === 'op').length} de ${equipamentos.length}`} detalhe="Toque para ver a lista" onClick={() => irPara('equipamentos')} />
            <Kpi rotulo="Pessoas no canteiro" valor={String(equipes.reduce((s, e) => s + e.presentes, 0))} detalhe={`${equipes.filter((e) => e.lancada).length} de ${equipes.length} equipes lançaram`} onClick={() => irPara('presenca')} />
            <Kpi rotulo="Diesel do dia" valor={`${nf(litrosHoje)} L`} detalhe={`${combustivel.length} abastecimentos`} onClick={() => irPara('combustivel')} />
            <Kpi rotulo="Pendências" valor={String(pendentesEquipes + semApontamento + comprasAtrasadas)} detalhe="Equipes, máquinas e pedidos" alerta onClick={() => irPara('compras')} />
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Cartao blocoAnimado>
              <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Equipes de hoje</h2>
                  <p className="text-xs text-slate-500">Toque em uma equipe para lançar</p>
                </div>
                <span className="text-xs font-medium text-slate-600">{pendentesEquipes > 0 ? `${pendentesEquipes} falta lançar` : 'Tudo lançado'}</span>
              </header>
              <ul className="divide-y divide-slate-100">
                {equipes.map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => setSelecao({ tipo: 'painel', id: e.id })} data-card className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 text-left transition-colors hover:bg-slate-50 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_100px_auto]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{e.equipe}</p>
                        <p className="truncate text-xs text-slate-500">{e.frente}</p>
                      </div>
                      <p className="hidden text-sm tabular-nums text-slate-700 md:block">{e.presentes} presentes</p>
                      <p className="hidden text-sm tabular-nums text-slate-700 md:block">{e.maquinas} máquinas</p>
                      <span className="justify-self-end">
                        {e.lancada ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><CheckCircle2 className="size-3.5" aria-hidden="true" />Lançada</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20 ring-inset"><TriangleAlert className="size-3.5" aria-hidden="true" />Lançar</span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Cartao>
            <div className="grid content-start gap-3" data-bloco>
              <Cartao>
                <div className="p-5">
                  <h2 className="text-sm font-semibold text-slate-900">Pendências</h2>
                  <ul className="mt-3 grid gap-2">
                    <li><button type="button" onClick={() => irPara('equipamentos')} className="flex w-full items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-left text-sm hover:bg-slate-100">{semApontamento} máquinas sem apontamento<span className="text-green-700">Ver</span></button></li>
                    <li><button type="button" onClick={() => irPara('compras')} className="flex w-full items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-left text-sm hover:bg-slate-100">{comprasAtrasadas} pedidos atrasados<span className="text-green-700">Ver</span></button></li>
                  </ul>
                </div>
              </Cartao>
              <Cartao>
                <div className="p-5">
                  <h2 className="text-sm font-semibold text-slate-900">Chuva de hoje</h2>
                  <p className="mt-2 text-sm text-slate-600">O pluviômetro ainda não foi lançado.</p>
                  <Button variant="outline" className="mt-3 h-10 w-full" onClick={() => confirmar('Pluviômetro registrado: 0 mm (exemplo).')}>Registrar chuva</Button>
                </div>
              </Cartao>
            </div>
          </div>
        </div>
      );
    }

    if (aba === 'equipamentos') {
      const opcoes: { id: typeof filtroEq; rotulo: string; n: number }[] = [
        { id: 'todas', rotulo: 'Todas', n: equipamentos.length },
        { id: 'op', rotulo: 'Em operação', n: equipamentos.filter((e) => e.situacao === 'op').length },
        { id: 'sem', rotulo: 'Sem apontamento', n: equipamentos.filter((e) => e.situacao === 'sem').length },
        { id: 'man', rotulo: 'Em manutenção', n: equipamentos.filter((e) => e.situacao === 'man').length },
      ];
      return (
        <Cartao blocoAnimado>
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
              {opcoes.map((o) => (
                <button key={o.id} type="button" aria-pressed={filtroEq === o.id} onClick={() => setFiltroEq(o.id)} className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors ${filtroEq === o.id ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                  {o.rotulo}<span className={`tabular-nums ${filtroEq === o.id ? 'text-green-100' : 'text-slate-500'}`}>{o.n}</span>
                </button>
              ))}
            </div>
            <div className="relative md:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <Input type="search" value={buscaEq} onChange={(e) => setBuscaEq(e.target.value)} placeholder="Buscar por código ou nome" aria-label="Buscar equipamento" className="h-9 pl-9" />
            </div>
          </div>
          {equipamentosFiltrados.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">Nenhum equipamento neste filtro.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {equipamentosFiltrados.map((e) => (
                <li key={e.codigo}>
                  <button type="button" onClick={() => setSelecao({ tipo: 'equipamentos', id: e.codigo })} data-card className="grid w-full gap-1.5 px-5 py-3.5 text-left transition-colors hover:bg-slate-50 md:grid-cols-[88px_minmax(0,1.3fr)_minmax(0,1fr)_120px_150px] md:items-center md:gap-4">
                    <span className="text-xs font-semibold tracking-wide text-slate-500">{e.codigo}</span>
                    <span className="text-sm font-medium text-slate-900">{e.nome}</span>
                    <span className="text-sm text-slate-600">{e.local}</span>
                    <span className="text-sm tabular-nums text-slate-600">{nf(e.horimetro, 1)} h</span>
                    <span className="justify-self-start md:justify-self-end"><Badge tom={e.situacao === 'op' ? 'ok' : e.situacao === 'sem' ? 'alerta' : 'neutro'}>{SITUACAO[e.situacao].rotulo}</Badge></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      );
    }

    if (aba === 'cronograma') {
      return (
        <Cartao blocoAnimado>
          <header className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Metas do mês por frente</h2>
            <p className="text-xs text-slate-500">Metros feitos em relação à meta</p>
          </header>
          <ul className="divide-y divide-slate-100">
            {frentes.map((f) => {
              const pct = Math.min(100, Math.round((f.executado / f.meta) * 100));
              const atrasada = pct < 75;
              return (
                <li key={f.id}>
                  <button type="button" onClick={() => setSelecao({ tipo: 'cronograma', id: f.id })} data-card className="grid w-full gap-2.5 px-5 py-4 text-left transition-colors hover:bg-slate-50 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_120px_auto] md:items-center md:gap-6">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{f.frente}</p>
                      <p className="text-xs text-slate-500">{f.trecho}</p>
                    </div>
                    <div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div data-barra className={`h-full origin-left rounded-full ${atrasada ? 'bg-amber-500' : 'bg-green-600'}`} style={{ width: `${pct}%` }} /></div>
                      <p className="mt-1.5 text-xs tabular-nums text-slate-600">{nf(f.executado)} de {nf(f.meta)} m · {pct}%</p>
                    </div>
                    <p className="text-sm text-slate-600 md:text-right">Prazo {f.prazo}</p>
                    <span className="justify-self-start md:justify-self-end"><Badge tom={atrasada ? 'alerta' : 'ok'}>{atrasada ? 'Atrasada' : 'No prazo'}</Badge></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Cartao>
      );
    }

    if (aba === 'presenca') {
      return (
        <div className="grid gap-4" data-bloco>
          <Dica>Toque no nome para marcar quem está presente. O total de cada equipe atualiza sozinho.</Dica>
          {PRESENCA_INICIAL.map((grupo) => {
            const total = grupo.pessoas.filter((p) => presentes[p] !== false).length;
            return (
              <Cartao key={grupo.equipe}>
                <header className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-slate-900">{grupo.equipe}</h2>
                  <span className="text-sm font-medium tabular-nums text-slate-700">{total} de {grupo.pessoas.length} presentes</span>
                </header>
                <ul className="grid gap-px bg-slate-100 md:grid-cols-2">
                  {grupo.pessoas.map((p) => {
                    const ok = presentes[p] !== false;
                    return (
                      <li key={p} className="bg-white">
                        <button type="button" aria-pressed={ok} onClick={() => setPresentes((m) => ({ ...m, [p]: !ok }))} data-card className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50">
                          <span className={`min-w-0 text-sm ${ok ? 'text-slate-900' : 'text-slate-400 line-through'}`}>{p}</span>
                          <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                            {ok ? <><Check className="size-3.5" aria-hidden="true" />Presente</> : 'Faltou'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Cartao>
            );
          })}
        </div>
      );
    }

    if (aba === 'combustivel') {
      return (
        <div className="grid gap-4" data-bloco>
          <div className="grid grid-cols-2 gap-3">
            <Kpi rotulo="Litros retirados hoje" valor={`${nf(litrosHoje)} L`} detalhe={`${combustivel.length} abastecimentos`} />
            <Kpi rotulo="Maior consumo" valor="EX-01" detalhe={`${nf(combustivel.find((c) => c.equipamento.startsWith('EX'))?.litros ?? 0)} L hoje`} />
          </div>
          <Cartao>
            <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Abastecimentos de hoje</h2>
                <p className="text-xs text-slate-500">Toque em um registro para ver a ficha</p>
              </div>
              <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => { setCombustivel((l) => [...l, { id: `c${l.length + 1}`, hora: '14:00', equipamento: 'RT-04 · Retroescavadeira', litros: 120 }]); confirmar('Abastecimento de 120 L registrado (exemplo).'); }}>
                <Plus className="size-4" aria-hidden="true" /> Novo abastecimento
              </Button>
            </header>
            <ul className="divide-y divide-slate-100">
              {combustivel.map((c) => (
                <li key={c.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5">
                  <span className="text-sm tabular-nums text-slate-500">{c.hora}</span>
                  <span className="min-w-0 truncate text-sm font-medium text-slate-900">{c.equipamento}</span>
                  <span className="text-sm font-semibold tabular-nums text-slate-900">{nf(c.litros)} L</span>
                </li>
              ))}
            </ul>
          </Cartao>
        </div>
      );
    }

    // compras
    return (
      <Cartao blocoAnimado>
        <header className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Pedidos da obra</h2>
          <p className="text-xs text-slate-500">Toque em um pedido para ver a etapa e avançar</p>
        </header>
        <ul className="divide-y divide-slate-100">
          {compras.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setSelecao({ tipo: 'compras', id: p.id })} data-card className="grid w-full gap-2 px-5 py-4 text-left transition-colors hover:bg-slate-50 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] md:items-center md:gap-5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{p.item}</p>
                  <p className="truncate text-xs text-slate-500">{p.fornecedor}</p>
                </div>
                <p className="text-sm text-slate-600">Entrega até {p.prazo}</p>
                <div className="flex items-center gap-1.5" aria-label={`Etapa: ${ETAPAS[p.etapa]}`}>
                  {ETAPAS.map((_, i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= p.etapa ? 'bg-green-600' : 'bg-slate-200'}`} />
                  ))}
                </div>
                <span className="justify-self-start md:justify-self-end">
                  {p.etapa === 3 ? <Badge tom="ok">Entregue</Badge> : p.atrasado ? <Badge tom="alerta">Atrasado · {ETAPAS[p.etapa]}</Badge> : <Badge tom="info">{ETAPAS[p.etapa]}</Badge>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Cartao>
    );
  })();

  const Navegacao = (
    <nav aria-label="Menu de módulos" className="flex min-h-0 flex-1 flex-col bg-[#0c1812] text-slate-200">
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {Array.from(new Set(NAV.map((n) => n.grupo))).map((grupo) => (
          <div key={grupo} className="mb-4">
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#7d9188] uppercase">{grupo}</p>
            <ul className="grid gap-0.5">
              {NAV.filter((n) => n.grupo === grupo).map((n) => {
                const ativo = n.id === aba;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      aria-current={ativo ? 'page' : undefined}
                      onClick={() => irPara(n.id)}
                      className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors ${
                        ativo ? 'bg-[#173b2b] font-semibold text-white ring-1 ring-emerald-500/40' : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <n.icone className={`size-4 shrink-0 ${ativo ? 'text-emerald-400' : 'text-slate-400'}`} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{n.rotulo}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 px-4 py-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-600 text-xs font-semibold text-white">DB</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">Deivid Brandão</p>
          <p className="truncate text-xs text-slate-400">Administrador</p>
        </div>
        <button type="button" aria-label="Sair" className="grid size-8 place-items-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white">
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );

  return (
    <div ref={raiz} className="min-h-dvh bg-slate-50 font-[Geist_Variable,ui-sans-serif,system-ui] text-slate-900 antialiased">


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

      <div className="md:flex">
        <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 md:block"><div className="flex h-full flex-col"><div className="bg-[#0c1812] px-4 pt-4 pb-3"><MarcaProduto claro /></div>{Navegacao}</div></aside>
              <div className="flex min-w-0 flex-1 flex-col"><header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-3 backdrop-blur md:px-5">
        <button type="button" className="grid size-9 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden" aria-label="Abrir menu" onClick={() => setMenuAberto(true)}>
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <div className="md:hidden">
          <MarcaProduto />
        </div>
        <button type="button" className="ml-2 hidden h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50 md:flex">
          Rodovia Eixo Norte · Lote 2 <ChevronDown className="size-4 text-slate-400" aria-hidden="true" />
        </button>
        <div className="ml-auto flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-full bg-green-100 text-xs font-semibold text-green-800" aria-label="Usuário de exemplo">DS</span>
        </div>
      </header>

        <main className="min-w-0 px-4 pt-5 pb-28 md:px-8 md:pt-7 md:pb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4" data-bloco>
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight">{atual.rotulo}</h1>
              <p className="mt-1 text-sm text-slate-500">{atual.resumo}</p>
            </div>
            <div className="flex w-full gap-2 md:w-auto">
              <Button variant="outline" className="flex-1 md:flex-none"><Download className="size-4" aria-hidden="true" />Exportar</Button>
            </div>
          </div>
          <div className="mb-4" data-bloco>
            <p className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700"><span className="font-semibold text-slate-900">O que fazer aqui: </span>{atual.oQueFazer}</p>
          </div>

          <div className={`grid gap-5 ${selecao ? 'xl:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
            <div className="min-w-0" data-bloco>{Conteudo}</div>
            {selecao && (
              <>
                <aside className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:block" aria-label="Ficha">{Ficha}</aside>
                <div className="fixed inset-x-0 bottom-0 z-30 max-h-[75dvh] overflow-y-auto rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl xl:hidden" role="dialog" aria-label="Ficha">{Ficha}</div>
              </>
            )}
          </div>
        </main></div>
      </div>

      {aviso && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg md:bottom-6">
          <CheckCircle2 className="size-4 shrink-0 text-green-300" aria-hidden="true" />{aviso}
        </div>
      )}

      <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 gap-1 border-t border-slate-200 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        {(['painel', 'equipamentos', 'presenca', 'compras'] as Aba[]).map((id) => {
          const a = ABAS.find((x) => x.id === id)!;
          return (
            <button key={id} type="button" aria-current={aba === id ? 'page' : undefined} onClick={() => irPara(id)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium ${aba === id ? 'bg-green-50 text-green-800' : 'text-slate-500'}`}>
              <a.icone className="size-5" aria-hidden="true" />
              {id === 'painel' ? 'Painel' : id === 'equipamentos' ? 'Máquinas' : id === 'presenca' ? 'Presença' : 'Compras'}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
