// Datos de la Biblia: índice, capítulos, citas y búsqueda.

export type Libro = { n: string; a: string; te: 'AT' | 'NT'; g: string; c: number; pr?: 1 };
// Trozo: texto, número de versículo o [etiqueta especial, p. ej. «1 (5,23)»].
export type Trozo = string | number | [string];
export type Bloque = ['T' | 't' | 's', string] | ['p' | 'l' | 'm', Trozo[]];
export type Capitulo = Bloque[];

const base = import.meta.env.BASE_URL + 'libros/';
let indice: Libro[] = [];
// Mientras se lee un libro, los accesos comparten la misma petición. Una vez
// listo se conserva el texto, para poder usarlo en el primer render del lector.
const libros = new Map<number, Promise<Capitulo[]> | Capitulo[]>();

export async function cargarIndice(): Promise<Libro[]> {
  if (!indice.length) {
    const respuesta = await fetch(base + 'indice.json');
    if (!respuesta.ok) throw new Error('No se pudo descargar el índice');
    const libros = await respuesta.json();
    if (!Array.isArray(libros) || libros.length !== 73) throw new Error('Índice incompleto');
    indice = libros;
  }
  return indice;
}
export const listaLibros = () => indice;

export function cargarLibro(i: number): Promise<Capitulo[]> {
  const libro = libros.get(i);
  if (libro) return Promise.resolve(libro);
  const p = fetch(`${base}${String(i + 1).padStart(2, '0')}.json`).then((r): Promise<Capitulo[]> => {
    if (!r.ok) throw new Error('Sin conexión');
    return r.json();
  });
  libros.set(i, p);
  p.then(
    (caps) => libros.set(i, caps),
    () => libros.delete(i), // Si la precarga falla, abrir el capítulo vuelve a intentarlo.
  );
  return p;
}

export const primerCap = (l: Libro) => (l.pr ? 0 : 1);
export function capituloDisponible(i: number, n: number): Capitulo | null {
  const libro = libros.get(i);
  return Array.isArray(libro) ? libro[n - primerCap(indice[i])] ?? [] : null;
}

// Capítulo n del libro i (Eclesiástico tiene prólogo: n = 0).
export async function capitulo(i: number, n: number): Promise<Capitulo> {
  const caps = await cargarLibro(i);
  return caps[n - primerCap(indice[i])] ?? [];
}
export const nombreCap = (l: Libro, n: number) =>
  n === 0 ? `${l.n} · Prólogo` : l.a === 'Sal' ? `Salmo ${n}` : `${l.n} ${n}`;

export const etiqueta = (t: Trozo) => (typeof t === 'number' ? String(t) : Array.isArray(t) ? t[0] : '');
export const numero = (t: Trozo) => parseInt(etiqueta(t), 10);

// Versículos de un capítulo como texto plano: [número, etiqueta, texto].
export function versiculos(cap: Capitulo): [number, string, string][] {
  const out: [number, string, string][] = [];
  for (const b of cap) {
    if (b[0] !== 'p' && b[0] !== 'l' && b[0] !== 'm') continue;
    for (const t of b[1] as Trozo[]) {
      if (typeof t === 'string') {
        if (out.length) out[out.length - 1][2] += ' ' + t;
      } else out.push([numero(t), etiqueta(t), '']);
    }
  }
  return out.map(([n, e, x]) => [n, e, x.replace(/\s+/g, ' ').trim()]);
}

// Texto plano para escribir o comparar: sin tildes, minúsculas.
export const plano = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ñ/g, 'n');

// Abreviaturas y nombres que entiende el buscador de citas.
const EXTRA: Record<string, string[]> = {
  Gn: ['gen', 'genesis'],
  Ex: ['exo', 'exodo'],
  Lv: ['lev', 'levitico'],
  Nm: ['num', 'numeros'],
  Dt: ['deut', 'deuteronomio'],
  Jos: ['josue'],
  Jc: ['jue', 'jueces'],
  Rt: ['rut'],
  '1S': ['1sam', '1 samuel'],
  '2S': ['2sam', '2 samuel'],
  '1R': ['1re', '1rey', '1 reyes'],
  '2R': ['2re', '2rey', '2 reyes'],
  '1Cro': ['1cr', '1cron'],
  '2Cro': ['2cr', '2cron'],
  Esd: ['esdras'],
  Ne: ['neh', 'nehemias'],
  Tb: ['tob', 'tobias'],
  Jdt: ['judit'],
  Est: ['ester'],
  '1M': ['1mac', '1 macabeos'],
  '2M': ['2mac', '2 macabeos'],
  Jb: ['job'],
  Sal: ['sl', 'salmo', 'salmos', 'ps'],
  Pr: ['prov', 'proverbios'],
  Qo: ['ecl', 'qohelet', 'eclesiastes'],
  Ct: ['cant', 'cantar', 'cantares'],
  Sb: ['sab', 'sabiduria'],
  Si: ['eclo', 'sir', 'eclesiastico', 'siracida'],
  Is: ['isa', 'isaias'],
  Jr: ['jer', 'jeremias'],
  Lm: ['lam', 'lamentaciones'],
  Ba: ['bar', 'baruc'],
  Ez: ['eze', 'ezequiel'],
  Dn: ['dan', 'daniel'],
  Os: ['oseas'],
  Jl: ['joel'],
  Am: ['amos'],
  Ab: ['abd', 'abdias'],
  Jon: ['jonas'],
  Mi: ['miq', 'miqueas'],
  Na: ['nah', 'nahum'],
  Ha: ['hab', 'habacuc'],
  So: ['sof', 'sofonias'],
  Ag: ['ageo'],
  Za: ['zac', 'zacarias'],
  Ml: ['mal', 'malaquias'],
  Mt: ['mat', 'mateo'],
  Mc: ['mar', 'marcos', 'mr'],
  Lc: ['luc', 'lucas'],
  Jn: ['juan'],
  Hch: ['hechos', 'hech'],
  Rm: ['rom', 'romanos'],
  '1Co': ['1cor', '1 corintios'],
  '2Co': ['2cor', '2 corintios'],
  Ga: ['gal', 'galatas'],
  Ef: ['efe', 'efesios'],
  Flp: ['fil', 'filipenses'],
  Col: ['colosenses'],
  '1Ts': ['1tes', '1 tesalonicenses'],
  '2Ts': ['2tes', '2 tesalonicenses'],
  '1Tm': ['1tim', '1 timoteo'],
  '2Tm': ['2tim', '2 timoteo'],
  Tt: ['tit', 'tito'],
  Flm: ['filemon'],
  Hb: ['heb', 'hebreos'],
  St: ['sant', 'santiago'],
  '1P': ['1pe', '1 pedro'],
  '2P': ['2pe', '2 pedro'],
  '1Jn': ['1 juan'],
  '2Jn': ['2 juan'],
  '3Jn': ['3 juan'],
  Jds: ['jud', 'judas'],
  Ap: ['apo', 'apocalipsis'],
};
const clave = (s: string) => plano(s).replace(/[\s.]/g, '');

// Busca un libro por nombre o abreviatura. Devuelve su posición o -1.
export function buscarLibro(texto: string): number {
  const k = clave(texto);
  if (!k) return -1;
  const exacto = indice.findIndex((l) => [l.a, l.n, ...(EXTRA[l.a] || [])].some((x) => clave(x) === k));
  if (exacto >= 0) return exacto;
  return k.length >= 3 ? indice.findIndex((l) => clave(l.n).startsWith(k)) : -1;
}

export const idVerso = (s: string) => s.match(/^\d+[a-z]{0,2}/i)?.[0].toLowerCase() || '';
export type Cita = { libro: number; cap: number; ver?: string; hasta?: string };
// «Jn 3,16», «juan 3:16», «1 Co 13», «Apocalipsis».
export function leerCita(texto: string): Cita | null {
  const m = texto
    .trim()
    .match(
      /^([1-3]?\s*[^\d\s,:.][^\d,:]*?)\.?\s*(\d+)?(?:\s*[,:.]\s*(\d+[a-z]{0,2})(?:\s*[-–—]\s*(\d+[a-z]{0,2}))?)?\s*$/i,
    );
  if (!m) return null;
  const libro = buscarLibro(m[1]);
  if (libro < 0) return null;
  const l = indice[libro];
  const cap = m[2] ? +m[2] : primerCap(l);
  if (cap > l.c || cap < primerCap(l)) return null;
  return { libro, cap, ver: m[3]?.toLowerCase(), hasta: m[4]?.toLowerCase() };
}

export type Resultado = { libro: number; cap: number; ver: string; etq: string; texto: string };

// Busca palabras en toda la Biblia. Todas las palabras deben estar en el versículo.
export async function buscarTexto(
  consulta: string,
  max = Infinity,
): Promise<{ lista: Resultado[]; total: number }> {
  const palabras = plano(consulta)
    .split(/\s+/)
    .filter((p) => p.length > 1);
  if (!palabras.length) return { lista: [], total: 0 };
  const todos = await Promise.all(indice.map((_, i) => cargarLibro(i)));
  const lista: Resultado[] = [];
  let total = 0;
  todos.forEach((caps, libro) => {
    caps.forEach((c, k) => {
      for (const [ver, etq, texto] of versiculos(c)) {
        const p = plano(texto);
        if (palabras.every((w) => p.includes(w))) {
          total++;
          if (lista.length < max)
            lista.push({ libro, cap: k + (indice[libro].pr ? 0 : 1), ver: idVerso(etq), etq, texto });
        }
      }
    });
  });
  return { lista, total };
}
