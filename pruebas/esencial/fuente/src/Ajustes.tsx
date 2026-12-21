import { useEffect, useState } from 'react';
import { Fila, Ico, Ventana } from './comun';
import { escala, type Ajustes } from './archivo';
import { hayVoz, idVoz, vocesEs } from './voz';
type Props = { aj: Ajustes; cambiar: (p: Partial<Ajustes>) => void };
export function PanelAa({ aj, cambiar, mas, cerrar }:
  {mas:()=>void; cerrar:()=>void} & Props) {
  const [n,tamano]=useState(Math.round(escala(aj)*20))
  const [fondo,elegir]=useState(aj.fondo)
  const [justificado,alinear]=useState(aj.justificado)
  function aplicar() { cambiar({escala:n/20,fondo,justificado}) }
  return <Ventana titulo="Opciones de lectura" cerrar={cerrar} tipo="lectura">
    <div className="medida"><label htmlFor="tamano">Tamaño de letra</label><output htmlFor="tamano">{n}</output></div>
    <div className="muestra-letra">
      <button onClick={()=>tamano(Math.max(n-1,18))} aria-label="Reducir letra">A</button>
      <input id="tamano" type="range" style={{backgroundSize:((n-18)/13*100)+'% 4px,100% 4px'}} min="18" max="31" step="1" value={n} onChange={e=>tamano(+e.target.value)}/>
      <button onClick={()=>tamano(Math.min(n+1,31))} aria-label="Aumentar letra">A</button>
    </div>
    <h3>Fondo</h3>
    <div className="muestras" role="group" aria-label="Fondo">
      {(['auto','blanco','claro','noche'] as const).map(f=>
        <button key={f} onClick={()=>elegir(f)} aria-pressed={fondo===f}>
          <span aria-hidden="true" data-muestra={f}>{fondo===f ? <Ico n="visto"/> : 'Aa'}</span>{f[0].toUpperCase()+f.slice(1)}
        </button>)}
    </div>
    <Fila grupo="Alineación" valor={justificado} opciones={[[false,'Izquierda'],[true,'Justificado']]} elegir={alinear}/>
    <button className="indice-link" onClick={()=>{aplicar();mas()}}>Interlineado y voz<Ico n="der"/></button>
    <button className="principal" onClick={()=>{aplicar();cerrar()}}>Aplicar</button>
  </Ventana>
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
