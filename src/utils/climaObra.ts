export interface CoordenadaObra {
  latitude: number;
  longitude: number;
}

export interface ClimaPainel {
  local: string;
  origem: 'gps' | 'obra';
  temperaturaC: number | null;
  condicao: string;
  chovendoAgora: boolean;
  probabilidadeChuvaPct: number | null;
  chuvaPrevistaHojeMm: number | null;
}

/** Eixo central da obra entre Suzano, Itaquaquecetuba e Mogi das Cruzes. */
export const COORDENADA_PADRAO_OBRA: CoordenadaObra = {
  latitude: -23.522,
  longitude: -46.308,
};

const PONTOS_EIXO_OBRA: ReadonlyArray<{ nome: string; lat: number; lon: number }> = [
  { nome: 'Suzano', lat: -23.5428, lon: -46.3108 },
  { nome: 'Itaquaquecetuba', lat: -23.4864, lon: -46.3483 },
  { nome: 'Mogi das Cruzes', lat: -23.5225, lon: -46.1883 },
];

const distanciaKm = (a: CoordenadaObra, b: { lat: number; lon: number }) => {
  const dLat = (b.lat - a.latitude) * 111.32;
  const dLon = (b.lon - a.longitude) * 111.32 * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(dLat, dLon);
};

/** Nomeia o ponto da obra sem precisar de geocoding reverso externo. */
export function nomearLocalDaObra(coord: CoordenadaObra, origem: 'gps' | 'obra'): string {
  if (origem === 'obra') return 'Eixo Suzano · Itaquaquecetuba · Mogi';
  let maisPerto = PONTOS_EIXO_OBRA[0];
  let menor = distanciaKm(coord, maisPerto);
  for (const ponto of PONTOS_EIXO_OBRA.slice(1)) {
    const dist = distanciaKm(coord, ponto);
    if (dist < menor) {
      menor = dist;
      maisPerto = ponto;
    }
  }
  if (menor <= 18) return `${maisPerto.nome} · GPS`;
  return `GPS (${coord.latitude.toFixed(2)}, ${coord.longitude.toFixed(2)})`;
}

/** Converte código WMO (Open-Meteo) em condição operacional clara para terraplenagem/obra. */
export function descreverCodigoWmo(codigo: number | null | undefined): { condicao: string; chovendo: boolean } {
  if (codigo == null || !Number.isFinite(codigo)) return { condicao: 'Sem leitura meteorológica', chovendo: false };
  if (codigo === 0) return { condicao: 'Céu limpo', chovendo: false };
  if (codigo === 1 || codigo === 2) return { condicao: 'Parcialmente nublado', chovendo: false };
  if (codigo === 3) return { condicao: 'Encoberto', chovendo: false };
  if (codigo === 45 || codigo === 48) return { condicao: 'Neblina', chovendo: false };
  if (codigo >= 51 && codigo <= 57) return { condicao: 'Garoa', chovendo: true };
  if (codigo === 61 || codigo === 80) return { condicao: 'Chuva fraca', chovendo: true };
  if (codigo === 63 || codigo === 81) return { condicao: 'Chuva moderada', chovendo: true };
  if ((codigo >= 65 && codigo <= 67) || codigo === 82) return { condicao: 'Chuva forte', chovendo: true };
  if (codigo >= 95) return { condicao: 'Pancadas com trovoadas', chovendo: true };
  return { condicao: 'Tempo instável', chovendo: false };
}

export interface RespostaOpenMeteo {
  current?: {
    temperature_2m?: number;
    precipitation?: number;
    weather_code?: number;
  };
  daily?: {
    precipitation_probability_max?: Array<number | null>;
    precipitation_sum?: Array<number | null>;
  };
}

/** Interpreta o JSON da Open-Meteo sem inventar zeros quando um campo não vier. */
export function interpretarOpenMeteo(
  dados: RespostaOpenMeteo | null | undefined,
  coord: CoordenadaObra,
  origem: 'gps' | 'obra',
): ClimaPainel {
  const temp = dados?.current?.temperature_2m;
  const precipAtual = dados?.current?.precipitation;
  const wmo = descreverCodigoWmo(dados?.current?.weather_code);
  const prob = dados?.daily?.precipitation_probability_max?.[0];
  const somaMm = dados?.daily?.precipitation_sum?.[0];

  return {
    local: nomearLocalDaObra(coord, origem),
    origem,
    temperaturaC: typeof temp === 'number' && Number.isFinite(temp) ? Math.round(temp) : null,
    condicao: wmo.condicao,
    chovendoAgora: wmo.chovendo || (typeof precipAtual === 'number' && precipAtual > 0),
    probabilidadeChuvaPct: typeof prob === 'number' && Number.isFinite(prob) ? Math.round(prob) : null,
    chuvaPrevistaHojeMm: typeof somaMm === 'number' && Number.isFinite(somaMm) ? Math.round(somaMm * 10) / 10 : null,
  };
}
