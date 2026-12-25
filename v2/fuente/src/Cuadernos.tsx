import { lazy, Suspense, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Ico, Ventana } from './comun';
import {
  guardar, maxNota, maxTituloCuaderno, quitarBorradorCuaderno, tomar,
  type CitaCuaderno, type Cuaderno, type EntradaCuaderno,
} from './archivo';
import { listaLibros } from './datos';
import { link, referencia, rutaCuaderno, rutaCuadernos, type RutaCuadernos } from './rutas';

const ExportarPdf = lazy(() => import('./CuadernoPdf'));

type Actualizar = (cambio: (actuales: Cuaderno[]) => Cuaderno[]) => boolean;
type Acciones = { actualizar: Actualizar; avisar: (mensaje: string) => void };
type Props = Acciones & { cuadernos: Cuaderno[] };

const cantidad = (n: number, singular: string, plural: string) => n + ' ' + (n === 1 ? singular : plural);
const mismoTitulo = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'accent' }) === 0;
const mismaCita = (a: CitaCuaderno, b: CitaCuaderno) =>
  a.b === b.b && a.c === b.c && a.de === b.de && a.hasta === b.hasta;
const citar = (c: CitaCuaderno) => referencia(listaLibros()[c.b], c.c, c.de, c.hasta);
const errorGuardado = 'No se pudo guardar en el dispositivo. Comprueba el espacio disponible.';

function useBorrador(id: string, inicial: string) {
  const clave = `borradorCuaderno:${id}` as const;
  const [texto, escribir] = useState(() => tomar(clave, inicial));
  function cambiar(valor: string) {
    escribir(valor);
    guardar(clave, valor);
  }
  return [texto, cambiar] as const;
}

function FilaCuaderno({ titulo, detalle, destino }: { titulo: string; detalle: string; destino: string }) {
  return (
    <a className="row" href={destino}>
      <span className="n"><Ico n="tomo" /></span>
      <span className="t">{titulo}<small>{detalle}</small></span>
      <span className="ch" />
    </a>
  );
}

export function AccesoCuadernos({ total }: { total: number }) {
  return (
    <div className="list entrada-cuadernos">
      <FilaCuaderno titulo="Cuadernos" detalle={cantidad(total, 'cuaderno', 'cuadernos')} destino={rutaCuadernos} />
    </div>
  );
}

function NombreCuaderno({ titulo, escribir, error }: {
  titulo: string; escribir: (s: string) => void; error: boolean;
}) {
  return (
    <label className="campo-cuaderno">
      Nombre del cuaderno
      <input value={titulo} maxLength={maxTituloCuaderno} required
        autoComplete="off" enterKeyHint="done" aria-invalid={error || undefined}
        onChange={(e) => escribir(e.target.value)} />
    </label>
  );
}

export function ElegirCuaderno({ cuadernos, actualizar, cita, cerrar, avisar }: Props & {
  cita: CitaCuaderno;
  cerrar: () => void;
}) {
  const [elegido, elegir] = useState(cuadernos[0]?.id ?? '');
  const [titulo, titular] = useBorrador('nuevo', '');
  const [mensaje, informar] = useState('');
  const nuevo = !elegido;
  function agregar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nombre = titulo.trim();
    if (nuevo && !nombre) return;
    let problema = '';
    let repetida = '';
    const guardado = actualizar((actuales) => {
      const destino = nuevo
        ? actuales.find((c) => mismoTitulo(c.titulo, nombre))
        : actuales.find((c) => c.id === elegido);
      if (nuevo && destino) {
        problema = 'Ya tienes un cuaderno con ese nombre. Puedes seleccionarlo.';
        return actuales;
      }
      if (!nuevo && !destino) {
        problema = 'Ese cuaderno ya no está disponible. Abre de nuevo esta ventana.';
        return actuales;
      }
      if (destino?.entradas.some((p) => mismaCita(p, cita))) {
        repetida = 'El pasaje ya está en «' + destino.titulo + '».';
        return actuales;
      }
      const entrada = { ...cita, id: crypto.randomUUID() };
      if (destino) {
        return actuales.map((c) => c === destino ? { ...c, entradas: [...c.entradas, entrada] } : c);
      }
      return [...actuales, { id: crypto.randomUUID(), titulo: nombre, entradas: [entrada] }];
    });
    if (guardado || repetida) {
      if (guardado && nuevo) quitarBorradorCuaderno('nuevo');
      cerrar();
      avisar(repetida || 'Pasaje añadido al cuaderno.');
    } else informar(problema || errorGuardado);
  }
  return (
    <Ventana titulo="Añadir al cuaderno" cerrar={cerrar} tipo="cuaderno">
      <form className="formulario-cuaderno" data-edicion-cuaderno onSubmit={agregar}>
        <p className="cita-cuaderno">{citar(cita)}</p>
        {!!cuadernos.length && (
          <label className="campo-cuaderno">
            Cuaderno
            <select value={elegido} onChange={(e) => { elegir(e.target.value); informar(''); }}>
              {cuadernos.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}
              <option value="">Crear un cuaderno</option>
            </select>
          </label>
        )}
        {nuevo && <NombreCuaderno titulo={titulo} error={!!mensaje} escribir={(s) => { titular(s); informar(''); }} />}
        <button className="principal" disabled={nuevo && !titulo.trim()}>
          {nuevo ? 'Crear y añadir pasaje' : 'Añadir pasaje'}
        </button>
        {mensaje && <p role="status" className="estado-cuaderno">{mensaje}</p>}
      </form>
    </Ventana>
  );
}

export function Cuadernos({ ruta, cuadernos, actualizar, avisar }: Props & { ruta: RutaCuadernos }) {
  const cuaderno = cuadernos.find((c) => c.id === ruta.id);
  if (ruta.modo === 'nuevo' || (ruta.modo === 'editar' && cuaderno))
    return <FormularioCuaderno cuaderno={cuaderno} actualizar={actualizar} />;
  if (cuaderno) return <Detalle cuaderno={cuaderno} actualizar={actualizar} avisar={avisar} />;
  return (
    <section className="cuadernos" aria-label="Cuadernos bíblicos">
      <a className="principal" href={rutaCuadernos + '/nuevo'}>Nuevo cuaderno</a>
      {ruta.id && <p>Este cuaderno no está en este dispositivo.</p>}
      {cuadernos.length ? (
        <div className="list">
          {cuadernos.map((c) => <FilaCuaderno key={c.id} titulo={c.titulo}
            detalle={cantidad(c.entradas.length, 'pasaje', 'pasajes')} destino={rutaCuaderno(c.id)} />)}
        </div>
      ) : <p className="cuaderno-vacio">Crea un cuaderno para reunir pasajes y notas.</p>}
    </section>
  );
}

function FormularioCuaderno({ cuaderno, actualizar }: { cuaderno?: Cuaderno; actualizar: Actualizar }) {
  const clave = cuaderno ? cuaderno.id + '/nombre' : 'nuevo';
  const [titulo, titular] = useBorrador(clave, cuaderno?.titulo ?? '');
  const [mensaje, informar] = useState('');
  const [confirmar, preguntar] = useState(false);
  const nombre = titulo.trim();
  const destino = cuaderno ? rutaCuaderno(cuaderno.id) : rutaCuadernos;

  function guardarNombre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nombre || nombre === cuaderno?.titulo) return;
    const id = cuaderno?.id ?? crypto.randomUUID();
    let problema = '';
    const guardado = actualizar((actuales) => {
      if (actuales.some((otro) => otro.id !== id && mismoTitulo(otro.titulo, nombre))) {
        problema = 'Ya tienes un cuaderno con ese nombre.';
        return actuales;
      }
      if (!cuaderno) return [...actuales, { id, titulo: nombre, entradas: [] }];
      if (!actuales.some((c) => c.id === id)) {
        problema = 'Este cuaderno ya no está en el dispositivo.';
        return actuales;
      }
      return actuales.map((c) => c.id === id ? { ...c, titulo: nombre } : c);
    });
    if (!guardado) {
      informar(problema || errorGuardado);
      return;
    }
    quitarBorradorCuaderno(clave);
    location.replace(rutaCuaderno(id));
  }

  function eliminar() {
    if (!cuaderno) return;
    if (!actualizar((actuales) => actuales.some((c) => c.id === cuaderno.id)
      ? actuales.filter((c) => c.id !== cuaderno.id) : actuales)) {
      informar('No se pudo eliminar el cuaderno. Comprueba el almacenamiento.');
      return;
    }
    quitarBorradorCuaderno(cuaderno.id);
    location.replace(rutaCuadernos);
  }

  return (
    <section className="cuadernos">
      <form className="formulario-cuaderno" data-edicion-cuaderno onSubmit={guardarNombre}>
        <NombreCuaderno titulo={titulo} error={!!mensaje && !confirmar}
          escribir={(s) => { titular(s); informar(''); }} />
        <div className="acciones-cuaderno">
          <button className="principal" disabled={!nombre || nombre === cuaderno?.titulo}>
            {cuaderno ? 'Guardar cambios' : 'Crear cuaderno'}
          </button>
          <a className="alterno" href={destino} onClick={() => quitarBorradorCuaderno(clave)}>Cancelar</a>
        </div>
        {mensaje && !confirmar && <p role="status" className="estado-cuaderno">{mensaje}</p>}
      </form>
      {cuaderno && (
        <div className="list">
          <button type="button" className="row accion-destructiva" onClick={() => { informar(''); preguntar(true); }}>
            <span className="n"><Ico n="papelera" /></span>
            <span className="t">Eliminar cuaderno</span>
            <span className="ch" />
          </button>
        </div>
      )}
      {confirmar && cuaderno && createPortal(
        <Ventana titulo="¿Eliminar cuaderno?" tipo="cuaderno" cerrar={() => preguntar(false)}>
          <div className="formulario-cuaderno">
            <p className="estado-cuaderno">Se borrará «{cuaderno.titulo}» con todos sus pasajes y notas.</p>
            <div className="acciones-cuaderno">
              <button type="button" className="alterno" onClick={() => preguntar(false)}>Cancelar</button>
              <button type="button" className="principal" onClick={eliminar}>Eliminar</button>
            </div>
            {mensaje && <p className="estado-cuaderno" role="status">{mensaje}</p>}
          </div>
        </Ventana>, document.getElementById('root')!,
      )}
    </section>
  );
}

function Detalle({ cuaderno, actualizar, avisar }: Acciones & { cuaderno: Cuaderno }) {
  const [nota, editarNota] = useState<EntradaCuaderno | null>(null);
  const [quitar, confirmar] = useState('');
  const entradas = cuaderno.entradas;
  function editarEntradas(cambio: (entradas: EntradaCuaderno[]) => EntradaCuaderno[]) {
    return actualizar((actuales) => {
      const actual = actuales.find((c) => c.id === cuaderno.id);
      if (!actual) return actuales;
      const nuevas = cambio(actual.entradas);
      return nuevas === actual.entradas ? actuales : actuales.map((c) => c === actual ? { ...c, entradas: nuevas } : c);
    });
  }
  function mover(id: string, paso: number) {
    editarEntradas((actuales) => {
      const anterior = actuales.findIndex((e) => e.id === id);
      const siguiente = anterior + paso;
      if (anterior < 0 || siguiente < 0 || siguiente >= actuales.length) return actuales;
      const ordenadas = [...actuales];
      [ordenadas[anterior], ordenadas[siguiente]] = [ordenadas[siguiente], ordenadas[anterior]];
      return ordenadas;
    });
  }
  return (
    <section className="cuadernos">
      <div className="ph"><h1>{cuaderno.titulo}</h1></div>
      <div className="acciones-cuaderno">
        {!!entradas.length && (
          <Suspense fallback={<button type="button" className="principal" disabled>Preparando PDF…</button>}>
            <ExportarPdf cuaderno={cuaderno} avisar={avisar} />
          </Suspense>
        )}
        <a className="alterno" href={rutaCuaderno(cuaderno.id) + '/editar'}><Ico n="nota" />Editar cuaderno</a>
      </div>
      {!entradas.length ? (
        <p className="cuaderno-vacio">Abre un versículo en el lector y elige «Añadir al cuaderno».</p>
      ) : (
        <ol className="pasajes-cuaderno">
          {entradas.map((p, i) => (
            <li key={p.id} className="pasaje-cuaderno">
              <h2><a href={link({ b: p.b, c: p.c, ver: p.de, hasta: p.hasta })}>{citar(p)}<Ico n="der" /></a></h2>
              <blockquote>{p.texto}</blockquote>
              {p.nota && <div className="nota-cuaderno"><strong>Mi nota</strong><p>{p.nota}</p></div>}
              {quitar === p.id ? (
                <div className="acciones-cuaderno">
                  <button className="alterno" onClick={() => confirmar('')}>Cancelar</button>
                  <button className="alterno" onClick={() => {
                    if (editarEntradas((actuales) => actuales.filter((e) => e.id !== p.id))) {
                      quitarBorradorCuaderno(cuaderno.id + '/' + p.id);
                      confirmar('');
                      avisar('Pasaje quitado del cuaderno.');
                    }
                  }}>Quitar pasaje</button>
                </div>
              ) : (
                <div className="acciones-cuaderno">
                  <button className="alterno" onClick={() => editarNota(p)}>{p.nota ? 'Editar nota' : 'Añadir nota'}</button>
                  <button className="alterno" aria-label={'Quitar ' + citar(p)} onClick={() => confirmar(p.id)}>Quitar</button>
                  {entradas.length > 1 && <>
                    <button className="alterno" aria-label={'Subir ' + citar(p)} disabled={i === 0} onClick={() => mover(p.id, -1)}>Subir</button>
                    <button className="alterno" aria-label={'Bajar ' + citar(p)} disabled={i === entradas.length - 1} onClick={() => mover(p.id, 1)}>Bajar</button>
                  </>}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {nota && createPortal(<EditarNota entrada={nota} clave={cuaderno.id + '/' + nota.id}
        cerrar={() => editarNota(null)} guardar={(texto) => {
          const guardada = editarEntradas((actuales) => {
            if (!actuales.some((p) => p.id === nota.id)) return actuales;
            return actuales.map((p) => p.id === nota.id ? { ...p, nota: texto } : p);
          });
          if (guardada) {
            editarNota(null);
            avisar('Nota guardada.');
          }
          return guardada;
        }} />, document.getElementById('root')!)}
    </section>
  );
}

function EditarNota({ entrada, clave, cerrar, guardar: guardarNota }: {
  entrada: EntradaCuaderno;
  clave: string;
  cerrar: () => void;
  guardar: (s: string) => boolean;
}) {
  const [nota, escribir] = useBorrador(clave, entrada.nota);
  const [confirmar, preguntar] = useState(false);
  const [error, mostrarError] = useState(false);
  const cambiada = nota !== entrada.nota;
  function aplicar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cambiada) return;
    if (guardarNota(nota)) quitarBorradorCuaderno(clave);
    else mostrarError(true);
  }
  return (
    <Ventana titulo={citar(entrada)} tipo="cuaderno" cerrar={() => cambiada ? preguntar(true) : cerrar()}>
      <form className="formulario-cuaderno" data-edicion-cuaderno onSubmit={aplicar}>
        <label className="campo-cuaderno">
          Mi nota
          <textarea maxLength={maxNota} value={nota} onChange={(e) => { escribir(e.target.value); mostrarError(false); }} />
        </label>
        <button className="principal" disabled={!cambiada}>Guardar nota</button>
        {error && <p role="status" className="estado-cuaderno">{errorGuardado}</p>}
        {confirmar && <>
          <p role="status" className="estado-cuaderno">La nota tiene cambios pendientes.</p>
          <div className="acciones-cuaderno">
            <button className="alterno" type="button" onClick={() => preguntar(false)}>Seguir editando</button>
            <button className="alterno" type="button" onClick={() => {
              quitarBorradorCuaderno(clave);
              cerrar();
            }}>Descartar cambios</button>
          </div>
        </>}
      </form>
    </Ventana>
  );
}
