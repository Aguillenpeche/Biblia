import { Component, StrictMode, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import './estilos.css';
import {
  buscarTexto, capitulo, cargarIndice, etiqueta, leerCita, listaLibros, nombreCap, plano, primerCap,
  type Bloque, type Capitulo, type Libro, type Resultado, type Trozo,
} from './datos';
import { crearLector, hayVoz, idVoz, vocesEs, type EstadoVoz } from './voz';
import { Escena, useVersiculoDelDia } from './portada';

/* ---------------- ajustes y datos guardados ---------------- */

type Fondo = 'auto' | 'blanco' | 'claro' | 'noche';
type Ajustes = { fondo: Fondo; letra: number; amplio: boolean; justificado: boolean; voz: string; velocidad: number; testamento: 'AT' | 'NT' };
type Marca = { b: number; c: number; t: number };

const AJUSTES: Ajustes = { fondo: 'auto', letra: 1, amplio: false, justificado: true, voz: '', velocidad: 1, testamento: 'AT' };
const LETRAS = [0.9, 1, 1.12, 1.26];
const COLORES = { blanco: '#ffffff', claro: '#faf6ef', noche: '#0e151f' };

function leer<T>(clave: string, defecto: T): T {
  try {
    const v = localStorage.getItem(clave);
    return v ? { ...defecto, ...JSON.parse(v) } : defecto;
  } catch {
    return defecto;
  }
}
function leerLista<T>(clave: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(clave) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function guardar(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* sin almacenamiento: los ajustes valen para esta sesión */
  }
}
const oscuro = () => matchMedia('(prefers-color-scheme: dark)').matches;
const fondoReal = (f: Fondo) => (f === 'auto' ? (oscuro() ? 'noche' : 'blanco') : f);

/* ---------------- rutas ---------------- */

type Ruta =
  | { v: 'libros' }
  | { v: 'libro'; b: number }
  | { v: 'cap'; b: number; c: number; ver?: number }
  | { v: 'buscar' }
  | { v: 'guardados' };

function leerRuta(): Ruta {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'buscar') return { v: 'buscar' };
  if (p[0] === 'guardados') return { v: 'guardados' };
  if (p[0] === 'l' && p[1]) {
    const b = +p[1] - 1;
    if (p[2] !== undefined && p[2] !== '') return { v: 'cap', b, c: +p[2], ver: p[3] ? +p[3] : undefined };
    return { v: 'libro', b };
  }
  return { v: 'libros' };
}
const enlace = (r: Ruta) =>
  r.v === 'libro' ? `#/l/${r.b + 1}` : r.v === 'cap' ? `#/l/${r.b + 1}/${r.c}${r.ver ? '/' + r.ver : ''}` : r.v === 'libros' ? '#/' : `#/${r.v}`;
const ir = (r: Ruta) => {
  location.hash = enlace(r);
};

/* ---------------- iconos ---------------- */

const ICONOS: Record<string, string> = {
  atras: 'M15 18l-6-6 6-6',
  libro: 'M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  marca: 'M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
  play: 'M7 4l13 8-13 8z',
  pausa: 'M7 4h3v16H7zM14 4h3v16h-3z',
  ant: 'M19 20L9 12l10-8zM5 19V5',
  sig: 'M5 4l10 8-10 8zM19 5v14',
  stop: 'M6 6h12v12H6z',
  izq: 'M15 18l-6-6 6-6',
  der: 'M9 18l6-6-6-6',
};
// Símbolo de la app: libro abierto con cinta dorada, el mismo del icono.
export const Simbolo = ({ ancho = 38 }: { ancho?: number }) => (
  <svg className="simbolo" viewBox="-62 -42 124 88" width={ancho} height={(ancho * 88) / 124} aria-hidden="true">
    <path
      d="M0-22C-14-32-34-34-52-30V30C-34 26-14 28 0 38 14 28 34 26 52 30V-30C34-34 14-32 0-22ZM0-22V36"
      fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"
    />
    <path d="M20-31L32-32V6L26 0 20 6Z" fill="var(--gold)" />
  </svg>
);

const Ico = ({ n, lleno }: { n: string; lleno?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={lleno ? 'lleno' : undefined}>
    <path d={ICONOS[n]} />
  </svg>
);

/* ---------------- texto bíblico ---------------- */

// Texto para escuchar: sin números de versículo.
const textoBloque = (b: Bloque) =>
  typeof b[1] === 'string' ? b[1] : (b[1] as Trozo[]).filter((t) => typeof t === 'string').join('');

function Trozos({ lista }: { lista: Trozo[] }) {
  return (
    <>
      {lista.map((t, i) =>
        typeof t === 'string' ? (
          t
        ) : (
          <sup key={i} className="v" id={`v-${parseInt(etiqueta(t), 10)}`}>
            {etiqueta(t)}
          </sup>
        ),
      )}
    </>
  );
}

function Texto({ cap, hablando }: { cap: Capitulo; hablando: number }) {
  return (
    <div className="texto">
      {cap.map((b, i) => {
        const cl = i === hablando ? 'hablando' : undefined;
        switch (b[0]) {
          case 'T':
            return <h2 key={i} className={cl}>{b[1]}</h2>;
          case 't':
            return <h3 key={i} className={cl}>{b[1]}</h3>;
          case 's':
            return <p key={i} className={'quien ' + (cl || '')}>{b[1]}</p>;
          default:
            return (
              <p key={i} className={(b[0] === 'p' ? 'pr' : b[0] === 'l' ? 'ln' : 'ln sg') + (cl ? ' ' + cl : '')}>
                <Trozos lista={b[1] as Trozo[]} />
              </p>
            );
        }
      })}
    </div>
  );
}

// Resalta las palabras buscadas, con o sin tilde.
const VOCALES: Record<string, string> = { a: '[aáà]', e: '[eéè]', i: '[iíï]', o: '[oóò]', u: '[uúü]', n: '[nñ]' };
function Resaltado({ texto, palabras }: { texto: string; palabras: string[] }) {
  if (!palabras.length) return <>{texto}</>;
  const patron = palabras
    .map((p) => [...p].map((c) => VOCALES[c] || c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(''))
    .join('|');
  const partes = texto.split(new RegExp(`(${patron})`, 'gi'));
  return <>{partes.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}</>;
}

/* ---------------- aplicación ---------------- */

function App() {
  const [libros, setLibros] = useState<Libro[]>([]);
  const [ruta, setRuta] = useState<Ruta>(leerRuta);
  const [aj, setAj] = useState<Ajustes>(() => leer('biblia:ajustes', AJUSTES));
  const [marcas, setMarcas] = useState<Marca[]>(() => leerLista('biblia:guardados'));
  const [ultimo, setUltimo] = useState<{ b: number; c: number } | null>(() => {
    const u = leer('biblia:ultimo', { b: -1, c: 0 });
    return u.b >= 0 ? u : null;
  });
  const [panel, setPanel] = useState(false);
  const [aviso, setAviso] = useState('');
  const [voz, setVoz] = useState<{ estado: EstadoVoz; bloque: number }>({ estado: 'parada', bloque: -1 });
  const [voces, setVoces] = useState<SpeechSynthesisVoice[]>([]);
  const ajRef = useRef(aj);
  ajRef.current = aj;
  const siguienteRef = useRef<() => void>(() => {});

  const lector = useMemo(
    () =>
      crearLector({
        voz: () => ajRef.current.voz,
        velocidad: () => ajRef.current.velocidad,
        alCambiar: (estado, bloque) => setVoz({ estado, bloque }),
        alTerminar: () => siguienteRef.current(),
        aviso: (t) => setAviso(t),
      }),
    [],
  );

  useEffect(() => {
    cargarIndice().then(setLibros).catch(() => setAviso('Hace falta conexión la primera vez que se abre la app.'));
    const cambio = () => {
      setRuta(leerRuta());
      setPanel(false);
    };
    addEventListener('hashchange', cambio);
    const cargarVoces = () => setVoces(vocesEs());
    cargarVoces();
    window.speechSynthesis?.addEventListener?.('voiceschanged', cargarVoces);
    return () => {
      removeEventListener('hashchange', cambio);
      window.speechSynthesis?.removeEventListener?.('voiceschanged', cargarVoces);
    };
  }, []);

  // Fondo, tamaño de letra y color de la barra del iPhone.
  useEffect(() => {
    const aplicar = () => {
      const f = fondoReal(aj.fondo);
      document.documentElement.className = f;
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', COLORES[f]);
    };
    aplicar();
    document.documentElement.style.setProperty('--fs', String(LETRAS[aj.letra] ?? 1));
    document.documentElement.classList.toggle('amplio', aj.amplio);
    document.documentElement.classList.toggle('justificado', aj.justificado);
    guardar('biblia:ajustes', aj);
    const m = matchMedia('(prefers-color-scheme: dark)');
    m.addEventListener('change', aplicar);
    return () => m.removeEventListener('change', aplicar);
  }, [aj]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(''), 3800);
    return () => clearTimeout(t);
  }, [aviso]);

  // Al cambiar de pantalla se detiene la voz. Si la voz pasa sola al capítulo
  // siguiente, el lector la vuelve a empezar cuando el capítulo está cargado.
  useEffect(() => {
    lector.parar();
    window.scrollTo(0, 0);
  }, [ruta.v, (ruta as { b?: number }).b, (ruta as { c?: number }).c]);

  const cambiar = (p: Partial<Ajustes>) => setAj((a) => ({ ...a, ...p }));
  const esMarca = (b: number, c: number) => marcas.some((m) => m.b === b && m.c === c);
  const alternarMarca = (b: number, c: number) => {
    const nuevas = esMarca(b, c) ? marcas.filter((m) => !(m.b === b && m.c === c)) : [{ b, c, t: Date.now() }, ...marcas];
    setMarcas(nuevas);
    guardar('biblia:guardados', nuevas);
    setAviso(esMarca(b, c) ? 'Quitado de Guardados' : 'Guardado en «Guardados»');
  };

  if (!libros.length)
    return (
      <div className="cargando">
        <Simbolo ancho={150} />
        <div className="marca-grande">
          Sagrada <b>Biblia</b>
        </div>
        {aviso && <p>{aviso}</p>}
      </div>
    );

  const l = 'b' in ruta ? libros[ruta.b] : undefined;
  let titulo = '';
  let atras: Ruta | null = null;
  if (ruta.v === 'libro' && l) {
    titulo = l.n;
    atras = { v: 'libros' };
  } else if (ruta.v === 'cap' && l) {
    titulo = nombreCap(l, ruta.c);
    atras = { v: 'libro', b: ruta.b };
  } else if (ruta.v === 'buscar') titulo = 'Buscar';
  else if (ruta.v === 'guardados') titulo = 'Guardados';

  return (
    <>
      <header className="bar">
        {atras ? (
          <a className="back" href={enlace(atras)}>
            <Ico n="atras" />
            <span>{atras.v === 'libros' ? 'Libros' : l?.n}</span>
          </a>
        ) : titulo ? (
          <span />
        ) : (
          <a className="marca" href="#/" aria-label="Sagrada Biblia, inicio">
            <Simbolo />
            <span>
              Sagrada <b>Biblia</b>
            </span>
          </a>
        )}
        {titulo && <div className="bt">{titulo}</div>}
        <div className="acciones">
          {ruta.v === 'cap' && (
            <button
              className={'icono' + (esMarca(ruta.b, ruta.c) ? ' on' : '')}
              aria-label={esMarca(ruta.b, ruta.c) ? 'Quitar de Guardados' : 'Guardar capítulo'}
              onClick={() => alternarMarca(ruta.b, ruta.c)}
            >
              <Ico n="marca" lleno={esMarca(ruta.b, ruta.c)} />
            </button>
          )}
          <button className="aa" aria-label="Aspecto y voz" aria-expanded={panel} onClick={() => setPanel(!panel)}>
            Aa
          </button>
        </div>
      </header>

      {panel && (
        <>
          <div className="velo" onClick={() => setPanel(false)} />
          <PanelAa aj={aj} cambiar={cambiar} voces={voces} probar={() => lector.probar()} />
        </>
      )}

      <main>
        {ruta.v === 'libros' && (
          <Libros libros={libros} aj={aj} cambiar={cambiar} ultimo={ultimo} />
        )}
        {ruta.v === 'libro' && l && <LibroVista l={l} b={ruta.b} marcas={marcas} ultimo={ultimo} />}
        {ruta.v === 'cap' && l && (
          <Lector
            key={`${ruta.b}-${ruta.c}`}
            l={l}
            b={ruta.b}
            c={ruta.c}
            ver={ruta.ver}
            voz={voz}
            lector={lector}
            alAbrir={() => {
              const u = { b: ruta.b, c: ruta.c };
              setUltimo(u);
              guardar('biblia:ultimo', u);
            }}
            fijarSiguiente={(f) => (siguienteRef.current = f)}
          />
        )}
        {ruta.v === 'buscar' && <Buscar libros={libros} />}
        {ruta.v === 'guardados' && <Guardados libros={libros} marcas={marcas} quitar={alternarMarca} />}
      </main>

      {voz.estado !== 'parada' && (
        <div className="reproductor" role="group" aria-label="Lectura en voz alta">
          <button onClick={() => lector.mover(-1)} aria-label="Párrafo anterior"><Ico n="ant" /></button>
          <button className="grande" onClick={() => lector.pausar()} aria-label={voz.estado === 'pausa' ? 'Reanudar' : 'Pausar'}>
            <Ico n={voz.estado === 'pausa' ? 'play' : 'pausa'} />
          </button>
          <button onClick={() => lector.mover(1)} aria-label="Párrafo siguiente"><Ico n="sig" /></button>
          <button onClick={() => lector.parar()} aria-label="Detener"><Ico n="stop" /></button>
        </div>
      )}

      <nav className="tabs">
        <a href="#/" className={ruta.v === 'libros' || ruta.v === 'libro' || ruta.v === 'cap' ? 'on' : ''}>
          <Ico n="libro" />
          Libros
        </a>
        <a href="#/buscar" className={ruta.v === 'buscar' ? 'on' : ''}>
          <Ico n="buscar" />
          Buscar
        </a>
        <a href="#/guardados" className={ruta.v === 'guardados' ? 'on' : ''}>
          <Ico n="marca" />
          Guardados
        </a>
      </nav>

      {aviso && <div className="aviso" role="status">{aviso}</div>}
    </>
  );
}

/* ---------------- panel Aa ---------------- */

function Fila<T extends string | number | boolean>({ valor, opciones, elegir }: { valor: T; opciones: [T, ReactNode][]; elegir: (v: T) => void }) {
  return (
    <div className="seg">
      {opciones.map(([v, t]) => (
        <button key={String(v)} className={v === valor ? 'on' : ''} onClick={() => elegir(v)}>
          {t}
        </button>
      ))}
    </div>
  );
}

function PanelAa({ aj, cambiar, voces, probar }: { aj: Ajustes; cambiar: (p: Partial<Ajustes>) => void; voces: SpeechSynthesisVoice[]; probar: () => void }) {
  return (
    <div className="panel" role="dialog" aria-label="Aspecto y voz">
      <p>Fondo</p>
      <Fila valor={aj.fondo} elegir={(fondo) => cambiar({ fondo })} opciones={[['auto', 'Auto'], ['blanco', 'Blanco'], ['claro', 'Claro'], ['noche', 'Noche']]} />
      <p>Letra</p>
      <Fila
        valor={aj.letra}
        elegir={(letra) => cambiar({ letra })}
        opciones={LETRAS.map((_, i) => [i, <span key={i} style={{ fontSize: 13 + i * 3 }}>A</span>] as [number, ReactNode])}
      />
      <p>Interlineado y texto</p>
      <Fila valor={aj.amplio} elegir={(amplio) => cambiar({ amplio })} opciones={[[false, 'Normal'], [true, 'Amplio']]} />
      <Fila valor={aj.justificado} elegir={(justificado) => cambiar({ justificado })} opciones={[[true, 'Justificado'], [false, 'A la izquierda']]} />
      {hayVoz() && (
        <>
          <p>Voz</p>
          <select value={aj.voz} onChange={(e) => cambiar({ voz: e.target.value })} aria-label="Voz">
            <option value="">Voz del teléfono</option>
            {voces.map((v) => (
              <option key={idVoz(v)} value={idVoz(v)}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
          <Fila valor={aj.velocidad} elegir={(velocidad) => cambiar({ velocidad })} opciones={[[0.85, 'Lenta'], [1, 'Normal'], [1.15, 'Rápida']]} />
          <button className="probar" onClick={probar}>
            Probar la voz
          </button>
        </>
      )}
    </div>
  );
}

/* ---------------- vistas ---------------- */

function Libros({ libros, aj, cambiar, ultimo }: { libros: Libro[]; aj: Ajustes; cambiar: (p: Partial<Ajustes>) => void; ultimo: { b: number; c: number } | null }) {
  const grupos = useMemo(() => {
    const g: [string, number[]][] = [];
    libros.forEach((l, i) => {
      if (l.te !== aj.testamento) return;
      if (!g.length || g[g.length - 1][0] !== l.g) g.push([l.g, []]);
      g[g.length - 1][1].push(i);
    });
    return g;
  }, [libros, aj.testamento]);
  const u = ultimo && libros[ultimo.b] ? ultimo : null;
  const hoy = useVersiculoDelDia();
  const empezar = u ?? { b: 0, c: 1 };
  return (
    <>
      <section className="portada">
        <Escena />
        <div className="portada-cuerpo">
          <p className="kk">Universidad de Navarra</p>
          <h1>Sagrada Biblia</h1>
          <p className="sub">Antiguo y Nuevo Testamento · 73 libros</p>
          {hoy && (
            <a className="hoy" href={enlace({ v: 'cap', b: hoy.b, c: hoy.c, ver: hoy.v })}>
              <small>Palabra de hoy</small>
              <q>{hoy.texto}</q>
              <cite>{hoy.ref}</cite>
            </a>
          )}
          <a className="empezar" href={enlace({ v: 'cap', ...empezar })}>
            <Ico n="libro" />
            <span>
              {u ? 'Seguir leyendo' : 'Empezar a leer'}
              <small>{nombreCap(libros[empezar.b], empezar.c)}</small>
            </span>
            <Ico n="der" />
          </a>
          <div className="accesos">
            <a href="#/buscar">
              <Ico n="buscar" />
              Buscar
            </a>
            <a href="#/guardados">
              <Ico n="marca" />
              Guardados
            </a>
          </div>
        </div>
      </section>
      <div className="seg testamento">
        <button className={aj.testamento === 'AT' ? 'on' : ''} onClick={() => cambiar({ testamento: 'AT' })}>
          Antiguo Testamento
        </button>
        <button className={aj.testamento === 'NT' ? 'on' : ''} onClick={() => cambiar({ testamento: 'NT' })}>
          Nuevo Testamento
        </button>
      </div>
      {grupos.map(([g, lista]) => (
        <section key={g}>
          <h2 className="lh">{g}</h2>
          <div className="list">
            {lista.map((i) => (
              <a key={i} className="row" href={enlace({ v: 'libro', b: i })}>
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

function LibroVista({ l, b, marcas, ultimo }: { l: Libro; b: number; marcas: Marca[]; ultimo: { b: number; c: number } | null }) {
  const caps = Array.from({ length: l.c + (l.pr ? 1 : 0) }, (_, i) => i + primerCap(l));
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
            href={enlace({ v: 'cap', b, c })}
            className={(c === 0 ? 'prologo ' : '') + (ultimo?.b === b && ultimo.c === c ? 'ultimo ' : '') + (marcas.some((m) => m.b === b && m.c === c) ? 'guardado' : '')}
          >
            {c === 0 ? 'Prólogo' : c}
          </a>
        ))}
      </div>
    </>
  );
}

type LectorVoz = ReturnType<typeof crearLector>;

function Lector({
  l, b, c, ver, voz, lector, alAbrir, fijarSiguiente,
}: {
  l: Libro; b: number; c: number; ver?: number; voz: { estado: EstadoVoz; bloque: number }; lector: LectorVoz;
  alAbrir: () => void; fijarSiguiente: (f: () => void) => void;
}) {
  const [cap, setCap] = useState<Capitulo | null>(null);
  const [error, setError] = useState(false);
  const libros = listaLibros();
  const ant = c > primerCap(l) ? { b, c: c - 1 } : b > 0 ? { b: b - 1, c: libros[b - 1].c } : null;
  const sig = c < l.c ? { b, c: c + 1 } : b < libros.length - 1 ? { b: b + 1, c: primerCap(libros[b + 1]) } : null;
  const escuchar = (desde = 0, lista = cap) => lista && lector.empezar(lista.map(textoBloque), desde);

  useEffect(() => {
    let vivo = true;
    capitulo(b, c)
      .then((x) => {
        if (!vivo) return;
        setCap(x);
        alAbrir();
        // Si la voz venía del capítulo anterior, sigue leyendo este.
        if (sessionStorage.getItem('biblia:seguir') === '1') {
          sessionStorage.removeItem('biblia:seguir');
          escuchar(0, x);
        }
      })
      .catch(() => vivo && setError(true));
    return () => {
      vivo = false;
    };
  }, [b, c]);

  // Al acabar el capítulo en voz alta, se pasa al siguiente y se sigue leyendo.
  useEffect(() => {
    fijarSiguiente(() => {
      if (!sig) return;
      try {
        sessionStorage.setItem('biblia:seguir', '1');
      } catch {
        return;
      }
      ir({ v: 'cap', ...sig });
    });
  }, [b, c]);

  useEffect(() => {
    if (!cap || !ver) return;
    const v = document.getElementById(`v-${ver}`);
    if (v) {
      v.scrollIntoView({ block: 'center' });
      v.parentElement?.classList.add('destacado');
    }
  }, [cap, ver]);

  // El bloque que suena se mantiene a la vista.
  const hablando = voz.estado === 'parada' ? -1 : voz.bloque;
  useEffect(() => {
    const n = document.querySelector('.texto .hablando');
    if (!n) return;
    const r = n.getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight - 170) n.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [voz.bloque]);

  return (
    <article className="lector">
      <div className="ph">
        <div className="kk">{l.n}</div>
        <h1>{c === 0 ? 'Prólogo' : l.a === 'Sal' ? `Salmo ${c}` : `Capítulo ${c}`}</h1>
      </div>
      {error && <p className="intro">No se ha podido abrir este capítulo. Hace falta conexión la primera vez.</p>}
      {cap && (
        <>
          {voz.estado === 'parada' && (
            <button className="escuchar" onClick={() => escuchar()}>
              <Ico n="play" />
              Escuchar el capítulo
            </button>
          )}
          <Texto cap={cap} hablando={hablando} />
        </>
      )}
      <nav className="pn">
        {ant ? (
          <a href={enlace({ v: 'cap', ...ant })}>
            <Ico n="izq" />
            <span>{nombreCap(libros[ant.b], ant.c)}</span>
          </a>
        ) : (
          <span />
        )}
        {sig ? (
          <a href={enlace({ v: 'cap', ...sig })} className="sig">
            <span>{nombreCap(libros[sig.b], sig.c)}</span>
            <Ico n="der" />
          </a>
        ) : (
          <span />
        )}
      </nav>
      <Creditos />
    </article>
  );
}

function Buscar({ libros }: { libros: Libro[] }) {
  const [q, setQ] = useState(() => sessionStorage.getItem('biblia:q') || '');
  const [res, setRes] = useState<{ lista: Resultado[]; total: number; q: string } | null>(null);
  const [buscando, setBuscando] = useState(false);
  const cita = leerCita(q);
  const nombre = plano(q.trim());
  const coinciden = nombre.length >= 2 && !/\d/.test(nombre) ? libros.map((l, i) => [l, i] as const).filter(([l]) => plano(l.n).includes(nombre)).slice(0, 6) : [];

  const buscar = async () => {
    const t = q.trim();
    if (!t) return;
    setBuscando(true);
    try {
      setRes({ ...(await buscarTexto(t)), q: t });
    } catch {
      setRes({ lista: [], total: -1, q: t });
    }
    setBuscando(false);
  };
  useEffect(() => {
    try {
      sessionStorage.setItem('biblia:q', q);
    } catch {
      /* nada */
    }
  }, [q]);
  const palabras = res ? plano(res.q).split(/\s+/).filter((p) => p.length > 1) : [];

  return (
    <>
      <form
        className="buscador"
        onSubmit={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement)?.blur();
          buscar();
        }}
      >
        <input
          id="consulta"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Jn 3,16 · Apocalipsis · misericordia"
          autoComplete="off"
          enterKeyHint="search"
        />
        <button type="submit">Buscar</button>
      </form>
      <p className="intro">Escribe una cita (libro, capítulo y versículo) o palabras para buscarlas en toda la Biblia.</p>

      {(cita || coinciden.length > 0) && (
        <div className="list cita">
          {cita && (
            <a className="row" href={enlace({ v: 'cap', b: cita.libro, c: cita.cap, ver: cita.ver })}>
              <span className="t">
                Ir a {nombreCap(libros[cita.libro], cita.cap)}
                {cita.ver ? `, ${cita.ver}` : ''}
              </span>
              <span className="ch" />
            </a>
          )}
          {!cita &&
            coinciden.map(([l, i]) => (
              <a key={i} className="row" href={enlace({ v: 'libro', b: i })}>
                <span className="n">{l.a}</span>
                <span className="t">{l.n}</span>
                <span className="ch" />
              </a>
            ))}
        </div>
      )}

      {buscando && <p className="intro">Buscando en los 73 libros…</p>}
      {res && !buscando && (
        <>
          <p className="lh">
            {res.total < 0
              ? 'Hace falta conexión para buscar la primera vez'
              : res.total === 0
                ? `Sin resultados para «${res.q}»`
                : `${res.total} ${res.total === 1 ? 'versículo' : 'versículos'}${res.total > res.lista.length ? ` · se muestran ${res.lista.length}` : ''}`}
          </p>
          {res.lista.length > 0 && (
            <div className="list resultados">
              {res.lista.map((r, i) => (
                <a key={i} className="row" href={enlace({ v: 'cap', b: r.libro, c: r.cap, ver: r.ver })}>
                  <span className="t">
                    <b>
                      {libros[r.libro].a} {r.cap === 0 ? 'Pról.' : r.cap},{r.etq}
                    </b>{' '}
                    <Resaltado texto={r.texto} palabras={palabras} />
                  </span>
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

function Guardados({ libros, marcas, quitar }: { libros: Libro[]; marcas: Marca[]; quitar: (b: number, c: number) => void }) {
  if (!marcas.length)
    return (
      <div className="vacio">
        <Ico n="marca" />
        <p>Aún no has guardado capítulos.</p>
        <p className="intro">Dentro de un capítulo, toca el marcador de arriba para guardarlo aquí.</p>
      </div>
    );
  return (
    <>
      <p className="lh">Mis capítulos</p>
      <div className="list">
        {marcas
          .filter((m) => libros[m.b])
          .map((m) => (
            <div key={`${m.b}-${m.c}`} className="row">
              <a className="t" href={enlace({ v: 'cap', b: m.b, c: m.c })}>
                {nombreCap(libros[m.b], m.c)}
                <small>Guardado el {new Date(m.t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
              </a>
              <button className="quitar" onClick={() => quitar(m.b, m.c)} aria-label={`Quitar ${nombreCap(libros[m.b], m.c)}`}>
                Quitar
              </button>
            </div>
          ))}
      </div>
    </>
  );
}

const Creditos = () => (
  <p className="creditos">
    Texto: Sagrada Biblia. Traducción y edición de la Facultad de Teología de la Universidad de Navarra. EUNSA.
  </p>
);

class Protector extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render() {
    return this.state.error ? (
      <div className="cargando">
        <p>No se ha podido abrir la Biblia.</p>
        <p>{this.state.error}</p>
        <button className="probar" onClick={() => location.reload()}>Volver a intentar</button>
      </div>
    ) : (
      this.props.children
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Protector>
      <App />
    </Protector>
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
