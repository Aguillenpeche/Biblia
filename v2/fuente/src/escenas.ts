import type { Cita } from './itinerarios';

export const celebraciones = [
  ['adviento', 'Adviento'], ['navidad', 'Navidad'], ['cuaresma', 'Cuaresma'],
  ['semana-santa', 'Semana Santa'], ['pascua', 'Pascua'],
  ['virgen', 'Solemnidades de la Virgen'], ['senor', 'Otras solemnidades del Señor'],
] as const;
export type Fiesta = (typeof celebraciones)[number][0];
export type Portada = { porHora: boolean; especiales: boolean; ocultas: Fiesta[] };
export const portadaInicial: Portada = { porHora: true, especiales: true, ocultas: [] };
export function portadaValida(p: Portada) {
  return p && typeof p.porHora === 'boolean' && typeof p.especiales === 'boolean' &&
    Array.isArray(p.ocultas) && p.ocultas.length <= celebraciones.length &&
    p.ocultas.every((f) => celebraciones.some(([id]) => id === f));
}

export type Dibujo = { id: string; texto: string; cita: Cita };
export const diaria: (Dibujo & { desde: number })[] = [
  { desde: 4, id: 'oracion', texto: 'Jesús en oración de madrugada', cita: ['Mc',1,35,39] },
  { desde: 7, id: 'llamada', texto: 'La llamada de Simón y Andrés', cita: ['Mc',1,16,18] },
  { desde: 12, id: 'samaritana', texto: 'La samaritana en el pozo', cita: ['Jn',4,5,15] },
  { desde: 17, id: 'emaus', texto: 'Camino de Emaús', cita: ['Lc',24,13,35] },
  { desde: 21, id: 'nicodemo', texto: 'La visita de Nicodemo', cita: ['Jn',3,1,8] },
];
export const llamada = diaria[1];
const fiestas: Record<Fiesta, Dibujo> = {
  adviento: { id: 'adviento', texto: 'La Visitación', cita: ['Lc',1,39,45] },
  navidad: { id: 'navidad', texto: 'El nacimiento de Jesús', cita: ['Lc',2,1,20] },
  cuaresma: { id: 'cuaresma', texto: 'Jesús en el desierto', cita: ['Mt',4,1,11] },
  'semana-santa': { id: 'semana-santa', texto: 'Al pie de la cruz', cita: ['Jn',19,25,30] },
  pascua: { id: 'pascua', texto: 'Jesús y María Magdalena', cita: ['Jn',20,11,18] },
  virgen: { id: 'virgen', texto: 'La Anunciación', cita: ['Lc',1,26,38] },
  senor: { id: 'senor', texto: 'La Última Cena', cita: ['Lc',22,14,20] },
};
export const escenas = [...diaria, ...Object.values(fiestas)];

// Mismo cálculo gregoriano que Misal. Se usa el día local y se cuentan fechas
// civiles en UTC para que el horario de verano no desplace las celebraciones.
const DIA = 86400000;
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
const semana = (t: number) => new Date(t).getUTCDay();
export function pascua(y: number) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    mes = Math.floor((h + l - 7 * m + 114) / 31),
    dia = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(y, mes, dia);
}

// Primer domingo de Adviento: el domingo entre el 27 de noviembre y el 3 de diciembre (NUALC 40).
export function adviento(y: number) {
  const navidad = utc(y, 12, 25);
  const anterior = navidad - (semana(navidad) || 7) * DIA;
  return anterior - 21 * DIA;
}

// Bautismo del Señor: domingo después del 6 de enero (en España la Epifanía es el 6).
function bautismo(y: number) {
  const epifania = utc(y, 1, 6);
  return epifania + (7 - semana(epifania)) * DIA;
}


export function especial(fecha: Date): { grupo: Fiesta; imagen: Fiesta } | null {
  const y = fecha.getFullYear();
  const t = utc(y, fecha.getMonth()+1, fecha.getDate());
  const p = pascua(y);
  const a = adviento(y);
  const n = (t - p) / DIA;
  const dia = (grupo: Fiesta, imagen = grupo) => ({ grupo, imagen });

  if (t === utc(y,1,1) || t === utc(y,8,15) || t === utc(y,12,8)) return dia('virgen');
  let anunciacion = utc(y,3,25);
  if (anunciacion >= p-7*DIA && anunciacion <= p+7*DIA) anunciacion = p+8*DIA;
  else if (semana(anunciacion) === 0) anunciacion += DIA;
  if (t === anunciacion) return dia('senor','virgen');

  if (t >= utc(y,12,25) || t <= bautismo(y)) return dia('navidad');
  if (t >= a) return dia('adviento');
  if (n >= -7 && n < 0) return dia('semana-santa', n === -3 ? 'senor' : 'semana-santa');
  if (n >= -46 && n < -7) return dia('cuaresma');
  if (n === 42 || n === 56 || n === 63 || n === 68 || t === a-7*DIA) return dia('senor');
  if (n >= 0 && n <= 49) return dia('pascua');
  return null;
}

export function portadaPara(ahora: Date, opciones: Portada): Dibujo {
  const fiesta = opciones.especiales && especial(ahora);
  if (fiesta && !opciones.ocultas.includes(fiesta.grupo)) return fiestas[fiesta.imagen];
  if (!opciones.porHora) return llamada;
  const siguiente = diaria.findIndex((e) => e.desde > ahora.getHours());
  return diaria[siguiente > 0 ? siguiente - 1 : diaria.length - 1];
}

export function proximoCambio(ahora: Date) {
  const siguiente = diaria.find((e) => e.desde > ahora.getHours());
  const cambio = new Date(ahora);
  cambio.setHours(siguiente?.desde ?? 24, 0, 0, 0);
  return cambio.getTime() - ahora.getTime();
}
