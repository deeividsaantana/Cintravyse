import { Building2 } from 'lucide-react';
import { descreverSalvamento, type DescricaoSalvamento } from '../../cloud/estadoSalvamento';
import { OBRA } from '../../config/obra';
import { SIDEBAR_NAVIGATION_GROUPS } from '../navigation/navigation';

interface DesktopTopBarProps {
  /** Aba aberta: vira o caminho "Grupo / Tela" à esquerda. */
  activeTab: string;
  isCloudConnected: boolean;
  /** Estado do salvamento (aparelho e nuvem). Sem ele, usa só isCloudConnected. */
  salvamento?: DescricaoSalvamento;
  onRetryUpload?: () => void;
  lastCloudSync: string;
  pendingCount?: number;
  isRetryingPending?: boolean;
  onRetryPending?: () => void;
  /** Abre a paleta global de busca (Ctrl K). */
  onPesquisar?: () => void;
}

/** Grupo e nome da aba no menu, para o caminho do topo. */
export function trilhaDaAba(activeTab: string) {
  for (const grupo of SIDEBAR_NAVIGATION_GROUPS) {
    const item = grupo.items.find(i => i.id === activeTab);
    if (item) return { grupo: grupo.label === item.label ? '' : grupo.label, tela: item.label };
  }
  return { grupo: '', tela: '' };
}

/**
 * Barra superior Pedra & Floresta: trilha do módulo + obra ativa à esquerda;
 * à direita só aparecem avisos acionáveis (tentar de novo, pendências offline).
 * A busca global continua no atalho Ctrl K, sem botão na barra.
 */
export function DesktopTopBar({
  activeTab,
  isCloudConnected,
  salvamento: salvamentoRecebido,
  onRetryUpload,
  pendingCount,
  isRetryingPending,
  onRetryPending,
}: DesktopTopBarProps) {
  const salvamento = salvamentoRecebido ?? descreverSalvamento({ online: true, conectado: isCloudConnected, enviando: false, pendente: false, falhasSeguidas: 0 });
  const { grupo, tela } = trilhaDaAba(activeTab);

  return (
    <header className="erp-topbar hidden lg:flex" aria-label="Barra de contexto do sistema">
      <div className="flex min-w-0 items-center gap-3">
        <nav aria-label="Trilha de navegação" className="erp-topbar__trilha">
          {grupo && <><span>{grupo}</span><span aria-hidden="true">/</span></>}
          <strong aria-current="page">{tela}</strong>
        </nav>
        <span className="hidden items-center gap-1.5 rounded-md border border-[#d5ddd8] bg-[#f4f7f5] px-2 py-0.5 text-xs font-medium text-[#33413b] xl:inline-flex">
          <Building2 className="size-3.5 text-[#176b4d]" aria-hidden="true" />
          {OBRA.nomeCurto}
        </span>
      </div>

      <div className="erp-topbar__actions">
        {salvamento.tentarNovamente && onRetryUpload && (
          <button type="button" className="erp-topbar__retry" onClick={onRetryUpload}>Tentar novamente</button>
        )}
        {typeof pendingCount === 'number' && pendingCount > 0 && (
          <div className="erp-topbar__pending" title={`${pendingCount} pendência(s) offline aguardando envio`}>
            <span aria-live="polite">Pendente: {pendingCount}</span>
            {onRetryPending && (
              <button type="button" onClick={onRetryPending} disabled={isRetryingPending} aria-label="Tentar enviar pendências agora">
                {isRetryingPending ? 'Enviando…' : 'Tentar agora'}
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
