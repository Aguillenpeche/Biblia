import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import './cristal.css';

// Misma animación que en Oración mental, aplicada a enlaces de navegación.
function montarCristal(nav: HTMLElement, gota: HTMLElement) {
  const enlaces = Array.from(nav.querySelectorAll<HTMLAnchorElement>(':scope > a'));
  const reducir = matchMedia('(prefers-reduced-motion: reduce)');
  let actual = Math.max(0, enlaces.findIndex(a => a.hasAttribute('aria-current')));
  let centros: number[] = [];
  let anchos: number[] = [];
  let posicion = 0, destino = 0, velocidad = 0;
  let ancho = 0, anchoDestino = 0, alza = 0, cuadro = 0, anterior = 0;
  let dedo: { id: number; inicio: number; ancho: number; arrastra: boolean } | null = null;

  function cercano(x: number) {
    return centros.reduce((mejor, centro, i) =>
      Math.abs(centro - x) < Math.abs(centros[mejor] - x) ? i : mejor, 0);
  }

  function pintar() {
    const estiramiento = Math.min(.3, Math.abs(velocidad) / 4800);
    const escala = 1 + alza * .13;
    gota.style.width = `${ancho}px`;
    gota.style.transform = `translate3d(${posicion - ancho / 2}px,0,0) scale(${escala + estiramiento},${escala + alza * .05 - estiramiento * .55})`;
    gota.style.setProperty('--alza', alza.toFixed(3));
    const bajo = cercano(posicion);
    enlaces.forEach((enlace, i) => enlace.classList.toggle('bajo', i === bajo));
  }

  function parar() {
    cancelAnimationFrame(cuadro);
    cuadro = 0;
    posicion = destino;
    ancho = anchoDestino;
    velocidad = 0;
    alza = 0;
    pintar();
  }

  function paso(ahora: number) {
    let dt = Math.min(.05, (ahora - anterior) / 1000);
    anterior = ahora;
    const metaAlza = dedo ? 1 : 0;
    const fuerza = dedo?.arrastra ? 900 : 330;
    const freno = dedo?.arrastra ? 48 : 25;
    for (; dt > 0; dt -= .004) {
      const h = Math.min(dt, .004);
      velocidad += (fuerza * (destino - posicion) - freno * velocidad) * h;
      posicion += velocidad * h;
      alza += (metaAlza - alza) * Math.min(1, h * 17);
      ancho += (anchoDestino - ancho) * Math.min(1, h * 22);
    }
    if (!dedo && Math.abs(destino - posicion) < .2 && Math.abs(velocidad) < 4 && alza < .01) {
      parar();
      return;
    }
    pintar();
    cuadro = requestAnimationFrame(paso);
  }

  function mover() {
    if (reducir.matches) parar();
    else if (!cuadro) {
      anterior = performance.now();
      cuadro = requestAnimationFrame(paso);
    }
  }

  function medir() {
    const anchoMenu = nav.offsetWidth;
    if (dedo?.ancho === anchoMenu) return;
    dedo = null;
    nav.classList.remove('tocada');
    if (!anchoMenu) return;
    centros = enlaces.map(a => a.offsetLeft + a.offsetWidth / 2);
    anchos = enlaces.map(a => a.offsetWidth);
    destino = centros[actual];
    anchoDestino = anchos[actual];
    parar();
  }

  function seleccionar() {
    const indice = Math.max(0, enlaces.findIndex(a => a.hasAttribute('aria-current')));
    if (indice === actual) return;
    actual = indice;
    if (!centros.length) return;
    destino = centros[indice];
    anchoDestino = anchos[indice];
    mover();
  }

  function donde(evento: PointerEvent) {
    const caja = nav.getBoundingClientRect();
    return (evento.clientX - caja.left) * nav.offsetWidth / caja.width;
  }

  function pulsar(evento: PointerEvent) {
    if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey ||
        evento.button !== 0 || !evento.isPrimary || dedo || !centros.length) return;
    dedo = { id: evento.pointerId, inicio: donde(evento), ancho: nav.offsetWidth, arrastra: false };
    nav.setPointerCapture(evento.pointerId);
    nav.classList.add('tocada');
    const indice = cercano(dedo.inicio);
    destino = centros[indice];
    anchoDestino = anchos[indice];
    mover();
  }

  function arrastrar(evento: PointerEvent) {
    if (evento.pointerId !== dedo?.id) return;
    const x = donde(evento);
    if (Math.abs(x - dedo.inicio) > 7) dedo.arrastra = true;
    if (dedo.arrastra) {
      destino = Math.max(centros[0] - 7, Math.min(centros[centros.length - 1] + 7, x));
      anchoDestino = anchos[cercano(x)];
      mover();
    }
  }

  function soltar(evento: PointerEvent) {
    if (evento.pointerId !== dedo?.id) return;
    const caja = nav.getBoundingClientRect();
    const dentro = evento.clientY >= caja.top - 14 && evento.clientY <= caja.bottom + 14;
    const elegir = evento.type === 'pointerup' && dedo.ancho === nav.offsetWidth && dentro;
    const indice = elegir ? cercano(dedo.arrastra ? donde(evento) : dedo.inicio) : actual;
    dedo = null;
    nav.classList.remove('tocada');
    destino = centros[indice];
    anchoDestino = anchos[indice];
    mover();
    // El enrutador recibe el mismo clic que al activar el enlace con el teclado.
    if (elegir) enlaces[indice].click();
  }

  const eventos = [['pointerdown', pulsar], ['pointermove', arrastrar], ['pointerup', soltar],
    ['pointercancel', soltar], ['lostpointercapture', soltar]] as const;
  for (const [tipo, fn] of eventos) nav.addEventListener(tipo, fn);
  reducir.addEventListener('change', mover);
  const observador = new ResizeObserver(medir);
  observador.observe(nav);
  medir();
  return {
    seleccionar,
    desmontar() {
      for (const [tipo, fn] of eventos) nav.removeEventListener(tipo, fn);
      reducir.removeEventListener('change', mover);
      observador.disconnect();
      cancelAnimationFrame(cuadro);
    },
  };
}

export function MenuCristal({ activa, className, children, ...props }:
    ComponentPropsWithoutRef<'nav'> & { activa: string | number }) {
  const nav = useRef<HTMLElement>(null);
  const gota = useRef<HTMLSpanElement>(null);
  const control = useRef<ReturnType<typeof montarCristal>>(null);
  useLayoutEffect(() => {
    const menu = montarCristal(nav.current!, gota.current!);
    control.current = menu;
    return () => menu.desmontar();
  }, []);
  useLayoutEffect(() => control.current?.seleccionar(), [activa]);

  return (
    <nav ref={nav} className={`${className} cristal`} {...props}>
      <span ref={gota} className="gota" aria-hidden="true" />
      {children}
    </nav>
  );
}
