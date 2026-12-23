import { useEffect, useMemo, useState } from 'react';
import { cargarLibro, nombreCap, primerCap, type Libro } from './datos';
import { Creditos, Ico, Fila } from './comun';
import { type Pasaje, type Ultimo, type Ajustes, type Marca } from './archivo';
import { Accesos } from './Explorar';
import { link, referencia } from './rutas';

// Preparar solo el destino que ofrece la pantalla, sin esperar para mostrarla.
function usePrepararLibro(b: number) {
  useEffect(() => {
    void cargarLibro(b);
  }, [b]);
}

export function Libros({ libros, filtro }: { libros: Libro[]; filtro?: 'AT' | 'NT' | 'todos' }) {
  const elegido = filtro || 'todos'
  const grupos = useMemo(() => {
    const g: [string, number[]][] = [];
    libros.forEach((l, i) => {
      if (elegido !== 'todos' && l.te !== elegido) return;
      if (!g.length || g[g.length - 1][0] !== l.g) g.push([l.g, []]);
      g[g.length - 1][1].push(i);
    });
    return g;
  }, [libros, elegido]);
  return (
    <>
      <div className="seg testamento">
        {(['todos','AT','NT'] as const).map((id,i)=>
          <a key={id} href={'#/libros/'+id} className={elegido===id?'on':''} aria-current={elegido===id?'page':undefined}>
            {['Todos','Antiguo','Nuevo'][i]}
          </a>)}
      </div>
      <Accesos />
      {grupos.map(([g, lista]) => (
        <section key={g}>
          <h2 className="lh">{g}</h2>
          <div className="list">
            {lista.map((i) => (
              <a key={i} className="row" href={'#/l/' + (i + 1)}>
                <span className="n">{libros[i].a}</span>
                <span className="t">
                  {libros[i].n}
                  <small>{libros[i].c === 1 ? '1 capítulo' : `${libros[i].c} capítulos`}</small>
                </span>
                <span className="ch" />
              </a>
            ))}
          </div>
        </section>
      ))}
      <Creditos />
    </>
  );
}

export function LibroVista({
  l,
  b,
  marcas,
  ultimo,
}: {
  l: Libro;
  b: number;
  marcas: Marca[];
  ultimo: Ultimo | null;
}) {
  const caps = Array.from({ length: l.c + (l.pr ? 1 : 0) }, (_, i) => i + primerCap(l));
  usePrepararLibro(b);
  return (
    <>
      <div className="ph">
        <div className="kk">{l.g}</div>
        <h1>{l.n}</h1>
      </div>
      <p className="lh">{l.a === 'Sal' ? 'Salmos' : 'Capítulos'}</p>
      <div className="caps">
        {caps.map((c) => (
          <a
            key={c}
            href={link({ b, c })}
            className={
              (c === 0 ? 'prologo ' : '') +
              (ultimo?.b === b && ultimo.c === c ? 'ultimo ' : '') +
              (marcas.some((m) => m.b === b && m.c === c) ? 'guardado' : '')
            }
          >
            {c === 0 ? 'Prólogo' : c}
          </a>
        ))}
      </div>
    </>
  );
}

export function Guardados({
  libros,
  marcas,
  pasajes,
  quitar,
}: {
  libros: Libro[];
  marcas: Marca[];
  pasajes: Pasaje[];
  quitar: (m: Marca) => void;
}) {
  const [filtro, filtrar] = useState('Todo');
  const lista = pasajes.filter(
    (p) => filtro === 'Todo' || (filtro === 'Notas' ? p.nota : filtro === 'Colores' ? p.color : p.favorito),
  );
  if (!pasajes.length && !marcas.length)
    return (
      <div className="vacio">
        <Ico n="marca" />
        <p>Aún no hay guardados.</p>
        <p className="intro">
          Selecciona texto para subrayarlo. Toca un versículo para guardarlo o añadir una nota.
          El marcador de arriba guarda el capítulo completo.
        </p>
      </div>
    );
  return (
    <>
      <div className="filtros">
        <Fila
          grupo="Ver guardados"
          opciones={['Todo', 'Pasajes', 'Colores', 'Notas'].map((v) => [v, v])}
          valor={filtro}
          elegir={filtrar}
        />
      </div>
      {lista.length > 0 ? (
        <>
          <h2 className="lh">Mis pasajes</h2>
          <div className="list">
            {lista.map((p) => (
              <a
                key={[p.b, p.c, p.de, p.hasta, p.fragmento?.inicio, p.fragmento?.fin, p.t].join('-')}
                className="row"
                href={link({ ...p, ver: p.de, hasta: p.hasta })}
              >
                <span className="n" data-tono={p.color}>
                  <Ico n={p.nota ? 'nota' : 'marca'} lleno={!p.nota && p.favorito} />
                </span>
                <span className="t">
                  {referencia(libros[p.b], p.c, p.de, p.hasta)}
                  <small className="extracto">
                    {p.nota || [p.favorito ? 'Guardado' : '', p.color].filter(Boolean).join(' · ')}
                  </small>
                </span>
                <span className="ch" />
              </a>
            ))}
          </div>
        </>
      ) : (
        filtro !== 'Todo' && <p className="intro">Todavía no hay elementos en este apartado.</p>
      )}
      {filtro === 'Todo' && marcas.length > 0 && (
        <>
          <h2 className="lh">Mis capítulos</h2>
          <div className="list">
            {marcas.map((m) => (
              <div key={m.b + '-' + m.c} className="row">
                <a className="t" href={link(m)}>
                  {nombreCap(libros[m.b], m.c)}
                  <small>
                    Guardado el{' '}
                    {new Date(m.t).toLocaleDateString('es-ES', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </small>
                </a>
                <button
                  className="quitar"
                  aria-label={'Quitar ' + nombreCap(libros[m.b], m.c)}
                  onClick={() => quitar(m)}
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
