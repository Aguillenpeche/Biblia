import { useEffect, useState } from 'react';
import { Fila, Ico, Ventana } from './comun';
import { escala, type Ajustes } from './archivo';
import { hayVoz, idVoz, vocesEs } from './voz';
import { version } from './version';
type Props = { aj: Ajustes; cambiar: (p: Partial<Ajustes>) => void };
export function PanelAa({
  aj,
  cambiar,
  mas,
  actualizar,
}: { mas: () => void; actualizar: () => void } & Props) {
  const n = escala(aj);
  return (
    <div id="ajustes" className="panel" role="group" aria-label="Ajustes de lectura">
      <p>Tamaño de letra</p>
      <Fila
        grupo="Tamaño de letra"
        valor={Math.sign(n - 1)}
        opciones={[-1, 0, 1].map((x, i) => [
          x,
          <span style={{ fontSize: 18 + 4 * x }}>A</span>,
          ['Letra más pequeña', 'Tamaño normal', 'Letra más grande'][i],
        ])}
        elegir={(x) =>
          cambiar({ escala: x ? Math.min(1.56, Math.max(0.88, Math.round(n * 100 + x * 8) / 100)) : 1 })
        }
      />
      <p>Fondo</p>
      <Fila
        grupo="Fondo"
        valor={aj.fondo}
        opciones={[
          ['auto', 'Auto'],
          ['blanco', 'Blanco'],
          ['claro', 'Claro'],
          ['noche', 'Noche'],
        ]}
        elegir={(fondo) => cambiar({ fondo })}
      />
      <p>Texto</p>
      <Fila
        grupo="Texto"
        opciones={[
          [true, 'Justificado'],
          [false, 'A la izquierda'],
        ]}
        valor={aj.justificado}
        elegir={(justificado) => cambiar({ justificado })}
      />
      <button className="indice-link" onClick={mas}>
        Interlineado y voz
        <Ico n="der" />
      </button>
      <button className="indice-link" onClick={actualizar}>
        Buscar actualizaciones
        <Ico n="der" />
      </button>
      <div className="numero">Versión {version}</div>
    </div>
  );
}
export function OpcionesVoz({
  aj,
  cambiar,
  cerrar,
  probar,
}: { cerrar: () => void; probar: () => void } & Props) {
  const [voces, poner] = useState(vocesEs);
  useEffect(() => {
    const leer = () => poner(vocesEs());
    window.speechSynthesis?.addEventListener?.('voiceschanged', leer);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', leer);
  }, []);
  return (
    <Ventana titulo="Interlineado y voz" cerrar={cerrar} tipo="voz">
      <h3>Interlineado</h3>
      <Fila
        grupo="Interlineado"
        valor={aj.linea ?? (aj.amplio ? 1.85 : 1.62)}
        opciones={[
          [1.45, 'Compacto'],
          [1.62, 'Normal'],
          [1.85, 'Amplio'],
        ]}
        elegir={(linea) => cambiar({ linea, amplio: linea > 1.62 })}
      />
      {hayVoz() ? (
        <>
          <h3>Voz en español</h3>
          <select value={aj.voz} onChange={(e) => cambiar({ voz: e.target.value })} aria-label="Voz">
            <option value="">Voz del teléfono</option>
            {voces.map((v, i) => (
              <option key={i} value={idVoz(v)}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
          <h3>Velocidad</h3>
          <Fila
            grupo="Velocidad"
            opciones={[
              [0.85, 'Lenta'],
              [1, 'Normal'],
              [1.15, 'Rápida'],
            ]}
            valor={aj.velocidad}
            elegir={(velocidad) => cambiar({ velocidad })}
          />
          <button className="principal" onClick={probar}>
            <Ico n="sonido" />
            Probar la voz
          </button>
        </>
      ) : (
        <p>Tu navegador no dispone de lectura en voz alta.</p>
      )}
    </Ventana>
  );
}
