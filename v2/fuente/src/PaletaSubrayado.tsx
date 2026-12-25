import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { colores, type Rango } from './archivo';
import { Ico } from './comun';
import { leerSeleccion } from './subrayados';

type Props = {
  tono: string;
  aplicar: (color: string) => void;
  conservarSeleccion?: boolean;
};

export function PaletaSubrayado({ tono, aplicar, conservarSeleccion }: Props) {
  return (
    <div className="paleta" role="group" aria-label="Colores de subrayado">
      {[...colores, ''].map((color) => (
        <button
          type="button"
          key={color}
          data-tono={color}
          aria-pressed={color ? tono === color : undefined}
          aria-label={color ? 'Subrayar en ' + color.toLowerCase() : 'Quitar subrayado'}
          onPointerDown={conservarSeleccion ? (e) => e.preventDefault() : undefined}
          onClick={() => aplicar(color)}
        >
          {!color ? <Ico n="cerrar" /> : tono === color ? <Ico n="visto" /> : null}
        </button>
      ))}
    </div>
  );
}

export function SubrayarSeleccion({ lectura, colorDelTramo, subrayar }: {
  lectura: RefObject<HTMLDivElement | null>;
  colorDelTramo: (rango: Rango) => string;
  subrayar: (rango: Rango, color: string) => boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [seleccionada, seleccionar] = useState<Rango | null>(null);
  useEffect(() => {
    function actualizar() {
      seleccionar(lectura.current && leerSeleccion(lectura.current, document.getSelection()));
    }
    document.addEventListener('selectionchange', actualizar);
    window.addEventListener('scroll', actualizar, { passive: true });
    window.addEventListener('resize', actualizar);
    actualizar();
    return () => {
      document.removeEventListener('selectionchange', actualizar);
      window.removeEventListener('scroll', actualizar);
      window.removeEventListener('resize', actualizar);
    };
  }, [lectura]);

  useLayoutEffect(() => {
    const caja = panel.current;
    const seleccion = document.getSelection();
    if (!caja || !seleccion?.rangeCount) return;
    const rect = seleccion.getRangeAt(0).getBoundingClientRect();
    const controles = document.querySelector('.reproductor') ?? document.querySelector('.tabs');
    const pie = controles?.getBoundingClientRect().top || window.innerHeight - 60;
    const cabecera = document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0;
    const espacio = caja.offsetHeight + 10;
    caja.toggleAttribute('data-arriba', rect.bottom > pie - espacio && rect.top > cabecera + espacio);
  }, [seleccionada]);

  if (!seleccionada) return null;
  return (
    <div ref={panel} className="subrayar-seleccion">
      <div className="subrayar-titulo">Subrayar</div>
      <PaletaSubrayado
        tono={colorDelTramo(seleccionada)}
        conservarSeleccion
        aplicar={(color) => {
          const seleccion = document.getSelection();
          const actual = lectura.current && leerSeleccion(lectura.current, seleccion);
          if (!subrayar(actual || seleccionada, color)) return;
          seleccion?.removeAllRanges();
          seleccionar(null);
        }}
      />
    </div>
  );
}
