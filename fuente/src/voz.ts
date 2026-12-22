// Lectura en voz alta, con la misma técnica que el Misal: frases cortas
// (Safari corta las largas), una a una, y pausa que conserva el sitio.

export type EstadoVoz = 'parada' | 'sonando' | 'pausa';
type Frase = { bloque: number; texto: string };

const motor = () => (typeof window === 'undefined' ? undefined : window.speechSynthesis);
export const hayVoz = () => Boolean(motor() && window.SpeechSynthesisUtterance);
export const idVoz = (v: SpeechSynthesisVoice) => v.voiceURI || `nombre:${v.lang}:${v.name}`;
export const vocesEs = () => (motor()?.getVoices() || []).filter((v) => /^es(?:[-_]|$)/i.test(v.lang));

// Parte el texto en frases de menos de 165 caracteres, por signos de puntuación.
export function trocear(texto: string): string[] {
  const partes: string[] = [];
  let resto = texto.trim();
  while (resto.length > 165) {
    const pieza = resto.slice(0, 164);
    let corte = Math.max(...['. ', '? ', '! ', '; ', ': ', ', '].map((s) => pieza.lastIndexOf(s)));
    if (corte < 65) corte = pieza.lastIndexOf(' ');
    if (corte < 1) corte = 163;
    partes.push(resto.slice(0, corte + 1).trim());
    resto = resto.slice(corte + 1).trim();
  }
  if (resto) partes.push(resto);
  return partes;
}

type Opciones = {
  voz: () => string; // id de la voz elegida o '' para la del teléfono
  velocidad: () => number;
  alCambiar: (estado: EstadoVoz, bloque: number) => void;
  alTerminar: () => void; // fin del capítulo
  aviso: (texto: string) => void;
};

export function crearLector(o: Opciones) {
  let cola: Frase[] = [];
  let pos = 0;
  let estado: EstadoVoz = 'parada';
  let actual: SpeechSynthesisUtterance | null = null;
  let vigilante = 0,
    siguiente = 0,
    revision = 0;
  let palabras = 0;
  let fuera = false;

  // En un iPhone la voz puede quedarse en "speaking" después de que iOS
  // suspenda la app. La pausa la decide el lector al salir, sin esperar al motor.
  const pausaAlSalir = typeof navigator !== 'undefined' && (
    ('standalone' in navigator && navigator.standalone === true) ||
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );

  const avisar = () => o.alCambiar(estado, estado === 'parada' ? -1 : (cola[pos]?.bloque ?? -1));

  function soltar() {
    const propia = actual;
    actual = null;
    clearTimeout(vigilante);
    clearTimeout(siguiente);
    clearTimeout(revision);
    // No interrumpir otras aplicaciones al navegar sin locución propia.
    if (propia) {
      // La aplicación puede estar suspendiéndose y la voz ya estar inaccesible.
      try { motor()?.cancel(); } catch { /* La locución ya quedó invalidada. */ }
    }
  }

  // Las interrupciones del teléfono nunca deben alternar la pausa. Pueden
  // llegar varias señales (pantalla oculta, onpause, onerror) por una sola salida.
  function interrumpir() {
    if (estado !== 'sonando') return;
    estado = 'pausa';
    soltar();
    avisar();
  }

  // Hay navegadores que suspenden la voz sin enviar onpause. Comprobamos la
  // locución concreta, nunca la espera entre frases ni una locución posterior.
  function sincronizar() {
    clearTimeout(revision);
    const u = actual;
    if (!u || estado !== 'sonando') return;
    if (motor()?.paused) return interrumpir();
    const anterior = palabras;
    revision = window.setTimeout(() => {
      if (u !== actual || estado !== 'sonando') return;
      const voz = motor();
      if (voz?.paused || (voz?.speaking === false && !voz.pending)) return interrumpir();
      // Si la voz ya indicaba cada palabra, comprobar que realmente sigue
      // avanzando al regresar aunque el sistema aún diga que está hablando.
      if (!fuera && anterior >= 2 && palabras === anterior) {
        revision = window.setTimeout(() => {
          if (actual === u && palabras === anterior && !fuera) interrumpir();
        }, 3000);
      }
    }, 250);
  }

  function observar() {
    const salir = () => {
      fuera = true;
      if (pausaAlSalir) interrumpir();
      else sincronizar();
    };
    const volver = () => {
      if (document.hidden) return;
      fuera = false;
      if (!pausaAlSalir) return sincronizar();
      // También puede llegar solo la señal de vuelta. Volver a pintar la pausa
      // si la interfaz quedó congelada antes de representar el cambio.
      if (estado === 'pausa') avisar();
      else interrumpir();
    };
    const visibilidad = () => document.hidden || document.visibilityState === 'hidden' ? salir() : volver();
    if (pausaAlSalir) {
      window.addEventListener('blur', salir);
      document.addEventListener('freeze', salir);
      document.addEventListener('resume', volver);
    }
    document.addEventListener('visibilitychange', visibilidad);
    window.addEventListener('pagehide', salir);
    window.addEventListener('pageshow', volver);
    window.addEventListener('focus', volver);
    return () => {
      if (pausaAlSalir) {
        window.removeEventListener('blur', salir);
        document.removeEventListener('freeze', salir);
        document.removeEventListener('resume', volver);
      }
      document.removeEventListener('visibilitychange', visibilidad);
      window.removeEventListener('pagehide', salir);
      window.removeEventListener('pageshow', volver);
      window.removeEventListener('focus', volver);
      clearTimeout(revision);
    };
  }

  function frase(texto: string, propia: boolean) {
    const u = new SpeechSynthesisUtterance(texto);
    const elegida = propia ? vocesEs().find((v) => idVoz(v) === o.voz()) : undefined;
    u.lang = elegida?.lang || 'es-ES';
    if (elegida) u.voice = elegida;
    u.rate = o.velocidad();
    return u;
  }

  function decir(reintento = false) {
    if (estado !== 'sonando') return;
    if (pausaAlSalir && document.hidden) return interrumpir();
    const f = cola[pos];
    if (!f) {
      parar();
      o.alTerminar();
      return;
    }
    avisar();
    const u = frase(f.texto, !reintento);
    actual = u;
    palabras = 0;
    let empezada = false;
    const vigente = () => actual === u;
    const inicio = () => {
      if (!vigente()) return;
      empezada = true;
      clearTimeout(vigilante);
    };
    u.onstart = inicio;
    u.onboundary = (e) => {
      if (!vigente()) return;
      if (e.name === 'word') palabras++;
      inicio();
    };
    u.onpause = () => {
      if (vigente()) interrumpir();
    };
    u.onend = () => {
      if (!vigente()) return;
      if ((pausaAlSalir && document.hidden) || motor()?.paused) return interrumpir();
      clearTimeout(vigilante);
      clearTimeout(revision);
      actual = null;
      pos++;
      // Dejar que el motor libere la frase antes de la siguiente.
      siguiente = window.setTimeout(() => decir(), 40);
    };
    u.onerror = (e) => {
      if (!vigente()) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return interrumpir();
      fallo(e.error, empezada, reintento);
    };
    // Si en 3,5 s no ha empezado, se reintenta con la voz del teléfono.
    vigilante = window.setTimeout(() => {
      if (vigente() && !empezada) fallo('', false, reintento);
    }, 3500);
    try {
      if (motor()!.paused) motor()!.resume();
      motor()!.speak(u);
    } catch {
      fallo('', false, reintento);
    }
  }

  function fallo(error: string, empezada: boolean, reintento: boolean) {
    if (fuera || document.hidden || motor()?.paused) return interrumpir();
    soltar();
    if (estado !== 'sonando') return;
    if (!empezada && !reintento && error !== 'not-allowed') {
      siguiente = window.setTimeout(() => decir(true), 60);
      return;
    }
    parar();
    o.aviso('No se pudo leer. Comprueba que el teléfono tiene una voz en español.');
  }

  function empezar(bloques: string[], desde = 0) {
    if (!hayVoz()) {
      o.aviso('Este navegador no puede leer en voz alta.');
      return;
    }
    soltar();
    cola = bloques.flatMap((texto, bloque) => trocear(texto).map((t) => ({ bloque, texto: t })));
    if (!cola.length) return;
    pos = Math.max(
      0,
      cola.findIndex((f) => f.bloque >= desde),
    );
    estado = 'sonando';
    decir();
  }

  function pausar() {
    if (estado === 'sonando') return interrumpir();
    if (estado === 'pausa') {
      soltar();
      estado = 'sonando';
      decir(); // Se retoma la frase interrumpida desde su principio.
    }
  }

  function mover(n: -1 | 1) {
    if (estado === 'parada' || !cola.length) return;
    const origen = (cola[pos] ?? cola[cola.length - 1]).bloque;
    const destino =
      n > 0 ? cola.find((f) => f.bloque > origen) : [...cola].reverse().find((f) => f.bloque < origen);
    if (!destino) return;
    const j = cola.findIndex((f) => f.bloque === destino.bloque);
    if (j < 0) return;
    soltar();
    pos = j;
    estado = 'sonando';
    decir();
  }

  function parar() {
    soltar();
    estado = 'parada';
    cola = [];
    pos = 0;
    avisar();
  }

  function probar() {
    if (!hayVoz()) return o.aviso('Este navegador no puede leer en voz alta.');
    if (estado === 'sonando') pausar();
    soltar();
    const u = frase('En el principio existía el Verbo.', true);
    actual = u;
    u.onend = u.onerror = () => {
      if (actual === u) actual = null;
    };
    try {
      motor()!.speak(u);
    } catch {
      actual = null;
      o.aviso('No se pudo probar la voz.');
    }
  }

  return { empezar, pausar, mover, parar, probar, observar, estado: () => estado };
}
