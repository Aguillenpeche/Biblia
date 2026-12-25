import { listaLibros, nombreCap, type Libro } from './datos';
import { escenas } from './escenas';
import { destinoCita, temas, relatos, type Tema, type Cita, type Relato } from './itinerarios';
import { idCuaderno, patron, punto, type Punto } from './archivo';
export type Consulta = {
  titulo: string;
  cita: Cita;
  atras: string;
  volver: string;
  relato?: Relato;
};
export type Destino = Punto & { consulta?: Consulta; ver?: string; hasta?: string; continuar?: boolean };
export type RutaCuadernos = { v: 'cuadernos'; id?: string; modo?: 'nuevo' | 'editar' };
export const rutaCuadernos = '#/cuadernos';
export const rutaCuaderno = (id: string) => rutaCuadernos + '/' + id;
export type Ruta =
  | { v: 'inicio' | 'guardados' | 'buscar'; q?: string }
  | { v: 'libros'; filtro?: 'AT' | 'NT' | 'todos' }
  | { v: 'ajustes' | 'paralelos' }
  | RutaCuadernos
  | { v: 'jesus'; tema?: Tema }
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
  if (p[0] === 'libros') return { v:'libros', filtro: p[1] === 'AT' || p[1] === 'NT' ? p[1] : 'todos' };
  if (p[0] === 'guardados') return { v: 'guardados' };
  if (p[0] === 'cuadernos') {
    if (p[1] === 'nuevo') return { v: 'cuadernos', modo: 'nuevo' };
    const id = idCuaderno.test(p[1] ?? '') ? p[1] : undefined;
    return { v: 'cuadernos', id, modo: id && p[2] === 'editar' ? 'editar' : undefined };
  }
  if (p[0] === 'buscar') return { v: 'buscar' };
  if (p[0] === 'ajustes') return { v: 'ajustes' };
  const pasaje = (consulta: Consulta): Ruta => ({ v: 'cap', ...destinoCita(consulta.cita), consulta });
  if (p[0] === 'escena') {
    const d = escenas.find((e) => e.id === p[1]);
    if (d) return pasaje({ titulo: d.texto, cita: d.cita, atras: '#/', volver: 'Inicio' });
  }
  if (p[0] === 'jesus') {
    const tema = temas.find((x) => x.id === p[1]);
    const lectura = tema?.pasajes[Number(p[2]) - 1];
    if (tema && lectura) return pasaje({ titulo: lectura[0], cita: lectura[1], atras: '#/jesus/' + tema.id, volver: 'Pasajes' });
    return { v: 'jesus', tema };
  }
  if (p[0] === 'paralelos') {
    const relato = relatos.find((r) => r.id === p[1]);
    if (!relato) return { v: 'paralelos' };
    const cita = relato.citas.find(([e]) => e === p[2]) ?? relato.citas[0];
    return pasaje({ titulo: relato.titulo, cita, relato, atras: '#/paralelos', volver: 'Relatos' });
  }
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
  return { v: 'inicio' };
}
