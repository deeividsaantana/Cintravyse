import { History, RotateCcw } from 'lucide-react';
import { BOTAO_SECUNDARIO } from '../cadastros/estilos';
import { PERFIS_DE_ACESSO } from '../perfil/perfisDeAcesso';
import type { UserRole } from '../../app/navigation/navigation';
import { ABAS_AJUSTAVEIS, NOME_DA_ACAO, normalizarAcoes } from '../../utils/regrasDeAcesso';
import type { MudancaDeAcesso, PapelComprasDev, PapelContratacaoDev } from '../../services/devAcessosApi';

export const NOME_DO_PERFIL: Record<UserRole, string> = Object.fromEntries(
  PERFIS_DE_ACESSO.map(perfil => [perfil.value, perfil.label]),
) as Record<UserRole, string>;

export const PAPEIS_CONTRATACAO: Array<{ id: PapelContratacaoDev; nome: string; faz: string }> = [
  { id: 'rh', nome: 'Recursos Humanos', faz: 'Faz a 1ª assinatura.' },
  { id: 'gerente_1', nome: 'Gerência (ex.: Bruno)', faz: 'Faz a 2ª assinatura. Uma pessoa só.' },
  { id: 'gerente_2', nome: 'Gerência (ex.: Marcelo)', faz: 'Faz a 3ª assinatura e conclui. Uma pessoa só.' },
  { id: 'auxiliar', nome: 'Auxiliar', faz: 'Só acompanha os pedidos.' },
];

/** Papel em Compras gravado no servidor (app_metadata.procurement_role). */
export const PAPEIS_COMPRAS: Array<{ id: PapelComprasDev | null; nome: string; faz: string }> = [
  { id: null, nome: 'Nenhum', faz: 'Sem papel atribuído no servidor.' },
  { id: 'aprovador', nome: 'Aprovador', faz: 'Aprova, comenta, assina ou cancela compras.' },
  { id: 'suprimentos', nome: 'Suprimentos', faz: 'Assume, cota, compra e muda prazo.' },
  { id: 'solicitante', nome: 'Solicitante', faz: 'Abre pedidos de material e serviço.' },
  { id: 'recebedor', nome: 'Recebedor', faz: 'Confere o que chegou e aponta falta.' },
  { id: 'visualizador', nome: 'Só ver', faz: 'Apenas consulta os pedidos e prazos.' },
];

export const NOME_DA_ABA = Object.fromEntries(ABAS_AJUSTAVEIS.map(aba => [aba.id, aba.nome]));

export const dataHoraDev = (iso: string | null) => (iso
  ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })
  : 'nunca entrou');

const textoDasAcoes = (acoes: readonly (keyof typeof NOME_DA_ACAO)[]) =>
  acoes.length ? acoes.map(acao => NOME_DA_ACAO[acao]).join(', ') : 'Sem acesso';

/** Uma linha do histórico em palavras: "Combustível: Padrão → Só ver". */
export const descreverMudanca = (mudanca: Pick<MudancaDeAcesso, 'kind' | 'item' | 'before' | 'after'>) => {
  const ehCompras = mudanca.kind === 'compras' || (mudanca.kind === 'contratacao' && mudanca.item === 'compras');
  const valor = (texto: string | null) => {
    if (ehCompras) {
      if (!texto || texto === 'nenhum') return 'Nenhum';
      return PAPEIS_COMPRAS.find(papel => papel.id === texto)?.nome ?? texto;
    }
    if (mudanca.kind === 'aba') return texto === null ? 'Padrão' : textoDasAcoes(normalizarAcoes(texto.split(',').filter(Boolean)));
    if (mudanca.kind === 'perfil') return NOME_DO_PERFIL[texto as UserRole] ?? texto ?? '';
    if (mudanca.kind === 'situacao') return texto === 'ativo' ? 'Ativo' : 'Inativo';
    return texto === 'sim' ? 'Tem' : 'Não tem';
  };
  if (mudanca.kind === 'criacao') return `Login criado como ${NOME_DO_PERFIL[mudanca.after as UserRole] ?? mudanca.after}`;
  if (mudanca.kind === 'senha') {
    return mudanca.item === 'liberada' ? 'Liberado criar senha nova na entrada'
      : mudanca.item === 'link' ? 'Link para criar senha gerado'
        : 'Senha temporária nova gerada';
  }
  const oQue = ehCompras ? 'Papel em Compras'
    : mudanca.kind === 'aba' ? `Aba ${NOME_DA_ABA[mudanca.item] ?? mudanca.item}`
      : mudanca.kind === 'perfil' ? 'Perfil'
        : mudanca.kind === 'situacao' ? 'Situação'
          : `Contratação: ${PAPEIS_CONTRATACAO.find(papel => papel.id === mudanca.item)?.nome ?? mudanca.item}`;
  return `${oQue}: ${valor(mudanca.before)} → ${valor(mudanca.after)}`;
};

export function ListaDeMudancas({
  itens,
  ocupado,
  onDesfazer,
  compacta = false,
}: {
  itens: MudancaDeAcesso[];
  ocupado: boolean;
  onDesfazer: (id: number) => void;
  compacta?: boolean;
}) {
  return (
    <ul className="divide-y divide-slate-100" data-testid="dev-historico">
      {itens.map(item => (
        <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
          <History className="size-4 shrink-0 text-[#5b6870]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-bold ${item.undone ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
              {compacta ? '' : `${item.target_name} · `}{descreverMudanca(item)}
            </p>
            <p className="text-xs text-slate-600">
              {dataHoraDev(item.created_at)} por {item.actor_name || 'sem nome'}
              {item.undoes_id ? ' · desfez uma mudança anterior' : ''}{item.undone ? ' · desfeita' : ''}
            </p>
          </div>
          {!item.undone && item.kind !== 'criacao' && item.kind !== 'senha' && (
            <button type="button" onClick={() => onDesfazer(item.id)} disabled={ocupado} className={`${BOTAO_SECUNDARIO} min-h-10 px-3`}>
              <RotateCcw className="size-4" aria-hidden="true" /> Desfazer
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
