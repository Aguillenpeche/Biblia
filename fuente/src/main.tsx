import {
  Component,
  StrictMode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import './estilos.css';
import './copias.css';
import './movil.css';
import './explorar.css';
import { AjustesPortada, JesusMeHabla, Paralelos } from './Explorar';
import { portadaInicial, portadaValida } from './escenas';
import { cargarIndice, type Libro } from './datos';
import {
  inicial,
  tomar,
  guardar,
  copias,
  igual,
  misma,
  escala,
  punto,
  type Pasaje,
  type Marca,
  type Ultimo,
  type Ajustes,
  type Archivo,
  type Punto,
} from './archivo';
import { Ico, Simbolo, Ventana } from './comun';
import { crearLector, type EstadoVoz } from './voz';
import { Libros, LibroVista, Guardados } from './Libros';
import { Buscar } from './Buscar';
import { Lector } from './Lector';
import { Copias } from './Copias.jsx';
import { PanelAa, OpcionesVoz } from './Ajustes';
import { useVersion } from './version';
import { leerRuta } from './rutas';

const raiz = document.getElementById('root')!;

function retirarInicio() {
  raiz.inert = false;
  document.getElementById('marca-inicial')?.remove();
}

// Contar desde el primer fotograma, incluyendo el tiempo que ya ha tardado el índice.
function presentarBiblia() {
  const marca = document.getElementById('marca-inicial');
  if (!marca || document.hidden) return retirarInicio();
  const comienzo = performance.getEntriesByName('biblia-inicio')[0]?.startTime ?? performance.now();
  const espera = Math.max(0, 800 - (performance.now() - comienzo));
  let reloj = window.setTimeout(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return terminar();
    raiz.inert = false;
    marca.addEventListener('transitionend', terminar);
    marca.classList.add('salida');
    reloj = window.setTimeout(terminar, 390);
  }, espera);
  function limpiar() {
    clearTimeout(reloj);
    marca?.removeEventListener('transitionend', terminar);
    marca?.removeEventListener('click', terminar);
    window.removeEventListener('keydown', terminar, true);
    document.removeEventListener('visibilitychange', terminar);
  }
  function terminar() {
    limpiar();
    retirarInicio();
  }
  marca.addEventListener('click', terminar);
  window.addEventListener('keydown', terminar, true);
  document.addEventListener('visibilitychange', terminar);
  return limpiar;
}

function App() {
  const [libros, poner] = useState<Libro[]>([]),
    [error, fallo] = useState(false),
    [intento, intentar] = useState(0);
  useEffect(() => {
    let vivo = true;
    fallo(false);
    cargarIndice()
      .then((l) => {
        if (vivo) poner(l);
      })
      .catch(() => {
        if (vivo) fallo(true);
      });
    return () => {
      vivo = false;
    };
  }, [intento]);
  useLayoutEffect(() => {
    if (error) return retirarInicio();
    if (libros.length) return presentarBiblia();
  }, [libros, error]);
  if (!libros.length)
    return (
      <div className="cargando">
        <Simbolo ancho={150} />
        <div className="marca-grande">
          Sagrada <b>Biblia</b>
        </div>
        {error && (
          <>
            <p>Comprueba la conexión para abrir la Biblia por primera vez.</p>
            <button className="probar" onClick={() => intentar((x) => x + 1)}>
              Reintentar
            </button>
          </>
        )}
      </div>
    );
  return <Biblia libros={libros} />;
}
type Panel = 'aa' | 'opciones' | 'voz' | 'copias' | null;
function Biblia({ libros }: { libros: Libro[] }) {
  const [ruta, navegar] = useState(leerRuta);
  const [aj, ajustar] = useState<Ajustes>(() => {
    const datos = { ...inicial, ...tomar('ajustes', {}) };
    return portadaValida(datos.portada) ? datos : { ...datos, portada: portadaInicial };
  });
  const [marcas, marcar] = useState<Marca[]>(() => tomar<Marca[]>('guardados', []).filter(punto));
  const [pasajes, ponerPasajes] = useState<Pasaje[]>(() => tomar<Pasaje[]>('pasajes', []).filter(punto));
  const [ultimo, situar] = useState<Ultimo | null>(() => {
    const u = tomar<Ultimo | null>('ultimo', null);
    return u && punto(u) ? u : null;
  });
  const [panel, abrir] = useState<Panel>(null),
    [pantalla, ampliar] = useState(false),
    [aviso, avisar] = useState('');
  const [voz, decir] = useState<{ estado: EstadoVoz; bloque: number }>({ estado: 'parada', bloque: -1 });
  const ult = useRef(ultimo),
    siguiente = useRef(() => {}),
    seguir = useRef(''),
    ajRef = useRef(aj);
  ajRef.current = aj;
  const avisos = useVersion();
  const [previa, volver] = useState('');
  const motor = useMemo(
    () =>
      crearLector({
        voz: () => ajRef.current.voz,
        velocidad: () => ajRef.current.velocidad,
        alCambiar: (estado, bloque) => decir({ estado, bloque }),
        alTerminar: () => siguiente.current(),
        aviso: avisar,
      }),
    [],
  );
  useEffect(() => motor.observar(), [motor]);
  const servicio = useMemo(
    () =>
      copias((datos: Archivo) => {
        motor.parar();
        ajustar(datos.ajustes);
        marcar(datos.guardados);
        ponerPasajes(datos.pasajes);
        ult.current = datos.ultimo;
        situar(datos.ultimo);
        if (location.hash !== '#/') {
          history.replaceState(null, '', '#/');
          navegar({ v: 'libros' });
          ampliar(false);
        }
      }),
    [motor],
  );
  useEffect(() => servicio.iniciar(), [servicio]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => avisar(''), 2400);
    return () => clearTimeout(t);
  }, [aviso]);
  const esCap = ruta.v === 'cap',
    l = 'b' in ruta ? libros[ruta.b] : undefined;
  const abierta = pantalla && esCap;
  const cerrar = () => abrir(null);
  useLayoutEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)');
    function aplicar() {
      const f = aj.fondo === 'auto' ? (m.matches ? 'noche' : 'blanco') : aj.fondo;
      const html = document.documentElement;
      html.className = [f, aj.justificado ? 'justificado' : '', abierta ? 'inmersiva' : ''].join(' ');
      html.style.setProperty('--fs', String(escala(aj)));
      html.style.setProperty('--tlh', String(aj.linea ?? (aj.amplio ? 1.9 : 1.62)));
      document
        .querySelector('meta[name=theme-color]')
        ?.setAttribute('content', { blanco: '#ffffff', claro: '#faf6ef', noche: '#0e151f' }[f]);
    }
    aplicar();
    m.addEventListener('change', aplicar);
    return () => m.removeEventListener('change', aplicar);
  }, [aj, abierta]);
  useEffect(() => {
    history.scrollRestoration = 'manual';
    const cambio = (e: HashChangeEvent) => {
      const anterior = new URL(e.oldURL).hash;
      const r = leerRuta();
      if (seguir.current !== location.hash) seguir.current = '';
      motor.parar();
      abrir(null);
      avisar('');
      situar(ult.current);
      volver(r.v === 'cap' && ['#/buscar', '#/guardados'].includes(anterior) ? anterior : '');
      if (r.v !== 'cap') ampliar(false);
      navegar(r);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        cerrar();
        ampliar(false);
      }
    };
    addEventListener('hashchange', cambio);
    addEventListener('keydown', tecla);
    return () => {
      removeEventListener('hashchange', cambio);
      removeEventListener('keydown', tecla);
    };
  }, [motor]);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [ruta]);
  function escribir(k: keyof Archivo, v: unknown) {
    if (guardar(k, v)) return true;
    avisar('No se pudo guardar en el dispositivo. Comprueba el espacio disponible.');
    return false;
  }
  function cambiar(d: Partial<Ajustes>) {
    // Si cambia el número de líneas, mantener en su sitio el versículo que se estaba leyendo.
    if (esCap && (d.justificado !== undefined || d.escala !== undefined || d.linea !== undefined)) {
      const borde = document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0;
      const ancla = Array.from(document.querySelectorAll('.texto .v')).find(n => {
        const y = n.getBoundingClientRect().top;
        return y >= borde && y < innerHeight;
      });
      if (ancla && scrollY > 0) {
        const marca = ancla.id, y = ancla.getBoundingClientRect().top, vista = ancla.closest('main');
        requestAnimationFrame(() => {
          const actual = document.getElementById(marca);
          if (actual && vista?.contains(actual)) window.scrollBy(0, actual.getBoundingClientRect().top - y);
        });
      }
    }
    const s = { ...aj, ...d };
    ajustar(s);
    if (escribir('ajustes', s)) servicio.automatica();
  }
  function posicion(u: Ultimo) {
    ult.current = u;
    escribir('ultimo', u);
  }
  useEffect(() => {
    const alSalir = () => {
      servicio.automatica();
    };
    const ocultar = () => {
      if (document.hidden) alSalir();
    };
    if (!esCap) return;
    addEventListener('pagehide', alSalir);
    document.addEventListener('visibilitychange', ocultar);
    return () => {
      removeEventListener('pagehide', alSalir);
      document.removeEventListener('visibilitychange', ocultar);
      alSalir();
    };
  }, [esCap, servicio]);
  function alternar(p: Punto) {
    const guardada = marcas.some((m) => igual(m, p));
    const nuevas = guardada
      ? marcas.filter((m) => !igual(m, p))
      : [{ b: p.b, c: p.c, t: Date.now() }, ...marcas];
    if (escribir('guardados', nuevas)) {
      marcar(nuevas);
      servicio.automatica();
      avisar(guardada ? 'Marcador quitado' : 'Capítulo guardado');
    }
  }
  function guardarPasaje(p: Pasaje) {
    const otros = pasajes.filter((x) => !misma(x, p));
    const nuevos = p.nota || p.favorito || p.color ? [p, ...otros] : otros;
    if (!escribir('pasajes', nuevos)) return false;
    ponerPasajes(nuevos);
    servicio.automatica();
    return true;
  }
  const seleccionado = esCap && marcas.some((m) => igual(m, ruta));
  const titulo = esCap
    ? l!.a + ' ' + (ruta.c || 'Pról.')
    : ({ libro: 'Capítulos', buscar: 'Buscar', guardados: 'Guardados', ajustes: 'Ajustes',
        jesus: 'Jesús me habla', paralelos: 'En paralelo', libros: '' })[ruta.v];
  const atras = esCap
    ? ruta.consulta?.atras || previa || '#/l/' + (ruta.b + 1)
    : ruta.v === 'jesus' && ruta.tema ? '#/jesus'
    : ['libro', 'jesus', 'paralelos', 'ajustes'].includes(ruta.v) ? '#/' : '';
  const atrastxt = esCap
    ? ruta.consulta?.volver || (previa === '#/buscar' ? 'Buscar' : previa === '#/guardados' ? 'Guardados' : 'Capítulos')
    : atras === '#/jesus' ? 'Temas' : 'Libros';
  const fija = panel === 'aa' || panel === 'opciones';
  const pestana = ruta.v === 'guardados' ? 2 : ruta.v === 'buscar' ? 1 : 0;
  const clave = ruta.v === 'jesus' ? ruta.tema?.id || 'jesus' : esCap && ruta.consulta ? location.hash : esCap ? [ruta.b, ruta.c, ruta.ver, ruta.hasta, ruta.continuar].join('-') : ruta.v;
  const actualizar = () => {
    cerrar();
    avisos.abrir();
  };
  return (
    <>
      <header className="bar">
        {atras ? (
          <a className="back" href={atras} aria-label={atrastxt}>
            <Ico n="atras" />
            <span>{atrastxt}</span>
          </a>
        ) : !titulo ? (
          <a className="marca" href="#/" aria-label="Sagrada Biblia, inicio">
            <Simbolo />
            <span>
              Sagrada <b>Biblia</b>
            </span>
          </a>
        ) : (
          <span />
        )}
        {titulo && (
          <div className="bt">
            {esCap ? (
              <button
                className="modo"
                aria-label="Pantalla completa"
                title="Pantalla completa"
                onClick={() => ampliar(true)}
              >
                {titulo}
                <Ico n="ampliar" />
              </button>
            ) : (
              titulo
            )}
          </div>
        )}
        <div className="acciones">
          {esCap ? (
            <button
              className={'icono' + (seleccionado ? ' on' : '')}
              aria-label={seleccionado ? 'Quitar capítulo de Guardados' : 'Guardar capítulo'}
              aria-pressed={seleccionado}
              onClick={() => alternar(ruta)}
            >
              <Ico n="marca" lleno={seleccionado} />
            </button>
          ) : (
            <button
              aria-label="Más opciones"
              aria-expanded={panel === 'opciones'}
              className="mas"
              onClick={() => abrir(panel === 'opciones' ? null : 'opciones')}
            >
              <Ico n="mas" />
            </button>
          )}
          <button
            className="aa"
            aria-label="Tamaño de letra y fondo"
            aria-expanded={panel === 'aa'}
            onClick={() => abrir(panel === 'aa' ? null : 'aa')}
          >
            Aa
          </button>
        </div>
      </header>
      {fija && <div className="velo" onClick={cerrar} />}
      {panel === 'aa' && (
        <PanelAa aj={aj} cambiar={cambiar} mas={() => abrir('voz')} actualizar={actualizar} />
      )}
      {panel === 'opciones' && (
        <div className="panel opciones">
          <a className="indice-link" href="#/ajustes" onClick={cerrar}>
            <Ico n="ajustes" />
            Ajustes
            <Ico n="der" />
          </a>
          <button className="indice-link" onClick={() => abrir('copias')}>
            <Ico n="copia" />
            Copias de seguridad
            <Ico n="der" />
          </button>
          <button className="indice-link" onClick={actualizar}>
            <Ico n="refresh-cw" />
            Buscar actualizaciones
            <Ico n="der" />
          </button>
        </div>
      )}
      {panel === 'voz' && (
        <OpcionesVoz aj={aj} cambiar={cambiar} cerrar={cerrar} probar={() => motor.probar()} />
      )}
      {panel === 'copias' && (
        <Ventana titulo="Copias de seguridad" cerrar={cerrar} tipo="copias">
          <Copias
            servicio={servicio}
            contenido="Se guardan automáticamente los capítulos, los pasajes, las notas, los subrayados, los ajustes y el último punto de lectura en este dispositivo."
          />
        </Ventana>
      )}
      {(avisos.visible || (avisos.pendiente && ruta.v === 'libros' && !panel && voz.estado === 'parada')) &&
        avisos.ventana}
      <main key={clave}>
        {ruta.v === 'jesus' && <JesusMeHabla tema={ruta.tema} />}
        {ruta.v === 'paralelos' && <Paralelos />}
        {ruta.v === 'ajustes' && <AjustesPortada opciones={aj.portada} cambiar={(portada) => cambiar({ portada })} />}
        {ruta.v === 'libros' && <Libros libros={libros} aj={aj} cambiar={cambiar} ultimo={ultimo} />}
        {ruta.v === 'libro' && (
          <LibroVista l={l!} b={ruta.b} marcas={[...marcas, ...pasajes]} ultimo={ultimo} />
        )}
        {esCap && (
          <Lector
            destino={ruta}
            justificado={aj.justificado}
            motor={motor}
            voz={voz}
            pasajes={pasajes.filter((p) => igual(ruta, p))}
            guardar={guardarPasaje}
            posicion={posicion}
            ultimo={ultimo}
            pantalla={abierta}
            ampliar={() => ampliar((a) => !a)}
            siguiente={siguiente}
            seguir={seguir}
          />
        )}
        {ruta.v === 'buscar' && <Buscar libros={libros} inicio={ruta.q} />}
        {ruta.v === 'guardados' && (
          <Guardados libros={libros} marcas={marcas} pasajes={pasajes} quitar={alternar} />
        )}
      </main>
      {voz.estado !== 'parada' && (
        <div className="reproductor" role="group" aria-label="Lectura en voz alta">
          <button onClick={() => motor.mover(-1)} aria-label="Anterior">
            <Ico n="ant" />
          </button>
          <button
            className="grande"
            onClick={() => motor.pausar()}
            aria-label={voz.estado === 'pausa' ? 'Reanudar' : 'Pausar'}
          >
            <Ico n={voz.estado === 'pausa' ? 'play' : 'pausa'} />
          </button>
          <button onClick={() => motor.mover(1)} aria-label="Siguiente">
            <Ico n="sig" />
          </button>
          <button onClick={() => motor.parar()} aria-label="Detener">
            <Ico n="stop" />
          </button>
        </div>
      )}
      <nav className="tabs" aria-label="Navegación">
        <div
          aria-hidden="true"
          className="indicador"
          style={{ transform: 'translateX(' + pestana * 100 + '%)' }}
        />
        {['Libros', 'Buscar', 'Guardados'].map((t, i) => (
          <a
            key={t}
            href={['#/', '#/buscar', '#/guardados'][i]}
            aria-current={pestana === i ? 'page' : undefined}
            className={pestana === i ? 'on' : ''}
          >
            <Ico n={['libro', 'buscar', 'marca'][i]} />
            {t}
          </a>
        ))}
      </nav>
      {aviso && (
        <div className="aviso" role="status">
          {aviso}
        </div>
      )}
    </>
  );
}
class Protector extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' };
  componentDidCatch() {
    retirarInicio();
  }
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render() {
    return this.state.error ? (
      <div className="cargando">
        <p>No se ha podido abrir la Biblia.</p>
        <p>{this.state.error}</p>
        <button className="probar" onClick={() => location.reload()}>
          Volver a intentar
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

createRoot(raiz).render(
  <StrictMode>
    <Protector>
      <App />
    </Protector>
  </StrictMode>,
);
