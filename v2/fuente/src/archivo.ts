import { copiasPersonales, escribirConjunto } from './personales.js';
import { portadaInicial, portadaValida, type Portada } from './escenas';
import { diaLocal } from './historial.js';
import { listaLibros, primerCap } from './datos';
export const now = () => diaLocal(Date.now());
export function adjacent(d: string, n: number) {
  const dia = new Date(d + 'T12:00');
  dia.setDate(dia.getDate() + n);
  return diaLocal(dia);
}
export const formatDate = (d: string, year: boolean) =>
  new Date(d + 'T12:00').toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: year ? 'numeric' : undefined,
  });
export type Fondo = 'auto' | 'blanco' | 'claro' | 'noche';
export type Ajustes = {
  portada: Portada;
  fondo: Fondo;
  letra: number;
  escala?: number;
  amplio: boolean;
  linea?: number;
  justificado: boolean;
  voz: string;
  velocidad: number;
  testamento: 'AT' | 'NT';
};
export const inicial: Ajustes = {
  portada: portadaInicial,
  fondo: 'auto',
  letra: 1,
  amplio: false,
  justificado: true,
  voz: '',
  velocidad: 1,
  testamento: 'AT',
};
export const escala = (a: Ajustes) => a.escala ?? [0.9, 1, 1.12, 1.26][a.letra] ?? 1;
export type Punto = { b: number; c: number };
export type Marca = Punto & { t: number };
export type Ultimo = Punto & { v?: string; y?: number };
export type Rango = { de: string; hasta: string; fragmento?: { inicio: number; fin: number } };
export type Pasaje = Marca & Rango & { nota: string; color: string; favorito: boolean };
export const colores = ['Oro', 'Verde', 'Cielo', 'Rosa', 'Lavanda'];
export const igual = (a: Punto, b: Punto) => a.b === b.b && a.c === b.c;
export const misma = (a: Pasaje, b: Pasaje) =>
  igual(a, b) && a.de === b.de && a.hasta === b.hasta &&
  a.fragmento?.inicio === b.fragmento?.inicio && a.fragmento?.fin === b.fragmento?.fin;
export type CitaCuaderno = Punto & { de: string; hasta: string; texto: string; nota: string };
export type EntradaCuaderno = CitaCuaderno & { id: string };
export type Cuaderno = { id: string; titulo: string; entradas: EntradaCuaderno[] };
export const maxTituloCuaderno = 120;
export const maxNota = 12000;
export const idCuaderno = /^[a-f0-9-]{36}$/;
const CLAVE = 'biblia:v2:';
const APP = 'sagrada-biblia';

export type Archivo = {
  ajustes: Ajustes; guardados: Marca[]; pasajes: Pasaje[];
  ultimo: Ultimo | null; cuadernos: Cuaderno[];
};
export const patron = /^\d{1,4}[a-z]{0,2}$/;
export function punto(p: Punto) {
  const l = listaLibros()[p?.b];
  return Number.isInteger(p?.b) && !!l && Number.isInteger(p.c) && p.c >= primerCap(l) && p.c <= l.c;
}
function comprobar(ok: boolean) {
  if (!ok) throw new Error('Datos de la Biblia no válidos');
}
function validarCuadernos(datos: Cuaderno[]) {
  comprobar(Array.isArray(datos));
  const ids = new Set<string>();
  const comprobarId = (id: string) => {
    comprobar(typeof id === 'string' && idCuaderno.test(id) && !ids.has(id));
    ids.add(id);
  };
  return datos.map(({ id, titulo, entradas }) => {
    comprobarId(id);
    comprobar(typeof titulo === 'string' && !!titulo.trim() && titulo.length <= maxTituloCuaderno);
    comprobar(Array.isArray(entradas));
    return {
      id, titulo: titulo.trim(),
      entradas: entradas.map(({ id, b, c, de, hasta, texto, nota }: EntradaCuaderno) => {
        comprobarId(id);
        comprobar(punto({ b, c }) && typeof de === 'string' && patron.test(de) &&
          typeof hasta === 'string' && patron.test(hasta) &&
          typeof texto === 'string' && !!texto.trim() && texto.length <= 100000 &&
          typeof nota === 'string' && nota.length <= maxNota);
        return { id, b, c, de, hasta, texto, nota };
      }),
    };
  });
}
export function validar(d: Archivo): Archivo {
  const { ajustes: a, guardados, ultimo: u, pasajes } = d;
  comprobar(
    ['auto', 'blanco', 'claro', 'noche'].includes(a.fondo) &&
      Number.isInteger(a.letra) &&
      a.letra >= 0 &&
      a.letra <= 3 &&
      Number.isFinite(escala(a)) &&
      escala(a) >= 0.88 &&
      escala(a) <= 1.56 &&
      [1.45, 1.62, 1.85, 1.9].includes(a.linea ?? 1.62) &&
      typeof a.amplio === 'boolean' &&
      typeof a.justificado === 'boolean' &&
      typeof a.voz === 'string' &&
      a.voz.length <= 2048 &&
      [0.8, 0.85, 1, 1.15, 1.2].includes(a.velocidad) &&
      ['AT', 'NT'].includes(a.testamento),
  );
  const portada = a.portada ?? portadaInicial;
  comprobar(portadaValida(portada));
  const ver = (s: string) => typeof s === 'string' && patron.test(s);
  comprobar(
    u === null ||
      (punto(u) &&
        (u.v === undefined || ver(u.v)) &&
        (u.y === undefined || (Number.isFinite(u.y) && Math.abs(u.y) < 100000))),
  );
  comprobar(Array.isArray(guardados) && Array.isArray(pasajes));
  const marca = (m: Marca) => {
    comprobar(punto(m) && Number.isSafeInteger(m.t) && m.t > 0 && m.t < 8640000000000000);
    return { b: m.b, c: m.c, t: m.t };
  };
  const { fondo, letra, escala: size, amplio, linea, justificado, voz, velocidad, testamento } = a;
  return {
    ajustes: { portada: { porHora: portada.porHora, especiales: portada.especiales, ocultas: portada.ocultas }, fondo, letra, escala: size, amplio, linea, justificado, voz, velocidad, testamento },
    guardados: guardados.map(marca),
    pasajes: pasajes.map((p) => {
      const { de, hasta, nota, color, favorito, fragmento } = p;
      comprobar(
        ver(de) &&
          ver(hasta) &&
          typeof nota === 'string' &&
          nota.length <= 12000 &&
          (color === '' || colores.includes(color)) &&
          typeof favorito === 'boolean',
      );
      if (fragmento !== undefined) {
        comprobar(!!fragmento && Number.isSafeInteger(fragmento.inicio) &&
          Number.isSafeInteger(fragmento.fin) && fragmento.inicio >= 0 &&
          fragmento.fin > 0 && (de !== hasta || fragmento.fin > fragmento.inicio));
      }
      return {
        ...marca(p), de, hasta, nota, color, favorito,
        ...(fragmento && { fragmento: { inicio: fragmento.inicio, fin: fragmento.fin } }),
      };
    }),
    ultimo: u && { b: u.b, c: u.c, v: u.v, y: u.y },
    cuadernos: validarCuadernos(d.cuadernos ?? tomar<Cuaderno[]>('cuadernos', [])),
  };
}
export function tomar<T>(k: string, def: T): T {
  try {
    return JSON.parse(localStorage.getItem(CLAVE + k) ?? 'null') ?? def;
  } catch {
    return def;
  }
}
type BorradorCuaderno = `borradorCuaderno:${string}`;
export function guardar(k: keyof Archivo | 'desenfoqueMenus' | BorradorCuaderno, v: unknown) {
  try {
    localStorage.setItem(CLAVE + k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
export function quitarBorradorCuaderno(id: string) {
  try {
    const clave = CLAVE + 'borradorCuaderno:' + id;
    for (const k of Object.keys(localStorage)) {
      if (k === clave || k.startsWith(clave + '/')) localStorage.removeItem(k);
    }
  } catch {
    // El guardado del cuaderno ya se completó aunque el navegador limite el acceso a borradores.
  }
}
export function leer(): Archivo {
  const datos = (k: string, def: unknown) =>
    JSON.parse(localStorage.getItem(CLAVE + k) ?? 'null') ?? def;
  return validar({
    ajustes: { ...inicial, ...datos('ajustes', {}) },
    guardados: datos('guardados', []),
    pasajes: datos('pasajes', []),
    ultimo: datos('ultimo', null),
    cuadernos: datos('cuadernos', []),
  });
}
export function copias(aplicado: (d: Archivo) => void) {
  return copiasPersonales({
    clave: CLAVE,
    nombre: 'biblia',
    leer,
    validar,
    describir: (d: Archivo) =>
      [
        d.cuadernos.length + (d.cuadernos.length === 1 ? ' cuaderno' : ' cuadernos'),
        d.guardados.length + ' cap.',
        d.pasajes.length + (d.pasajes.length === 1 ? ' pasaje' : ' pasajes'),
        d.pasajes.filter((p) => p.nota).length +
          (d.pasajes.filter((p) => p.nota).length === 1 ? ' nota' : ' notas'),
      ].join(' · '),
    exportar: (datos: Archivo, fecha: number) => ({ app: APP, formato: 1, fecha, datos }),
    importar: (f: { app: string; formato: number; datos: Archivo; fecha: number }) => {
      comprobar(f.app === APP && f.formato === 1);
      return f;
    },
    aplicar: (d: Archivo) => {
      escribirConjunto(
        localStorage,
        Object.fromEntries(Object.entries(d).map(([k, v]) => [CLAVE + k, v])),
      );
      aplicado(d);
    },
  });
}
