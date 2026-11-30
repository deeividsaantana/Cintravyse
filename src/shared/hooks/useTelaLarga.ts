import { useEffect, useState } from 'react';

const TELA_LARGA = '(min-width: 768px)';
const ehTelaLarga = (consulta: string) => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia(consulta).matches;

/**
 * Computador (768 px ou mais) ou celular. Serve para desenhar só a tabela ou
 * só os cartões: as duas juntas, escondendo uma por CSS, dobravam o peso da
 * lista.
 */
export const useTelaLarga = (consulta: string = TELA_LARGA) => {
  const [larga, setLarga] = useState(() => ehTelaLarga(consulta));
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const midia = window.matchMedia(consulta);
    const mudar = () => setLarga(midia.matches);
    mudar();
    midia.addEventListener('change', mudar);
    return () => midia.removeEventListener('change', mudar);
  }, [consulta]);
  return larga;
};
