import { useMemo, useState, type ReactNode } from 'react';
import { Check, MoreVertical, Pencil, SearchX, Trash2, X } from 'lucide-react';
import { EmptyState } from '../../shared/ui/EmptyState';
import type { FleetCurrentState } from '../../fleet/domain';
import FleetStatusBadge from './FleetStatusBadge';
import { FOCO, TOM_SITUACAO } from '../cadastros/estilos';
import { TabelaPadrao, type ColunaTabela } from '../../shared/ui/TabelaPadrao';
import { useEntradaDeLista } from '../../shared/hooks/useEntradaDeLista';

interface Props {
  rows: FleetCurrentState[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onEdit: (state: FleetCurrentState) => void;
  onDetails: (state: FleetCurrentState) => void;
  /** Sem ele, não aparece Excluir. */
  onDelete?: (state: FleetCurrentState) => void;
  canApprove?: boolean;
  onApprove?: (state: FleetCurrentState, status: 'APROVADO' | 'REJEITADO') => void;
}


const TOM_APROVACAO = {
  APROVADO: { rotulo: 'Aprovado', tom: TOM_SITUACAO.ok },
  REJEITADO: { rotulo: 'Rejeitado', tom: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200' },
  PENDENTE: { rotulo: 'Pendente', tom: TOM_SITUACAO.alerta },
} as const;

const rotuloAprovacao = (row: FleetCurrentState) => (TOM_APROVACAO[row.approvalStatus as keyof typeof TOM_APROVACAO] ?? TOM_APROVACAO.PENDENTE).rotulo;

const seloAprovacao = (row: FleetCurrentState) => {
  const { rotulo, tom } = TOM_APROVACAO[row.approvalStatus as keyof typeof TOM_APROVACAO] ?? TOM_APROVACAO.PENDENTE;
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-sm font-bold ${tom}`}>{rotulo}</span>;
};

/** Texto de uma linha só: o que não couber some com reticências e fica inteiro na dica. */
// Só na tabela (768 px ou mais): no cartão do celular o texto quebra inteiro.
const UMA_LINHA = 'inline-block max-w-full align-bottom md:truncate md:whitespace-nowrap';

const BOTAO_LINHA = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-bold transition duration-200 active:scale-[0.96] md:min-h-8 md:px-2.5 ${FOCO}`;
const ICONE = `inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-bold transition duration-200 active:scale-[0.96] md:size-8 md:min-h-0 md:min-w-0 md:px-0 ${FOCO}`;

/**
 * Colunas da Situação do dia, no mesmo desenho das listas de Cadastros:
 * linha de 36 px, cada informação na sua coluna e texto inteiro sempre que
 * couber. Local e Observação só aparecem quando algum lançamento do filtro
 * tem esse dado, para a tabela não virar uma coluna de traços. Quem aprova vê
 * Aprovar e Rejeitar escritos na própria coluna Aprovação.
 */
const colunas = (
  rows: readonly FleetCurrentState[],
  aprovar?: (row: FleetCurrentState, status: 'APROVADO' | 'REJEITADO') => void,
): ColunaTabela<FleetCurrentState>[] => [
  {
    chave: 'prefix',
    titulo: 'Máquina',
    valorOrdenacao: row => row.equipment.normalizedPrefix,
    dica: row => [row.equipment.prefix, row.equipment.equipmentType || row.equipment.family].filter(Boolean).join(' · '),
    render: row => <span className="whitespace-nowrap font-mono text-sm font-bold text-slate-950">{row.equipment.prefix}</span>,
  },
  {
    chave: 'driver',
    titulo: 'Motorista',
    valorOrdenacao: row => row.driver?.employeeName || '',
    dica: row => [row.driver?.employeeName, row.driver?.employeeCode].filter(Boolean).join(' · ') || 'Sem motorista',
    render: row => row.driver?.employeeName ? (
      <span className={`${UMA_LINHA} md:max-w-[11rem] 2xl:max-w-[20rem]`}>
        <span className="font-semibold text-slate-900">{row.driver.employeeName}</span>
      </span>
    ) : <span className="whitespace-nowrap text-[#5b6870]">Sem motorista</span>,
  },
  {
    chave: 'status',
    titulo: 'Situação',
    valorOrdenacao: row => row.operationalStatus,
    dica: row => row.operationalStatus,
    render: row => <span className="inline-block whitespace-nowrap"><FleetStatusBadge status={row.operationalStatus} compact /></span>,
  },
  {
    chave: 'departure',
    titulo: 'Saída',
    alinhamento: 'direita',
    valorOrdenacao: row => row.departureTime || '',
    dica: row => [row.departureTime, row.stoppedMinutes ? `parado ${row.stoppedDurationLabel}` : ''].filter(Boolean).join(' · '),
    render: row => (
      <span className="whitespace-nowrap">
        <span className="font-semibold text-slate-800">{row.departureTime || '—'}</span>
        {row.stoppedMinutes ? <span className="text-xs text-[#5b6870]"> · parado {row.stoppedDurationLabel}</span> : null}
      </span>
    ),
  },
  ...(rows.some(row => row.location) ? [{
    chave: 'location',
    titulo: 'Local',
    valorOrdenacao: (row: FleetCurrentState) => row.location || '',
    dica: (row: FleetCurrentState) => row.location || 'Local não informado',
    render: (row: FleetCurrentState) => row.location
      ? <span className={`${UMA_LINHA} md:max-w-[10rem] 2xl:max-w-[14rem]`}>{row.location}</span>
      : <span className="whitespace-nowrap text-[#5b6870]">—</span>,
  }] : []),
  {
    chave: 'approval',
    titulo: 'Aprovação',
    valorOrdenacao: row => row.approvalStatus,
    dica: rotuloAprovacao,
    render: row => aprovar && row.approvalStatus === 'PENDENTE' ? (
      <span className="inline-flex flex-wrap gap-1.5 md:flex-nowrap md:whitespace-nowrap">
        <button type="button" onClick={() => aprovar(row, 'APROVADO')} aria-label={`Aprovar ${row.equipment.prefix}`} className={`${BOTAO_LINHA} border-emerald-200 bg-emerald-50 text-[#176b4d] hover:border-emerald-400`}><Check className="size-4" aria-hidden="true" />Aprovar</button>
        {/* No celular, Rejeitar fica no menu ⋮ do cartão (ver acoes). */}
        <button type="button" onClick={() => aprovar(row, 'REJEITADO')} aria-label={`Rejeitar ${row.equipment.prefix}`} title="Rejeitar" className={`${ICONE} max-md:hidden border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-700`}><X className="size-4" aria-hidden="true" /></button>
      </span>
    ) : seloAprovacao(row),
  },
];

/** Menu ⋮ do cartão no celular: abre e fecha, e some no computador. */
function MenuDoCartao({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="relative md:hidden" data-testid="frota-menu-cartao">
      <button
        type="button"
        onClick={() => setAberto(valor => !valor)}
        aria-label={rotulo}
        aria-expanded={aberto}
        title="Mais ações"
        className={`${ICONE} border-slate-200 text-slate-700`}
      >
        <MoreVertical className="size-5" aria-hidden="true" />
      </button>
      {aberto && (
        <div onClick={() => setAberto(false)} className="absolute left-0 top-full z-20 mt-1 grid min-w-44 gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(15,40,31,0.35)]">
          {children}
        </div>
      )}
    </div>
  );
}

function BotaoDoMenu({ onClick, icone, perigo = false, children }: { onClick: () => void; icone: ReactNode; perigo?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-bold transition hover:bg-slate-50 ${perigo ? 'text-rose-700' : 'text-slate-800'} ${FOCO}`}
    >
      {icone}
      {children}
    </button>
  );
}

/**
 * Lançamentos da Situação do dia na tabela padrão do sistema: ordenar no
 * cabeçalho, caixa de marcar na 1ª coluna, ações na última, rodapé com total
 * e páginas, e cartões com os mesmos campos no celular. Tocar na linha abre
 * os detalhes.
 */
export default function FleetDataTable({
  rows,
  selectedIds,
  onSelectionChange,
  onEdit,
  onDetails,
  onDelete,
  canApprove = false,
  onApprove,
}: Props) {
  const escopo = useEntradaDeLista<HTMLDivElement>([rows.length]);
  const colunasDaTabela = useMemo(() => colunas(rows, canApprove ? onApprove : undefined), [rows, canApprove, onApprove]);
  const marcados = useMemo(() => new Set(selectedIds), [selectedIds]);
  const alternar = (id: string) => onSelectionChange(marcados.has(id)
    ? selectedIds.filter(atual => atual !== id)
    : [...selectedIds, id]);
  const alternarVarios = (ids: string[], marcar: boolean) => onSelectionChange(marcar
    ? [...new Set([...selectedIds, ...ids])]
    : selectedIds.filter(id => !ids.includes(id)));

  // No celular, Editar, Excluir e Rejeitar ficam num menu ⋮ por cartão, para o
  // Aprovar ficar à vista e Excluir não ficar ao lado dele. No computador os
  // botões continuam na linha, como antes.
  const acoes = (row: FleetCurrentState) => {
    const prefixo = row.equipment.prefix;
    const podeRejeitar = canApprove && !!onApprove && row.approvalStatus === 'PENDENTE';
    return (
      <>
        <MenuDoCartao rotulo={`Mais ações de ${prefixo}`}>
          {podeRejeitar && <BotaoDoMenu onClick={() => onApprove?.(row, 'REJEITADO')} icone={<X className="size-4" aria-hidden="true" />}>Rejeitar</BotaoDoMenu>}
          <BotaoDoMenu onClick={() => onEdit(row)} icone={<Pencil className="size-4" aria-hidden="true" />}>Editar</BotaoDoMenu>
          {onDelete && <BotaoDoMenu onClick={() => onDelete(row)} icone={<Trash2 className="size-4" aria-hidden="true" />} perigo>Excluir</BotaoDoMenu>}
        </MenuDoCartao>
        <span className="hidden md:contents">
          <button type="button" onClick={() => onEdit(row)} aria-label={`Editar ${prefixo}`} title="Editar" className={`${ICONE} border-slate-200 text-slate-600 hover:border-emerald-400 hover:text-[#176b4d]`}><Pencil className="size-4" aria-hidden="true" /></button>
          {onDelete && <button type="button" onClick={() => onDelete(row)} aria-label={`Excluir ${prefixo}`} title="Excluir" className={`${ICONE} border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-700`}><Trash2 className="size-4" aria-hidden="true" /></button>}
        </span>
      </>
    );
  };

  return (
    // No computador ocupa o resto da TelaCheia: o cabeçalho da tabela fica
    // preso, só as linhas rolam e o rodapé com as páginas fica à vista.
    <div ref={escopo} className="flex min-h-[16rem] flex-1 flex-col" data-fleet-enter>
      <TabelaPadrao
        titulo="Lançamentos do dia"
        testId="frota-tabela"
        linhas={rows}
        colunas={colunasDaTabela}
        idDaLinha={row => row.recordId}
        nomeDoItem={{ um: 'lançamento', varios: 'lançamentos' }}
        ordenacaoInicial={{ chave: 'prefix', direcao: 'asc' }}
        onAbrirLinha={onDetails}
        acoes={acoes}
        selecao={{
          marcados,
          onAlternar: alternar,
          onAlternarVarios: alternarVarios,
          rotulo: row => `Selecionar ${row.equipment.prefix}`,
        }}
        vazio={(
          <EmptyState icon={SearchX} title="Nenhum lançamento com esses filtros" description="Troque o dia, limpe os filtros ou faça um novo lançamento." />
        )}
      />
    </div>
  );
}
