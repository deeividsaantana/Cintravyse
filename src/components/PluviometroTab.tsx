import { useEffect, useMemo, useRef, useState, type KeyboardEvent as TeclaReact } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { Search } from 'lucide-react';
import type { CondicaoClimatica, DiarioObra, ObraLocal } from '../types';
import { PageHeader } from '../shared/ui/PageHeader';
import { VoltarAosRelatorios, type ModoRelatorio } from '../shared/ui/RelatorioNaAba';
import { TelaCheia } from '../shared/ui/TelaCheia';
import MapaChuva from './MapaChuva';
import { CAMPO, CAMPO_SELECT, FOCO } from './cadastros/estilos';
import { useAtalhoNovo } from '../shared/hooks/useAtalhoNovo';
import { mesesComDiario, montarMesDeChuva } from '../utils/mapaChuva';
import { PainelLeituraPluviometro } from './pluviometro/PainelLeituraPluviometro';

interface PluviometroTabProps {
  diarios: DiarioObra[];
  obras: ObraLocal[];
  responsavel: string;
  podeEditar: boolean;
  onSave: (diario: DiarioObra, isNew: boolean) => void;
  /** Aberto pela guia Relatórios: mostra só o mapa de chuvas do mês. */
  relatorio?: ModoRelatorio;
}

type FiltroDia = 'todos' | 'pendentes' | 'chuva';

const CHAVE_DIA = 'renea_pluviometro_dia_aberto';

const diaLocalHoje = () => {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
};

const lerUltimoDia = () => {
  try { return window.localStorage.getItem(CHAVE_DIA); } catch { return null; }
};
const guardarUltimoDia = (dia: string) => {
  try { window.localStorage.setItem(CHAVE_DIA, dia); } catch { /* sem armazenamento */ }
};

const formatarDiaCurto = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', weekday: 'short' });

export default function PluviometroTab({ diarios, obras, responsavel, podeEditar, onSave, relatorio }: PluviometroTabProps) {
  const escopo = useRef<HTMLElement>(null);
  const buscaRef = useRef<HTMLInputElement>(null);
  const listaDiasRef = useRef<HTMLUListElement>(null);
  const campoMmRef = useRef<HTMLInputElement>(null);

  const hojeIso = diaLocalHoje();
  const [anoHoje, mesHoje] = hojeIso.split('-').map(Number);

  const meses = useMemo(() => {
    const encontrados = mesesComDiario(diarios);
    const chaveAtual = `${anoHoje}-${mesHoje}`;
    const lista = encontrados.some(m => `${m.ano}-${m.mes}` === chaveAtual)
      ? encontrados
      : [{ ano: anoHoje, mes: mesHoje }, ...encontrados];
    return lista.sort((a, b) => (b.ano - a.ano) || (b.mes - a.mes));
  }, [anoHoje, diarios, mesHoje]);

  const [mesSelecionado, setMesSelecionado] = useState(() => {
    const primeiro = meses[0] ?? { ano: anoHoje, mes: mesHoje };
    return `${primeiro.ano}-${String(primeiro.mes).padStart(2, '0')}`;
  });
  const [ano, mes] = mesSelecionado.split('-').map(Number);

  const [filtro, setFiltro] = useState<FiltroDia>('todos');
  const [busca, setBusca] = useState('');
  const [obraId, setObraId] = useState('');
  const [diaSelecionado, setDiaSelecionado] = useState<string>('');
  const [rascunho, setRascunho] = useState<Partial<DiarioObra>>({});
  const [aviso, setAviso] = useState('');

  const resumo = useMemo(() => montarMesDeChuva(diarios, ano, mes), [diarios, ano, mes]);

  const diariosAtivosDoMes = useMemo(() => {
    const mapa = new Map<string, DiarioObra>();
    for (const item of diarios) {
      if (!item?.data || item.ativo === false || !item.data.startsWith(mesSelecionado)) continue;
      if ((item.obraId || '') === obraId) mapa.set(item.data, item);
      else if (!obraId && !mapa.has(item.data)) mapa.set(item.data, item);
    }
    return mapa;
  }, [diarios, mesSelecionado, obraId]);

  const diasDisponiveis = useMemo(() => {
    const base = resumo.dias.filter(d => d.data <= hojeIso || d.milimetros !== null);
    const origem = base.length > 0 ? base : resumo.dias;
    return [...origem].sort((a, b) => b.data.localeCompare(a.data));
  }, [hojeIso, resumo.dias]);

  const diasFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    return diasDisponiveis.filter(d => {
      const reg = diariosAtivosDoMes.get(d.data);
      const choveu = (d.milimetros ?? 0) > 0;
      if (filtro === 'pendentes' && reg) return false;
      if (filtro === 'chuva' && !choveu) return false;
      if (!termo) return true;
      const texto = `${formatarDiaCurto(d.data)} ${d.data} ${reg?.climaManha ?? ''} ${reg?.climaTarde ?? ''} ${reg?.observacao ?? ''} ${reg?.visitas ?? ''}`.toLocaleLowerCase('pt-BR');
      return texto.includes(termo);
    });
  }, [busca, diariosAtivosDoMes, diasDisponiveis, filtro]);

  const selecionarDia = (dia: string) => {
    setDiaSelecionado(dia);
    guardarUltimoDia(dia);
    setRascunho({});
    setAviso('');
  };

  useEffect(() => {
    if (!diasDisponiveis.length) return;
    if (diaSelecionado && diaSelecionado.startsWith(mesSelecionado) && diasDisponiveis.some(d => d.data === diaSelecionado)) {
      return;
    }
    const salvo = lerUltimoDia();
    const candidatoSalvo = salvo && salvo.startsWith(mesSelecionado) ? diasDisponiveis.find(d => d.data === salvo) : undefined;
    const hojeNoMes = diasDisponiveis.find(d => d.data === hojeIso);
    const pendente = diasDisponiveis.find(d => !diariosAtivosDoMes.has(d.data));
    const escolhido = candidatoSalvo ?? hojeNoMes ?? pendente ?? diasDisponiveis[0];
    if (escolhido) selecionarDia(escolhido.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diasDisponiveis, mesSelecionado]);

  const diario = diaSelecionado ? diariosAtivosDoMes.get(diaSelecionado) : undefined;
  const valor = { ...diario, ...rascunho };

  const irParaProximoPendente = () => {
    const pendenteHoje = diasDisponiveis.find(d => d.data === hojeIso && !diariosAtivosDoMes.has(d.data));
    const outroPendente = diasDisponiveis.find(d => !diariosAtivosDoMes.has(d.data));
    const alvo = pendenteHoje ?? outroPendente ?? diasDisponiveis[0];
    if (alvo) selecionarDia(alvo.data);
    window.requestAnimationFrame(() => campoMmRef.current?.focus());
  };

  useAtalhoNovo(irParaProximoPendente, podeEditar && !relatorio);

  const salvar = () => {
    if (!podeEditar || !diaSelecionado) return;
    const agora = new Date().toISOString();
    const mmBruto = valor.precipitacaoMm;
    const mmNumero = mmBruto === undefined || mmBruto === null || String(mmBruto).trim() === ''
      ? 0
      : Math.max(0, Number(mmBruto) || 0);
    const horasBrutas = valor.horasParadasClima;
    const horasNumero = horasBrutas === undefined || horasBrutas === null || String(horasBrutas).trim() === ''
      ? undefined
      : Math.max(0, Number(horasBrutas) || 0);

    onSave({
      id: diario?.id || `diario-${diaSelecionado}-${obraId || 'geral'}`,
      data: diaSelecionado,
      obraId: obraId || undefined,
      climaManha: (valor.climaManha as CondicaoClimatica) || 'Bom',
      climaTarde: (valor.climaTarde as CondicaoClimatica) || 'Bom',
      horasParadasClima: horasNumero,
      precipitacaoMm: mmNumero,
      visitas: valor.visitas?.trim() || undefined,
      observacao: valor.observacao?.trim() || undefined,
      fotos: valor.fotos,
      responsavel: diario?.responsavel || responsavel,
      ativo: diario?.ativo ?? true,
      criadoEm: diario?.criadoEm || agora,
      atualizadoEm: agora,
    }, !diario);

    const proximoSemRegistro = diasDisponiveis.find(d => d.data !== diaSelecionado && !diariosAtivosDoMes.has(d.data));
    setRascunho({});
    setAviso(`Leitura de ${new Date(`${diaSelecionado}T12:00:00`).toLocaleDateString('pt-BR')} salva (${mmNumero.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mm).`);
    if (!diario && proximoSemRegistro) {
      setDiaSelecionado(proximoSemRegistro.data);
      guardarUltimoDia(proximoSemRegistro.data);
    }
  };

  const preencherDiaSemChuva = () => {
    if (!podeEditar) return;
    setRascunho(atual => ({ ...atual, climaManha: 'Bom', climaTarde: 'Bom', precipitacaoMm: 0, horasParadasClima: 0 }));
  };

  const salvarRef = useRef(salvar);
  salvarRef.current = salvar;

  useEffect(() => {
    if (relatorio) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      const alvo = evento.target as HTMLElement | null;
      const digitando = !!alvo && (['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName) || alvo.isContentEditable);

      if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && evento.key.toLowerCase() === 's') {
        evento.preventDefault();
        salvarRef.current();
        return;
      }
      if (evento.key === 'Escape') {
        if (alvo === buscaRef.current && busca) {
          evento.preventDefault();
          setBusca('');
          return;
        }
        if (Object.keys(rascunho).length > 0) {
          evento.preventDefault();
          setRascunho({});
        }
        return;
      }
      if (evento.key === '/' && !digitando && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
        evento.preventDefault();
        buscaRef.current?.focus();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [busca, rascunho, relatorio]);

  const andarNaListaDias = (evento: TeclaReact<HTMLElement>) => {
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
    const itens = Array.from(listaDiasRef.current?.querySelectorAll<HTMLButtonElement>('[data-pluviometro-dia]') ?? []);
    if (!itens.length) return;
    evento.preventDefault();
    const atual = itens.indexOf(document.activeElement as HTMLButtonElement);
    const proximo = atual === -1
      ? (evento.key === 'ArrowDown' ? 0 : itens.length - 1)
      : Math.min(itens.length - 1, Math.max(0, atual + (evento.key === 'ArrowDown' ? 1 : -1)));
    itens[proximo].focus();
  };

  const abrirPelaBusca = (evento: TeclaReact<HTMLInputElement>) => {
    if (evento.key === 'Enter' && diasFiltrados[0]) {
      evento.preventDefault();
      selecionarDia(diasFiltrados[0].data);
      window.requestAnimationFrame(() => campoMmRef.current?.focus());
    } else {
      andarNaListaDias(evento);
    }
  };

  useGSAP(() => {
    if (!escopo.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const alvos = escopo.current.querySelectorAll('[data-pluviometro-entrada]');
    if (!alvos.length) return;
    gsap.fromTo(alvos, { opacity: 0.65, y: 4 }, {
      opacity: 1, y: 0, duration: 0.18, ease: 'power2.out', clearProps: 'transform,opacity',
    });
  }, { scope: escopo, dependencies: [mesSelecionado, diaSelecionado, Boolean(relatorio)] });

  const trocarMes = (valorMes: string) => {
    setMesSelecionado(valorMes);
    setDiaSelecionado('');
    setRascunho({});
    setAviso('');
  };

  const pendentesAteHoje = useMemo(
    () => diasDisponiveis.filter(d => !diariosAtivosDoMes.has(d.data)).length,
    [diariosAtivosDoMes, diasDisponiveis],
  );

  const faixaResumo = !relatorio ? (
    <div className="space-y-2">
      {aviso && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-[#176b4d]">
          <span>{aviso}</span>
          <button type="button" onClick={() => setAviso('')} className={`rounded px-1.5 py-0.5 text-[#5b6870] hover:text-slate-900 ${FOCO}`}>Fechar</button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#f7f8f6] px-3.5 py-2" data-testid="pluviometro-faixa-mes">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <span>
            <span className="text-[#5b6870]">Chuva acumulada </span>
            <strong className="text-sm font-bold tabular-nums text-slate-900">
              {resumo.totalMm.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mm
            </strong>
          </span>
          <span>
            <span className="text-[#5b6870]">Dias com chuva </span>
            <strong className="text-sm font-bold tabular-nums text-[#176b4d]">{resumo.diasComChuva}</strong>
            {resumo.diasImpraticaveis > 0 && <span className="text-[#5b6870]"> ({resumo.diasImpraticaveis} impratic.)</span>}
          </span>
          <span>
            <span className="text-[#5b6870]">Horas paradas </span>
            <strong className={`text-sm font-bold tabular-nums ${resumo.horasParadas > 0 ? 'text-[#c2410c]' : 'text-slate-900'}`}>
              {resumo.horasParadas.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h
            </strong>
          </span>
          <span>
            <span className="text-[#5b6870]">Sem leitura </span>
            <strong className={`text-sm font-bold tabular-nums ${pendentesAteHoje > 0 ? 'text-[#c2410c]' : 'text-[#176b4d]'}`}>
              {pendentesAteHoje}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {obras.length > 1 && (
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5b6870]">
              <span>Obra</span>
              <select
                value={obraId}
                onChange={event => { setObraId(event.target.value); setRascunho({}); }}
                className={`${CAMPO_SELECT} w-auto text-xs`}
                aria-label="Filtrar obra"
              >
                <option value="">Obra geral</option>
                {obras.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
              </select>
            </label>
          )}
          <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5b6870]">
            <span>Mês</span>
            <select
              value={mesSelecionado}
              onChange={event => trocarMes(event.target.value)}
              className={`${CAMPO_SELECT} w-auto text-xs`}
              aria-label="Filtrar mês e ano"
            >
              {meses.map(item => {
                const chave = `${item.ano}-${String(item.mes).padStart(2, '0')}`;
                return (
                  <option key={chave} value={chave}>
                    {new Date(item.ano, item.mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                  </option>
                );
              })}
            </select>
          </label>
        </div>
      </div>
    </div>
  ) : undefined;

  return (
    <TelaCheia
      ref={escopo}
      id="pluviometro-tab"
      rotulo="Pluviômetro"
      longa={Boolean(relatorio)}
      rotuloDados="Leituras diárias do pluviômetro"
      cabecalho={(
        <PageHeader
          eyebrow="Operação"
          title="Pluviômetro"
          abas={relatorio ? <VoltarAosRelatorios relatorio={relatorio} /> : undefined}
        />
      )}
      faixa={faixaResumo}
    >
      {relatorio ? (
        <div id="pluviometro-dados" data-pluviometro-entrada>
          <MapaChuva diarios={diarios} responsavel={responsavel} mesSelecionado={{ ano, mes }} ocultarFiltro />
        </div>
      ) : (
        <div id="pluviometro-dados" className="grid h-full min-h-0 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <label className="lg:hidden">
            <span className="sr-only">Escolher dia do mês</span>
            <select
              value={diaSelecionado}
              onChange={evento => selecionarDia(evento.target.value)}
              className={CAMPO_SELECT}
              data-testid="pluviometro-dia-seletor"
            >
              {diasDisponiveis.map(d => {
                const reg = diariosAtivosDoMes.get(d.data);
                const resumoDia = reg ? `${reg.precipitacaoMm ?? 0} mm · ${reg.climaManha}` : 'Sem leitura';
                return <option key={d.data} value={d.data}>{formatarDiaCurto(d.data)} — {resumoDia}</option>;
              })}
            </select>
          </label>

          <aside className="hidden min-h-0 flex-col gap-2.5 lg:flex" aria-label="Dias do mês">
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 size-4 text-[#5b6870]" aria-hidden="true" />
              <input
                ref={buscaRef}
                type="search"
                value={busca}
                onChange={evento => setBusca(evento.target.value)}
                onKeyDown={abrirPelaBusca}
                placeholder="Buscar dia ou observação"
                aria-label="Buscar dia ou observação"
                className={`${CAMPO} pl-9 pr-9`}
                data-testid="pluviometro-busca"
              />
              <kbd className="pointer-events-none absolute right-2 rounded border border-slate-200 px-1.5 text-xs text-[#5b6870]" aria-hidden="true">/</kbd>
            </label>

            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#f7f8f6] p-1 text-xs" role="group" aria-label="Filtrar dias">
              {([
                ['todos', `Todos (${diasDisponiveis.length})`],
                ['pendentes', `Sem (${pendentesAteHoje})`],
                ['chuva', `Chuva (${resumo.diasComChuva})`],
              ] as const).map(([id, rotulo]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filtro === id}
                  onClick={() => setFiltro(id)}
                  className={`rounded-md px-2 py-1 font-semibold transition-colors ${
                    filtro === id ? 'bg-white text-[#176b4d] shadow-xs' : 'text-[#5b6870] hover:text-slate-900'
                  } ${FOCO}`}
                >
                  {rotulo}
                </button>
              ))}
            </div>

            <nav className="min-h-0 flex-1 overflow-y-auto pr-1" aria-label="Leituras do mês">
              {diasFiltrados.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-[#5b6870]">Nenhum dia neste filtro.</p>
              ) : (
                <ul ref={listaDiasRef} className="space-y-0.5" onKeyDown={andarNaListaDias}>
                  {diasFiltrados.map(d => {
                    const reg = diariosAtivosDoMes.get(d.data);
                    const ativo = diaSelecionado === d.data;
                    const mm = reg?.precipitacaoMm ?? null;
                    const choveu = (mm ?? 0) > 0;
                    return (
                      <li key={d.data}>
                        <button
                          type="button"
                          data-pluviometro-dia
                          data-testid={`pluviometro-dia-${d.data}`}
                          aria-current={ativo ? 'true' : undefined}
                          onClick={() => selecionarDia(d.data)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176b4d] ${
                            ativo ? 'bg-emerald-50 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={`size-2 shrink-0 rounded-full ${
                                !reg ? 'bg-[#f26a2e]' : choveu ? 'bg-[#176b4d]' : 'bg-[#718087]'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="truncate tabular-nums">{formatarDiaCurto(d.data)}</span>
                          </span>
                          <span className={`shrink-0 font-semibold tabular-nums ${
                            !reg ? 'text-[#c2410c]' : choveu ? 'text-[#176b4d]' : 'text-[#5b6870]'
                          }`}>
                            {!reg ? 'Sem leitura' : `${Number(mm ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mm`}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </nav>

            <p className="border-t border-slate-200 pt-2 text-xs leading-relaxed text-[#5b6870]">
              <kbd className="font-sans font-semibold">↑ ↓</kbd> dia · <kbd className="font-sans font-semibold">N</kbd> pendente · <kbd className="font-sans font-semibold">Ctrl S</kbd> salvar
            </p>
          </aside>

          <PainelLeituraPluviometro
            diaSelecionado={diaSelecionado}
            hojeIso={hojeIso}
            mesSelecionado={mesSelecionado}
            diario={diario}
            valor={valor}
            temRascunho={Object.keys(rascunho).length > 0}
            responsavel={responsavel}
            podeEditar={podeEditar}
            campoMmRef={campoMmRef}
            onMudarRascunho={mudanca => setRascunho(atual => ({ ...atual, ...mudanca }))}
            onLimparRascunho={() => setRascunho({})}
            onDiaSemChuva={preencherDiaSemChuva}
            onSalvar={salvar}
            onEscolherOutroDia={novoDia => {
              if (!novoDia.startsWith(mesSelecionado)) setMesSelecionado(novoDia.slice(0, 7));
              selecionarDia(novoDia);
            }}
          />
        </div>
      )}
    </TelaCheia>
  );
}
