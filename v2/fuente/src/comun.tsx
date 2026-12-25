import { useRef, useLayoutEffect, useId, type ReactNode } from 'react';
const ICONOS: Record<string, string> = {
  'chevron-right': 'M9 5l7 7-7 7',
  'chevron-left': 'M15 5l-7 7 7 7',
  'calendar-days': 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1',
  'refresh-cw': 'M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6m6 4a9 9 0 0 1-16 5l-2-3m0 6v-6h6',
  ajustes: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  corazon: 'M12 20 4 12C-1 6 6 0 12 6c6-6 13 0 8 6Z',
  paralelo: 'M3 4h7v16H3zM14 4h7v16h-7zM5.5 8h2m9 0h2m-13 4h2m9 0h2',
  olas: 'M3 8q2-3 5 0t5 0t5 0q1 1 3 0M3 13q2-3 5 0t5 0t5 0q1 1 3 0M3 18q2-3 5 0t5 0t5 0q1 1 3 0',
  cruz: 'M10 3h4v5h5v4h-5v9h-4v-9H5V8h5Z',
  perdon: 'M5 10a7.5 7.5 0 1 1 1 7M5 4v6h6',
  brote: 'M12 21v-7C6 14 3 11 3 6c6 0 9 3 9 8Zm0 1q-1-8 9-9-1 9-9 9',
  sol: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  inicio: 'M3 10 12 2l9 8v11h-6v-8H9v8H3Z',
  tomo: 'M5 19a2 2 0 0 1 2-2h12V3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12M18 17v4',
  auriculares: 'M3 15v-3a9 9 0 0 1 18 0v3M3 15a2 2 0 0 1 2-2h2v7H5a2 2 0 0 1-2-2Zm18 0a2 2 0 0 0-2-2h-2v7h2a2 2 0 0 0 2-2Z',
  flecha: 'M4 12h16m-7-7 7 7-7 7',
  rueda: 'M9 4l1-2h4l1 2 2 1 2-.7 2 2.8-.9 2 1 2 1.4.7v3l-2 .7-1 2 .3 2-3 1.7L15 20l-2 .8-.8 1.2H9l-1-2-2-1-1.6.1L2 16l1-2-1-2V9l2-.7 1-2-.2-2L7 3z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  casa: 'M3 11 12 3l9 8m-16-2v11h5v-6h4v6h5V9',
  camino: 'M12 21V3M4 5h14l3 3-3 3H4ZM12 14H6l-3 3 3 3h6',
  luz: 'm12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z',
  mas: 'M5 12h.1m6.9 0h.1m6.9 0h.1',
  cerrar: 'M6 6l12 12M6 18L18 6',
  ampliar: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  reducir: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  papelera: 'M4 6h16M9 6V3h6v3m3 0-1 14H7L6 6m4 4v6m4-6v6',
  nota: 'M13 4H4v16h16v-9M9 15l1-4L19 2l3 3-9 9z',
  compartir: 'M8 9H4v12h16V9h-4M12 15V2m-5 5l5-5 5 5',
  visto: 'M4 13l5 5L20 6',
  copia: 'M8 3h12v14h-4m0-10H4v14h12z',
  sonido: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  atras: 'M15 18l-6-6 6-6',
  libro:
    'M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  marca: 'M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
  play: 'M7 4l13 8-13 8z',
  pausa: 'M7 4h3v16H7zM14 4h3v16h-3z',
  ant: 'M19 20L9 12l10-8zM5 19V5',
  sig: 'M5 4l10 8-10 8zM19 5v14',
  stop: 'M6 6h12v12H6z',
  izq: 'M15 18l-6-6 6-6',
  der: 'M9 18l6-6-6-6',
};
// Símbolo de la app: libro abierto con cinta dorada, el mismo del icono.
export const Simbolo = ({ ancho = 38 }: { ancho?: number }) => (
  <svg
    className="simbolo"
    viewBox="-62 -42 124 88"
    width={ancho}
    height={(ancho * 88) / 124}
    aria-hidden="true"
  >
    <path
      d="M0-22C-14-32-34-34-52-30V30C-34 26-14 28 0 38 14 28 34 26 52 30V-30C34-34 14-32 0-22ZM0-22V36"
      fill="none"
      stroke="currentColor"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M20-31L32-32V6L26 0 20 6Z" fill="var(--gold)" />
  </svg>
);

export const Ico = ({ n, lleno }: { n: string; lleno?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={lleno ? 'ico lleno' : 'ico'}>
    <path d={ICONOS[n]} />
  </svg>
);

export const Creditos = () => (
  <p className="creditos">
    Texto: Sagrada Biblia. Traducción y edición de la Facultad de Teología de la Universidad de Navarra.
    EUNSA.
  </p>
);

export const Icon = ({ name }: { name: string }) => <Ico n={name} />;
export function Ventana({
  titulo,
  cerrar,
  children,
  tipo = '',
  bloqueada = false,
}: {
  titulo: string;
  cerrar: () => void;
  children: ReactNode;
  tipo?: string;
  bloqueada?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useLayoutEffect(() => {
    const d = ref.current!,
      estilo = document.documentElement.style,
      anterior = estilo.overflow;
    d.showModal();
    estilo.overflow = 'hidden';
    return () => {
      estilo.overflow = anterior;
      d.close();
    };
  }, []);
  return (
    <dialog
      data-dialogo={tipo}
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !bloqueada) cerrar();
      }}
    >
      <span className="color-estado-dialogo" aria-hidden="true" />
      <div className="hoja">
        <div className="titulo-hoja">
          <h2 id={id}>{titulo}</h2>
          <button className="circulo" aria-label="Cerrar ventana" onClick={cerrar}>
            <Ico n="cerrar" />
          </button>
        </div>
        <div className="modal-content">{children}</div>
      </div>
    </dialog>
  );
}
export function Fila<T extends string | number | boolean>({
  valor,
  opciones,
  elegir,
  grupo,
}: {
  valor: T;
  opciones: [T, ReactNode, string?][];
  elegir: (v: T) => void;
  grupo: string;
}) {
  return (
    <div className="seg" role="group" aria-label={grupo}>
      {opciones.map(([v, t, alt]) => (
        <button
          key={String(v)}
          aria-label={alt}
          aria-pressed={v === valor}
          className={v === valor ? 'on' : ''}
          onClick={() => elegir(v)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
