import { useEffect, useState } from 'react';
import { capitulo, listaLibros, nombreCap, versiculos } from './datos';

// Versículo del día: citas comprobadas una a una sobre el texto de la app.
const CITAS: [string, number, number][] = [
  ['Sal', 46, 11], ['Sal', 51, 12], ['Sal', 63, 2], ['Sal', 91, 1], ['Sal', 103, 2], ['Sal', 118, 24], ['Sal', 121, 2],
  ['Sal', 139, 14], ['Pr', 3, 5], ['Is', 41, 10], ['Is', 43, 1], ['Is', 49, 15], ['Jr', 29, 11], ['Mi', 6, 8], ['So', 3, 17],
  ['Mt', 5, 8], ['Mt', 6, 33], ['Mt', 7, 7], ['Mt', 11, 28], ['Mc', 10, 27], ['Lc', 1, 38], ['Lc', 6, 36], ['Lc', 11, 9],
  ['Jn', 3, 16], ['Jn', 6, 35], ['Jn', 8, 12], ['Jn', 10, 11], ['Jn', 11, 25], ['Jn', 13, 34], ['Jn', 14, 6], ['Jn', 14, 27],
  ['Jn', 15, 5], ['Jn', 15, 12], ['Rm', 5, 5], ['Rm', 8, 28], ['Rm', 8, 31], ['1Co', 13, 4], ['1Co', 13, 13], ['Ef', 2, 8],
  ['Flp', 4, 4], ['Flp', 4, 6], ['Flp', 4, 13], ['Col', 3, 14], ['1Ts', 5, 16], ['Hb', 13, 8], ['St', 1, 17], ['1P', 5, 7],
  ['1Jn', 4, 8], ['1Jn', 4, 18], ['Ap', 3, 20], ['Ap', 21, 5], ['Dt', 6, 5], ['Jos', 1, 9], ['Sb', 11, 24],
];

// Fecha local (no UTC) para que el versículo cambie a medianoche en España.
function diaDelAno() {
  const h = new Date();
  return Math.floor((Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) - Date.UTC(h.getFullYear(), 0, 0)) / 864e5);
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
        if (vivo && t) setD({ b, c, v, texto: t.replace(/^»/, ''), ref: `${nombreCap(libros[b], c)}, ${v}` });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return d;
}

// Ilustración de la portada: amanecer sobre el lago de Galilea, en los tonos de la app.
export function Escena() {
  const aves = [[248, 46, 1], [262, 40, 0.8], [272, 52, 0.7]];
  return (
    <svg className="escena" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e1b4d" />
          <stop offset=".45" stopColor="#6a4699" />
          <stop offset=".78" stopColor="#d89a7c" />
          <stop offset="1" stopColor="#f6d39a" />
        </linearGradient>
        <radialGradient id="sol" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff4d6" />
          <stop offset=".25" stopColor="#ffe0a0" stopOpacity=".9" />
          <stop offset="1" stopColor="#ffd08a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c58fa0" />
          <stop offset=".35" stopColor="#6c4a8c" />
          <stop offset="1" stopColor="#2a1946" />
        </linearGradient>
        <linearGradient id="reflejo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6b0" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffe6b0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="360" height="180" fill="url(#cielo)" />
      <g fill="#fff" opacity=".7">
        <circle cx="34" cy="18" r=".9" /><circle cx="72" cy="34" r=".6" /><circle cx="118" cy="12" r=".7" />
        <circle cx="160" cy="28" r=".5" /><circle cx="312" cy="16" r=".8" /><circle cx="340" cy="40" r=".5" /><circle cx="20" cy="52" r=".5" />
      </g>
      <circle cx="214" cy="112" r="70" fill="url(#sol)" />
      <circle cx="214" cy="112" r="15" fill="#fff1cf" />
      <path d="M0 98C40 84 74 80 108 88S170 92 196 104L196 120H0Z" fill="#8a5e9e" opacity=".75" />
      <path d="M150 112C190 96 230 90 270 92S330 84 360 88V120H150Z" fill="#7a508f" opacity=".8" />
      <path d="M0 110C30 100 64 98 92 104S140 112 170 116L170 122H0Z" fill="#5d3c7c" />
      <path d="M232 116C262 104 300 102 330 106S352 108 360 106V122H232Z" fill="#553672" />
      <rect y="116" width="360" height="64" fill="url(#agua)" />
      <path d="M196 117H232L250 180H178Z" fill="url(#reflejo)" opacity=".7" />
      <g stroke="#ffe8bc" strokeLinecap="round" opacity=".55">
        <path d="M198 126h32M192 134h44M204 142h22M186 152h56M198 164h34" strokeWidth="1.4" />
        <path d="M60 132h26M110 146h18M288 138h30M300 156h22M40 162h30" strokeWidth="1" opacity=".5" />
      </g>
      <g transform="translate(112 136)">
        <path d="M-22 0H22L15 8H-15Z" fill="#24143b" />
        <path d="M0 0V-30L16 -2Z" fill="#f6e3c4" opacity=".92" />
        <path d="M0 0V-26L-11 -3Z" fill="#e9d2b0" opacity=".8" />
        <path d="M0-31V0" stroke="#24143b" strokeWidth="1.6" />
        <path d="M-20 10H20" stroke="#ffe6b0" strokeWidth="1" opacity=".35" />
      </g>
      <g fill="none" stroke="#2e1b4d" strokeWidth="1.4" strokeLinecap="round" opacity=".7">
        {aves.map(([x, y, s]) => (
          <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M-6 0Q-3-4 0 0Q3-4 6 0" />
        ))}
      </g>
    </svg>
  );
}
