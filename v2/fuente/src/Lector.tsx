import { parrafosDeLectura, type Segmento } from './parrafos';
import { Fragment, useState, useLayoutEffect, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  capitulo,
  capituloDisponible,
  idVerso,
  etiqueta,
  listaLibros,
  nombreCap,
  primerCap,
  versiculos,
  type Capitulo,
} from './datos';
import { type Pasaje, type Ultimo, type Rango, igual } from './archivo';
import { link, type Destino } from './rutas';
import { Creditos, Ico } from './comun';
import { Editor, type Verso, type Edicion } from './Pasaje';
import type { CitaCuaderno } from './archivo';
import { SubrayarSeleccion } from './PaletaSubrayado';
import { colorDelRango, editarSubrayado, indiceDeSubrayado, tonosDelCapitulo, trozosDeTexto } from './subrayados';
import { comparar, evangelistas, referenciaBreve } from './itinerarios';
import type { crearLector, EstadoVoz } from './voz';

type Props = {
  destino: Destino;
  justificado: boolean;
  motor: ReturnType<typeof crearLector>;
  voz: { estado: EstadoVoz; bloque: number };
  pasajes: Pasaje[];
  guardar: (p: Pasaje) => boolean;
  anadirCuaderno: (cita: CitaCuaderno) => void;
  actualizarPasajes: (cambiar: (pasajes: Pasaje[]) => Pasaje[], mensaje?: string) => boolean;
  posicion: (d: Ultimo) => void;
  ultimo: Ultimo | null;
  pantalla: boolean;
  ampliar: () => void;
  siguiente: { current: () => void };
  seguir: { current: string };
};
export function preparar(cap: Capitulo) {
  const versos: Verso[] = versiculos(cap).map(([, s, texto]) => ({ id: idVerso(s), texto, etiqueta: s }));
  const locucion: { id: string; texto: string }[] = [];
  const textos = new Map<string, string>();
  let actual = '';
  const partes = cap.map(([tipo, contenido]) => {
    if (typeof contenido === 'string') {
      locucion.push({ id: '', texto: contenido });
      return { tipo, titulo: contenido, segmentos: [] };
    }
    const segmentos: Segmento[] = [];
    for (const t of contenido) {
      if (typeof t !== 'string') {
        actual = idVerso(etiqueta(t));
        segmentos.push({ v: actual, numero: etiqueta(t), texto: '', inicio: 0 });
        locucion.push({ id: actual, texto: '' });
      } else {
        if (!segmentos.length) segmentos.push({ v: actual, numero: '', texto: '', inicio: 0 });
        segmentos[segmentos.length - 1].texto += t;
        if (!locucion.length || locucion.at(-1)?.id !== actual) locucion.push({ id: actual, texto: '' });
        const f = locucion[locucion.length - 1];
        f.texto += (f.texto ? ' ' : '') + t;
      }
    }
    for (const segmento of segmentos) {
      if (!segmento.v) continue;
      const previo = textos.get(segmento.v) ?? '';
      segmento.inicio = previo.length;
      textos.set(segmento.v, previo + segmento.texto);
    }
    return { tipo, segmentos, titulo: '' };
  });
  return { partes, versos, textos, locucion: locucion.filter((t) => t.texto.trim()) };
}
// Seleccionar los tramos del pasaje en su orden original, incluidas las continuaciones
// de un versículo que ocupan más de un párrafo.
function prepararLectura(cap: Capitulo, consulta: Destino['consulta']) {
  const todo = preparar(cap);
  if (!consulta) return todo;
  const [, , primero, ultimo] = consulta.cita;
  const versos = todo.versos.filter(({ id }) => Number(id) >= primero && Number(id) <= ultimo);
  const dentro = new Set(versos.map(({ id }) => id));
  const partes = todo.partes.map((parte) => ({
    ...parte, segmentos: parte.segmentos.filter(({ v }) => dentro.has(v)),
  })).filter((parte) => parte.segmentos.length > 0);
  // El índice completo permite recuperar una nota que termine más allá de la cita.
  return { ...todo, partes, locucion: todo.locucion.filter(({ id }) => dentro.has(id)) };
}

const encontrar = (v: string) => document.getElementById('v-' + v);
function textoVisible() {
  return window.getSelection()?.isCollapsed !== false;
}
export function Lector({
  destino,
  justificado,
  motor,
  voz,
  pasajes,
  guardar,
  anadirCuaderno,
  actualizarPasajes,
  posicion,
  ultimo,
  pantalla,
  ampliar,
  siguiente,
  seguir,
}: Props) {
  const { b, c, ver, hasta, continuar, consulta } = destino;
  const libros = listaLibros(),
    l = libros[b];
  const [cap, poner] = useState(() => capituloDisponible(b, c)),
    [error, fallo] = useState(false),
    [intento, intentar] = useState(0);
  const [elegido, elegir] = useState<Edicion | null>(null);
  const [enfocado, foco] = useState(false);
  const lectura = useRef<HTMLDivElement>(null);
  const previo = useRef(pantalla);
  useLayoutEffect(() => {
    if (previo.current !== pantalla) {
      previo.current = pantalla;
      const e = document.querySelector<HTMLElement>('.texto');
      if (!e) return;
      const y = e.getBoundingClientRect().top;
      requestAnimationFrame(() => {
        if (e.isConnected && scrollY > 0) window.scrollBy(0, e.getBoundingClientRect().top - y);
      });
    }
  }, [pantalla]);
  const anterior = useRef(ultimo),
    pos = useRef(posicion);
  pos.current = posicion;
  const { versos, partes: bloques, locucion, textos } = useMemo(() => prepararLectura(cap || [], consulta), [cap, consulta]);
  const partes = useMemo(() => justificado ? parrafosDeLectura(bloques) : bloques, [bloques, justificado]);
  const indice = useMemo(() => indiceDeSubrayado(textos), [textos]);
  const tonos = useMemo(() => tonosDelCapitulo(indice, pasajes), [indice, pasajes]);
  const colorDelTramo = (rango: Rango) => colorDelRango(indice, tonos, rango);
  function subrayar(rango: Rango, color: string, mensaje?: string) {
    return actualizarPasajes((todos) => editarSubrayado(todos, { b, c }, indice, rango, color), mensaje);
  }
  function palabras(v: string, texto: string, inicio: number) {
    if (!texto || !v) return texto;
    const verso = indice.get(v);
    return (
      <span data-verso={v} data-inicio={inicio}>
        {verso && tonos.length
          ? trozosDeTexto(texto, verso.inicio + inicio, tonos).map((parte, i) =>
              parte.color ? <span className="subrayada" data-tono={parte.color} key={i}>{parte.texto}</span>
                : <Fragment key={i}>{parte.texto}</Fragment>)
          : texto}
      </span>
    );
  }
  const ant = c > primerCap(l) ? { b, c: c - 1 } : b > 0 ? { b: b - 1, c: libros[b - 1].c } : null;
  const sig =
    c < l.c ? { b, c: c + 1 } : b < libros.length - 1 ? { b: b + 1, c: primerCap(libros[b + 1]) } : null;
  const activo = voz.estado !== 'parada';
  const lee = activo ? locucion[voz.bloque]?.id : undefined;
  const hablando = useRef(lee);
  hablando.current = lee;
  const ids = versos.map((v) => v.id),
    desde = ver ? ids.indexOf(ver) : -1,
    fin = hasta ? ids.indexOf(hasta) : desde;
  const valido = desde >= 0 && fin >= desde;
  const recordar =
    continuar && anterior.current && igual(destino, anterior.current) ? anterior.current : null;
  const abrir = (id: string) => {
    if (!id || !textoVisible()) return;
    const anotados = pasajes.filter((p) => !p.fragmento && p.de === id && (p.nota || p.favorito));
    const exacto = anotados.find((p) => p.hasta === id) ?? anotados[0];
    elegir(
      !consulta && valido && id === ver && hasta
        ? { primero: id, ultimo: hasta }
        : { primero: id, ultimo: exacto?.hasta || id },
    );
  };
  function escuchar(id?: string) {
    const i = id ? locucion.findIndex((x) => x.id === id) : 0;
    if (i >= 0)
      motor.empezar(
        locucion.map((x) => x.texto),
        i,
      );
  }
  useEffect(() => {
    if (cap !== null) return;
    let vive = true;
    fallo(false);
    capitulo(b, c)
      .then((x) => {
        if (vive) poner(x);
      })
      .catch(() => {
        if (vive) fallo(true);
      });
    return () => {
      vive = false;
    };
  }, [b, c, intento, cap]);
  useLayoutEffect(() => {
    siguiente.current = () => {
      if (sig && !consulta) {
        seguir.current = link(sig);
        location.hash = seguir.current;
      }
    };
    return () => {
      siguiente.current = () => {};
    };
  }, [b, c, consulta]);
  useLayoutEffect(() => {
    if (!cap || consulta) return;
    const id = valido ? ver : recordar?.v;
    const elemento = id && encontrar(id);
    const arriba = () => document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 12;
    let ultimoScroll = 0,
      temporizador = 0,
      frame = 0;
    let preparado = false;
    const guardarSitio = () => {
      temporizador = 0;
      if (!preparado) return;
      const audio = hablando.current;
      if (audio) {
        pos.current({ b, c, v: audio });
        return;
      }
      const y = arriba() + 22;
      const visibles = Array.from(document.querySelectorAll<HTMLElement>('.texto .v'));
      let ancla = visibles[0];
      for (const n of visibles) {
        if (n.getBoundingClientRect().top > y) break;
        ancla = n;
      }
      const dato: Ultimo = { b, c };
      if (ancla && window.scrollY > 4) {
        dato.v = ancla.id.slice(2);
        dato.y = Math.round(ancla.getBoundingClientRect().top - arriba());
      }
      pos.current(dato);
    };
    function cambio() {
      if (!preparado || Math.abs(window.scrollY - ultimoScroll) < 2) return;
      ultimoScroll = window.scrollY;
      clearTimeout(temporizador);
      temporizador = window.setTimeout(guardarSitio, 120);
    }
    function fin() {
      if (temporizador) {
        clearTimeout(temporizador);
        temporizador = 0;
        guardarSitio();
      }
    }
    let vivo = true;
    const colocar = () => {
      if (!vivo) return;
      if (elemento) {
        const y = recordar?.y;
        if (y != null) window.scrollBy(0, elemento.getBoundingClientRect().top - arriba() - y);
        else {
          const p = elemento.closest('p');
          const h = p?.previousElementSibling;
          if (h?.matches('h2,h3') && p?.querySelector('.v')===elemento)
            window.scrollBy(0, h.getBoundingClientRect().top - arriba() - 15);
          else elemento.scrollIntoView({ block: 'center' });
        }
        foco(true);
        pos.current({ b, c, v: id, y });
      } else {
        window.scrollTo(0, 0);
        pos.current({ b, c });
      }
      ultimoScroll = scrollY;
      preparado = true;
      if (seguir.current === location.hash) {
        seguir.current = '';
        escuchar();
      }
    };
    document.fonts.ready.then(() => {
      if (vivo) frame = requestAnimationFrame(colocar);
    });
    addEventListener('scroll', cambio, { passive: true });
    addEventListener('pagehide', fin);
    document.addEventListener('visibilitychange', fin);
    return () => {
      vivo = false;
      cancelAnimationFrame(frame);
      fin();
      removeEventListener('scroll', cambio);
      removeEventListener('pagehide', fin);
      document.removeEventListener('visibilitychange', fin);
    };
  }, [cap, ver, hasta, continuar, consulta]);
  useEffect(() => {
    if (!enfocado) return;
    const t = setTimeout(() => foco(false), 6000);
    return () => clearTimeout(t);
  }, [enfocado]);
  useLayoutEffect(() => {
    if (!lee) return;
    if (!consulta) pos.current({ b, c, v: lee });
    const n = encontrar(lee);
    if (!n) return;
    const r = n.getBoundingClientRect();
    if (r.top < 105 || r.top > innerHeight - 200)
      n.scrollIntoView({
        block: 'center',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  }, [lee, consulta]);
  const notas = new Set(pasajes.filter((p) => p.nota).map((p) => p.de));
  const favoritos = new Set(pasajes.filter((p) => p.favorito).map((p) => p.de));
  const seleccionado = elegido
    ? ids.slice(ids.indexOf(elegido.primero), ids.indexOf(elegido.ultimo) + 1)
    : [];
  const destacados = valido ? ids.slice(desde, fin + 1) : recordar?.v ? [recordar.v] : [];
  const destinoV = valido ? ver : recordar?.v;
  const seccion = destinoV && !consulta ? partes.findIndex(p=>p.segmentos[0]?.v===destinoV) - 1 : -1;
  const numeroCap = !c ? 'Prólogo' : (l.a === 'Sal' ? 'Salmo ' : 'Capítulo ') + c;
  const paralelo = consulta && !consulta.relato ? comparar(l.a, c, Number(ver)) : undefined;
  return (
    <article className="lector">
      {consulta ? (
        <>
          <div className="ph consulta">
            <div className="kk">{referenciaBreve(consulta.cita)}</div>
            <h1>{consulta.titulo}</h1>
          </div>
          {consulta.relato && (
            <nav className="seg evangelistas" aria-label="Evangelistas">
              {consulta.relato.citas.map(([sigla]) => (
                <a key={sigla} aria-current={sigla === l.a ? 'page' : undefined}
                  href={'#/paralelos/' + consulta.relato!.id + '/' + sigla}>
                  {evangelistas[sigla]}
                </a>
              ))}
            </nav>
          )}
        </>
      ) : <div className="ph">
        <div className="kk">{l.n}</div>
        <h1>{c === 0 ? 'Prólogo' : l.a === 'Sal' ? 'Salmo ' + c : 'Capítulo ' + c}</h1>
      </div>}
      {error && (
        <>
          <p className="intro" role="alert">
            No se pudo abrir el capítulo. Comprueba la conexión.
          </p>
          <button className="alterno" onClick={() => intentar((i) => i + 1)}>
            Reintentar
          </button>
        </>
      )}
      {cap && (
        <>
          <div className="herramientas">
            {!activo && (
              <button className="escuchar" onClick={() => escuchar(destinoV)}>
                <Ico n="play" />
                {consulta ? 'Escuchar el pasaje' : destinoV ? 'Escuchar desde el ' + destinoV : 'Escuchar el capítulo'}
              </button>
            )}
          </div>
          {ver && !valido && (
            <p role="status" className="intro">
              No se encuentra ese versículo en este capítulo.
            </p>
          )}
          <p className="pista">Mantén pulsado el texto y selecciona lo que quieras subrayar.</p>
          <div className="texto" ref={lectura}>
            {partes.map(({ tipo, titulo, segmentos }, i) => {
              if (i===seccion && (tipo==='T'||tipo==='t'))
                return <h3 key={i} className="seccion-elegida"><small>{numeroCap}</small>{titulo}</h3>;
              if (tipo === 'T') return <h2 key={i}>{titulo}</h2>;
              if (tipo === 't') return <h3 key={i}>{titulo}</h3>;
              if (tipo === 's')
                return (
                  <p key={i} className="quien">
                    {titulo}
                  </p>
                );
              return (
                <p key={i} className={tipo === 'p' ? 'pr' : tipo === 'l' ? 'ln' : 'ln sg'}>
                  {segmentos.map(({ v, numero, texto, inicio, separado }, j) => {
                    const nota = notas.has(v), favorito = favoritos.has(v);
                    const primera = numero ? texto.match(/^\s*\S+/)?.[0] ?? '' : '';
                    const sel = seleccionado.includes(v) || (enfocado && destacados.includes(v));
                    return (
                      <span
                        key={j}
                        className={'tramo' + (lee && lee === v ? ' hablando' : sel ? ' destino' : '')}
                        onClick={() => abrir(v)}
                      >
                        {separado && ' '}
                        {numero && (
                          <span className="inicio-versiculo">
                          <sup
                            id={'v-' + v}
                            role="button"
                            className={
                              'v' +
                              (favorito ? ' marcado' : '') +
                              (nota ? ' anotado' : '')
                            }
                            tabIndex={0}
                            aria-label={
                              'Versículo ' +
                              numero +
                              (nota ? ', con nota' : '') +
                              (favorito ? ', guardado' : '')
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                abrir(v);
                              }
                            }}
                          >
                            {numero}
                          </sup>{palabras(v, primera, inicio)}
                          </span>
                        )}
                        {palabras(v, texto.slice(primera.length), inicio + primera.length)}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>
          {!elegido && createPortal(
            <SubrayarSeleccion
              lectura={lectura}
              colorDelTramo={colorDelTramo}
              subrayar={(rango, color) => subrayar(rango, color, color ? 'Subrayado guardado' : 'Subrayado quitado')}
            />,
            document.getElementById('root')!,
          )}
          {/* Fuera de main para que el filtro de fondo no alcance el editor. */}
          {elegido && createPortal(
            <Editor
              punto={{ b, c }}
              enParalelo={!!consulta?.relato}
              versos={consulta && valido
                ? versos.slice(desde, Math.max(fin, ids.indexOf(elegido.ultimo)) + 1)
                : versos}
              inicios={consulta && valido ? fin - desde + 1 : undefined}
              pasajes={pasajes}
              seleccion={elegido}
              cerrar={() => elegir(null)}
              escuchar={escuchar}
              guardar={guardar}
              anadirCuaderno={anadirCuaderno}
              colorDelTramo={colorDelTramo}
              subrayar={subrayar}
            />,
            document.getElementById('root')!,
          )}
        </>
      )}
      {consulta ? (
        <div className="list enlaces-lectura">
          {paralelo && <a className="row" href={'#/paralelos/' + paralelo.id + '/' + l.a}>
            <Ico n="paralelo" /><span className="t">Evangelios en paralelo</span><span className="ch" />
          </a>}
          <a className="row" href={link(destino)}>
            <Ico n="libro" /><span className="t">Leer el capítulo completo</span><span className="ch" />
          </a>
        </div>
      ) : <nav className="pn" aria-label="Capítulos">
        {ant ? (
          <a href={link(ant)}>
            <Ico n="izq" />
            <span>{nombreCap(libros[ant.b], ant.c)}</span>
          </a>
        ) : (
          <span />
        )}
        {sig ? (
          <a href={link(sig)} className="sig">
            <span>{nombreCap(libros[sig.b], sig.c)}</span>
            <Ico n="der" />
          </a>
        ) : (
          <span />
        )}
      </nav>}
      <Creditos />
      {/* El filtro de main no debe cambiar la referencia del botón fijo. */}
      {pantalla && createPortal(
        <button className="salir-lectura circulo" onClick={ampliar} aria-label="Salir de pantalla completa">
          <Ico n="reducir" />
        </button>,
        document.getElementById('root')!,
      )}
    </article>
  );
}
