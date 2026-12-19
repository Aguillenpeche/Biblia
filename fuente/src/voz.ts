// Lectura en voz alta, con la misma técnica que el Misal: frases cortas
// (Safari corta las largas), una a una, y pausa que conserva el sitio.

export type EstadoVoz = 'parada' | 'sonando' | 'pausa';
type Frase = { bloque: number; texto: string };

const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
export const hayVoz = () => Boolean(synth && window.SpeechSynthesisUtterance);
export const idVoz = (v: SpeechSynthesisVoice) => v.voiceURI || `nombre:${v.lang}:${v.name}`;
export const vocesEs = () => (synth?.getVoices() || []).filter((v) => /^es(?:[-_]|$)/i.test(v.lang));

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
  let vigilante = 0;

  const avisar = () => o.alCambiar(estado, estado === 'parada' ? -1 : cola[pos]?.bloque ?? -1);

  function soltar() {
    actual = null;
    clearTimeout(vigilante);
    synth?.cancel();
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
    const f = cola[pos];
    if (!f) {
      parar();
      o.alTerminar();
      return;
    }
    avisar();
    const u = frase(f.texto, !reintento);
    actual = u;
    let empezada = false;
    const vigente = () => actual === u;
    const inicio = () => {
      empezada = true;
      clearTimeout(vigilante);
    };
    u.onstart = inicio;
    u.onboundary = inicio;
    u.onend = () => {
      if (!vigente()) return;
      clearTimeout(vigilante);
      actual = null;
      pos++;
      // Dejar que el motor libere la frase antes de la siguiente.
      setTimeout(() => decir(), 40);
    };
    u.onerror = (e) => {
      if (!vigente()) return;
      fallo(e.error, empezada, reintento);
    };
    // Si en 3,5 s no ha empezado, se reintenta con la voz del teléfono.
    vigilante = window.setTimeout(() => {
      if (vigente() && !empezada) fallo('', false, reintento);
    }, 3500);
    try {
      if (synth!.paused) synth!.resume();
      synth!.speak(u);
    } catch {
      fallo('', false, reintento);
    }
  }

  function fallo(error: string, empezada: boolean, reintento: boolean) {
    soltar();
    if (estado !== 'sonando') return;
    if (!empezada && !reintento && error !== 'not-allowed') {
      setTimeout(() => decir(true), 60);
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
    pos = Math.max(0, cola.findIndex((f) => f.bloque >= desde));
    estado = 'sonando';
    decir();
  }

  function pausar() {
    if (estado === 'sonando') {
      estado = 'pausa';
      soltar(); // al reanudar, la frase se repite desde su principio
    } else if (estado === 'pausa') {
      estado = 'sonando';
      decir();
    }
    avisar();
  }

  function mover(n: -1 | 1) {
    if (estado === 'parada' || !cola.length) return;
    const b = cola[pos].bloque + n;
    const j = cola.findIndex((f) => f.bloque === b);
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
    synth!.speak(frase('En el principio existía el Verbo.', true));
  }

  return { empezar, pausar, mover, parar, probar, estado: () => estado };
}
