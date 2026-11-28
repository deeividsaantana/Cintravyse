import { useEffect, useState } from 'react';
import {
  COORDENADA_PADRAO_OBRA,
  interpretarOpenMeteo,
  type ClimaPainel,
  type CoordenadaObra,
  type RespostaOpenMeteo,
} from '../utils/climaObra';

const CHAVE_CACHE_CLIMA = 'renea_clima_painel_v1';
const TTL_CACHE_MS = 20 * 60 * 1000;

interface CacheClima {
  salvoEm: number;
  clima: ClimaPainel;
}

const lerCache = (): ClimaPainel | null => {
  try {
    const bruto = window.localStorage.getItem(CHAVE_CACHE_CLIMA);
    if (!bruto) return null;
    const item = JSON.parse(bruto) as CacheClima;
    if (!item?.clima || Date.now() - Number(item.salvoEm || 0) > TTL_CACHE_MS) return null;
    return item.clima;
  } catch {
    return null;
  }
};

const gravarCache = (clima: ClimaPainel) => {
  try {
    const payload: CacheClima = { salvoEm: Date.now(), clima };
    window.localStorage.setItem(CHAVE_CACHE_CLIMA, JSON.stringify(payload));
  } catch {
    // Sem espaço local: ignora silenciosamente.
  }
};

const obterPosicaoGps = (): Promise<{ coord: CoordenadaObra; origem: 'gps' | 'obra' }> =>
  new Promise(resolve => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ coord: COORDENADA_PADRAO_OBRA, origem: 'obra' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({
        coord: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
        origem: 'gps',
      }),
      () => resolve({ coord: COORDENADA_PADRAO_OBRA, origem: 'obra' }),
      { enableHighAccuracy: false, timeout: 4500, maximumAge: 15 * 60 * 1000 },
    );
  });

export function useClimaDaObra() {
  const [clima, setClima] = useState<ClimaPainel | null>(() => (typeof window !== 'undefined' ? lerCache() : null));
  const [carregando, setCarregando] = useState(!clima);

  const atualizar = async (forcarGps = false) => {
    if (!forcarGps) {
      const emCache = lerCache();
      if (emCache) {
        setClima(emCache);
        setCarregando(false);
        return;
      }
    }
    setCarregando(true);
    try {
      const { coord, origem } = await obterPosicaoGps();
      const params = new URLSearchParams({
        latitude: coord.latitude.toFixed(4),
        longitude: coord.longitude.toFixed(4),
        current: 'temperature_2m,precipitation,weather_code',
        daily: 'precipitation_probability_max,precipitation_sum',
        timezone: 'America/Sao_Paulo',
        forecast_days: '1',
      });
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao consultar previsão');
      const dados = (await res.json()) as RespostaOpenMeteo;
      const interpretado = interpretarOpenMeteo(dados, coord, origem);
      setClima(interpretado);
      gravarCache(interpretado);
    } catch {
      setClima(atual => atual ?? interpretarOpenMeteo(null, COORDENADA_PADRAO_OBRA, 'obra'));
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    void atualizar(false);
  }, []);

  return { clima, carregando, atualizarGps: () => void atualizar(true) };
}
