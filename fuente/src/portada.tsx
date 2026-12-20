import { useEffect, useLayoutEffect, useState } from 'react';
import { capitulo, listaLibros, nombreCap, versiculos } from './datos';

// Versículo del día: citas comprobadas una a una sobre el texto de la app.
const CITAS: [string, number, number][] = [
  ['Sal', 46, 11],
  ['Sal', 51, 12],
  ['Sal', 63, 2],
  ['Sal', 91, 1],
  ['Sal', 103, 2],
  ['Sal', 118, 24],
  ['Sal', 121, 2],
  ['Sal', 139, 14],
  ['Pr', 3, 5],
  ['Is', 41, 10],
  ['Is', 43, 1],
  ['Is', 49, 15],
  ['Jr', 29, 11],
  ['Mi', 6, 8],
  ['So', 3, 17],
  ['Mt', 5, 8],
  ['Mt', 6, 33],
  ['Mt', 7, 7],
  ['Mt', 11, 28],
  ['Mc', 10, 27],
  ['Lc', 1, 38],
  ['Lc', 6, 36],
  ['Lc', 11, 9],
  ['Jn', 3, 16],
  ['Jn', 6, 35],
  ['Jn', 8, 12],
  ['Jn', 10, 11],
  ['Jn', 11, 25],
  ['Jn', 13, 34],
  ['Jn', 14, 6],
  ['Jn', 14, 27],
  ['Jn', 15, 5],
  ['Jn', 15, 12],
  ['Rm', 5, 5],
  ['Rm', 8, 28],
  ['Rm', 8, 31],
  ['1Co', 13, 4],
  ['1Co', 13, 13],
  ['Ef', 2, 8],
  ['Flp', 4, 4],
  ['Flp', 4, 6],
  ['Flp', 4, 13],
  ['Col', 3, 14],
  ['1Ts', 5, 16],
  ['Hb', 13, 8],
  ['St', 1, 17],
  ['1P', 5, 7],
  ['1Jn', 4, 8],
  ['1Jn', 4, 18],
  ['Ap', 3, 20],
  ['Ap', 21, 5],
  ['Dt', 6, 5],
  ['Jos', 1, 9],
  ['Sb', 11, 24],
];

// Fecha local (no UTC) para que el versículo cambie a medianoche en España.
function diaDelAno() {
  const h = new Date();
  return Math.floor(
    (Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) - Date.UTC(h.getFullYear(), 0, 0)) / 864e5,
  );
}

export type DelDia = { b: number; c: number; v: number; texto: string; ref: string };

export function useVersiculoDelDia(): DelDia | null {
  const [d, setD] = useState<DelDia | null>(null);
  useEffect(() => {
    const libros = listaLibros();
    const [a, c, v] = CITAS[diaDelAno() % CITAS.length];
    const b = libros.findIndex((l) => l.a === a);
    if (b < 0) return;
    let vivo = true;
    capitulo(b, c)
      .then((cap) => {
        const t = versiculos(cap).find(([n]) => n === v)?.[2];
        if (vivo && t)
          setD({ b, c, v, texto: t.replace(/^»/, ''), ref: `${nombreCap(libros[b], c)}, ${v}` });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return d;
}

const llamada = { desde: 7, archivo: 'llamada.webp', texto: 'Jesús llama a Simón y Andrés' };
const escenas = [
  { desde: 4, archivo: 'oracion.webp', texto: 'Jesús en oración de madrugada' },
  llamada,
  { desde: 12, archivo: 'samaritana.webp', texto: 'Jesús y la samaritana en el pozo' },
  { desde: 17, archivo: 'emaus.webp', texto: 'Jesús con los dos discípulos camino de Emaús' },
  { desde: 21, archivo: 'nicodemo.webp', texto: 'La visita nocturna de Nicodemo a Jesús' },
];

function turno() {
  const ahora = new Date();
  const siguiente = escenas.findIndex((e) => e.desde > ahora.getHours());
  const actual = siguiente > 0 ? escenas[siguiente - 1] : escenas[escenas.length - 1];
  // Calcular la próxima hora local también en las noches de cambio de hora.
  const cambio = new Date(ahora);
  cambio.setHours(siguiente < 0 ? escenas[0].desde + 24 : escenas[siguiente].desde, 0, 0, 0);
  return { actual, espera: cambio.getTime() - ahora.getTime() };
}

export function Escena() {
  const [actual, pedir] = useState(() => turno().actual);
  const [visible, mostrar] = useState(actual);
  // Dejar el reloj preparado antes de que pueda llegar un error de carga de la imagen.
  useLayoutEffect(() => {
    let alarma: number;
    function revisar() {
      window.clearTimeout(alarma);
      if (document.hidden) return;
      const { actual, espera } = turno();
      pedir(actual);
      alarma = window.setTimeout(revisar, espera);
    }
    revisar();
    document.addEventListener('visibilitychange', revisar);
    window.addEventListener('pageshow', revisar);
    window.addEventListener('focus', revisar);
    return () => {
      window.clearTimeout(alarma);
      document.removeEventListener('visibilitychange', revisar);
      window.removeEventListener('pageshow', revisar);
      window.removeEventListener('focus', revisar);
    };
  }, []);

  // Conservar la imagen anterior hasta que la nueva esté cargada y termine el fundido.
  const capas = visible === actual ? [actual] : [visible, actual];
  return capas.map((escena) => (
    <img
      key={escena.archivo}
      className="escena"
      src={import.meta.env.BASE_URL + escena.archivo}
      alt={escena === actual ? escena.texto : ''}
      width="2098"
      height="749"
      decoding="async"
      fetchPriority="high"
      onLoad={({ currentTarget: imagen }) => {
        if (escena === visible) return;
        if (!imagen.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return mostrar(escena);
        const fundido = imagen.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 480,
          easing: 'ease-in-out',
          fill: 'both',
        });
        fundido.onfinish = () => {
          if (imagen.isConnected) mostrar(escena);
        };
      }}
      onError={() => {
        if (escena !== actual) return;
        if (visible !== actual) return pedir(visible);
        pedir(llamada);
        mostrar(llamada);
      }}
    />
  ));
}
