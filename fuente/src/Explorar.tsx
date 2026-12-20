import { useState } from 'react';
import { Ico } from './comun';
import { plano } from './datos';
import { evangelistas, referenciaBreve, temas, relatos, type Tema } from './itinerarios';
import { celebraciones, type Portada } from './escenas';

export function Accesos() {
  return (
    <div className="accesos">
      <a href="#/jesus"><Ico n="corazon" /><span>Jesús <br />me habla</span></a>
      <a href="#/paralelos"><Ico n="paralelo" /><span>Evangelios <br />en paralelo</span></a>
    </div>
  );
}

export function JesusMeHabla({ tema }: { tema?: Tema }) {
  if (tema) return (
    <section>
      <h1 className="lh">{tema.titulo}</h1>
      <div className="list">
        {tema.pasajes.map(([titulo, cita], i) => (
          <a className="row" key={titulo} href={'#/jesus/' + tema.id + '/' + (i + 1)}>
            <span className="n">{cita[0]}</span>
            <span className="t">{titulo}<small>{referenciaBreve(cita)}</small></span>
            <span className="ch" />
          </a>
        ))}
      </div>
    </section>
  );
  return (
    <section>
      <h1 className="lh">¿Qué llevas hoy en el corazón?</h1>
      <div className="list temas">
        {temas.map(({ id, titulo, icono }) => (
          <a className="row" href={'#/jesus/' + id} key={id}>
            <span className="n"><Ico n={icono} /></span>
            <span className="t">{titulo}</span>
            <span className="ch" />
          </a>
        ))}
      </div>
    </section>
  );
}

export function Paralelos() {
  const [buscar, texto] = useState('');
  const consulta = plano(buscar).trim().split(/\s+/);
  const coincidencias = relatos.filter((r) => {
    const claves = plano([r.titulo, ...r.citas.map((c) => evangelistas[c[0]] + ' ' + referenciaBreve(c))].join(' '));
    return consulta.every((q) => claves.includes(q));
  });
  return (
    <section>
      <h1 className="lh">Evangelios en paralelo</h1>
      <label className="buscar-relato"><Ico n="buscar" />
        <input type="search" aria-label="Buscar relato o evangelista" placeholder="Relato o evangelista" value={buscar}
          onChange={(e) => texto(e.target.value)} />
      </label>
      {coincidencias.length === 0 && <p className="intro" role="status">No hay relatos que coincidan.</p>}
      <div className="list">
        {coincidencias.map(({ id, titulo, citas }) => (
          <a className="row" key={id} href={'#/paralelos/' + id + '/' + citas[0][0]}>
            <span className="t">{titulo}<small>{citas.map(([a]) => evangelistas[a]).join(' · ')}</small></span>
            <span className="ch" />
          </a>
        ))}
      </div>
    </section>
  );
}

export function AjustesPortada({
  opciones, cambiar,
}: { opciones: Portada; cambiar: (v: Portada) => void }) {
  const { porHora, especiales, ocultas } = opciones;
  return (
    <section className="preferencias">
      <h1 className="lh">Portada</h1>
      <div className="list">
        <label className="row">
          <span className="t">Según la hora del día<small>Al desactivarlo, la escena habitual será la llamada de Simón y Andrés.</small></span>
          <input type="checkbox" role="switch" aria-label="Según la hora del día" checked={porHora}
            onChange={() => cambiar({ ...opciones, porHora: !porHora })} />
        </label>
        <label className="row">
          <span className="t">Ilustraciones especiales<small>En las fechas elegidas sustituyen a la escena habitual.</small></span>
          <input type="checkbox" role="switch" aria-label="Ilustraciones especiales" checked={especiales}
            onChange={() => cambiar({ ...opciones, especiales: !especiales })} />
        </label>
      </div>
      {especiales && <>
        <h2 className="lh">Tiempos y solemnidades</h2>
        <div className="list fiestas">
          {celebraciones.map(([id, titulo]) => {
            const activa = !ocultas.includes(id);
            return (
              <label className="row" key={id}>
                <span className="t">{titulo}</span>
                <input type="checkbox" checked={activa} onChange={() => cambiar({
                  ...opciones, ocultas: activa ? [...ocultas, id] : ocultas.filter((x) => x !== id),
                })} />
              </label>
            );
          })}
        </div>
        <p className="pie-ajustes">Calendario de España. Puedes tocar cualquier ilustración de la portada para leer su pasaje.</p>
      </>}
    </section>
  );
}
