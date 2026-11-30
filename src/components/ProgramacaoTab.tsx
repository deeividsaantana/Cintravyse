import { useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { CalendarDays, FileSpreadsheet, FileText, GanttChartSquare, List, MessageCircle, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import type { PlanejamentoItem, RegistroProducao, ServicoObra } from '../types';
import { PageHeader } from '../shared/ui/PageHeader';
import { SoParaGerar, SoParaVer, VoltarAosRelatorios, type ModoRelatorio } from '../shared/ui/RelatorioNaAba';
import { TelaCheia } from '../shared/ui/TelaCheia';
import { AbasDaTela, idDaAba } from '../shared/ui/AbasDaTela';
import { TabelaPadrao, type ColunaTabela } from '../shared/ui/TabelaPadrao';
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO } from './cadastros/estilos';
import { formatarData } from '../utils/formato';
import { completarEstacasDaCarga } from '../utils/initialProgramacaoData';
import {
  SITUACOES,
  avancoGeral,
  diaLocal,
  inicioDaSemana,
  producaoDaAtividade,
  resumirAtividade,
  textoDoDia,
  type ResumoAtividade,
  type SituacaoAtividade,
} from '../utils/programacao';
import { AtividadeForm } from './programacao/AtividadeForm';
import { EditarLancamento } from './programacao/EditarLancamento';
import { CartoesDoDia } from './programacao/CartoesDoDia';
import { QuadroProgramacao } from './programacao/QuadroProgramacao';
import { AvancoFisico } from './programacao/AvancoFisico';
import { BarraAvanco, COR_SITUACAO, SeloSituacao, diaMes, numeroObra } from './programacao/visual';
import { useAtalhoNovo } from '../shared/hooks/useAtalhoNovo';
import { useTelaLarga } from '../shared/hooks/useTelaLarga';
import { AtividadesLadoALado } from './programacao/AtividadesLadoALado';

interface Props {
  planejamento: PlanejamentoItem[];
  producao: RegistroProducao[];
  servicos: ServicoObra[];
  responsavel: string;
  podeEditar: boolean;
  onSavePlanejamento: (item: PlanejamentoItem, isNew: boolean) => void;
  onSaveProducao: (item: RegistroProducao, isNew: boolean) => void;
  /** Dono do sistema (erp_dev_owners): o único que apaga lançamento de vez. */
  podeApagar?: boolean;
  onApagarProducao?: (id: string) => void;
  /** Aba que abre primeiro (a guia Relatórios abre direto no avanço ou na produção). */
  /** Aberto pela guia Relatórios: a parte do relatório e o caminho de volta. */
  relatorio?: ModoRelatorio & { parte: 'avanco' | 'producao' | 'lista' };
}

type Aba = 'hoje' | 'quadro' | 'lista' | 'avanco' | 'producao';
const DIAS_NO_QUADRO = 14;
const ordenarTexto = (lista: Iterable<string>) => [...new Set(lista)].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
const abaInicial = (): Aba => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'hoje' : 'quadro');

export default function ProgramacaoTab({ planejamento: planejamentoSalvo, producao, servicos, responsavel, podeEditar, onSavePlanejamento, onSaveProducao, podeApagar = false, onApagarProducao, relatorio }: Props) {
  const escopo = useRef<HTMLElement>(null);
  const planejamento = useMemo(() => planejamentoSalvo.map(completarEstacasDaCarga), [planejamentoSalvo]);
  const hoje = diaLocal();
  const [aba, setAba] = useState<Aba>(() => relatorio?.parte ?? abaInicial());
  const [busca, setBusca] = useState('');
  const [verFiltros, setVerFiltros] = useState(false);
  const [frente, setFrente] = useState('');
  const [encarregado, setEncarregado] = useState('');
  const [situacao, setSituacao] = useState<SituacaoAtividade | ''>('');
  const [dia, setDia] = useState(hoje);
  const [inicioQuadro, setInicioQuadro] = useState(() => inicioDaSemana(hoje));
  const [aberta, setAberta] = useState<{ id: string | null } | null>(null);
  // 30/11/2026 (Pedra & Floresta): em Atividades, lista e ficha lado a lado no computador largo.
  const ladoALado = useTelaLarga('(min-width: 1280px)') && aba === 'lista' && !relatorio;
  const soForm = Boolean(aberta) && !ladoALado;
  // N abre uma atividade nova (padrão de lançamento, 15/11/2026).
  useAtalhoNovo(() => setAberta({ id: null }), podeEditar && !aberta);
  const [lancamentoAberto, setLancamentoAberto] = useState<RegistroProducao | null>(null);
  const [aviso, setAviso] = useState('');
  const [exportando, setExportando] = useState(false);

  useGSAP(() => {
    if (!escopo.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(escopo.current.querySelectorAll('[data-linha-lista]'), { opacity: 0, y: 10 }, {
      opacity: 1, y: 0, duration: 0.35, stagger: 0.03, ease: 'power3.out', clearProps: 'transform,opacity',
    });
  }, { scope: escopo, dependencies: [aba, dia] });

  const resumos = useMemo(
    () => planejamento.map(item => resumirAtividade(item, producao, hoje)),
    [planejamento, producao, hoje],
  );

  const frentes = useMemo(() => ordenarTexto(planejamento.map(item => item.frente || '')), [planejamento]);
  const encarregados = useMemo(() => ordenarTexto(planejamento.map(item => item.responsavel || item.equipeNome || '')), [planejamento]);

  // Frente, encarregado e busca valem para todas as subtelas; a situação, para as atividades.
  const termo = busca.trim().toLocaleLowerCase('pt-BR');
  const casaBusca = (texto: string) => !termo || texto.toLocaleLowerCase('pt-BR').includes(termo);
  const semSituacao = resumos.filter(({ item }) =>
    (!frente || item.frente === frente)
    && (!encarregado || (item.responsavel || item.equipeNome) === encarregado)
    && casaBusca(`${item.servicoDescricao} ${item.frente || ''} ${item.responsavel || ''} ${item.equipamentos || ''} ${item.estacaInicial || ''}`));
  const contagem = SITUACOES.map(opcao => ({ ...opcao, total: semSituacao.filter(resumo => resumo.situacao === opcao.id).length }));
  const filtrados = semSituacao
    .filter(resumo => (situacao ? resumo.situacao === situacao : resumo.situacao !== 'cancelada'))
    .sort((a, b) => (a.item.frente || '').localeCompare(b.item.frente || '', 'pt-BR', { numeric: true }) || a.item.dataInicio.localeCompare(b.item.dataInicio));
  const avanco = avancoGeral(semSituacao);

  const idsFiltrados = new Set(semSituacao.map(resumo => resumo.item.id));
  const producaoFiltrada = producao.filter(registro => registro.ativo !== false
    && (!frente || registro.frente === frente)
    && (!encarregado || !registro.planejamentoId || idsFiltrados.has(registro.planejamentoId))
    && casaBusca(`${registro.servicoDescricao} ${registro.frente || ''} ${registro.responsavel} ${registro.observacao || ''}`));

  const filtrosAtivos = [
    frente && `Frente: ${frente}`,
    encarregado && `Encarregado: ${encarregado}`,
    situacao && `Situação: ${SITUACOES.find(opcao => opcao.id === situacao)?.rotulo}`,
    termo && `Busca: ${busca.trim()}`,
  ].filter(Boolean) as string[];

  const limpar = () => { setBusca(''); setFrente(''); setEncarregado(''); setSituacao(''); };
  const mostrarAviso = (texto: string) => { setAviso(texto); window.setTimeout(() => setAviso(atual => (atual === texto ? '' : atual)), 5000); };

  const resumoAberto = aberta?.id ? resumos.find(resumo => resumo.item.id === aberta.id) ?? null : null;

  const lancar = (item: PlanejamentoItem, quantidade: number, data: string, observacao = '') => {
    const agora = new Date().toISOString();
    onSaveProducao({
      id: `producao-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      data,
      servicoId: item.servicoId,
      servicoDescricao: item.servicoDescricao,
      unidade: item.unidade,
      quantidade,
      planejamentoId: item.id,
      frente: item.frente,
      equipeNome: item.responsavel || item.equipeNome,
      responsavel,
      observacao: observacao || undefined,
      ativo: true,
      criadoEm: agora,
      atualizadoEm: agora,
    }, true);
    mostrarAviso(`Lançado ${numeroObra(quantidade)} ${item.unidade} em ${item.frente || ''} · ${item.servicoDescricao}. Salvo na nuvem.`);
  };

  const salvarAtividade = (item: PlanejamentoItem, nova: boolean) => {
    onSavePlanejamento(item, nova);
    setAberta(null);
    const acao = item.situacao === 'Cancelado' ? 'cancelada' : item.situacao === 'Concluído' ? 'concluída' : nova ? 'criada' : 'salva';
    mostrarAviso(`Atividade ${item.frente} · ${item.servicoDescricao} ${acao}.`);
  };

  const copiarDia = async () => {
    const texto = textoDoDia(filtrados, dia);
    try {
      if (typeof navigator.share === 'function' && window.innerWidth < 768) {
        await navigator.share({ text: texto });
        return;
      }
      await navigator.clipboard.writeText(texto);
      mostrarAviso(`Programação de ${diaMes(dia)} copiada. Agora é só colar no WhatsApp.`);
    } catch {
      mostrarAviso('Não deu para copiar neste aparelho. Tente pelo computador.');
    }
  };

  const exportar = async (tipo: 'excel' | 'pdf') => {
    setExportando(true);
    try {
      if (aba === 'avanco') {
        const relatorio = await import('./programacao/relatorioAvanco');
        if (tipo === 'excel') await relatorio.baixarExcelAvanco(filtrados, producao, filtrosAtivos, responsavel, hoje);
        else await relatorio.baixarPdfAvanco(filtrados, producao, filtrosAtivos, responsavel, hoje);
        mostrarAviso(tipo === 'excel' ? 'Relatório de avanço em Excel baixado.' : 'Relatório de avanço em PDF baixado.');
        return;
      }
      const modulo = await import('./programacao/exportarProgramacao');
      if (tipo === 'excel') await modulo.baixarExcelProgramacao(filtrados, producaoFiltrada, filtrosAtivos, hoje);
      else {
        await modulo.baixarPdfProgramacao(filtrados, filtrosAtivos, [
          { label: 'Atividades', value: filtrados.length },
          { label: 'Atrasadas', value: filtrados.filter(resumo => resumo.situacao === 'atrasada').length },
          { label: 'Em dia', value: filtrados.filter(resumo => resumo.situacao === 'em-dia').length },
          { label: 'Avanço geral', value: `${Math.round(avanco)}%` },
        ], responsavel, hoje);
      }
      mostrarAviso(tipo === 'excel' ? 'Planilha baixada.' : 'PDF baixado.');
    } catch {
      mostrarAviso('Não foi possível gerar o arquivo. Tente de novo.');
    } finally {
      setExportando(false);
    }
  };

  const colunasLista: ColunaTabela<ResumoAtividade>[] = [
    { chave: 'frente', titulo: 'Frente', render: r => <span className="font-bold">{r.item.frente || '—'}</span>, valorOrdenacao: r => r.item.frente || '', larguraMinima: 110 },
    { chave: 'servico', titulo: 'Serviço', render: r => <span className="font-bold text-slate-900">{r.item.servicoDescricao}</span>, valorOrdenacao: r => r.item.servicoDescricao, larguraMinima: 140 },
    { chave: 'responsavel', titulo: 'Encarregado', render: r => r.item.responsavel || r.item.equipeNome || '—', valorOrdenacao: r => r.item.responsavel || '' },
    { chave: 'periodo', titulo: 'Período', render: r => <span className="whitespace-nowrap tabular-nums">{diaMes(r.item.dataInicio)} a {diaMes(r.item.dataFim)}</span>, valorOrdenacao: r => r.item.dataInicio, valorExportacao: r => `${formatarData(r.item.dataInicio)} a ${formatarData(r.item.dataFim)}` },
    { chave: 'quantidade', titulo: 'Total', alinhamento: 'direita', render: r => `${numeroObra(r.item.quantidadePlanejada)} ${r.item.unidade}`, valorOrdenacao: r => r.item.quantidadePlanejada },
    { chave: 'meta', titulo: 'Meta/dia', alinhamento: 'direita', render: r => <span className="font-bold text-[#176b4d]">{numeroObra(r.meta)} {r.item.unidade}</span>, valorOrdenacao: r => r.meta },
    { chave: 'realizado', titulo: 'Feito', alinhamento: 'direita', render: r => `${numeroObra(r.realizado)} ${r.item.unidade}`, valorOrdenacao: r => r.realizado },
    { chave: 'avanco', titulo: 'Avanço', render: r => <BarraAvanco percentual={r.percentual} situacao={r.situacao} />, valorOrdenacao: r => r.percentual, valorExportacao: r => `${Math.round(r.percentual)}%`, larguraMinima: 140 },
    { chave: 'situacao', titulo: 'Situação', render: r => <SeloSituacao situacao={r.situacao} />, valorOrdenacao: r => SITUACOES.findIndex(opcao => opcao.id === r.situacao), valorExportacao: r => SITUACOES.find(opcao => opcao.id === r.situacao)?.rotulo },
  ];

  const colunasProducao: ColunaTabela<RegistroProducao>[] = [
    { chave: 'data', titulo: 'Dia', render: r => <span className="tabular-nums">{formatarData(r.data)}</span>, valorOrdenacao: r => r.data },
    { chave: 'frente', titulo: 'Frente', render: r => r.frente || '—', valorOrdenacao: r => r.frente || '' },
    { chave: 'servico', titulo: 'Serviço', render: r => <span className="font-bold text-slate-900">{r.servicoDescricao}</span>, valorOrdenacao: r => r.servicoDescricao },
    { chave: 'quantidade', titulo: 'Quantidade', alinhamento: 'direita', render: r => <span className="font-bold">{numeroObra(r.quantidade)} {r.unidade}</span>, valorOrdenacao: r => r.quantidade },
    { chave: 'responsavel', titulo: 'Lançado por', render: r => r.responsavel, valorOrdenacao: r => r.responsavel },
    { chave: 'obs', titulo: 'Observação', render: r => r.observacao || '—', dica: r => r.observacao, noCartao: false },
  ];

  const faixa = (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2" data-testid="programacao-filtros">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 basis-full sm:min-w-48 sm:flex-1 sm:basis-auto">
          <span className="sr-only">Buscar na programação</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#5b6870]" aria-hidden="true" />
          <input value={busca} onChange={event => setBusca(event.target.value)} placeholder="Buscar serviço ou frente" className={`${CAMPO} pl-9`} />
        </label>
        <button
          type="button"
          aria-expanded={verFiltros}
          aria-controls="programacao-filtros-extras"
          onClick={() => setVerFiltros(atual => !atual)}
          className={`${BOTAO_SECUNDARIO} max-sm:flex-1 ${frente || encarregado ? 'border-[#f26a2e]/60' : ''}`}
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          {[frente, encarregado].filter(Boolean).length > 0 ? `Filtros · ${[frente, encarregado].filter(Boolean).length}` : 'Filtros'}
        </button>
        {filtrosAtivos.length > 0 && (
          <button type="button" onClick={limpar} className={BOTAO_SECUNDARIO}>
            <X className="size-4" aria-hidden="true" />
            Limpar
          </button>
        )}
      </div>
      {(verFiltros || frente || encarregado) && (
        <div id="programacao-filtros-extras" className="grid gap-2 sm:grid-cols-2 lg:max-w-xl">
        <label className="min-w-0">
          <span className="sr-only">Frente</span>
          <select value={frente} onChange={event => setFrente(event.target.value)} className={CAMPO}>
            <option value="">Todas as frentes</option>
            {frentes.map(valor => <option key={valor}>{valor}</option>)}
          </select>
        </label>
        <label className="min-w-0">
          <span className="sr-only">Encarregado</span>
          <select value={encarregado} onChange={event => setEncarregado(event.target.value)} className={CAMPO}>
            <option value="">Todos os encarregados</option>
            {encarregados.map(valor => <option key={valor}>{valor}</option>)}
          </select>
        </label>
        </div>
      )}
      {aba !== 'producao' && (
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Filtrar pela situação">
            <button type="button" aria-pressed={situacao === ''} onClick={() => setSituacao('')} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-bold ${situacao === '' ? 'border-slate-400 bg-slate-100 text-slate-900' : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-400'}`}>
              Todas <span className="tabular-nums opacity-80">{semSituacao.length - (contagem.find(opcao => opcao.id === 'cancelada')?.total ?? 0)}</span>
            </button>
            {contagem.filter(opcao => opcao.total > 0 || situacao === opcao.id).map(opcao => (
              <button
                key={opcao.id}
                type="button"
                aria-pressed={situacao === opcao.id}
                onClick={() => setSituacao(atual => (atual === opcao.id ? '' : opcao.id))}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold ${situacao === opcao.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}
              >
                <span className={`size-2.5 rounded-full ${COR_SITUACAO[opcao.id].ponto}`} aria-hidden="true" />
                {opcao.rotulo} <span className="tabular-nums opacity-80">{opcao.total}</span>
              </button>
            ))}
          </div>
          <p className={`${aba === 'avanco' ? 'hidden' : 'hidden md:block'} shrink-0 text-sm font-semibold text-[#5b6870]`}>
            Avanço geral <strong className="text-base font-black tabular-nums text-slate-900">{Math.round(avanco)}%</strong>
          </p>
        </div>
      )}
      <p role="status" aria-live="polite" className={aviso ? 'rounded-xl bg-emerald-50 px-3 py-2 text-sm font-bold text-[#176b4d] ring-1 ring-inset ring-emerald-200' : 'sr-only'}>{aviso}</p>
    </div>
  );

  const atrasadas = contagem.find(opcao => opcao.id === 'atrasada')?.total ?? 0;

  const tabela = (
    <TabelaPadrao
      titulo="Atividades programadas"
      linhas={filtrados}
      colunas={colunasLista}
      idDaLinha={r => r.item.id}
      nomeDoItem={{ um: 'atividade', varios: 'atividades' }}
      onAbrirLinha={r => setAberta({ id: r.item.id })}
      linhaAtivaId={ladoALado ? aberta?.id ?? null : undefined}
      exportar={false}
      testIdLinha="programacao-linha"
      vazio={planejamento.length ? 'Nenhuma atividade com esses filtros.' : 'Nenhuma atividade programada ainda. Toque em "Nova atividade".'}
      resumo={` · avanço geral ${Math.round(avanco)}%`}
    />
  );
  const form = (
    <AtividadeForm
      aberto={Boolean(aberta)}
      painel={ladoALado}
      resumo={resumoAberto}
      producao={resumoAberto ? producaoDaAtividade(resumoAberto.item, producao) : []}
      hoje={hoje}
      podeEditar={podeEditar}
      sugestoes={{ frentes, servicos: ordenarTexto([...servicos.map(item => item.descricao), ...planejamento.map(item => item.servicoDescricao)]), responsaveis: encarregados }}
      onFechar={() => setAberta(null)}
      onSalvar={salvarAtividade}
      onLancar={lancar}
    />
  );
  return (
    <TelaCheia
      ref={escopo}
      id="programacao-tab"
      rotulo="Programação"
      longa={(aba === 'hoje' || aba === 'avanco') && !soForm}
      idAbaAtiva={idDaAba('programacao', aba)}
      idDados="programacao-dados"
      chaveRolagem={aba}
      cabecalho={(
        <PageHeader
          eyebrow="Operação"
          title="Programação"
          abas={relatorio ? <VoltarAosRelatorios relatorio={relatorio} /> : (
            <AbasDaTela
              id="programacao"
              rotulo="Subtelas da programação"
              ativa={aba}
              onTrocar={id => setAba(id as Aba)}
              idPainel="programacao-dados"
              testId="programacao-aba"
              abas={[
                { id: 'hoje', rotulo: 'Dia a dia', curto: 'Dia', icone: CalendarDays },
                { id: 'quadro', rotulo: 'Cronograma', icone: GanttChartSquare, contador: atrasadas, contadorRotulo: 'atrasadas' },
                { id: 'lista', rotulo: 'Atividades', icone: List },
              ]}
            />
          )}
          actions={soForm ? undefined : relatorio ? (
            <SoParaGerar>
              <button type="button" onClick={() => void exportar('excel')} disabled={exportando} className={BOTAO_SECUNDARIO} data-testid="programacao-excel">
                <FileSpreadsheet className="size-4" aria-hidden="true" /> Excel
              </button>
              <button type="button" onClick={() => void exportar('pdf')} disabled={exportando} className={BOTAO_SECUNDARIO} data-testid="programacao-pdf">
                <FileText className="size-4" aria-hidden="true" /> {exportando ? 'Gerando…' : 'PDF'}
              </button>
            </SoParaGerar>
          ) : (
            <>
              <button type="button" onClick={() => void copiarDia()} className={BOTAO_SECUNDARIO} data-testid="programacao-whatsapp">
                <MessageCircle className="size-4" aria-hidden="true" /> Texto do dia
              </button>
              {podeEditar && (
                <button type="button" onClick={() => setAberta({ id: null })} className={`${BOTAO_PRIMARIO} max-sm:order-first px-5`} data-testid="programacao-nova">
                  <Plus className="size-5" aria-hidden="true" />
                  Nova atividade
                </button>
              )}
            </>
          )}
        />
      )}
      faixa={soForm ? undefined : faixa}
    >
      {!aberta && aba === 'hoje' && (
        <CartoesDoDia
          resumos={filtrados}
          dia={dia}
          hoje={hoje}
          podeEditar={podeEditar}
          onTrocarDia={setDia}
          onAbrir={resumo => setAberta({ id: resumo.item.id })}
          onLancar={(resumo, quantidade) => lancar(resumo.item, quantidade, dia)}
          onCopiarDia={() => void copiarDia()}
        />
      )}

      {!aberta && aba === 'quadro' && (
        <QuadroProgramacao
          resumos={filtrados}
          inicio={inicioQuadro}
          dias={DIAS_NO_QUADRO}
          hoje={hoje}
          onTrocarInicio={valor => setInicioQuadro(valor || inicioDaSemana(hoje))}
          onAbrir={resumo => setAberta({ id: resumo.item.id })}
        />
      )}

      {aba === 'lista' && (ladoALado ? (
        <AtividadesLadoALado tabela={tabela} aberta={Boolean(aberta)} podeEditar={podeEditar} onNova={() => setAberta({ id: null })}>{form}</AtividadesLadoALado>
      ) : !aberta && tabela)}

      {!aberta && aba === 'avanco' && (
        <SoParaVer><AvancoFisico
          resumos={filtrados}
          producao={producao}
          hoje={hoje}
          exportando={exportando}
          onExportar={tipo => void exportar(tipo)}
          onAbrirAtividade={id => setAberta({ id })}
        /></SoParaVer>
      )}

      {!aberta && aba === 'producao' && (
        <SoParaVer><TabelaPadrao
          titulo="Apontamentos de produção"
          linhas={producaoFiltrada}
          colunas={colunasProducao}
          idDaLinha={r => r.id}
          nomeDoItem={{ um: 'lançamento', varios: 'lançamentos' }}
          ordenacaoInicial={{ chave: 'data', direcao: 'desc' }}
          onAbrirLinha={podeEditar ? registro => setLancamentoAberto(registro) : undefined}
          exportar={false}
          vazio="Nenhuma produção lançada com esses filtros. Lance pelo Dia a dia ou abrindo a atividade."
        /></SoParaVer>
      )}

      {!ladoALado && form}

      <EditarLancamento
        registro={lancamentoAberto}
        hoje={hoje}
        onFechar={() => setLancamentoAberto(null)}
        onSalvar={(registro, texto) => { onSaveProducao(registro, false); setLancamentoAberto(null); mostrarAviso(texto); }}
        onApagar={podeApagar && onApagarProducao ? registro => { onApagarProducao(registro.id); setLancamentoAberto(null); mostrarAviso('Lançamento apagado de vez.'); } : undefined}
      />
    </TelaCheia>
  );
}
