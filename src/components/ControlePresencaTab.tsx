import { useEffect, useMemo, useRef, useState, type KeyboardEvent as TeclaReact } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { NomeComAvatar } from './perfil/NomeComAvatar';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileSpreadsheet,
  FileText,
  History,
  Link2,
  Radio,
  RotateCcw,
  Search,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog, PageHeader } from '../shared/ui';
import { AbasDaTela, idDaAba, type ItemDasAbas } from '../shared/ui/AbasDaTela';
import { VoltarAosRelatorios, type ModoRelatorio } from '../shared/ui/RelatorioNaAba';
import { TelaCheia } from '../shared/ui/TelaCheia';
import { MaisAcoes } from '../shared/ui/MaisAcoes';
import LinkPresenca from './cadastros/LinkPresenca';
import { TabelaPadrao, type ColunaTabela } from '../shared/ui/TabelaPadrao';
import { readableTeamText, recoverTeamGroups, teamRecordMatches } from '../utils/teamIdentity';
import type { SituacaoLancada } from '../utils/presencaManual';
import RelatoriosPresenca from './presenca/RelatoriosPresenca';
import { addCorporateSummarySheet, configureCorporateWorkbook, createCorporateWorkbook, downloadCorporateWorkbook, styleCorporateWorksheet } from '../utils/excelCorporate';
import { generateUniversalPdfReport } from '../utils/universalPdfReport';
import { useAtalhoNovo } from '../shared/hooks/useAtalhoNovo';
import type {
  Empresa,
  Funcionario,
  GrupoEquipe,
  HistoricoPresenca,
  ObraLocal,
  PresencaApontamento,
  PresencaStatus,
} from '../types';

const STATUS_PRINCIPAIS: PresencaStatus[] = ['Presente', 'Ausente', 'Atestado', 'Falta justificada'];
const OUTRAS_SITUACOES: PresencaStatus[] = [
  'Atraso',
  'Saída antecipada',
  'Férias',
  'Baixada',
  'Recesso',
  'Afastado',
  'Desligado',
  'Outro',
];
const STATUS_OPTIONS: PresencaStatus[] = [...STATUS_PRINCIPAIS, ...OUTRAS_SITUACOES];

const STATUS_STYLES: Record<PresencaStatus, string> = {
  Presente: 'border-emerald-200 bg-emerald-50 text-[#176b4d]',
  Atraso: 'border-amber-200 bg-amber-50 text-[#c2410c]',
  'Saída antecipada': 'border-amber-200 bg-amber-50 text-[#c2410c]',
  Ausente: 'border-rose-200 bg-rose-50 text-rose-700',
  'Falta justificada': 'border-amber-200 bg-amber-50 text-[#c2410c]',
  Atestado: 'border-sky-200 bg-sky-50 text-sky-700',
  Férias: 'border-stone-200 bg-stone-100 text-stone-700',
  Baixada: 'border-stone-200 bg-stone-100 text-stone-700',
  Recesso: 'border-stone-200 bg-stone-100 text-stone-700',
  Afastado: 'border-orange-200 bg-orange-50 text-[#c2410c]',
  Desligado: 'border-slate-300 bg-slate-100 text-slate-700',
  Outro: 'border-slate-200 bg-slate-100 text-slate-700',
};

const PANEL = 'rounded-xl border border-slate-200 bg-white';
const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--renea-focus)';
const ROTULO_CAMPO = 'block text-xs font-bold text-[#5b6870]';
const FIELD = 'min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#176b4d] focus:ring-2 focus:ring-[#176b4d]/15 lg:min-h-9';
const SECONDARY_BUTTON = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:border-[#176b4d] hover:text-[#176b4d] disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-9 ${FOCO}`;
const PRIMARY_BUTTON = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#176b4d] px-4 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-9 ${FOCO}`;

const CHAVE_ULTIMA_EQUIPE = 'renea_presenca_equipe_aberta';

const lerUltimaEquipe = () => {
  try { return window.localStorage.getItem(CHAVE_ULTIMA_EQUIPE); } catch { return null; }
};
const guardarUltimaEquipe = (id: string) => {
  try { window.localStorage.setItem(CHAVE_ULTIMA_EQUIPE, id); } catch { /* sem armazenamento */ }
};

interface ControlePresencaTabProps {
  empresas: Empresa[];
  funcionarios: Funcionario[];
  obras: ObraLocal[];
  canteiros?: readonly string[];
  gruposEquipe: GrupoEquipe[];
  presencasLink: PresencaApontamento[];
  historicoPresencas: HistoricoPresenca[];
  onUpdatePresencaLink: (id: string, status: PresencaStatus, observacao: string, motivo: string) => void;
  onLancarPresencaManual?: (
    grupo: GrupoEquipe,
    data: string,
    situacoes: SituacaoLancada[],
    observacaoDia: string,
  ) => void;
  presencasInativas?: PresencaApontamento[];
  onInativarPresencaLink?: (ids: string[]) => void;
  onReativarPresencaLink?: (ids: string[]) => void;
  onResetPresencaDia?: (grupoId: string, data: string) => Promise<{ success: boolean; message: string }>;
  pendingPublicSubmissionsCount?: number;
  onRestorePresenceHistory?: () => Promise<{ success: boolean; message: string }>;
  relatorio?: ModoRelatorio;
  ehAdmin?: boolean;
  onSalvarLinkDaEquipe?: (grupo: GrupoEquipe) => void;
  onGerenciarEquipes?: () => void;
}

type View = 'ao-vivo' | 'relatorios' | 'registros' | 'historico' | 'link';

const localToday = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

const safeText = readableTeamText;
const safeIds = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && Boolean(item)) : [];

const normalizeGroup = (group: GrupoEquipe): GrupoEquipe => ({
  ...group,
  id: safeText(group?.id),
  nome: safeText(group?.nome),
  responsavel: safeText(group?.responsavel),
  frenteServico: safeText(group?.frenteServico),
  obraId: safeText(group?.obraId),
  funcionarioIds: safeIds(group?.funcionarioIds),
  funcionarioMatriculas: safeIds(group?.funcionarioMatriculas),
  token: safeText(group?.token),
  tokenGeral: safeText(group?.tokenGeral) || undefined,
  status: group?.status === 'inativo' ? 'inativo' : 'ativo',
  linkAtivo: group?.linkAtivo !== false,
  createdAt: safeText(group?.createdAt),
  updatedAt: safeText(group?.updatedAt),
});

const normalizeRecord = (record: PresencaApontamento): PresencaApontamento => ({
  ...record,
  id: safeText(record?.id),
  data: safeText(record?.data),
  horaEnvio: safeText(record?.horaEnvio),
  grupoId: safeText(record?.grupoId),
  grupoNome: safeText(record?.grupoNome),
  responsavel: safeText(record?.responsavel),
  frenteServico: safeText(record?.frenteServico),
  funcionarioId: safeText(record?.funcionarioId),
  funcionarioNome: safeText(record?.funcionarioNome),
  funcao: safeText(record?.funcao),
  observacao: safeText(record?.observacao),
  status: STATUS_OPTIONS.includes(record?.status) ? record.status : 'Outro',
});

const duplicateKey = (record: PresencaApontamento) => `${record.grupoId}|${record.data}|${record.funcionarioId}`;
const dataBr = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '');

const quandoBr = (valor: string) => {
  const data = new Date(valor);
  if (!valor || Number.isNaN(data.getTime())) return valor || '—';
  return data.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export default function ControlePresencaTab({
  empresas = [],
  funcionarios = [],
  gruposEquipe = [],
  presencasLink = [],
  historicoPresencas = [],
  onUpdatePresencaLink,
  onLancarPresencaManual,
  presencasInativas = [],
  onInativarPresencaLink,
  onReativarPresencaLink,
  onResetPresencaDia,
  pendingPublicSubmissionsCount = 0,
  onRestorePresenceHistory,
  relatorio,
  onGerenciarEquipes,
  ehAdmin = false,
  onSalvarLinkDaEquipe,
}: ControlePresencaTabProps) {
  const today = localToday();
  const safeFuncionarios = useMemo(() => (Array.isArray(funcionarios) ? funcionarios : []).filter(Boolean), [funcionarios]);
  const safeEmpresas = useMemo(() => (Array.isArray(empresas) ? empresas : []).filter(Boolean), [empresas]);
  const safeRecords = useMemo(() => (Array.isArray(presencasLink) ? presencasLink : []).filter(Boolean).map(normalizeRecord), [presencasLink]);
  const inativos = useMemo(() => (Array.isArray(presencasInativas) ? presencasInativas : []).filter(Boolean).map(normalizeRecord), [presencasInativas]);
  const safeGroups = useMemo(() => recoverTeamGroups(
    (Array.isArray(gruposEquipe) ? gruposEquipe : []).filter(Boolean).map(normalizeGroup),
    safeRecords,
    safeFuncionarios,
  ), [gruposEquipe, safeFuncionarios, safeRecords]);
  const safeHistory = useMemo(() => (Array.isArray(historicoPresencas) ? historicoPresencas : []).filter(Boolean), [historicoPresencas]);

  const [view, setView] = useState<View>(relatorio ? 'relatorios' : 'ao-vivo');
  const [referenceDate, setReferenceDate] = useState(today);
  const [buscaEquipe, setBuscaEquipe] = useState('');
  const [equipeAbertaId, setEquipeAbertaId] = useState<string>('');
  const [observacaoDia, setObservacaoDia] = useState('');
  const [situacoesLancadas, setSituacoesLancadas] = useState<Record<string, SituacaoLancada>>({});

  const [recordDate, setRecordDate] = useState(today);
  const [recordGroup, setRecordGroup] = useState('todos');
  const [recordStatus, setRecordStatus] = useState<'todos' | PresencaStatus>('todos');
  const [recordSearch, setRecordSearch] = useState('');
  const [feedback, setFeedback] = useState('');
  const [editingRecord, setEditingRecord] = useState<PresencaApontamento | null>(null);
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);
  const [verInativos, setVerInativos] = useState(false);
  const [desfazerInativacao, setDesfazerInativacao] = useState<string[]>([]);
  const [editStatus, setEditStatus] = useState<PresencaStatus>('Presente');
  const [editObservation, setEditObservation] = useState('');
  const [editReason, setEditReason] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [confirmandoInativacao, setConfirmandoInativacao] = useState(false);
  const [resumoZerarDia, setResumoZerarDia] = useState<{ equipe: string; quantos: number } | null>(null);
  const [restoringHistory, setRestoringHistory] = useState(false);

  const tabRef = useRef<HTMLElement>(null);
  const buscaEquipeRef = useRef<HTMLInputElement>(null);
  const buscaRegistrosRef = useRef<HTMLInputElement>(null);
  const listaEquipesRef = useRef<HTMLUListElement>(null);
  const painelDetalheRef = useRef<HTMLElement>(null);

  const activeGroups = useMemo(
    () => safeGroups.filter(group => group.status === 'ativo' && group.linkAtivo),
    [safeGroups],
  );
  const dayRecords = useMemo(() => safeRecords.filter(record => record.data === referenceDate), [referenceDate, safeRecords]);
  const employeeById = useMemo(() => new Map(safeFuncionarios.map(employee => [employee.id, employee])), [safeFuncionarios]);

  const teamRows = useMemo(() => activeGroups.map(group => {
    const records = dayRecords.filter(record => teamRecordMatches(group, record));
    return {
      group,
      records,
      sent: records.length > 0,
      present: records.filter(record => record.status === 'Presente').length,
      absent: records.filter(record => record.status === 'Ausente').length,
      total: Math.max(group.funcionarioIds.length, records.length),
      updatedAt: [...records].sort((a, b) => b.horaEnvio.localeCompare(a.horaEnvio))[0]?.horaEnvio || '',
    };
  }), [activeGroups, dayRecords]);

  const visiveis = useMemo(() => {
    const termo = buscaEquipe.trim().toLocaleLowerCase('pt-BR');
    if (!termo) return teamRows;
    return teamRows.filter(({ group }) => `${group.nome} ${group.responsavel} ${group.frenteServico}`.toLocaleLowerCase('pt-BR').includes(termo));
  }, [buscaEquipe, teamRows]);

  const pendentesVisiveis = useMemo(() => visiveis.filter(r => !r.sent), [visiveis]);
  const enviadasVisiveis = useMemo(() => visiveis.filter(r => r.sent), [visiveis]);
  const pendingGroups = useMemo(() => teamRows.filter(r => !r.sent).map(r => r.group), [teamRows]);

  const selecionarEquipe = (grupoId: string, data = referenceDate) => {
    setEquipeAbertaId(grupoId);
    if (grupoId) guardarUltimaEquipe(grupoId);
    const registrosDia = safeRecords.filter(r => r.data === data);
    const grupo = safeGroups.find(item => item.id === grupoId);
    const daEquipe = registrosDia.filter(item => grupo ? teamRecordMatches(grupo, item) : item.grupoId === grupoId);
    const jaApontado = new Map(daEquipe.map(item => [item.funcionarioId, item]));
    const inicial: Record<string, SituacaoLancada> = {};
    const idsBase = grupo?.funcionarioIds?.length ? grupo.funcionarioIds : daEquipe.map(item => item.funcionarioId);
    idsBase.forEach(id => {
      const atual = jaApontado.get(id);
      if (atual) inicial[id] = { funcionarioId: id, status: atual.status, observacao: atual.observacao };
    });
    setSituacoesLancadas(inicial);
    setObservacaoDia('');
  };

  // Abre a última equipe usada (ou a primeira pendente / primeira ativa) ao entrar ou trocar de data.
  useEffect(() => {
    if (!activeGroups.length) return;
    const existe = activeGroups.some(g => g.id === equipeAbertaId);
    if (existe) {
      selecionarEquipe(equipeAbertaId, referenceDate);
      return;
    }
    const ultima = lerUltimaEquipe();
    const inicial = activeGroups.find(g => g.id === ultima)
      ?? pendingGroups[0]
      ?? activeGroups[0];
    if (inicial) selecionarEquipe(inicial.id, referenceDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGroups, referenceDate]);

  const irParaPrimeiraPendente = () => {
    if (view !== 'ao-vivo') setView('ao-vivo');
    const alvo = pendingGroups[0] ?? activeGroups[0];
    if (alvo) selecionarEquipe(alvo.id, referenceDate);
    window.requestAnimationFrame(() => {
      painelDetalheRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    });
  };

  // N seleciona a primeira equipe pendente e foca o painel de lançamento.
  useAtalhoNovo(irParaPrimeiraPendente, Boolean(onLancarPresencaManual) && !editingRecord);

  const equipeAbertaRow = useMemo(
    () => teamRows.find(r => r.group.id === equipeAbertaId) ?? null,
    [equipeAbertaId, teamRows],
  );
  const grupoAberto = equipeAbertaRow?.group ?? null;

  const pessoasDaEquipe = useMemo(() => {
    if (!grupoAberto) return [];
    const doCadastro = (grupoAberto.funcionarioIds || [])
      .map(id => employeeById.get(id))
      .filter((pessoa): pessoa is Funcionario => Boolean(pessoa));
    if (doCadastro.length > 0) return doCadastro;
    // Se a equipe veio recuperada dos envios sem funcionarioIds populados, monta a partir dos registros do dia.
    return (equipeAbertaRow?.records ?? []).map(rec => ({
      id: rec.funcionarioId,
      nome: rec.funcionarioNome,
      cargo: rec.funcao,
      matricula: '',
      empresaId: '',
      status: 'ATIVO',
    } as Funcionario));
  }, [employeeById, equipeAbertaRow, grupoAberto]);

  const conferidosCount = useMemo(
    () => pessoasDaEquipe.filter(pessoa => Boolean(situacoesLancadas[pessoa.id]?.status)).length,
    [pessoasDaEquipe, situacoesLancadas],
  );

  const salvarLancamentoNaTela = () => {
    if (!onLancarPresencaManual || !grupoAberto || conferidosCount === 0) return;
    onLancarPresencaManual(
      grupoAberto,
      referenceDate,
      Object.values(situacoesLancadas).filter(item => item.status),
      observacaoDia,
    );
    setFeedback(`Presença de ${grupoAberto.nome} salva pelo painel.`);
  };

  const marcarTodosPresentes = () => {
    const proximo: Record<string, SituacaoLancada> = { ...situacoesLancadas };
    pessoasDaEquipe.forEach(pessoa => {
      proximo[pessoa.id] = {
        funcionarioId: pessoa.id,
        status: 'Presente',
        observacao: proximo[pessoa.id]?.observacao ?? '',
      };
    });
    setSituacoesLancadas(proximo);
  };

  // Atalhos de teclado da aba: "/", Ctrl+S e Esc.
  const salvarRef = useRef(salvarLancamentoNaTela);
  salvarRef.current = salvarLancamentoNaTela;

  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      const alvo = evento.target as HTMLElement | null;
      const digitando = !!alvo && (['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName) || alvo.isContentEditable);

      if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && evento.key.toLowerCase() === 's') {
        if (view === 'ao-vivo' && !editingRecord) {
          evento.preventDefault();
          salvarRef.current();
        }
        return;
      }

      if (evento.key === 'Escape') {
        if (editingRecord) {
          evento.preventDefault();
          setEditingRecord(null);
          return;
        }
        if (alvo === buscaEquipeRef.current && buscaEquipe) {
          evento.preventDefault();
          setBuscaEquipe('');
          return;
        }
        if (alvo === buscaRegistrosRef.current && recordSearch) {
          evento.preventDefault();
          setRecordSearch('');
        }
        return;
      }

      if (evento.key === '/' && !digitando && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
        if (view === 'ao-vivo') {
          evento.preventDefault();
          buscaEquipeRef.current?.focus();
        } else if (view === 'registros') {
          evento.preventDefault();
          buscaRegistrosRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [buscaEquipe, editingRecord, recordSearch, view]);

  const andarNaListaEquipes = (evento: TeclaReact<HTMLElement>) => {
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
    const itens = Array.from(listaEquipesRef.current?.querySelectorAll<HTMLButtonElement>('[data-equipe-item]') ?? []);
    if (!itens.length) return;
    evento.preventDefault();
    const atual = itens.indexOf(document.activeElement as HTMLButtonElement);
    const proximo = atual === -1
      ? (evento.key === 'ArrowDown' ? 0 : itens.length - 1)
      : Math.min(itens.length - 1, Math.max(0, atual + (evento.key === 'ArrowDown' ? 1 : -1)));
    itens[proximo].focus();
  };

  const abrirPelaBuscaEquipe = (evento: TeclaReact<HTMLInputElement>) => {
    const primeira = pendentesVisiveis[0] ?? enviadasVisiveis[0];
    if (evento.key === 'Enter' && primeira) {
      evento.preventDefault();
      selecionarEquipe(primeira.group.id, referenceDate);
    } else {
      andarNaListaEquipes(evento);
    }
  };

  const duplicateKeys = useMemo(() => {
    const counts = new Map<string, number>();
    safeRecords.forEach(record => counts.set(duplicateKey(record), (counts.get(duplicateKey(record)) || 0) + 1));
    return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([key]) => key));
  }, [safeRecords]);

  const metrics = useMemo(() => {
    const planned = teamRows.reduce((acc, row) => acc + row.total, 0);
    const present = dayRecords.filter(record => record.status === 'Presente').length;
    const absent = dayRecords.filter(record => record.status === 'Ausente').length;
    const justified = dayRecords.filter(record => ['Falta justificada', 'Atestado'].includes(record.status)).length;
    return {
      planned,
      present,
      absent,
      justified,
      pending: pendingGroups.length,
    };
  }, [dayRecords, pendingGroups.length, teamRows]);

  useGSAP(() => {
    const scope = tabRef.current;
    if (!scope || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const alvos = scope.querySelectorAll('[data-presenca-entrada], [data-linha-lista]');
    if (!alvos.length) return;
    gsap.fromTo(
      alvos,
      { opacity: 0.65, y: 4 },
      { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out', clearProps: 'transform,opacity' },
    );
  }, { scope: tabRef, dependencies: [view, equipeAbertaId] });

  const filteredRecords = useMemo(() => {
    const query = recordSearch.trim().toLocaleLowerCase('pt-BR');
    return (verInativos ? inativos : safeRecords)
      .filter(record => !recordDate || record.data === recordDate)
      .filter(record => recordGroup === 'todos' || record.grupoId === recordGroup)
      .filter(record => recordStatus === 'todos' || record.status === recordStatus)
      .filter(record => !query || [record.funcionarioNome, record.funcao, record.responsavel, record.frenteServico]
        .some(value => value.toLocaleLowerCase('pt-BR').includes(query)))
      .sort((a, b) => `${b.data} ${b.horaEnvio}`.localeCompare(`${a.data} ${a.horaEnvio}`));
  }, [inativos, recordDate, recordGroup, recordSearch, recordStatus, safeRecords, verInativos]);

  const zerarDia = async () => {
    if (!onResetPresencaDia || recordGroup === 'todos' || resetBusy) return;
    const equipe = safeGroups.find(group => group.id === recordGroup);
    const quantos = safeRecords.filter(item => item.grupoId === recordGroup && item.data === recordDate).length;
    setResumoZerarDia({ equipe: equipe?.nome || recordGroup, quantos });
  };

  const confirmarZerarDia = async () => {
    if (!onResetPresencaDia || recordGroup === 'todos' || resetBusy) return;
    setResumoZerarDia(null);
    setResetBusy(true);
    try {
      const resposta = await onResetPresencaDia(recordGroup, recordDate);
      setFeedback(resposta.message);
    } finally {
      setResetBusy(false);
    }
  };

  const restoreHistory = async () => {
    if (!onRestorePresenceHistory || restoringHistory) return;
    setRestoringHistory(true);
    try {
      const resposta = await onRestorePresenceHistory();
      setFeedback(resposta.message);
    } finally {
      setRestoringHistory(false);
    }
  };

  const exportExcelRecords = async (records: PresencaApontamento[], reportDate: string, reportTitle: string) => {
    try {
      const workbook = await createCorporateWorkbook();
      configureCorporateWorkbook(workbook, reportTitle);
      const sheet = workbook.addWorksheet('Presença');
      sheet.columns = [
        { header: 'Data', key: 'data', width: 14 },
        { header: 'Equipe', key: 'equipe', width: 24 },
        { header: 'Responsável', key: 'responsavel', width: 26 },
        { header: 'Frente', key: 'frente', width: 28 },
        { header: 'Colaborador', key: 'colaborador', width: 34 },
        { header: 'Função', key: 'funcao', width: 28 },
        { header: 'Status', key: 'status', width: 20 },
        { header: 'Observação', key: 'observacao', width: 36 },
        { header: 'Horário', key: 'horario', width: 12 },
      ];
      records.forEach(record => sheet.addRow([
        record.data, record.grupoNome, record.responsavel, record.frenteServico,
        record.funcionarioNome, record.funcao, record.status, record.observacao, record.horaEnvio,
      ]));
      styleCorporateWorksheet(sheet, { title: reportTitle, headerRow: 1, lastColumn: 9, recordCount: records.length });
      addCorporateSummarySheet(workbook, reportTitle, [
        ['Registros exportados', records.length],
        ['Presentes', records.filter(record => record.status === 'Presente').length],
        ['Ausentes', records.filter(record => record.status === 'Ausente').length],
        ['Data de referência', reportDate.split('-').reverse().join('/')],
      ]);
      await downloadCorporateWorkbook(workbook, `RENEA_situacao_diaria_${reportDate}.xlsx`);
    } catch (error) {
      console.error('Falha ao exportar Excel de presença:', error);
      setFeedback('Não foi possível gerar o Excel agora. Verifique a conexão e tente novamente.');
    }
  };

  const exportPdfRecords = async (records: PresencaApontamento[], reportDate: string, reportTitle: string, pendingCount: number) => {
    try {
      await generateUniversalPdfReport({
        title: reportTitle,
        subtitle: 'Efetivo recebido diretamente das equipes de campo',
        company: 'RENEA INFRAESTRUTURA · Sistema Integrado de Gestão Operacional',
        orientation: 'landscape',
        fileName: `RENEA_situacao_diaria_${reportDate}.pdf`,
        period: reportDate,
        filters: [recordGroup === 'todos' ? 'Todas as equipes' : `Equipe: ${recordGroup}`, recordStatus === 'todos' ? 'Todos os status' : `Status: ${recordStatus}`],
        summary: [
          { label: 'Registros', value: records.length },
          { label: 'Presentes', value: records.filter(record => record.status === 'Presente').length },
          { label: 'Ausentes', value: records.filter(record => record.status === 'Ausente').length },
          { label: 'Equipes pendentes', value: pendingCount },
        ],
        columns: [
          { header: 'Data', dataKey: 'data' },
          { header: 'Equipe', dataKey: 'equipe' },
          { header: 'Responsável', dataKey: 'responsavel' },
          { header: 'Frente', dataKey: 'frente' },
          { header: 'Colaborador', dataKey: 'colaborador' },
          { header: 'Função', dataKey: 'funcao' },
          { header: 'Status', dataKey: 'status' },
          { header: 'Observação', dataKey: 'observacao' },
          { header: 'Horário', dataKey: 'horario' },
        ],
        rows: records.map(record => ({
          data: record.data,
          equipe: record.grupoNome,
          responsavel: record.responsavel,
          frente: record.frenteServico,
          colaborador: record.funcionarioNome,
          funcao: record.funcao,
          status: record.status,
          observacao: record.observacao,
          horario: record.horaEnvio,
        })),
      });
    } catch (error) {
      console.error('Falha ao exportar PDF de presença:', error);
      setFeedback('Não foi possível gerar o PDF agora. Verifique a conexão e tente novamente.');
    }
  };

  const exportExcel = () => exportExcelRecords(filteredRecords, recordDate || today, 'Relatório de presença');
  const exportPdf = () => exportPdfRecords(filteredRecords, recordDate || today, 'Relatório de presença', pendingGroups.length);

  const openRecordEditor = (record: PresencaApontamento) => {
    setEditingRecord(record);
    setEditStatus(record.status);
    setEditObservation(record.observacao);
    setEditReason('');
  };

  const saveRecordEdit = () => {
    if (!editingRecord || !editReason.trim()) return;
    onUpdatePresencaLink(editingRecord.id, editStatus, editObservation, editReason.trim());
    setEditingRecord(null);
    setFeedback('Presença atualizada com histórico de auditoria.');
  };

  const deleteSelectedRecords = () => {
    if (selectedRecordIds.length === 0) return;
    setConfirmandoInativacao(true);
  };

  const confirmarInativacaoRegistros = () => {
    onInativarPresencaLink?.(selectedRecordIds);
    setFeedback(`${selectedRecordIds.length} registro(s) de presença inativado(s). Eles ficam em "Inativados" e podem voltar.`);
    setDesfazerInativacao(selectedRecordIds);
    setSelectedRecordIds([]);
    setConfirmandoInativacao(false);
  };

  const reativarRegistros = (ids: string[]) => {
    if (ids.length === 0) return;
    onReativarPresencaLink?.(ids);
    setFeedback(`${ids.length} registro(s) de presença reativado(s).`);
    setDesfazerInativacao([]);
    setSelectedRecordIds([]);
  };

  const alternarInativos = () => {
    setVerInativos(atual => !atual);
    setSelectedRecordIds([]);
  };

  const navItems: ReadonlyArray<ItemDasAbas<View>> = [
    { id: 'ao-vivo', rotulo: 'Ao vivo', icone: Radio },
    { id: 'registros', rotulo: 'Registros', icone: FileSpreadsheet },
    { id: 'historico', rotulo: 'Histórico', icone: History },
  ];

  const telaFixa = view === 'ao-vivo' || view === 'registros' || view === 'historico';
  const nomeDoHistorico = (item: HistoricoPresenca) => safeText(employeeById.get(item.funcionarioId)?.nome) || item.funcionarioId;
  const todosFiltradosMarcados = filteredRecords.length > 0 && filteredRecords.every(record => selectedRecordIds.includes(record.id));
  const marcados = useMemo(() => new Set(selectedRecordIds), [selectedRecordIds]);

  const colunasRegistros: ColunaTabela<PresencaApontamento>[] = [
    {
      chave: 'data',
      titulo: 'Data',
      larguraMinima: 150,
      valorOrdenacao: record => `${record.data} ${record.horaEnvio}`,
      dica: record => `${dataBr(record.data)} ${record.horaEnvio || ''}`.trim(),
      render: record => (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="tabular-nums"><strong className="font-bold text-slate-900">{dataBr(record.data)}</strong> {record.horaEnvio || '--:--'}</span>
          {duplicateKeys.has(duplicateKey(record)) && <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-1.5 py-0.5 text-xs font-bold text-rose-800"><AlertTriangle className="h-3 w-3" aria-hidden="true" /> Duplicado</span>}
        </span>
      ),
    },
    {
      chave: 'colaborador',
      titulo: 'Colaborador',
      larguraMinima: 200,
      valorOrdenacao: record => record.funcionarioNome,
      dica: record => [record.funcionarioNome, record.funcao].filter(Boolean).join(' · '),
      render: record => (
        <>
          <span className="font-bold text-slate-900">{record.funcionarioNome || 'Colaborador não informado'}</span>
          <span className="text-[#5b6870]"> · {record.funcao || 'Função não informada'}</span>
        </>
      ),
    },
    {
      chave: 'equipe',
      titulo: 'Equipe',
      larguraMinima: 180,
      valorOrdenacao: record => record.grupoNome,
      dica: record => [record.grupoNome, record.responsavel, record.frenteServico].filter(Boolean).join(' · '),
      render: record => (
        <>
          <span className="font-semibold text-slate-900">{record.grupoNome || 'Equipe não informada'}</span>
          {(record.responsavel || record.frenteServico) && <span className="text-[#5b6870]"> · {[record.responsavel, record.frenteServico].filter(Boolean).join(' · ')}</span>}
        </>
      ),
    },
    {
      chave: 'situacao',
      titulo: 'Situação',
      larguraMinima: 130,
      valorOrdenacao: record => record.status,
      dica: record => record.status,
      render: record => <span className={`inline-flex whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-bold ${STATUS_STYLES[record.status] || STATUS_STYLES.Outro}`}>{record.status}</span>,
    },
    {
      chave: 'observacao',
      titulo: 'Observação',
      larguraMinima: 160,
      render: record => record.observacao || '—',
      dica: record => record.observacao || undefined,
    },
  ];

  const colunasHistorico: ColunaTabela<HistoricoPresenca>[] = [
    { chave: 'data', titulo: 'Dia', larguraMinima: 100, valorOrdenacao: item => item.data, render: item => <span className="tabular-nums">{item.data.includes('-') ? dataBr(item.data) : item.data}</span> },
    { chave: 'colaborador', titulo: 'Colaborador', larguraMinima: 180, valorOrdenacao: item => nomeDoHistorico(item), render: item => <span className="font-bold text-slate-900">{nomeDoHistorico(item)}</span> },
    {
      chave: 'alteracao',
      titulo: 'Alteração',
      larguraMinima: 200,
      dica: item => `${item.valorAnterior} → ${item.valorNovo}`,
      render: item => (
        <span><span className="text-rose-700">{item.valorAnterior}</span> <ArrowRight className="mx-0.5 inline h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">para</span> <span className="font-bold text-[#176b4d]">{item.valorNovo}</span></span>
      ),
    },
    { chave: 'motivo', titulo: 'Motivo', larguraMinima: 180, render: item => item.motivo || '—', dica: item => item.motivo || undefined },
    { chave: 'editadoPor', titulo: 'Quem alterou', larguraMinima: 140, valorOrdenacao: item => item.editadoPor, render: item => <NomeComAvatar nome={item.editadoPor} /> },
    { chave: 'editadoEm', titulo: 'Quando', larguraMinima: 140, valorOrdenacao: item => item.editadoEm, render: item => <span className="tabular-nums">{quandoBr(item.editadoEm)}</span> },
  ];

  const aviso = feedback ? (
    <div role="status" className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-slate-900">
      <span className="min-w-0 flex-1">{feedback}</span>
      {desfazerInativacao.length > 0 && <button type="button" onClick={() => reativarRegistros(desfazerInativacao)} className={`${SECONDARY_BUTTON} shrink-0`} data-testid="presenca-desfazer"><Undo2 className="h-4 w-4" aria-hidden="true" />Desfazer</button>}
      <button type="button" onClick={() => { setFeedback(''); setDesfazerInativacao([]); }} aria-label="Fechar mensagem" className={`grid size-11 shrink-0 place-items-center rounded-lg hover:bg-emerald-100 lg:size-9 ${FOCO}`}><X className="h-4 w-4" aria-hidden="true" /></button>
    </div>
  ) : null;

  const faixaAoVivo = (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#f7f8f6] px-3.5 py-2" data-testid="presenca-faixa-dia">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
        <span>
          <span className="text-[#5b6870]">Presentes </span>
          <strong className="text-sm font-bold tabular-nums text-[#176b4d]">{metrics.present}</strong>
          {metrics.planned > 0 && <span className="tabular-nums text-[#5b6870]">/{metrics.planned}</span>}
        </span>
        <span>
          <span className="text-[#5b6870]">Ausentes </span>
          <strong className={`text-sm font-bold tabular-nums ${metrics.absent > 0 ? 'text-[#c2410c]' : 'text-slate-900'}`}>{metrics.absent}</strong>
        </span>
        <span>
          <span className="text-[#5b6870]">Justificados </span>
          <strong className="text-sm font-bold tabular-nums text-slate-900">{metrics.justified}</strong>
        </span>
        <span>
          <span className="text-[#5b6870]">Pendentes </span>
          <strong className={`text-sm font-bold tabular-nums ${metrics.pending > 0 ? 'text-[#c2410c]' : 'text-[#176b4d]'}`}>{metrics.pending}</strong>
          <span className="tabular-nums text-[#5b6870]">/{activeGroups.length}</span>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#5b6870]">
          <span>Dia</span>
          <input
            type="date"
            value={referenceDate}
            onChange={event => {
              setReferenceDate(event.target.value);
              setRecordDate(event.target.value);
            }}
            max={today}
            className={`${FIELD} w-auto text-xs`}
            aria-label="Dia da presença"
          />
        </label>
        {onGerenciarEquipes && (
          <button
            type="button"
            onClick={onGerenciarEquipes}
            className={`inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[#176b4d] hover:underline lg:min-h-8 ${FOCO}`}
            data-testid="presenca-gerenciar-equipes"
          >
            Gerenciar equipes <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  const faixaRegistros = (
    <div className={`${PANEL} space-y-3 p-3`}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[170px_minmax(0,220px)_minmax(0,200px)_minmax(0,1fr)]">
        <label className="space-y-1">
          <span className={ROTULO_CAMPO}>Dia</span>
          <input type="date" value={recordDate} onChange={event => setRecordDate(event.target.value)} className={FIELD} aria-describedby="presenca-dia-dica" />
        </label>
        <label className="space-y-1">
          <span className={ROTULO_CAMPO}>Equipe</span>
          <select value={recordGroup} onChange={event => setRecordGroup(event.target.value)} className={FIELD}><option value="todos">Todas as equipes</option>{safeGroups.map(group => <option key={group.id} value={group.id}>{group.nome}</option>)}</select>
        </label>
        <label className="space-y-1">
          <span className={ROTULO_CAMPO}>Situação</span>
          <select value={recordStatus} onChange={event => setRecordStatus(event.target.value as 'todos' | PresencaStatus)} className={FIELD}><option value="todos">Todos os status</option>{STATUS_OPTIONS.map(status => <option key={status}>{status}</option>)}</select>
        </label>
        <label className="relative space-y-1">
          <span className={ROTULO_CAMPO}>Buscar</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b6870]" aria-hidden="true" />
            <input ref={buscaRegistrosRef} type="search" value={recordSearch} onChange={event => setRecordSearch(event.target.value)} placeholder="Colaborador, função ou responsável" className={`${FIELD} pl-10`} />
          </span>
        </label>
      </div>
      <p id="presenca-dia-dica" className="sr-only">Apague o dia para ver todos os dias.</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setSelectedRecordIds(todosFiltradosMarcados ? [] : filteredRecords.map(record => record.id))} disabled={filteredRecords.length === 0} className={SECONDARY_BUTTON} aria-pressed={todosFiltradosMarcados} data-testid="presenca-marcar-filtrados">
          <Check className="h-4 w-4" aria-hidden="true" />
          {todosFiltradosMarcados ? 'Desmarcar todos' : `Marcar os ${filteredRecords.length}`}
        </button>
        {selectedRecordIds.length > 0 && (verInativos
          ? <button type="button" onClick={() => reativarRegistros(selectedRecordIds)} className={PRIMARY_BUTTON} data-testid="presenca-reativar"><RotateCcw className="h-4 w-4" aria-hidden="true" /> Reativar ({selectedRecordIds.length})</button>
          : <button type="button" onClick={deleteSelectedRecords} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-rose-700 px-3.5 text-sm font-bold text-white transition hover:bg-rose-800 lg:min-h-9 ${FOCO}`} data-testid="presenca-inativar"><Archive className="h-4 w-4" aria-hidden="true" /> Inativar ({selectedRecordIds.length})</button>)}
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          {(verInativos || inativos.length > 0) && <button type="button" onClick={alternarInativos} aria-pressed={verInativos} className={SECONDARY_BUTTON} data-testid="presenca-ver-inativos">{verInativos ? <><ChevronLeft className="h-4 w-4" aria-hidden="true" />Voltar aos ativos</> : <><Archive className="h-4 w-4" aria-hidden="true" />Inativados ({inativos.length})</>}</button>}
          {onResetPresencaDia && (
            <button
              type="button"
              onClick={() => void zerarDia()}
              disabled={recordGroup === 'todos' || resetBusy}
              title={recordGroup === 'todos' ? 'Escolha uma equipe para zerar o dia' : 'Apaga o apontamento do dia e libera novo envio pelo link'}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 text-sm font-bold text-rose-700 transition hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-9 ${FOCO}`}
            >
              <RotateCcw className={`h-4 w-4 ${resetBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
              Zerar o dia
            </button>
          )}
          <button type="button" onClick={() => void exportPdf()} className={SECONDARY_BUTTON}><FileText className="h-4 w-4" aria-hidden="true" /> PDF</button>
        </div>
      </div>
      {verInativos && <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-[#c2410c]" data-testid="presenca-aviso-inativos">Mostrando os registros inativados. Marque os que devem voltar e toque em Reativar.</p>}
    </div>
  );

  const faixaDaVista = view === 'ao-vivo' ? faixaAoVivo : view === 'registros' ? faixaRegistros : null;

  const acoesMais = [
    ...(ehAdmin ? [{ rotulo: 'Link de presença', icone: Link2, onClick: () => setView('link'), testId: 'presenca-abrir-link' }] : []),
    ...(onRestorePresenceHistory ? [{ rotulo: restoringHistory ? 'Recuperando histórico…' : 'Recuperar histórico', icone: RotateCcw, onClick: () => { void restoreHistory(); }, testId: 'presenca-recuperar-historico' }] : []),
  ];

  const acaoPrincipal = (
    <>
      {acoesMais.length > 0 && <MaisAcoes testId="presenca-mais-acoes" acoes={acoesMais} />}
      {view === 'registros' && <button type="button" onClick={() => void exportExcel()} className={PRIMARY_BUTTON} disabled={filteredRecords.length === 0}><FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Baixar Excel</button>}
    </>
  );

  const renderItemEquipe = (row: (typeof teamRows)[number]) => {
    const ativo = grupoAberto?.id === row.group.id;
    return (
      <li key={row.group.id}>
        <button
          type="button"
          data-equipe-item
          data-testid={`presenca-equipe-${row.group.id}`}
          aria-current={ativo ? 'true' : undefined}
          onClick={() => selecionarEquipe(row.group.id, referenceDate)}
          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176b4d] ${
            ativo ? 'bg-emerald-50 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={`size-2 shrink-0 rounded-full ${row.sent ? 'bg-[#176b4d]' : 'bg-[#f26a2e]'}`}
              aria-hidden="true"
            />
            <span className="min-w-0 truncate">{row.group.nome}</span>
          </span>
          <span className={`shrink-0 text-xs font-semibold tabular-nums ${row.sent ? 'text-[#176b4d]' : 'text-[#c2410c]'}`}>
            {row.sent ? `${row.present}/${row.total}` : 'Pendente'}
          </span>
        </button>
      </li>
    );
  };

  return (
    <TelaCheia
      ref={tabRef}
      id="presenca-tab"
      rotulo="Presença"
      className="text-slate-900"
      longa={!telaFixa}
      idAbaAtiva={view === 'link' || relatorio ? undefined : idDaAba('presenca', view)}
      idDados="presenca-dados"
      chaveRolagem={view}
      cabecalho={(
        <PageHeader
          eyebrow="Pessoas"
          title="Presença"
          abas={relatorio ? <VoltarAosRelatorios relatorio={relatorio} /> : <AbasDaTela<View> id="presenca" rotulo="Seções do controle de presença" abas={navItems} ativa={view} onTrocar={setView} idPainel="presenca-dados" testId="presenca-aba" />}
          actions={relatorio ? undefined : acaoPrincipal}
        />
      )}
      faixa={aviso || faixaDaVista ? <>{aviso}{faixaDaVista && <div className={aviso ? 'mt-2' : undefined}>{faixaDaVista}</div>}</> : undefined}
    >
      {view === 'link' && ehAdmin && <LinkPresenca gruposEquipe={gruposEquipe} onSalvarLink={onSalvarLinkDaEquipe} />}

      {view === 'ao-vivo' && pendingPublicSubmissionsCount > 0 && (
        <div role="status" className="mb-3 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-[#c2410c]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {pendingPublicSubmissionsCount === 1
              ? '1 envio do link público já chegou e está sendo processado agora.'
              : `${pendingPublicSubmissionsCount} envios do link público já chegaram e estão sendo processados agora.`}
          </span>
        </div>
      )}

      {view === 'ao-vivo' && (
        <div className="grid h-full min-h-0 gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
          {/* Celular e tablet: a lista de equipes vira um seletor no topo. */}
          <label className="lg:hidden">
            <span className="sr-only">Escolher equipe</span>
            <select
              value={grupoAberto?.id ?? ''}
              onChange={evento => selecionarEquipe(evento.target.value, referenceDate)}
              className={FIELD}
              data-testid="presenca-equipe-seletor"
            >
              {teamRows.map(r => (
                <option key={r.group.id} value={r.group.id}>
                  {r.sent ? 'Enviada' : 'Pendente'} · {r.group.nome} ({r.present}/{r.total})
                </option>
              ))}
            </select>
          </label>

          <aside className="hidden min-h-0 flex-col gap-3 lg:flex" aria-label="Lista de equipes">
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 size-4 text-[#5b6870]" aria-hidden="true" />
              <input
                ref={buscaEquipeRef}
                type="search"
                value={buscaEquipe}
                onChange={evento => setBuscaEquipe(evento.target.value)}
                onKeyDown={abrirPelaBuscaEquipe}
                placeholder="Buscar equipe ou frente"
                aria-label="Buscar equipe"
                className={`${FIELD} pl-9 pr-9`}
                data-testid="presenca-busca-equipe"
              />
              <kbd className="pointer-events-none absolute right-2 rounded border border-slate-200 px-1.5 text-xs text-[#5b6870]" aria-hidden="true">/</kbd>
            </label>

            <nav className="min-h-0 flex-1 overflow-y-auto pr-1" aria-label="Equipes do dia">
              {visiveis.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-[#5b6870]">Nenhuma equipe encontrada.</p>
              ) : (
                <ul ref={listaEquipesRef} className="space-y-4" onKeyDown={andarNaListaEquipes}>
                  {pendentesVisiveis.length > 0 && (
                    <li>
                      <span className="block px-2 pb-1 text-xs font-semibold text-[#c2410c]">
                        Pendentes ({pendentesVisiveis.length})
                      </span>
                      <ul className="space-y-0.5">{pendentesVisiveis.map(renderItemEquipe)}</ul>
                    </li>
                  )}
                  {enviadasVisiveis.length > 0 && (
                    <li>
                      <span className="block px-2 pb-1 text-xs font-semibold text-[#5b6870]">
                        Enviadas ({enviadasVisiveis.length})
                      </span>
                      <ul className="space-y-0.5">{enviadasVisiveis.map(renderItemEquipe)}</ul>
                    </li>
                  )}
                </ul>
              )}
            </nav>

            <p className="border-t border-slate-200 pt-2 text-xs leading-relaxed text-[#5b6870]">
              <kbd className="font-sans font-semibold">↑ ↓</kbd> escolhe · <kbd className="font-sans font-semibold">N</kbd> pendente · <kbd className="font-sans font-semibold">Ctrl S</kbd> salvar
            </p>
          </aside>

          <section
            ref={painelDetalheRef}
            className="flex min-h-0 min-w-0 flex-col rounded-xl border border-slate-200 bg-white"
            aria-label={grupoAberto ? `Equipe: ${grupoAberto.nome}` : 'Detalhe da equipe'}
            data-testid="presenca-painel-equipe"
          >
            {!grupoAberto ? (
              <div className="grid flex-1 place-items-center p-8 text-center text-sm text-[#5b6870]">
                <div>
                  <Users className="mx-auto mb-2 size-6 text-[#5b6870]" aria-hidden="true" />
                  <p>Nenhuma equipe ativa cadastrada.</p>
                </div>
              </div>
            ) : (
              <>
                <header data-presenca-entrada className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-semibold text-slate-900">{grupoAberto.nome}</h2>
                      <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                        equipeAbertaRow?.sent
                          ? 'border-emerald-200 bg-emerald-50 text-[#176b4d]'
                          : 'border-orange-200 bg-orange-50 text-[#c2410c]'
                      }`}>
                        {equipeAbertaRow?.sent ? `Enviada${equipeAbertaRow.updatedAt ? ` às ${equipeAbertaRow.updatedAt}` : ''}` : 'Pendente hoje'}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#5b6870]">
                      {[grupoAberto.responsavel && `Resp.: ${grupoAberto.responsavel}`, grupoAberto.frenteServico, `Dia ${dataBr(referenceDate)}`].filter(Boolean).join(' · ')}
                      {' · marcado como feito pelo painel ao salvar'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {onLancarPresencaManual && pessoasDaEquipe.length > 0 && (
                      <button
                        type="button"
                        onClick={marcarTodosPresentes}
                        className={SECONDARY_BUTTON}
                        data-testid="presenca-todos-presentes"
                      >
                        <CheckCheck className="size-4" aria-hidden="true" />
                        Marcar todos presentes
                      </button>
                    )}
                    {onLancarPresencaManual && (
                      <button
                        type="button"
                        disabled={conferidosCount === 0}
                        onClick={salvarLancamentoNaTela}
                        className={PRIMARY_BUTTON}
                        data-testid="presenca-lancar-salvar"
                      >
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        Salvar presença
                      </button>
                    )}
                  </div>
                </header>

                <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-[#f7f8f6] px-4 py-2">
                  <label className="flex min-w-[14rem] flex-1 items-center gap-2 text-xs text-[#5b6870]">
                    <span className="shrink-0 font-semibold">Observação do dia</span>
                    <input
                      value={observacaoDia}
                      onChange={event => setObservacaoDia(event.target.value)}
                      placeholder="Chuva, liberação de frente, remanejo…"
                      className={`${FIELD} text-xs`}
                    />
                  </label>
                  <span className="text-xs font-semibold tabular-nums text-[#5b6870]">
                    {conferidosCount} de {pessoasDaEquipe.length} conferido(s)
                  </span>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
                  {pessoasDaEquipe.length === 0 ? (
                    <p className="py-10 text-center text-sm text-[#5b6870]">
                      Esta equipe ainda não tem colaboradores vinculados. Gerencie a equipe em Cadastros.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100" data-testid="presenca-lista-colaboradores">
                      {pessoasDaEquipe.map(pessoa => {
                        const atual = situacoesLancadas[pessoa.id]?.status;
                        const outraAtiva = atual && OUTRAS_SITUACOES.includes(atual) ? atual : '';
                        return (
                          <li key={pessoa.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                            <div className="min-w-[11rem] flex-1">
                              <strong className="block truncate text-sm font-semibold text-slate-900">{pessoa.nome}</strong>
                              <span className="block truncate text-xs text-[#5b6870]">
                                {pessoa.cargo || 'Função não informada'}{pessoa.matricula ? ` · Mat. ${pessoa.matricula}` : ''}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {STATUS_PRINCIPAIS.map(status => {
                                const selecionado = atual === status;
                                return (
                                  <button
                                    key={status}
                                    type="button"
                                    aria-pressed={selecionado}
                                    disabled={!onLancarPresencaManual}
                                    onClick={() => setSituacoesLancadas(atuais => ({
                                      ...atuais,
                                      [pessoa.id]: { funcionarioId: pessoa.id, status, observacao: atuais[pessoa.id]?.observacao },
                                    }))}
                                    className={`min-h-11 rounded-lg border px-2.5 text-xs font-semibold transition lg:min-h-8 ${
                                      selecionado
                                        ? status === 'Ausente'
                                          ? 'border-[#c2410c] bg-[#c2410c] text-white'
                                          : 'border-[#176b4d] bg-[#176b4d] text-white'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#176b4d]'
                                    } ${FOCO}`}
                                  >
                                    {status}
                                  </button>
                                );
                              })}

                              <label className="inline-flex items-center">
                                <span className="sr-only">Outra situação para {pessoa.nome}</span>
                                <select
                                  value={outraAtiva}
                                  disabled={!onLancarPresencaManual}
                                  onChange={evento => {
                                    const valor = evento.target.value as PresencaStatus | '';
                                    if (!valor) return;
                                    setSituacoesLancadas(atuais => ({
                                      ...atuais,
                                      [pessoa.id]: { funcionarioId: pessoa.id, status: valor, observacao: atuais[pessoa.id]?.observacao },
                                    }));
                                  }}
                                  className={`min-h-11 rounded-lg border px-2 text-xs font-semibold outline-none lg:min-h-8 ${
                                    outraAtiva
                                      ? 'border-[#176b4d] bg-emerald-50 text-[#176b4d]'
                                      : 'border-slate-200 bg-white text-[#5b6870]'
                                  }`}
                                >
                                  <option value="">Mais…</option>
                                  {OUTRAS_SITUACOES.map(status => (
                                    <option key={status} value={status}>{status}</option>
                                  ))}
                                </select>
                              </label>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {view === 'relatorios' && (
        <RelatoriosPresenca
          registros={safeRecords}
          funcionarios={safeFuncionarios}
          empresas={safeEmpresas}
          filtrosDescritos={[]}
          onVerPessoa={nome => { setRecordSearch(nome); setRecordDate(''); setRecordStatus('todos'); setRecordGroup('todos'); setView('registros'); }}
        />
      )}

      {view === 'registros' && (
        <TabelaPadrao
          titulo={verInativos ? 'Registros de presença inativados' : 'Registros de presença'}
          linhas={filteredRecords}
          colunas={colunasRegistros}
          idDaLinha={record => record.id || `${duplicateKey(record)}-${record.horaEnvio}`}
          nomeDoItem={{ um: 'registro', varios: 'registros' }}
          vazio="Nenhum registro encontrado para os filtros escolhidos."
          selecao={{
            marcados,
            onAlternar: id => setSelectedRecordIds(atual => (atual.includes(id) ? atual.filter(item => item !== id) : [...atual, id])),
            onAlternarVarios: (ids, marcar) => setSelectedRecordIds(atual => (marcar ? [...new Set([...atual, ...ids])] : atual.filter(id => !ids.includes(id)))),
            rotulo: record => `Marcar presença de ${record.funcionarioNome || 'colaborador'} em ${dataBr(record.data)}`,
          }}
          tituloAcoes="Corrigir"
          acoes={record => (
            <button type="button" onClick={() => openRecordEditor(record)} className={`${SECONDARY_BUTTON} min-h-11 px-3 md:min-h-8`} aria-label={`Corrigir presença de ${record.funcionarioNome || 'colaborador'}`}>
              <Edit3 className="h-4 w-4" aria-hidden="true" /> Corrigir
            </button>
          )}
          className="flex-1"
          testId="presenca-registros"
        />
      )}

      {view === 'historico' && (
        <TabelaPadrao
          titulo="Correções feitas nos registros de presença"
          linhas={safeHistory}
          colunas={colunasHistorico}
          idDaLinha={item => item.id}
          nomeDoItem={{ um: 'correção', varios: 'correções' }}
          ordenacaoInicial={{ chave: 'editadoEm', direcao: 'desc' }}
          vazio="Nenhuma correção de presença registrada. Toda correção feita em Registros aparece aqui, com o motivo e quem fez."
          className="flex-1"
          testId="presenca-historico"
        />
      )}

      {editingRecord && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-label="Atualizar presença">
          <div className="w-full max-w-lg rounded-t-2xl bg-white p-5 sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Atualizar presença</h2>
                <p className="mt-0.5 text-xs text-[#5b6870]">{editingRecord.funcionarioNome} · {editingRecord.grupoNome}</p>
              </div>
              <button type="button" onClick={() => setEditingRecord(null)} aria-label="Fechar" className="rounded-lg border border-slate-200 p-2 text-[#5b6870]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[#5b6870]">Status</span>
                <select value={editStatus} onChange={event => setEditStatus(event.target.value as PresencaStatus)} className={FIELD}>
                  {STATUS_OPTIONS.map(status => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[#5b6870]">Observação</span>
                <textarea value={editObservation} onChange={event => setEditObservation(event.target.value)} rows={2} className={`${FIELD} py-2`} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[#5b6870]">Motivo obrigatório</span>
                <textarea value={editReason} onChange={event => setEditReason(event.target.value)} rows={2} className={`${FIELD} py-2`} />
              </label>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setEditingRecord(null)} className={`${SECONDARY_BUTTON} flex-1`}>Cancelar</button>
              <button type="button" onClick={saveRecordEdit} disabled={!editReason.trim()} className={`${PRIMARY_BUTTON} flex-1`}>
                <CheckCircle2 className="h-4 w-4" /> Salvar
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      <ConfirmDialog
        open={confirmandoInativacao}
        tone="warning"
        title={`Inativar ${selectedRecordIds.length} registro(s) de presença?`}
        description="Os apontamentos saem das telas e dos relatórios, mas continuam guardados. Para trazer de volta, abra Inativados e toque em Reativar."
        confirmLabel="Inativar"
        onConfirm={confirmarInativacaoRegistros}
        onCancel={() => setConfirmandoInativacao(false)}
      />
      <ConfirmDialog
        open={Boolean(resumoZerarDia)}
        tone="danger"
        busy={resetBusy}
        title={`Zerar o dia ${recordDate}?`}
        description={`Equipe ${resumoZerarDia?.equipe || ''}: ${resumoZerarDia?.quantos || 0} registro(s) serão apagados e a equipe poderá enviar a presença de novo pelo link. Esta ação não pode ser desfeita.`}
        confirmLabel="Zerar o dia"
        onConfirm={confirmarZerarDia}
        onCancel={() => setResumoZerarDia(null)}
      />
    </TelaCheia>
  );
}
