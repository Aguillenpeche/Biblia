import { useEffect, useState, type RefObject } from 'react';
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
  const [seleccionada, seleccionar] = useState<{ rango: Rango; arriba: boolean } | null>(null);
  useEffect(() => {
    function actualizar() {
      const seleccion = document.getSelection();
      const rango = lectura.current && leerSeleccion(lectura.current, seleccion);
      if (!rango || !seleccion) return seleccionar(null);
      const rect = seleccion.getRangeAt(0).getBoundingClientRect();
      const controles = document.querySelector('.reproductor') ?? document.querySelector('.tabs');
      const pie = controles?.getBoundingClientRect().top || window.innerHeight - 60;
      const cabecera = document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0;
      seleccionar({ rango, arriba: rect.bottom > pie - 92 && rect.top > cabecera + 90 });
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

  if (!seleccionada) return null;
  const { rango, arriba } = seleccionada;
  return (
    <div className="subrayar-seleccion" data-arriba={arriba || undefined}>
      <div className="subrayar-titulo">Subrayar</div>
      <PaletaSubrayado
        tono={colorDelTramo(rango)}
        conservarSeleccion
        aplicar={(color) => {
          const seleccion = document.getSelection();
          const actual = lectura.current && leerSeleccion(lectura.current, seleccion);
          if (!subrayar(actual || rango, color)) return;
          seleccion?.removeAllRanges();
          seleccionar(null);
        }}
      />
    </div>
  );
}
