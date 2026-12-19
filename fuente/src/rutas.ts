import { listaLibros, nombreCap, type Libro } from './datos';
import { patron, punto, type Punto } from './archivo';
export type Destino = Punto & { ver?: string; hasta?: string; continuar?: boolean };
export type Ruta =
  | { v: 'libros' | 'guardados' | 'buscar'; q?: string }
  | { v: 'libro'; b: number }
  | ({ v: 'cap' } & Destino);
export function link({ b, c, ver, hasta, continuar }: Destino) {
  return (
    '#/l/' +
    (b + 1) +
    '/' +
    c +
    (continuar ? '/seguir' : ver ? '/' + ver + (hasta && hasta !== ver ? '-' + hasta : '') : '')
  );
}
export const referencia = (l: Libro, c: number, v?: string, h?: string) =>
  nombreCap(l, c) + (v ? ', ' + v + (h && h !== v ? '–' + h : '') : '');
export function leerRuta(): Ruta {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'guardados') return { v: 'guardados' };
  if (p[0] === 'buscar') return { v: 'buscar' };
  if (p[0] === 'l') {
    const b = Number(p[1]) - 1,
      c = Number(p[2]),
      l = listaLibros()[b];
    if (!l) return { v: 'libros' };
    if (!p[2] || !punto({ b, c })) return { v: 'libro', b };
    const [ver, hasta] = (p[3] || '').split('-');
    return {
      v: 'cap',
      b,
      c,
      continuar: ver === 'seguir',
      ver: patron.test(ver) ? ver : undefined,
      hasta: patron.test(hasta) ? hasta : undefined,
    };
  }
  return { v: 'libros' };
}
