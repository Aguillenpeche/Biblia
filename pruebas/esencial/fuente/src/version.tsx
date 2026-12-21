import { useEffect, useRef, useState } from 'react';
import { version } from '../package.json';
import { Ventana, Ico } from './comun';
export { version };
type Estado = 'buscando' | 'lista' | 'nueva' | 'fallo' | 'aplicando';
export function useVersion() {
  const [estado, cambiar] = useState<Estado>('buscando'),
    [visible, mostrar] = useState(false),
    [pendiente, ofrecer] = useState(false);
  const reg = useRef<ServiceWorkerRegistration | null>(null),
    aplicando = useRef(false),
    vista = useRef<ServiceWorker | null>(null);
  function lista(r: ServiceWorkerRegistration) {
    if (r.waiting && r.active) {
      cambiar('nueva');
      if (vista.current !== r.waiting) {
        vista.current = r.waiting;
        ofrecer(true);
      }
      return true;
    }
    return false;
  }
  async function buscar(manual = false) {
    if (manual) mostrar(true);
    const r = reg.current;
    if (!r) {
      if (manual) cambiar('fallo');
      return;
    }
    if (lista(r)) return;
    if (manual) cambiar('buscando');
    try {
      await r.update();
      if (lista(r)) return;
      if (!r.installing) cambiar('lista');
    } catch {
      if (!lista(r)) cambiar('fallo');
    }
  }
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
    let activo = true;
    const ctl = () => {
      if (aplicando.current) location.reload();
    };
    const volver = () => {
      if (!document.hidden) void buscar();
    };
    function instalar() {
      const r = reg.current!,
        sw = r.installing;
      if (!sw) return;
      const fin = () => {
        if (!activo) return;
        if (sw.state === 'installed')
          setTimeout(() => {
            if (!lista(r)) cambiar('lista');
          }, 60);
        if (sw.state === 'redundant' && !lista(r)) cambiar('fallo');
      };
      sw.addEventListener('statechange', fin);
      fin();
    }
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((r) => {
        if (!activo) return;
        reg.current = r;
        r.addEventListener('updatefound', instalar);
        instalar();
        if (!lista(r) && !r.installing) void buscar();
        document.addEventListener('visibilitychange', volver);
        navigator.serviceWorker.addEventListener('controllerchange', ctl);
      })
      .catch(() => cambiar('fallo'));
    return () => {
      activo = false;
      reg.current?.removeEventListener('updatefound', instalar);
      document.removeEventListener('visibilitychange', volver);
      navigator.serviceWorker.removeEventListener('controllerchange', ctl);
    };
  }, []);
  const aplicar = () => {
    const sw = reg.current?.waiting;
    if (!sw) {
      void buscar(true);
      return;
    }
    aplicando.current = true;
    cambiar('aplicando');
    sw.postMessage({ type: 'INSTALAR_ESENCIAL_BIBLIA' });
    setTimeout(() => {
      if (aplicando.current) {
        aplicando.current = false;
        cambiar('fallo');
      }
    }, 10000);
  };
  function cerrar() {
    if (!aplicando.current) {
      mostrar(false);
      ofrecer(false);
    }
  }
  const ventana = (
    <Ventana titulo="Actualizar la Biblia" cerrar={cerrar} tipo="version">
      <div className="version">
        <Ico n={estado === 'lista' ? 'visto' : 'refresh-cw'} />
        <strong>
          {
            {
              lista: 'Tienes la última versión',
              buscando: 'Buscando actualizaciones…',
              nueva: 'Actualización disponible',
              fallo: 'No se pudo comprobar',
              aplicando: 'Actualizando…',
            }[estado]
          }
        </strong>
        <p>Sagrada Biblia · {version}</p>
        {estado === 'nueva' && (
          <>
            <p>Al actualizar se volverá a abrir la Biblia. Tus datos se conservarán.</p>
            <button className="principal" onClick={aplicar}>
              Actualizar ahora
            </button>
          </>
        )}
        {estado === 'fallo' && (
          <button className="principal" onClick={() => buscar(true)}>
            Reintentar
          </button>
        )}
        {estado !== 'aplicando' && (
          <button className={estado === 'lista' ? 'principal' : 'alterno'} onClick={cerrar}>
            {estado === 'nueva' ? 'Más tarde' : 'Cerrar'}
          </button>
        )}
      </div>
    </Ventana>
  );
  return { visible, pendiente, ventana, abrir: () => buscar(true) };
}
