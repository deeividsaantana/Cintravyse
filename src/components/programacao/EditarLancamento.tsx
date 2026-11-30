import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { RegistroProducao } from '../../types';
import { Modal } from '../../shared/ui/Modal';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { Campo } from '../../shared/ui/Lancamento';
import { BOTAO_PERIGO_LEVE, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO } from '../cadastros/estilos';

/**
 * Corrigir ou tirar um lançamento de produção (sai da conta, mas fica no
 * histórico). O dono do sistema, no lugar de retirar, apaga de vez (18/11/2026).
 */
export function EditarLancamento({ registro, hoje, onFechar, onSalvar, onApagar }: {
  registro: RegistroProducao | null;
  hoje: string;
  onFechar: () => void;
  onSalvar: (registro: RegistroProducao, aviso: string) => void;
  onApagar?: (registro: RegistroProducao) => void;
}) {
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [quantidade, setQuantidade] = useState('');
  const [data, setData] = useState('');
  const [observacao, setObservacao] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  if (registro && aberto !== registro.id) {
    setAberto(registro.id);
    setQuantidade(String(registro.quantidade).replace('.', ','));
    setData(registro.data);
    setObservacao(registro.observacao || '');
  }
  const valor = Number(quantidade.includes(',') ? quantidade.replace(/\./g, '').replace(',', '.') : quantidade);
  const salvar = () => {
    if (!registro || !(valor > 0) || !data) return;
    onSalvar({ ...registro, quantidade: valor, data, observacao: observacao.trim() || undefined, atualizadoEm: new Date().toISOString() }, 'Lançamento corrigido.');
  };
  return (
    <Modal
      open={Boolean(registro)}
      title={registro ? `${registro.frente || ''} · ${registro.servicoDescricao}` : ''}
      description="Corrija a quantidade, o dia ou a observação."
      size="sm"
      onClose={() => { setAberto(null); onFechar(); }}
      onSubmit={salvar}
      footer={(
        <div className="flex flex-col gap-2 sm:flex-row">
          {onApagar ? (
            <button type="button" className={`${BOTAO_PERIGO_LEVE} sm:mr-auto`} onClick={() => setConfirmarApagar(true)} data-testid="apagar-lancamento">
              <Trash2 className="size-4" aria-hidden="true" /> Apagar de vez
            </button>
          ) : (
            <button
              type="button"
              className={`${BOTAO_PERIGO_LEVE} sm:mr-auto`}
              onClick={() => registro && onSalvar({ ...registro, ativo: false, atualizadoEm: new Date().toISOString() }, 'Lançamento retirado da conta.')}
            >
              Retirar lançamento
            </button>
          )}
          <button type="button" onClick={() => { setAberto(null); onFechar(); }} className={BOTAO_SECUNDARIO}>Fechar</button>
          <button type="button" onClick={salvar} disabled={!(valor > 0) || !data} className={BOTAO_PRIMARIO}>Salvar</button>
        </div>
      )}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo={`Quantidade (${registro?.unidade || ''})`} para="prod-editar-qtd" erro={quantidade && !(valor > 0) ? 'Informe um número maior que zero.' : null}>
          <input id="prod-editar-qtd" inputMode="decimal" value={quantidade} onChange={event => setQuantidade(event.target.value)} className={`${CAMPO} font-bold tabular-nums`} />
        </Campo>
        <Campo rotulo="Dia" para="prod-editar-dia">
          <input id="prod-editar-dia" type="date" max={hoje} value={data} onChange={event => setData(event.target.value)} className={CAMPO} />
        </Campo>
        <Campo rotulo="Observação" para="prod-editar-obs" className="sm:col-span-2">
          <input id="prod-editar-obs" value={observacao} onChange={event => setObservacao(event.target.value)} className={CAMPO} />
        </Campo>
      </div>
      {onApagar && (
        <ConfirmDialog
          open={confirmarApagar && Boolean(registro)}
          title="Apagar de vez este lançamento?"
          description={registro ? `${String(registro.quantidade).replace('.', ',')} ${registro.unidade} de ${registro.servicoDescricao} em ${registro.data.split('-').reverse().join('/')}. Sai da conta e do histórico, para todo mundo. Não tem como desfazer. Se só a quantidade está errada, corrija e toque em Salvar.` : ''}
          confirmLabel="Apagar de vez"
          cancelLabel="Voltar"
          onConfirm={() => { setConfirmarApagar(false); setAberto(null); if (registro) onApagar(registro); }}
          onCancel={() => setConfirmarApagar(false)}
        />
      )}
    </Modal>
  );
}
