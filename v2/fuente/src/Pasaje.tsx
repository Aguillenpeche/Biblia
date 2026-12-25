import { useState, useRef } from 'react';
import { Ventana, Ico } from './comun';
import { type CitaCuaderno, type Pasaje, type Punto, type Rango } from './archivo';
import { referencia, link } from './rutas';
import { comparar } from './itinerarios';
import { listaLibros } from './datos';
import { PaletaSubrayado } from './PaletaSubrayado';

export type Verso = { id: string; texto: string; etiqueta: string };
export type Edicion = { primero: string; ultimo: string };
type Props = {
  punto: Punto;
  enParalelo: boolean;
  versos: Verso[];
  inicios?: number;
  seleccion: Edicion;
  pasajes: Pasaje[];
  cerrar: () => void;
  escuchar: (id: string) => void;
  guardar: (p: Pasaje) => boolean;
  anadirCuaderno: (cita: CitaCuaderno) => void;
  colorDelTramo: (rango: Rango) => string;
  subrayar: (rango: Rango, color: string) => boolean;
};
export function Editor({
  punto, enParalelo, versos, inicios, seleccion, pasajes, cerrar, escuchar, guardar, anadirCuaderno, colorDelTramo, subrayar,
}: Props) {
  const { b, c } = punto;
  const [de, desde] = useState(seleccion.primero),
    [hasta, final] = useState(seleccion.ultimo);
  const [texto, copiar] = useState(''),
    [msg, informar] = useState(''),
    [aviso, avisar] = useState(false);
  const actual = (de: string, hasta: string): Pasaje =>
    pasajes.find((p) => !p.fragmento && p.de === de && p.hasta === hasta) ?? {
      b,
      c,
      de,
      hasta,
      t: 0,
      nota: '',
      color: '',
      favorito: false,
    };
  const [nota, anotar] = useState(actual(de, hasta).nota);
  const a = versos.findIndex((v) => v.id === de),
    z = versos.findIndex((v) => v.id === hasta);
  const cita = versos.slice(a, z + 1).map((v) => v.texto).join(' ');
  const [verNota, abrir] = useState(!!nota);
  const ref = referencia(listaLibros()[b], c, de, hasta);
  const p = actual(de, hasta);
  const sigla = listaLibros()[b].a;
  const paralelo = !enParalelo && comparar(sigla, c, Number(de));
  const editada = nota !== p.nota;
  const [compartiendo, esperar] = useState(false);
  const notaRef = useRef<HTMLTextAreaElement>(null);
  function salir() {
    if (aviso) avisar(false);
    else if (editada) avisar(true);
    else cerrar();
  }
  function cambiar(inicio: string, fin: string) {
    const s = actual(inicio, fin);
    desde(inicio);
    final(fin);
    anotar(s.nota);
    abrir(!!s.nota);
    informar('');
    copiar('');
  }
  function aplicar(datos: Partial<Pasaje>, estado: string) {
    const bien = guardar({ ...p, ...datos, t: Date.now() });
    informar(bien ? estado : 'Sin espacio para guardar. Descarga una copia.');
    return bien;
  }
  async function compartir() {
    const url = new URL(link({ b, c, ver: de, hasta }), location.href);
    url.search = '';
    const mensaje =
      cita +
      '\n\n' +
      ref +
      ' · Sagrada Biblia, Universidad de Navarra (EUNSA)';
    esperar(true);
    try {
      if (navigator.share) {
        await navigator.share({ title: ref, text: mensaje, url: url.href });
        return;
      }
      await navigator.clipboard.writeText(mensaje + '\n' + url.href);
      informar('Cita y enlace copiados.');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') copiar(mensaje + '\n' + url.href);
    } finally {
      esperar(false);
    }
  }
  return (
    <Ventana tipo="pasaje" titulo={ref} cerrar={salir} bloqueada={false}>
      {aviso ? (
        <div className="acciones-nota">
          <strong>Queda una nota sin guardar</strong>
          <button
            className="principal"
            onClick={() => {
              if (aplicar({ nota }, 'Nota guardada')) cerrar();
            }}
          >
            Guardar y cerrar
          </button>
          <button className="alterno" onClick={() => avisar(false)}>
            Seguir editando
          </button>
          <button className="alterno" onClick={cerrar}>
            Descartar cambios
          </button>
        </div>
      ) : (
        <>
          <div className="rango">
            <label>
              Desde
              <select
                value={de}
                disabled={editada}
                onChange={(e) => {
                  const x = e.target.value;
                  cambiar(x, versos.findIndex((v) => v.id === x) > z ? x : hasta);
                }}
              >
                {versos.slice(0, inicios).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hasta
              <select value={hasta} disabled={editada} onChange={(e) => cambiar(de, e.target.value)}>
                {versos.slice(a).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.etiqueta}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <blockquote>{cita}</blockquote>
          <PaletaSubrayado
            tono={colorDelTramo({ de, hasta })}
            aplicar={(color) => {
              const bien = subrayar({ de, hasta }, color);
              informar(bien ? (color ? 'Subrayado en ' + color.toLowerCase() : 'Subrayado quitado')
                : 'No se pudo guardar el subrayado.');
            }}
          />
          <button
            className="principal"
            onClick={() => {
              if (editada && !aplicar({ nota }, '')) return;
              escuchar(de);
              cerrar();
            }}
          >
            <Ico n="play" />
            Escuchar desde aquí
          </button>
          <div className="pareja">
            <button
              aria-pressed={p.favorito}
              onClick={() =>
                aplicar(
                  { favorito: !p.favorito },
                  p.favorito ? 'Marcador quitado' : 'Guardado en la Biblia',
                )
              }
            >
              <Ico n="marca" lleno={p.favorito} />
              {p.favorito ? 'Guardado' : 'Guardar'}
            </button>
            <button disabled={compartiendo} onClick={compartir}>
              <Ico n="compartir" />
              Compartir
            </button>
          </div>
          <button
            className="alterno"
            onClick={() => {
              if (editada && !aplicar({ nota }, '')) return;
              anadirCuaderno({ b, c, de, hasta, texto: cita, nota });
              cerrar();
            }}
          >
            <Ico n="tomo" />
            Añadir al cuaderno
          </button>
          {paralelo && !editada && (
            <a className="indice-link ver-paralelos" href={'#/paralelos/' + paralelo.id + '/' + sigla}>
              <Ico n="paralelo" />Evangelios en paralelo<Ico n="der" />
            </a>
          )}
          {texto && (
            <textarea
              readOnly
              aria-label="Copiar cita y enlace"
              value={texto}
              onFocus={(e) => e.target.select()}
            />
          )}
          {verNota ? (
            <div className="mi-nota">
              <label>
                Mi nota
                <textarea
                  ref={notaRef}
                  maxLength={12000}
                  placeholder="Escribe aquí tu nota"
                  value={nota}
                  onChange={(e) => {
                    anotar(e.target.value);
                    informar('');
                  }}
                />
              </label>
              <button
                className="alterno"
                disabled={!editada}
                onClick={() => aplicar({ nota }, nota ? 'Nota guardada' : 'Nota eliminada')}
              >
                {!nota && p.nota ? 'Eliminar nota' : 'Guardar nota'}
              </button>
            </div>
          ) : (
            <button
              className="alterno"
              onClick={() => {
                abrir(true);
                requestAnimationFrame(() => notaRef.current?.focus());
              }}
            >
              <Ico n="nota" />
              Añadir nota
            </button>
          )}
          <p role="status" className="mensaje">
            {msg}
          </p>
        </>
      )}
    </Ventana>
  );
}
