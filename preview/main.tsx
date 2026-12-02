import type { EtapaServico, HistoryLog, FrenteServico, PlanejamentoItem, RegistroProducao, ServicoObra } from '../src/types';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './preview.css';
import PresencaTempoRealPublica from '../src/components/PresencaTempoRealPublica';
import Dashboard from '../src/components/Dashboard';
import LancamentosTab from '../src/components/LancamentosTab';
import EstacasTab from '../src/components/EstacasTab';
import CadastrosTab from '../src/components/CadastrosTab';
import ControlePresencaTab from '../src/components/ControlePresencaTab';
import { inativar, reativar, somenteAtivos } from '../src/utils/inativacao';
import FrotaManutencao from '../src/components/FrotaManutencao';
import type { VistaFrotaManutencao } from '../src/components/frotaManutencao/abasFrotaManutencao';
import QuadroFrota from '../src/components/quadroFrota/QuadroFrota';
import ColaboradoresTab from '../src/components/ColaboradoresTab';
import PluviometroTab from '../src/components/PluviometroTab';
import DiarioObraTab from '../src/components/DiarioObraTab';
import { SolicitacoesPreview, exemplo as exemploSolicitacoes } from './solicitacoesPreview';
import DashboardsTab from '../src/components/DashboardsTab';
import RelatoriosTab, { type RelatorioDoCatalogo } from '../src/components/RelatoriosTab';
import { NoPainelDoRelatorio, type ModoDoPainel } from '../src/shared/ui';
import ContratacaoTab from '../src/components/ContratacaoTab';
import { ContratacaoPeloLink } from '../src/components/contratacao/ContratacaoPeloLink';
import DevTab from '../src/components/DevTab';
import { PESSOAS_INICIAIS } from '../src/utils/solicitacoes';

/** Dev no preview com os papéis de Compras em memória (como no app). */
function DevComCompras() {
  const [pessoas, setPessoas] = React.useState(PESSOAS_INICIAIS);
  const [grupos, setGrupos] = React.useState<GrupoEquipe[]>(() => [{ ...fx.grupo, tokenGeral: 'geral-exemplo' }]);
  return (
    <DevTab
      pessoasCompras={pessoas}
      onSalvarPessoasCompras={setPessoas}
      gruposEquipe={grupos}
      onSalvarLinkDaEquipe={grupo => setGrupos(atual => atual.map(item => (item.id === grupo.id ? grupo : item)))}
    />
  );
}
import ProgramacaoTab from '../src/components/ProgramacaoTab';
import { INITIAL_PROGRAMACAO } from '../src/utils/initialProgramacaoData';
import { cargosQueFaltam, novosCargos } from '../src/utils/hierarquia';
import type { Funcionario, GrupoEquipe } from '../src/types';
import { DesktopSidebar } from '../src/app/shell/DesktopSidebar';
import PrototipoErp from './prototipoErp';
import { DesktopTopBar } from '../src/app/shell/DesktopTopBar';
import { MobileBottomNav } from '../src/app/shell/MobileBottomNav';
import { MeuPerfilModal } from '../src/components/perfil/MeuPerfilModal';
import type { MeuAvatar } from '../src/app/perfil/usePerfis';
import { PRIMARY_MODULE_IDS, ROLE_ACCESS, SIDEBAR_NAVIGATION_GROUPS, destinoDaAba } from '../src/app/navigation/navigation';
import { PesquisaGlobal } from '../src/app/shell/PesquisaGlobal';
import * as fx from './fixtures';
import { RouteMotion } from '../src/shared/ui/RouteMotion';
import { TelaCheia } from '../src/shared/ui/TelaCheia';
import { AbasDaTela, idDaAba, type ItemDasAbas } from '../src/shared/ui/AbasDaTela';
import { PageHeader } from '../src/shared/ui/PageHeader';
import { PularParaConteudo } from '../src/shared/ui/PularParaConteudo';
import { instalarGuardaDeMovimento } from '../src/shared/motion/guardaDeMovimento';
import { LoginScreen } from '../src/auth/LoginScreen';
import { descreverSalvamento } from '../src/cloud/estadoSalvamento';
import { apagarDeVez, criarExclusao, restaurarExclusao, type ExclusaoRegistro } from '../src/cloud/exclusoes';

const noop = () => {};

/** Tela de entrada com estado, para conferir o primeiro acesso (Crie sua senha). */
function EntradaDeExemplo() {
  const [email, setEmail] = React.useState('');
  const [senha, setSenha] = React.useState('');
  const [mostrar, setMostrar] = React.useState(false);
  return (
    <LoginScreen
      username={email} password={senha} showPassword={mostrar} isAuthenticating={false} loginError="" loginNotice=""
      onUsernameChange={setEmail} onPasswordChange={setSenha} onTogglePasswordVisibility={() => setMostrar(atual => !atual)} onSubmit={event => event.preventDefault()} onPasswordRecovery={noop}
    />
  );
}
const noopImportAbastecimentos = (items: unknown[] = []) => ({
  requested: items.length,
  accepted: 0,
  rejected: items.length,
  totalAfter: 0,
});

/**
 * Frotas e Manutenção com estado (aba única, 23/11/2026): liberar, entrar,
 * conferir e abrir OS voltam para a tela, como no app.
 */
function FrotaManutencaoPreview({ vistaInicial, soManutencao = false, relatorio }: { vistaInicial?: VistaFrotaManutencao; soManutencao?: boolean; relatorio?: React.ComponentProps<typeof FrotaManutencao>['relatorio'] }) {
  const [registros, setRegistros] = React.useState(() => {
    const base = [...fx.controlesEquipamentos, ...fx.controlesBasculantes, ...fx.controlesManutencao];
    // ?muitos=60: repete a frota por 60 dias, perto do volume real (uns 2 mil lançamentos).
    const dias = Number(new URLSearchParams(location.search).get('muitos') || 0);
    if (!dias) return base;
    const doDia = (iso: string, menos: number) => new Date(Date.parse(`${iso}T12:00:00Z`) - menos * 86_400_000).toISOString().slice(0, 10);
    return base.flatMap(registro => Array.from({ length: dias }, (_, d) => ({ ...registro, id: `${registro.id}-${d}`, chave: `${registro.chave ?? registro.id}-${d}`, data: doDia(registro.data, d) })));
  });
  const [ordens, setOrdens] = React.useState(() => {
    const vistas = new Set<string>();
    return [...fx.ordensManutencao, ...fx.ordensServico].filter(item => !vistas.has(item.id) && vistas.add(item.id));
  });
  const [logs, setLogs] = React.useState<HistoryLog[]>([]);
  const equipamentos = React.useMemo(() => {
    const vistos = new Set<string>();
    return [...fx.equipamentos, ...fx.equipamentosQuadro, ...fx.equipamentosManutencao].filter(item => !vistos.has(item.id) && vistos.add(item.id));
  }, []);
  const salvar = (registro: (typeof registros)[number], descricao = `Editou o controle de ${registro.prefixo}.`) => {
    setRegistros(atual => atual.some(item => item.id === registro.id) ? atual.map(item => item.id === registro.id ? registro : item) : [registro, ...atual]);
    setLogs(atual => [{ id: `log-${Date.now()}`, timestamp: new Date().toLocaleString('pt-BR'), usuario: 'Deivid Santana', acao: 'Editou', tela: 'Manutenção', descricao }, ...atual]);
  };
  return (
    <FrotaManutencao
      relatorio={relatorio}
      vistaInicial={vistaInicial ?? (buscaDaUrl ? 'quadro' : undefined)}
      manutencao={{
        ordensServico: ordens,
        equipamentos,
        controlesEquipamentos: registros,
        responsavel: 'Deivid Santana',
        podeEditar: true,
        podeReabrirConferencia: true,
        historyLogs: logs,
        onSave: (ordem, novo) => setOrdens(atual => novo ? [ordem, ...atual] : atual.map(item => item.id === ordem.id ? ordem : item)),
        onSaveControle: registro => salvar(registro),
        onSalvarConferencia: salvar,
        onDelete: noop,
      }}
      frota={soManutencao ? undefined : {
        registros,
        equipamentos,
        empresas: fx.empresas,
        funcionarios: fx.funcionarios,
        gruposEquipe: [fx.grupo],
        ordensServico: ordens,
        registeredBy: 'Deivid Santana',
        onSave: (registro, novo) => setRegistros(atual => (novo ? [registro, ...atual] : atual.map(item => (item.id === registro.id ? registro : item)))),
        onImport: noop,
        onApplyCadastroSge: noop,
        onDeleteMany: noop,
        onOpenEquipmentRegistration: noop,
        onAddOperationalDrivers: noop,
        canApproveFleet: true,
      }}
      quadro={(dia, verSituacao, busca, verOrdens) => <QuadroFrotaPreview dia={dia} onAbrirSituacao={verSituacao} busca={busca || buscaDaUrl} onVerOrdens={verOrdens} />}
    />
  );
}

/** Quadro com estado: o que se salva no painel volta para o quadro, como no app. */
/** Prefixo vindo da outra tela (Quadro <-> Manutenção), como no app. */
const buscaDaUrl = new URLSearchParams(location.search).get('busca') || '';

function QuadroFrotaPreview({ dia, onAbrirSituacao, busca, onVerOrdens }: { dia: string; onAbrirSituacao: () => void; busca: string; onVerOrdens?: (prefixo: string) => void }) {
  const [registros, setRegistros] = React.useState(fx.controlesQuadro);
  const [equipamentos, setEquipamentos] = React.useState(fx.equipamentosQuadro);
  return (
    <QuadroFrota
      buscaInicial={busca}
      onVerOrdens={onVerOrdens}
      equipamentos={equipamentos}
      registros={registros}
      gruposEquipe={[fx.grupo]}
      abastecimentos={fx.abastecimentosQuadro as never}
      frentes={[{ id: 'fr-av', nome: 'AV. BRASIL', situacao: 'Em execução', ativo: true, criadoEm: '', atualizadoEm: '' }]}
      funcionarios={fx.funcionarios}
      podeEditar
      usuario="Deivid"
      onSave={(registro, novo) => setRegistros(atual => (novo ? [registro, ...atual] : atual.map(item => (item.id === registro.id ? registro : item))))}
      onSaveMany={itens => setRegistros(atual => {
        const trocados = new Map(itens.filter(item => !item.novo).map(item => [item.registro.id, item.registro]));
        return [...itens.filter(item => item.novo).map(item => item.registro), ...atual.map(item => trocados.get(item.id) ?? item)];
      })}
      onDeleteMany={ids => setRegistros(atual => atual.filter(item => !ids.includes(item.id)))}
      podeRemover
      onRemoverEquipamentos={itens => {
        const ids = new Set(itens.map(item => item.equipamentoId));
        setEquipamentos(atual => atual.map(item => (ids.has(item.id) ? { ...item, status: 'Desmobilizado' } : item)));
        const registroIds = new Set(itens.map(item => item.registroId).filter(Boolean));
        setRegistros(atual => atual.filter(item => !registroIds.has(item.id)));
      }}
      onNavigate={noop}
      dia={dia}
      onAbrirSituacao={onAbrirSituacao}
    />
  );
}
const blockRegistryDeletion = new URLSearchParams(location.search).get('blockedRegistry') === '1';
// O menu real de produção mostra só os módulos principais (SIDEBAR_NAVIGATION_GROUPS
// filtrado por papel), não os 35 itens de NAVIGATION_GROUPS: usar a lista completa aqui
// fazia o preview do menu parecer bem maior do que ele é de verdade.
const previewGroups = SIDEBAR_NAVIGATION_GROUPS
  .map(g => ({ label: g.label, items: g.items.filter(item => (PRIMARY_MODULE_IDS as readonly string[]).includes(item.id)) }))
  .filter(g => g.items.length > 0);

// Cadastros com estado de verdade: excluir tira da lista e põe na Lixeira,
// restaurar devolve. Com ?blockedRegistry=1 todo cadastro aparece como usado
// em lançamentos, para conferir a janela que trava a exclusão; com
// ?emUso=alguns só um em cada três fica travado, para conferir o lote misto.
const algunsEmUso = new URLSearchParams(location.search).get('emUso') === 'alguns';
// Com ?vazio=1 abre sem nenhuma estaca, para conferir o primeiro uso.
function EstacasPreview() {
  const [controle, setControle] = React.useState(() => (new URLSearchParams(window.location.search).get('vazio') ? { lotes: [], cravacoes: [] } : fx.controleEstacas));
  return <EstacasTab controle={controle} obras={fx.obras} onChange={setControle} responsavel="Deivid" />;
}

/**
 * Estrutura de exemplo para Pessoas (22/11/2026): um gerente, dois
 * engenheiros, os encarregados abaixo deles e o resto da equipe abaixo dos
 * encarregados. Com ?cargos=0 os cargos começam vazios (primeiro uso).
 */
const pessoasComLider = (): Funcionario[] => {
  const gerente = { id: 'pg-1', matricula: '100001', nome: 'Paulo Henrique Rocha', cargo: 'GERENTE DE OBRA', telefone: '', empresaId: 'emp-1', ativo: true, status: 'ATIVO' } as Funcionario;
  const engenheiros = [
    { id: 'pg-2', matricula: '100002', nome: 'Ana Beatriz Lima', cargo: 'ENGENHEIRA CIVIL', telefone: '', empresaId: 'emp-1', ativo: true, status: 'ATIVO', liderMatricula: '100001', liderNome: gerente.nome } as Funcionario,
    { id: 'pg-3', matricula: '100003', nome: 'Rodrigo Prado', cargo: 'ENGENHEIRO CIVIL', telefone: '', empresaId: 'emp-1', ativo: true, status: 'ATIVO', liderMatricula: '100001', liderNome: gerente.nome } as Funcionario,
    { id: 'pg-4', matricula: '100004', nome: 'Carla Mendes', cargo: 'TÉCNICA DE SEGURANÇA', telefone: '', empresaId: 'emp-1', ativo: true, status: 'ATIVO', liderMatricula: '100001', liderNome: gerente.nome } as Funcionario,
  ];
  const efetivo = [...fx.funcionarios, ...fx.efetivoPresenca];
  const encarregados = efetivo.filter(pessoa => pessoa.cargo === 'ENCARREGADO');
  const resto = efetivo.filter(pessoa => pessoa.cargo !== 'ENCARREGADO');
  const comLider = [
    ...encarregados.map((pessoa, i) => ({ ...pessoa, liderMatricula: engenheiros[i % 2].matricula, liderNome: engenheiros[i % 2].nome })),
    ...resto.map((pessoa, i) => {
      const chefe = encarregados[i % encarregados.length];
      return i % 11 === 10 ? pessoa : { ...pessoa, liderMatricula: chefe.matricula, liderNome: chefe.nome };
    }),
  ];
  return [gerente, ...engenheiros, ...comLider];
};

const equipesComMembros = (pessoas: Funcionario[]): GrupoEquipe[] => fx.equipesPresenca.map((equipe, i) => ({
  ...equipe,
  funcionarioIds: pessoas.filter((_, j) => j >= 4 && j % fx.equipesPresenca.length === i).map(pessoa => pessoa.id),
}));

function CadastrosPreview({ pedidoNovoColaborador = 0 }: { pedidoNovoColaborador?: number } = {}) {
  const [listas, setListas] = React.useState<Record<string, Array<{ id: string } & Record<string, unknown>>>>(() => {
    const pessoas = pessoasComLider();
    const semCargos = new URLSearchParams(location.search).get('cargos') === '0';
    return ({
    cargos: semCargos ? [] : novosCargos(cargosQueFaltam(pessoas, []), []),
    gruposEquipe: equipesComMembros(pessoas),
    empresas: [...fx.empresas],
    funcionarios: pessoas,
    equipamentos: [...fx.equipamentos],
    obras: [...fx.obras],
    comboios: [...fx.comboios],
    combustiveis: [...fx.combustiveis],
    lubrificantes: [...fx.lubrificantes],
    etapas: [...fx.etapasRamos],
    frentesServico: [
      { id: 'FRE-1', nome: 'Aterro Ramo 900', ramoLocal: 'Ramo 900', servico: 'Aterro compactado', responsavel: 'Encarregado Paulo', situacao: 'Em execução', ativo: true, criadoEm: '', atualizadoEm: '' },
      { id: 'FRE-2', nome: 'Corte Ramo 1400', ramoLocal: 'Ramo 1400', servico: 'Escavação e carga', situacao: 'Paralisada', ativo: true, criadoEm: '', atualizadoEm: '' },
    ],
    servicosObra: [
      { id: 'SER-1', codigo: '3.1', descricao: 'Aterro compactado', unidade: 'm³', quantidadePrevista: 48000, situacao: 'Ativo', ativo: true, criadoEm: '', atualizadoEm: '' },
      { id: 'SER-2', codigo: '2.4', descricao: 'Escavação e carga', unidade: 'm³', quantidadePrevista: 62500, situacao: 'Ativo', ativo: true, criadoEm: '', atualizadoEm: '' },
    ],
    canteiros: [
      { id: 'CAN-1', nome: 'Fábrica' },
      { id: 'CAN-2', nome: 'Pátio Aracaré' },
    ],
  } as never);
  });
  const [exclusoes, setExclusoes] = React.useState<ExclusaoRegistro[]>([]);
  const salvar = (tabela: string) => (item: { id: string }) => setListas(atual => ({
    ...atual,
    [tabela]: atual[tabela].some(registro => registro.id === item.id)
      ? atual[tabela].map(registro => (registro.id === item.id ? item as never : registro))
      : [...atual[tabela], item as never],
  }));
  const usos = (_tabela?: string, id = ''): Array<{ collection: string; count: number }> => (
    blockRegistryDeletion || (algunsEmUso && Number(id.replace(/\D/g, '')) % 3 === 0)
      ? [{ collection: 'Abastecimentos', count: 12 }, { collection: 'Presenças', count: 3 }]
      : []
  );
  const excluirVarios = (tabela: string, alvos: Array<{ id: string; rotulo: string }>) => {
    const agora = new Date().toISOString();
    const travados = alvos.filter(alvo => usos(tabela, alvo.id).length > 0).map(alvo => ({ ...alvo, usos: usos(tabela, alvo.id) }));
    const livres = alvos.filter(alvo => usos(tabela, alvo.id).length === 0 && listas[tabela].some(item => item.id === alvo.id));
    const novas = livres.map(alvo => criarExclusao({ tabela, registro: listas[tabela].find(item => item.id === alvo.id)!, rotulo: alvo.rotulo, usuario: 'Deivid Santana', agora }));
    const ids = new Set(livres.map(alvo => alvo.id));
    setListas(atual => ({ ...atual, [tabela]: atual[tabela].filter(item => !ids.has(item.id)) }));
    setExclusoes(atual => [...novas, ...atual]);
    return { excluidos: livres.map((alvo, indice) => ({ ...alvo, exclusaoId: novas[indice].id })), travados };
  };
  const restaurarVarios = (exclusaoIds: string[]) => {
    const pedidos = exclusoes.filter(item => exclusaoIds.includes(item.id) && !item.restauradoEm);
    if (pedidos.length === 0) return { ok: false, mensagem: 'Não achei esses itens na Lixeira.' };
    const agora = new Date().toISOString();
    setListas(atual => {
      const proximo = { ...atual };
      pedidos.forEach(exclusao => { proximo[exclusao.tabela] = [...proximo[exclusao.tabela], exclusao.registro as never]; });
      return proximo;
    });
    setExclusoes(atual => atual.map(item => (exclusaoIds.includes(item.id) ? restaurarExclusao(item, 'Deivid Santana', agora) : item)));
    return { ok: true, mensagem: pedidos.length === 1 ? `${pedidos[0].rotulo} voltou para a lista.` : `${pedidos.length} cadastros voltaram para a lista.` };
  };
  const apagarVarios = (exclusaoIds: string[]) => {
    const agora = new Date().toISOString();
    setExclusoes(atual => atual.map(item => (exclusaoIds.includes(item.id) ? apagarDeVez(item, 'Deivid Santana', agora) : item)));
    return { ok: true, mensagem: exclusaoIds.length === 1 ? 'Excluído de vez.' : `${exclusaoIds.length} cadastros foram excluídos de vez.` };
  };
  return (
    <CadastrosTab
      pedidoNovoColaborador={pedidoNovoColaborador}
      gruposEquipe={listas.gruposEquipe as never}
      onSaveGrupoEquipe={salvar('gruposEquipe')}
      onSyncEquipesPlanilha={async () => ({ success: true, message: 'ok' })}
      cargos={listas.cargos as never}
      onSaveCargo={salvar('cargos')}
      onSaveCargos={novos => setListas(atual => ({ ...atual, cargos: [...novos, ...atual.cargos] as never }))}
      empresas={listas.empresas as never}
      obras={listas.obras as never}
      equipamentos={listas.equipamentos as never}
      funcionarios={listas.funcionarios as never}
      comboios={listas.comboios as never}
      combustiveis={listas.combustiveis as never}
      lubrificantes={listas.lubrificantes as never}
      canteiros={listas.canteiros as never}
      etapas={listas.etapas as never}
      frentesServico={listas.frentesServico as never}
      servicosObra={listas.servicosObra as never}
      historyLogs={[]}
      exclusoes={exclusoes}
      podeEditar
      podeExcluir
      onSaveEmpresa={salvar('empresas')}
      onSaveObra={salvar('obras')}
      onSaveEquipamento={salvar('equipamentos')}
      onSaveFuncionario={salvar('funcionarios')}
      onSaveComboio={salvar('comboios')}
      onSaveTipoCombustivel={salvar('combustiveis')}
      onSaveCanteiro={salvar('canteiros')}
      onSaveProdutoLubrificacao={salvar('lubrificantes')}
      onSaveEtapaServico={salvar('etapas')}
      onSaveFrente={salvar('frentesServico')}
      onSaveServico={salvar('servicosObra')}
      onInativar={(tabela, id) => setListas(atual => ({
        ...atual,
        [tabela]: atual[tabela].map(registro => (registro.id === id ? { ...registro, ativo: false, status: tabela === 'equipamentos' ? 'Desmobilizado' : 'INATIVO' } : registro)),
      }))}
      usosDoCadastro={usos}
      onExcluir={(tabela, id, rotulo) => {
        const resultado = excluirVarios(tabela, [{ id, rotulo }]);
        if (resultado.excluidos.length > 0) return { ok: true, exclusaoId: resultado.excluidos[0].exclusaoId };
        return { ok: false, usos: resultado.travados[0]?.usos || [], mensagem: resultado.travados.length ? undefined : 'Cadastro não encontrado.' };
      }}
      onRestaurar={exclusaoId => restaurarVarios([exclusaoId])}
      onExcluirVarios={excluirVarios}
      onRestaurarVarios={restaurarVarios}
      onApagarDeVez={apagarVarios}
      onImportCadastros={() => ({ success: true, message: 'ok' })}
    />
  );
}

// Espelha o link público depois da mudança de desempenho: a resposta traz só o
// dia aberto, e escolher outro dia na régua vai buscar aquele dia. O e2e cobre
// o caminho inteiro — marcar, enviar, e voltar a um dia anterior.
const HOJE_PRESENCA = '2026-09-03';
const ONTEM_PRESENCA = '2026-09-02';

function PresencaFluxoCompleto() {
  const [dataSelecionada, setDataSelecionada] = React.useState(HOJE_PRESENCA);
  const [registros, setRegistros] = React.useState<typeof fx.registrosEnviados>([]);
  const [buscando, setBuscando] = React.useState(false);

  const selecionarDia = (dia: string) => {
    if (dia === dataSelecionada) return;
    setBuscando(true);
    window.setTimeout(() => {
      setDataSelecionada(dia);
      setRegistros(dia === HOJE_PRESENCA ? fx.registrosEnviados : fx.registrosDiaAnterior);
      setBuscando(false);
    }, 60);
  };

  return (
    <PresencaTempoRealPublica
      token="presenca-exemplo"
      gruposEquipe={[fx.grupo]}
      funcionarios={fx.equipeFuncionarios}
      empresas={fx.empresas}
      obras={fx.obras}
      meuGrupo={fx.grupo}
      meusRegistros={registros}
      datasDisponiveis={[HOJE_PRESENCA, ONTEM_PRESENCA]}
      dataSelecionada={dataSelecionada}
      dataAtual={HOJE_PRESENCA}
      onSelectDate={selecionarDia}
      isLoadingCloud={buscando}
      loadError=""
      onRetry={noop}
      onSubmitPresenca={async () => {
        setRegistros(fx.registrosEnviados);
        return { success: true, message: 'Enviado.', submissionId: 'env-e2e-001' };
      }}
      onUpdateRecord={async () => ({ success: true, message: 'Atualizado.' })}
      proximoSabado="2026-09-05"
      onSaveSaturdayScale={async () => ({ success: true, message: 'Escala salva.' })}
    />
  );
}

// Molde da TelaCheia com 18 subtelas agrupadas (Materiais, Estacas e
// Cadastros na fase 2): prova que as abas cabem a 1366 px sem rolagem lateral
// e que a área de dados ocupa o resto da tela e rola por dentro.
const SUBTELAS_MOLDE: ReadonlyArray<ItemDasAbas> = [
  { id: 'lancar', rotulo: 'Lançar' },
  { grupo: 'painel', rotulo: 'Painel', abas: [{ id: 'resumo', rotulo: 'Visão geral' }, { id: 'graficos', rotulo: 'Gráficos' }, { id: 'relatorios', rotulo: 'Relatórios' }] },
  { grupo: 'obra', rotulo: 'Na obra', abas: [{ id: 'previsto', rotulo: 'Previsto do mês' }, { id: 'utilizacao', rotulo: 'Uso por ramo' }, { id: 'apontadores', rotulo: 'Apontadores', contador: 3, contadorRotulo: 'envios novos' }, { id: 'botafora', rotulo: 'Bota-fora' }, { id: 'viagens', rotulo: 'Viagens da jazida' }] },
  { grupo: 'controle', rotulo: 'Controle', abas: [{ id: 'estoque', rotulo: 'Estoque' }, { id: 'movimentos', rotulo: 'Movimentos' }, { id: 'recebimentos', rotulo: 'Recebimentos' }, { id: 'transferencias', rotulo: 'Transferências' }] },
  { grupo: 'cadastrar', rotulo: 'Cadastrar', abas: [{ id: 'cadastro', rotulo: 'Materiais' }, { id: 'locais', rotulo: 'Ramos e locais' }, { id: 'fornecedores', rotulo: 'Fornecedores' }, { id: 'importacoes', rotulo: 'Importar planilha' }, { id: 'lixeira', rotulo: 'Lixeira' }] },
];

function MoldePreview() {
  const [aba, setAba] = React.useState(new URLSearchParams(location.search).get('aba') || 'apontadores');
  const linhas = Array.from({ length: 60 }, (_, indice) => indice + 1);
  return (
    <TelaCheia id="molde-tab" rotulo="Molde" idAbaAtiva={idDaAba('molde', aba)} idDados="molde-dados" chaveRolagem={aba}
      cabecalho={<PageHeader eyebrow="Suprimentos" title="Materiais"
        abas={<AbasDaTela id="molde" rotulo="Subtelas de materiais" abas={SUBTELAS_MOLDE} ativa={aba} onTrocar={setAba} idPainel="molde-dados" testId="molde-aba" />}
        actions={<button type="button" className="inline-flex min-h-10 items-center rounded-xl bg-[#176b4d] px-4 text-sm font-bold text-white">Novo lançamento</button>} />}
      faixa={<div className="rounded-2xl border border-slate-200 bg-white p-2"><input type="search" aria-label="Buscar" placeholder="Buscar material, ramo ou nota" className="w-full rounded-xl border border-slate-200 px-3" /></div>}
      rodape={<p className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600">60 linhas · Total 1.234 t</p>}>
      <div className="h-full min-h-0 overflow-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Linhas de exemplo</caption>
          <thead className="sticky top-0 bg-white"><tr><th className="px-3 py-2">Linha</th><th className="px-3 py-2">Material</th><th className="px-3 py-2 text-right">Quantidade</th></tr></thead>
          <tbody>{linhas.map(linha => <tr key={linha} className="border-t border-slate-100"><td className="px-3 py-2">{linha}</td><td className="px-3 py-2">Material de exemplo {linha}</td><td className="px-3 py-2 text-right tabular-nums">{(linha * 12.5).toLocaleString('pt-BR')} t</td></tr>)}</tbody>
        </table>
      </div>
    </TelaCheia>
  );
}

// Mais de cinco equipes, para o preview mostrar o "Mostrar mais equipes" do painel.
// fx.grupo já está em equipesPresenca (g-1); repetir dava chave React duplicada.
const equipesPainel = [...fx.equipesPresenca,
  ...['Terraplenagem Norte', 'Drenagem', 'Pavimentação', 'Topografia', 'Obras de arte'].map((nome, i) => ({
    ...fx.grupo, id: `painel-extra-${i}`, nome: `Equipe ${nome}`, frenteServico: `Ramo ${(i + 3) * 100}`, token: `painel-extra-${i}`,
  }))];

// Correções já feitas, para a subtela Histórico mostrar a tabela no preview.
const historicoPresencasPreview = fx.presencasHistorico.slice(0, 4).map((registro, indice) => ({
  id: `hist-${indice}`,
  presencaId: registro.id,
  grupoId: registro.grupoId,
  funcionarioId: registro.funcionarioId,
  data: registro.data,
  editadoPor: indice % 2 ? 'Deivid Santana' : 'Ana Paula (RH)',
  editadoEm: `${registro.data}T1${indice}:2${indice}:00-03:00`,
  motivo: ['Atestado entregue no escritório', 'Chegou depois do envio', 'Engano no toque', 'Férias aprovadas'][indice],
  valorAnterior: 'Ausente',
  valorNovo: ['Atestado', 'Atraso', 'Presente', 'Férias'][indice],
}));

// Presença do painel com estado, para inativar, desfazer e reativar no preview.
function PresencaAdminViva() {
  const [lista, setLista] = React.useState(() => [...fx.presencasHistorico]);
  const [equipes] = React.useState(() => [...fx.equipesPresenca]);
  const trocar = (ids: string[], ativar: boolean) => setLista(atual => (ativar ? reativar(atual, ids) : inativar(atual, ids, 'Deivid')));
  return (
    <ControlePresencaTab
      empresas={fx.empresas}
      funcionarios={fx.efetivoPresenca}
      obras={fx.obras}
      gruposEquipe={equipes}
      ehAdmin
      presencasLink={somenteAtivos(lista)}
      presencasInativas={lista.filter(item => item.inativoEm)}
      historicoPresencas={historicoPresencasPreview}
      onGerenciarEquipes={noop}
      onUpdatePresencaLink={noop}
      onLancarPresencaManual={noop}
      onInativarPresencaLink={ids => trocar(ids, false)}
      onReativarPresencaLink={ids => trocar(ids, true)}
    />
  );
}

// Combustível com estado de verdade, para lançar, corrigir e excluir no preview.
function CombustivelVivo() {
  const [lista, setLista] = React.useState(() => [...fx.abastecimentos, ...fx.abastecimentosConsumo] as never[]);
  // Lixeira de mentira: guarda o que saiu para o Desfazer devolver.
  const lixeira = React.useRef(new Map<string, never[]>());
  type Item = { id: string };
  return (
    <LancamentosTab
      empresas={fx.empresas}
      comboios={fx.comboios}
      combustiveis={fx.combustiveis}
      lubrificantes={fx.lubrificantes}
      abastecimentos={lista}
      lubrificacoes={fx.lubrificacoes}
      equipamentos={[...fx.equipamentos, ...fx.equipamentosQuadro]}
      registrosFrota={fx.controlesQuadro}
      usuario="Deivid"
      onOpenControle={noop}
      onSaveAbastecimento={(item, novo) => setLista(atual => (novo ? [...atual, item as never] : atual.map(x => ((x as Item).id === item.id ? item as never : x))))}
      onSaveAbastecimentos={itens => setLista(atual => atual.map(x => (itens.find(item => item.id === (x as Item).id) as never) ?? x))}
      onDeleteAbastecimento={id => setLista(atual => atual.filter(x => (x as Item).id !== id))}
      onDeleteAbastecimentos={ids => {
        const chave = `exc-${Date.now()}`;
        lixeira.current.set(chave, lista.filter(x => ids.includes((x as Item).id)));
        setLista(atual => atual.filter(x => !ids.includes((x as Item).id)));
        return [chave];
      }}
      onRestaurarAbastecimentos={chaves => {
        const devolvidos = chaves.flatMap(chave => lixeira.current.get(chave) ?? ([] as never[]));
        setLista(atual => [...atual, ...devolvidos]);
        return { ok: devolvidos.length > 0, mensagem: devolvidos.length ? '' : 'Nada para devolver.' };
      }}
      onImportAbastecimentos={noopImportAbastecimentos}
      onSaveLubrificacao={noop}
      onDeleteLubrificacao={noop}
    />
  );
}

/**
 * Menu do preview com "Meu perfil" de verdade: tocar no nome (rodapé do menu)
 * abre o diálogo e salvar troca a bolinha na hora (sem nuvem). ?perfil=1 abre
 * já aberto.
 */
// Guia Relatórios (modo 'gerar') e Dashboards > Por área (modo 'ver') com o
// módulo escolhido aberto ao lado da lista (28/11 e 30/11/2026).
function PainelDoModuloPreview({ aberto, painel, modo }: { aberto: RelatorioDoCatalogo | null; painel: HTMLElement | null; modo: ModoDoPainel }) {
  const rel = aberto ? { nome: aberto.nome, onVoltar: noop } : null;
  return (
    <NoPainelDoRelatorio ativo={Boolean(aberto)} alvo={painel} modo={modo}>
      {rel && aberto?.aba === 'pluviometro' && <PluviometroTab diarios={fx.diariosChuva} obras={fx.obras} responsavel="Deivid Santana" podeEditar onSave={noop} relatorio={rel} />}
      {rel && aberto?.aba === 'contratacao' && <ContratacaoTab relatorio={rel} />}
      {rel && aberto?.aba === 'lancamentos' && <DieselPreview relatorio={{ ...rel, parte: aberto.parte as 'resumo' | 'consumo' }} />}
      {rel && (aberto?.aba === 'controle-equipamentos' || aberto?.aba === 'manutencao') && <FrotaManutencaoPreview key={aberto.id} relatorio={{ ...rel, parte: aberto.parte as 'fechamento' | 'manutencao-dia' }} />}
    </NoPainelDoRelatorio>
  );
}

function RelatoriosPreview() {
  const [aberto, setAberto] = React.useState<RelatorioDoCatalogo | null>(null);
  const [painel, setPainel] = React.useState<HTMLElement | null>(null);
  return (
    <>
      <RelatoriosTab podeVer={() => true} aberto={aberto} onAbrir={setAberto} onPainel={setPainel} />
      <PainelDoModuloPreview aberto={aberto} painel={painel} modo="gerar" />
    </>
  );
}

function DashboardsPreview() {
  const [aberto, setAberto] = React.useState<RelatorioDoCatalogo | null>(null);
  const [painel, setPainel] = React.useState<HTMLElement | null>(null);
  return (
    <>
      <DashboardsTab
        abastecimentos={[...fx.abastecimentos, ...fx.abastecimentosConsumo] as never[]}
        equipamentos={fx.equipamentos}
        controlesEquipamentos={fx.controlesEquipamentos}
        presencasLink={fx.presencasHistorico}
        diariosObra={fx.diariosChuva}
        solicitacoes={exemploSolicitacoes()}
        podeVer={() => true}
        onNavigate={noop}
        aberto={aberto}
        onAbrir={setAberto}
        onPainel={setPainel}
      />
      <PainelDoModuloPreview aberto={aberto} painel={painel} modo="ver" />
    </>
  );
}

function DieselPreview({ relatorio }: { relatorio: React.ComponentProps<typeof LancamentosTab>['relatorio'] }) {
  return (
    <LancamentosTab
      empresas={fx.empresas}
      comboios={fx.comboios}
      combustiveis={fx.combustiveis}
      lubrificantes={fx.lubrificantes}
      abastecimentos={fx.abastecimentosConsumo}
      lubrificacoes={fx.lubrificacoes}
      equipamentos={fx.equipamentosQuadro}
      registrosFrota={fx.controlesQuadro}
      usuario="Deivid"
      onOpenControle={noop}
      onSaveAbastecimento={noop}
      onImportAbastecimentos={noopImportAbastecimentos}
      onSaveLubrificacao={noop}
      relatorio={relatorio}
    />
  );
}

function SidebarPreview(props: Omit<React.ComponentProps<typeof DesktopSidebar>, 'pessoa' | 'onAbrirPerfil' | 'onSair' | 'onPesquisar'>) {
  const [aberto, setAberto] = React.useState(new URLSearchParams(location.search).get('perfil') === '1');
  const [avatar, setAvatar] = React.useState<MeuAvatar>({ nome: 'Deivid Santana', cor: '#176b4d', foto: null });
  return (
    <>
      <DesktopSidebar {...props} pessoa={{ ...avatar, papel: 'Administrador' }} onAbrirPerfil={() => setAberto(true)} onSair={noop} onPesquisar={noop} />
      <MeuPerfilModal
        open={aberto}
        perfil={{ nome: avatar.nome, email: 'deivid@renea.com.br', papel: 'gestor', cor: avatar.cor, foto: avatar.foto }}
        onClose={() => setAberto(false)}
        onSalvar={async ({ nome, cor, foto }) => { setAvatar({ nome, cor, foto }); }}
      />
    </>
  );
}


/** Programação com estado: criar, editar e lançar produção voltam para a tela. */
function ProgramacaoPreview() {
  const [itens, setItens] = React.useState<PlanejamentoItem[]>(INITIAL_PROGRAMACAO.itens.map(item => ({ ...item })));
  const [producao, setProducao] = React.useState<RegistroProducao[]>([
    { id: 'p1', data: '2026-11-12', servicoId: 'servico-guia', planejamentoId: 'programacao-ramo-1400-guia', servicoDescricao: 'GUIA', unidade: 'M', quantidade: 24, frente: 'RAMO 1400', responsavel: 'SILLAME', ativo: true, criadoEm: '2026-11-12T18:00:00Z', atualizadoEm: '2026-11-12T18:00:00Z' },
    { id: 'p2', data: '2026-11-13', servicoId: 'servico-guia', planejamentoId: 'programacao-ramo-1400-guia', servicoDescricao: 'GUIA', unidade: 'M', quantidade: 20, frente: 'RAMO 1400', responsavel: 'SILLAME', ativo: true, criadoEm: '2026-11-13T18:00:00Z', atualizadoEm: '2026-11-13T18:00:00Z' },
    { id: 'p3', data: '2026-11-12', servicoId: 'servico-sarjeta', planejamentoId: 'programacao-ramo-1400-sarjeta', servicoDescricao: 'SARJETA', unidade: 'M', quantidade: 30, frente: 'RAMO 1400', responsavel: 'SILLAME', ativo: true, criadoEm: '2026-11-12T18:00:00Z', atualizadoEm: '2026-11-12T18:00:00Z' },
    { id: 'p4', data: '2026-11-13', servicoId: 'servico-sub-base', planejamentoId: 'programacao-ramo-200a-sub-base', servicoDescricao: 'SUB BASE', unidade: 'M', quantidade: 55, frente: 'RAMO 200A', responsavel: 'LAGOA', ativo: true, criadoEm: '2026-11-13T18:00:00Z', atualizadoEm: '2026-11-13T18:00:00Z' },
    { id: 'p5', data: '2026-11-13', servicoId: 'servico-tubo', planejamentoId: 'programacao-ramo-1300-tubo', servicoDescricao: 'TUBO', unidade: 'M', quantidade: 6, frente: 'RAMO 1300', responsavel: 'SILLAME E RODRIGO', ativo: true, criadoEm: '2026-11-13T18:00:00Z', atualizadoEm: '2026-11-13T18:00:00Z' },
  ]);
  return (
    <ProgramacaoTab
      planejamento={itens}
      producao={producao}
      servicos={INITIAL_PROGRAMACAO.servicos}
      responsavel="Deivid Santana"
      podeEditar
      onSavePlanejamento={(item, novo) => setItens(atual => (novo ? [item, ...atual] : atual.map(linha => (linha.id === item.id ? item : linha))))}
      onSaveProducao={(item, novo) => setProducao(atual => (novo ? [item, ...atual] : atual.map(linha => (linha.id === item.id ? item : linha))))}
      podeApagar
      onApagarProducao={id => setProducao(atual => atual.filter(linha => linha.id !== id))}
    />
  );
}

const screens: Record<string, React.ReactNode> = {
  'prototipo-erp': <PrototipoErp />,
  molde: <MoldePreview />,
  programacao: <ProgramacaoPreview />,
  sidebar: (
    <div className="erp-shell" style={{ height: '100dvh' }}>
      <SidebarPreview activeTab="presenca" groups={previewGroups} onNavigate={noop} />
      <main style={{ flex: 1, background: '#fff' }} />
    </div>
  ),
  topbar: (
    <div className="erp-shell" style={{ height: '100dvh' }}>
      <SidebarPreview activeTab="dashboard" groups={previewGroups} onNavigate={noop} />
      <main className="erp-workspace">
        <DesktopTopBar activeTab="dashboard" isCloudConnected lastCloudSync="04/09/2026 21:40" />
      </main>
    </div>
  ),
  // Pesquisa aberta como o operador vê: o colaborador aparece, Cadastros não.
  pesquisa: (
    <PesquisaGlobal
      fontes={{ equipamentos: fx.equipamentos, funcionarios: fx.funcionarios, ordensServico: fx.ordensServico }}
      aberto
      onAbertoChange={noop}
      podeAbrir={tab => destinoDaAba(tab, ROLE_ACCESS.operador) !== null}
      onNavigate={noop}
    />
  ),
  cadastros: <CadastrosPreview />,
  'cadastro-novo-colaborador': <CadastrosPreview pedidoNovoColaborador={1} />,
  estacas: <EstacasPreview />,
  frotas: <FrotaManutencaoPreview />,
  combustivel: <CombustivelVivo />,
  // Operador: o App não manda os de excluir, então a tela não mostra Excluir (A7).
  'combustivel-operador': (
    <LancamentosTab
      empresas={fx.empresas}
      comboios={fx.comboios}
      combustiveis={fx.combustiveis}
      lubrificantes={fx.lubrificantes}
      abastecimentos={[...fx.abastecimentos, ...fx.abastecimentosConsumo] as never[]}
      lubrificacoes={fx.lubrificacoes}
      equipamentos={[...fx.equipamentos, ...fx.equipamentosQuadro]}
      registrosFrota={fx.controlesQuadro}
      usuario="José"
      combustivelInicial="historico"
      onOpenControle={noop}
      onSaveAbastecimento={noop}
      onImportAbastecimentos={noopImportAbastecimentos}
      onSaveLubrificacao={noop}
    />
  ),
  'combustivel-consumo': (
    <LancamentosTab
      empresas={fx.empresas}
      comboios={fx.comboios}
      combustiveis={fx.combustiveis}
      lubrificantes={fx.lubrificantes}
      abastecimentos={fx.abastecimentosConsumo}
      lubrificacoes={fx.lubrificacoes}
      equipamentos={fx.equipamentosQuadro}
      registrosFrota={fx.controlesQuadro}
      usuario="Deivid"
      combustivelInicial="historico"
      onOpenControle={noop}
      onSaveAbastecimento={noop}
      onDeleteAbastecimento={noop}
      onDeleteAbastecimentos={() => []}
      onImportAbastecimentos={noopImportAbastecimentos}
      onSaveLubrificacao={noop}
      onDeleteLubrificacao={noop}
    />
  ),
  solicitacoes: <SolicitacoesPreview />,
  dashboards: <DashboardsPreview />,
  relatorios: <RelatoriosPreview />,
  // Relatório aberto dentro da guia Relatórios (26/11/2026).
  'rel-chuva': <PluviometroTab diarios={fx.diariosChuva} obras={fx.obras} responsavel="Deivid Santana" podeEditar onSave={noop} relatorio={{ nome: 'Mapa de chuvas do mês', onVoltar: noop }} />,
  'rel-contratacao': <ContratacaoTab relatorio={{ nome: 'Resumo de contratações', onVoltar: noop }} />,
  'rel-frota': <FrotaManutencaoPreview relatorio={{ nome: 'Relatórios da frota', parte: 'fechamento', onVoltar: noop }} />,
  'rel-manutencao': <FrotaManutencaoPreview relatorio={{ nome: 'Manutenção do dia', parte: 'manutencao-dia', onVoltar: noop }} />,
  'rel-diesel': <DieselPreview relatorio={{ nome: 'Fornecimento de diesel', parte: 'resumo', onVoltar: noop }} />,
  contratacao: <ContratacaoTab />,
  // Link individual: ?screen=contratacao-link&link=5&papel=gerente_2
  'contratacao-link': <div className="min-h-dvh bg-[#f7f8f6] p-[var(--renea-respiro)]"><ContratacaoPeloLink token={new URLSearchParams(location.search).get('link') || '6'} /></div>,
  dev: <DevComCompras />,
  pluviometro: <PluviometroTab diarios={fx.diariosChuva} obras={fx.obras} responsavel="Deivid Santana" podeEditar onSave={noop} />,
  'diario-obra': (
    <DiarioObraTab
      diarios={fx.diariosChuva}
      obras={fx.obras}
      gruposEquipe={[fx.grupo]}
      presencasLink={fx.presencasHistorico}
      controlesEquipamentos={fx.controlesEquipamentos}
      apontamentos={[]}
      responsavel="Deivid Santana"
      podeEditar
      onSave={noop}
    />
  ),
  colaboradores: (
    <ColaboradoresTab
      funcionarios={fx.equipeFuncionarios}
      empresas={fx.empresas}
      gruposEquipe={[fx.grupo]}
      presencasLink={fx.presencasHistorico}
      controlesEquipamentos={fx.controlesEquipamentos}
      onNavigate={noop}
      responsavel="Preview"
      onAlterarSituacao={noop}
    />
  ),
  // Efetivo grande para ver a lista em lotes de 50.
  'colaboradores-lote': (
    <ColaboradoresTab
      funcionarios={Array.from({ length: 130 }, (_, indice) => ({
        ...fx.equipeFuncionarios[indice % fx.equipeFuncionarios.length],
        id: `lote-${indice}`,
        nome: `${fx.equipeFuncionarios[indice % fx.equipeFuncionarios.length].nome} ${String(indice + 1).padStart(3, '0')}`,
      }))}
      empresas={fx.empresas}
      gruposEquipe={[fx.grupo]}
      presencasLink={[]}
      controlesEquipamentos={[]}
      onNavigate={noop}
    />
  ),
  manutencao: <FrotaManutencaoPreview vistaInicial={buscaDaUrl ? 'ordens' : 'parados'} />,
  'manutencao-so': <FrotaManutencaoPreview vistaInicial="parados" soManutencao />,
  painel: (
    <Dashboard
      nomePessoa={'Deivid Santana'}
      empresas={fx.empresas}
      obras={fx.obras}
      equipamentos={fx.equipamentos}
      funcionarios={fx.equipeFuncionarios}
      comboios={fx.comboios}
      combustiveis={fx.combustiveis}
      lubrificantes={fx.lubrificantes}
      abastecimentos={fx.abastecimentos}
      lubrificacoes={[]}
      historyLogs={[]}
      ordensServico={fx.ordensServico}
      presencasLink={fx.registrosEnviados}
      controlesEquipamentos={fx.controlesEquipamentos}
      gruposEquipe={equipesPainel}
      onNavigate={noop}
    />
  ),
  'presenca-admin': <PresencaAdminViva />,
  presenca: (
    <PresencaTempoRealPublica
      token="presenca-exemplo"
      gruposEquipe={[fx.grupo]}
      funcionarios={fx.equipeFuncionarios}
      empresas={fx.empresas}
      obras={fx.obras}
      meuGrupo={fx.grupo}
      meusRegistros={[]}
      dataSelecionada="2026-09-03"
      dataAtual="2026-09-03"
      isLoadingCloud={false}
      loadError=""
      onRetry={noop}
      onSubmitPresenca={async () => ({ success: true, message: 'Enviado.' })}
      onUpdateRecord={async () => ({ success: true, message: 'Atualizado.' })}
    />
  ),
  'presenca-fluxo': <PresencaFluxoCompleto />,
  login: <EntradaDeExemplo />,
  'presenca-enviada': (
    <PresencaTempoRealPublica
      token="presenca-exemplo"
      gruposEquipe={[fx.grupo]}
      funcionarios={fx.equipeFuncionarios}
      empresas={fx.empresas}
      obras={fx.obras}
      meuGrupo={fx.grupo}
      meusRegistros={fx.registrosEnviados}
      dataSelecionada="2026-09-03"
      dataAtual="2026-09-03"
      isLoadingCloud={false}
      loadError=""
      onRetry={noop}
      onSubmitPresenca={async () => ({ success: true, message: 'Enviado.' })}
      onUpdateRecord={async () => ({ success: true, message: 'Atualizado.' })}
    />
  ),
};

// Mesma guarda global de movimento reduzido do app (src/main.tsx).
instalarGuardaDeMovimento();

const key = new URLSearchParams(location.search).get('screen') || 'painel';
// Com ?shell=1 a tela abre dentro do menu lateral e da barra do topo, com as
// mesmas medidas do App.tsx, para conferir a página inteira em cada largura.
const estadoSalvamentoPreview = new URLSearchParams(location.search).get('salvamento') || '';
const comShell = new URLSearchParams(location.search).get('shell') === '1';
const ABA_DO_PREVIEW: Record<string, string> = {
  painel: 'dashboard', combustivel: 'lancamentos', 'combustivel-operador': 'lancamentos', 'combustivel-consumo': 'lancamentos',
  frotas: 'controle-equipamentos', 'presenca-admin': 'presenca', 'rel-chuva': 'relatorios', 'rel-contratacao': 'relatorios', 'rel-frota': 'relatorios', 'rel-manutencao': 'relatorios', 'rel-diesel': 'relatorios', 'colaboradores-lote': 'colaboradores',
};
const abaAtiva = ABA_DO_PREVIEW[key] || key;
const previewQueryClient = new QueryClient();

// Os links públicos rodam fora do ERP (PublicLinksApp), sem o
// #main-tab-viewport e os estilos de formulário dele. A pesquisa também fica
// fora dele no App.
// O link de presença também: no app ele tem a página só para ele, com uma
// <main> só (auditoria de 21/10/2026, M2).
const isPublicScreen = ['login', 'pesquisa', 'presenca', 'presenca-fluxo', 'presenca-enviada', 'prototipo-erp'].includes(key);

createRoot(document.getElementById('app-root')!).render(
  <QueryClientProvider client={previewQueryClient}>
    {isPublicScreen ? (screens[key] ?? null) : comShell ? (
      <div className="erp-shell">
        <PularParaConteudo />
        <SidebarPreview activeTab={abaAtiva} groups={previewGroups} onNavigate={noop} />
        <main className="erp-workspace" id="main-workspace">
          <DesktopTopBar
            activeTab={abaAtiva}
            isCloudConnected
            // ?salvamento=falhou|aguardando|enviando|offline mostra cada estado do topo.
            salvamento={descreverSalvamento({
              online: estadoSalvamentoPreview !== 'offline',
              conectado: estadoSalvamentoPreview !== 'falhou',
              enviando: estadoSalvamentoPreview === 'enviando',
              pendente: ['falhou', 'aguardando', 'offline'].includes(estadoSalvamentoPreview),
              falhasSeguidas: estadoSalvamentoPreview === 'falhou' ? 2 : 0,
            })}
            onRetryUpload={noop}
            lastCloudSync="04/09/2026 21:40"
          />
          <div id="main-tab-viewport" tabIndex={-1} className="flex-1 overflow-x-clip w-full max-w-none p-[var(--renea-respiro)]">
            <RouteMotion>{screens[key] ?? <p>Tela desconhecida: {key}</p>}</RouteMotion>
          </div>
        </main>
        <MobileBottomNav activeTab={abaAtiva} allowedTabs={previewGroups.flatMap(grupo => grupo.items.map(item => item.id))} onNavigate={noop} onAbrirMenu={noop} menuAberto={false} />
      </div>
    ) : <div
      id="main-tab-viewport"
      /* Sem a casca, a tela roda dentro do padding responsivo. Com um
         `padding: 28` fixo o preview inventava estouro e escondia o recuo
         real das telas — a verificação de largura não valia nada. */
      className="mx-auto w-full max-w-[1440px] p-3.5 sm:p-4 md:p-7 2xl:p-10"
      style={{ background: '#fff', minHeight: '100vh' }}
    >
      {screens[key] ?? <p>Tela desconhecida: {key}</p>}
    </div>}
  </QueryClientProvider>,
);
