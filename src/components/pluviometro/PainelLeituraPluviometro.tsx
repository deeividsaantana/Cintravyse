import type { RefObject } from 'react';
import { CheckCircle2, CloudRain, RotateCcw, Sun } from 'lucide-react';
import type { CondicaoClimatica, DiarioObra } from '../../types';
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, FOCO, ROTULO } from '../cadastros/estilos';

const CLIMAS: CondicaoClimatica[] = ['Bom', 'Nublado', 'Chuva fraca', 'Chuva forte', 'Impraticável'];

const formatarDiaLongo = (iso: string) => {
  const texto = new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

interface PainelLeituraProps {
  diaSelecionado: string;
  hojeIso: string;
  mesSelecionado: string;
  diario: DiarioObra | undefined;
  valor: Partial<DiarioObra>;
  temRascunho: boolean;
  responsavel: string;
  podeEditar: boolean;
  campoMmRef: RefObject<HTMLInputElement | null>;
  onMudarRascunho: (mudanca: Partial<DiarioObra>) => void;
  onLimparRascunho: () => void;
  onDiaSemChuva: () => void;
  onSalvar: () => void;
  onEscolherOutroDia: (novoDia: string) => void;
}

export function PainelLeituraPluviometro({
  diaSelecionado,
  hojeIso,
  diario,
  valor,
  temRascunho,
  responsavel,
  podeEditar,
  campoMmRef,
  onMudarRascunho,
  onLimparRascunho,
  onDiaSemChuva,
  onSalvar,
  onEscolherOutroDia,
}: PainelLeituraProps) {
  return (
    <section
      className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-slate-200 bg-white"
      aria-label={diaSelecionado ? `Leitura de ${diaSelecionado}` : 'Leitura do dia'}
      data-testid="pluviometro-painel-dia"
    >
      {!diaSelecionado ? (
        <div className="grid flex-1 place-items-center p-8 text-center text-sm text-[#5b6870]">
          Escolha um dia à esquerda para registrar ou conferir o pluviômetro.
        </div>
      ) : (
        <>
          <header data-pluviometro-entrada className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-semibold text-slate-900">{formatarDiaLongo(diaSelecionado)}</h2>
                <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                  diario
                    ? 'border-emerald-200 bg-emerald-50 text-[#176b4d]'
                    : 'border-orange-200 bg-orange-50 text-[#c2410c]'
                }`}>
                  {diario ? 'Registrado' : 'Sem leitura'}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-[#5b6870]">
                {diario
                  ? `Registrado por ${diario.responsavel || responsavel} · altere abaixo para corrigir`
                  : 'Registre os milímetros medidos no pluviômetro ou marque dia sem chuva (0 mm)'}
              </p>
            </div>

            {podeEditar && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onDiaSemChuva}
                  className={BOTAO_SECUNDARIO}
                  data-testid="pluviometro-dia-seco"
                >
                  <Sun className="size-4 text-[#176b4d]" aria-hidden="true" />
                  Dia sem chuva (0 mm)
                </button>
                {temRascunho && (
                  <button type="button" onClick={onLimparRascunho} className={BOTAO_SECUNDARIO}>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Desfazer edição
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSalvar}
                  className={BOTAO_PRIMARIO}
                  data-testid="pluviometro-salvar"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {diario ? 'Salvar correção' : 'Salvar leitura'}
                </button>
              </div>
            )}
          </header>

          <fieldset disabled={!podeEditar} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            <legend className="sr-only">Leitura meteorológica do dia</legend>

            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['climaManha', 'Clima de manhã'],
                ['climaTarde', 'Clima à tarde'],
              ] as const).map(([chave, titulo]) => (
                <div key={chave}>
                  <span className={ROTULO}>{titulo}</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={titulo}>
                    {CLIMAS.map(opcao => {
                      const atual = (valor[chave] || 'Bom') === opcao;
                      return (
                        <button
                          key={opcao}
                          type="button"
                          aria-pressed={atual}
                          onClick={() => onMudarRascunho({ [chave]: opcao })}
                          className={`min-h-11 rounded-lg border px-2.5 text-xs font-semibold transition lg:min-h-8 ${
                            atual
                              ? opcao === 'Impraticável'
                                ? 'border-[#c2410c] bg-[#c2410c] text-white'
                                : 'border-[#176b4d] bg-[#176b4d] text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-[#176b4d]'
                          } ${FOCO}`}
                        >
                          {opcao}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block space-y-1">
                <span className={ROTULO}>Pluviômetro (mm)</span>
                <input
                  ref={campoMmRef}
                  id="pluv-mm"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  placeholder="0"
                  value={valor.precipitacaoMm ?? ''}
                  onChange={event => onMudarRascunho({ precipitacaoMm: event.target.value === '' ? undefined : Number(event.target.value) })}
                  className={CAMPO}
                />
              </label>

              <label className="block space-y-1">
                <span className={ROTULO}>Horas paradas por chuva</span>
                <input
                  id="pluv-horas"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  placeholder="0"
                  value={valor.horasParadasClima ?? ''}
                  onChange={event => onMudarRascunho({ horasParadasClima: event.target.value === '' ? undefined : Number(event.target.value) })}
                  onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); onSalvar(); } }}
                  className={CAMPO}
                />
              </label>

              <label className="block space-y-1">
                <span className={ROTULO}>Outro dia específico</span>
                <input
                  id="pluv-dia"
                  type="date"
                  max={hojeIso}
                  value={diaSelecionado}
                  onChange={event => { if (event.target.value) onEscolherOutroDia(event.target.value); }}
                  className={CAMPO}
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className={ROTULO}>Observação de frente / impacto</span>
                <textarea
                  rows={2}
                  placeholder="Ex.: paralisação de terraplenagem no Ramo 1300 das 14h às 17h…"
                  value={valor.observacao ?? ''}
                  onChange={event => onMudarRascunho({ observacao: event.target.value })}
                  className={`${CAMPO} py-2`}
                />
              </label>

              <label className="block space-y-1">
                <span className={ROTULO}>Visitas / fiscalização no dia</span>
                <textarea
                  rows={2}
                  placeholder="Fiscalização, medição conjunta, vistoria…"
                  value={valor.visitas ?? ''}
                  onChange={event => onMudarRascunho({ visitas: event.target.value })}
                  className={`${CAMPO} py-2`}
                />
              </label>
            </div>

            <p className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#f7f8f6] px-3 py-2 text-xs text-[#5b6870]">
              <CloudRain className="size-4 shrink-0 text-[#176b4d]" aria-hidden="true" />
              O Mapa de chuvas oficial em A4 para justificativa contratual fica pronto na guia Relatórios.
            </p>
          </fieldset>
        </>
      )}
    </section>
  );
}
