import { useEffect, useState, useRef } from 'react';
import {
  capitulo,
  idVerso,
  leerCita,
  plano,
  buscarTexto,
  versiculos,
  type Libro,
  type Resultado,
} from './datos';
import { link, referencia } from './rutas';
import { Ico } from './comun';
const VOCALES: Record<string, string> = {
  a: '[aáà]',
  e: '[eéè]',
  i: '[iíï]',
  o: '[oóò]',
  u: '[uúü]',
  n: '[nñ]',
};
function Resaltado({ texto, palabras }: { texto: string; palabras: string[] }) {
  if (!palabras.length) return <>{texto}</>;
  const patron = palabras
    .map((p) => [...p].map((c) => VOCALES[c] || c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(''))
    .join('|');
  const partes = texto.split(new RegExp(`(${patron})`, 'gi'));
  return <>{partes.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}</>;
}

/* ---------------- aplicación ---------------- */
type Lista = { total: number; lista: Resultado[]; q: string };
let previa: Lista | null = null;
function consulta() {
  try {
    return sessionStorage.getItem('biblia:q') || '';
  } catch {
    return '';
  }
}
export function Buscar({ libros, inicio }: { libros: Libro[]; inicio?: string }) {
  const [q, setQ] = useState(inicio ?? consulta),
    [res, setRes] = useState(previa),
    [limite, ampliar] = useState(40);
  const [estado, estadoDe] = useState(''),
    [intento, reintentar] = useState(0);
  const t = q.trim(),
    cita = leerCita(t),
    nombre = plano(t),
    valida = useRef(false);
  const librosAfines =
    nombre.length >= 2 && !/\d/.test(nombre)
      ? libros.flatMap((l, i) => (plano(l.n).includes(nombre) ? [i] : [])).slice(0, 6)
      : [];
  const href = cita ? link({ b: cita.libro, c: cita.cap, ver: cita.ver, hasta: cita.hasta }) : '';
  const directa = cita && /\d/.test(t.replace(/^[1-3]\s*(?=\D)/, ''));
  const exacto =
    cita && !directa && [libros[cita.libro].a, libros[cita.libro].n].some((x) => plano(x) === nombre);
  const palabras = nombre.split(/\s+/).filter((p) => p.length > 1);
  const explicita = !!directa || !!exacto;
  useEffect(() => {
    let vivo = true;
    valida.current = false;
    estadoDe('');
    ampliar(40);
    try {
      sessionStorage.setItem('biblia:q', q);
    } catch {}
    if (!t) return;
    if (directa && cita) {
      if (!cita.ver) {
        valida.current = true;
        return;
      }
      estadoDe('Comprobando la cita…');
      capitulo(cita.libro, cita.cap)
        .then((cap) => {
          if (!vivo) return;
          const ids = versiculos(cap).map((a) => idVerso(a[1]));
          const a = ids.indexOf(cita.ver!),
            z = cita.hasta ? ids.indexOf(cita.hasta) : a;
          valida.current = a >= 0 && z >= a;
          estadoDe(valida.current ? '' : 'Revisa el versículo inicial y el final de la cita.');
        })
        .catch(() => {
          if (vivo) estadoDe('Sin conexión. Vuelve a intentarlo.');
        });
      return () => {
        vivo = false;
      };
    }
    if (exacto) return;
    if (/\d+\s*[,.:]\s*\d+/.test(t)) {
      estadoDe('Comprueba el libro y el capítulo. Por ejemplo, Jn 3,16-18.');
      return;
    }
    if (!palabras.length) {
      estadoDe('Escribe al menos dos letras.');
      return;
    }
    if (previa?.q === t) {
      setRes(previa);
      return;
    }
    estadoDe('Buscando en los 73 libros…');
    const timer = setTimeout(() => {
      buscarTexto(t)
        .then((r) => {
          if (vivo) {
            previa = { ...r, q: t };
            setRes(previa);
            estadoDe('');
          }
        })
        .catch(() => {
          if (vivo) estadoDe('Sin conexión. Vuelve a intentarlo.');
        });
    }, 310);
    return () => {
      vivo = false;
      clearTimeout(timer);
    };
  }, [q, intento]);
  return (
    <>
      <form
        className="sbox"
        onSubmit={async (e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement)?.blur();
          if (directa && cita) {
            if (cita.ver && !valida.current) {
              try {
                const vs = versiculos(await capitulo(cita.libro, cita.cap)).map((a) => idVerso(a[1]));
                const pos = vs.indexOf(cita.ver);
                if (pos < 0 || vs.indexOf(cita.hasta || cita.ver) < pos) return;
              } catch {
                return;
              }
            }
            if (
              document.getElementById('consulta') &&
              (document.getElementById('consulta') as HTMLInputElement).value === q
            )
              location.hash = href;
          } else if (exacto && cita) location.hash = '#/l/' + (cita.libro + 1);
        }}
      >
        <Ico n="buscar" />
        <input
          type="search"
          id="consulta"
          aria-label="Buscar una cita o palabra"
          placeholder="Buscar una cita o palabra"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          value={q}
          maxLength={160}
          onChange={(e) => {
            setQ(e.target.value);
            window.scrollTo(0, 0);
          }}
        />
        {directa && <button type="submit">Ir</button>}
      </form>
      {!t && (
        <>
          <h2 className="lh">Buscar en la Biblia</h2>
          <p className="intro">Escribe una cita, el nombre de un libro o unas palabras.</p>
          <div className="list ejemplos">
            {['Jn 3,16', 'Mt 5,3-12', 'Salmos', 'misericordia'].map((z) => (
              <button className="row" key={z} onClick={() => setQ(z)}>
                <Ico n="buscar" />
                <span className="t">{z}</span>
                <span className="ch" />
              </button>
            ))}
          </div>
        </>
      )}
      {directa && cita && !estado && (
        <div className="list cita">
          <a className="row" href={href}>
            <span className="t">Ir a {referencia(libros[cita.libro], cita.cap, cita.ver, cita.hasta)}</span>
            <span className="ch" />
          </a>
        </div>
      )}
      {!directa && (librosAfines.length > 0 || cita) && (
        <div className="list cita">
          {Array.from(new Set([...(cita ? [cita.libro] : []), ...librosAfines])).map((i) => (
            <a key={i} className="row" href={'#/l/' + (i + 1)}>
              <span className="n">{libros[i].a}</span>
              <span className="t">{libros[i].n}</span>
              <span className="ch" />
            </a>
          ))}
        </div>
      )}
      {estado && (
        <p role="status" className="intro">
          {estado}
        </p>
      )}
      {estado.startsWith('Sin conexión') && (
        <button className="alterno" onClick={() => reintentar((x) => x + 1)}>
          Reintentar
        </button>
      )}
      {!explicita && !estado && res && res.q === t && (
        <>
          {(res.total > 0 || (!librosAfines.length && !cita)) && (
            <p className="lh" role="status">
              {res.total === 0
                ? 'Sin resultados para «' + t + '»'
                : res.total + (res.total === 1 ? ' versículo' : ' versículos')}
            </p>
          )}
          <div className="list resultados">
            {res.lista.slice(0, limite).map((r, i) => (
              <a key={i} className="row" href={link({ b: r.libro, c: r.cap, ver: r.ver })}>
                <span className="t">
                  <b>
                    {libros[r.libro].a} {r.cap || 'Pról.'},{r.etq}
                  </b>{' '}
                  <Resaltado texto={r.texto} palabras={palabras} />
                </span>
              </a>
            ))}
          </div>
          {res.lista.length > limite && (
            <button className="alterno" onClick={() => ampliar((x) => x + 40)}>
              Ver más resultados
            </button>
          )}
        </>
      )}
    </>
  );
}
