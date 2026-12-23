import type { Pasaje, Punto, Rango } from './archivo';

type Intervalo = { inicio: number; fin: number };
type Tono = Intervalo & { color: string };
export type Indice = Map<string, Intervalo & { texto: string }>;

export function indiceDeSubrayado(textos: Map<string, string>): Indice {
  const indice: Indice = new Map();
  let inicio = 0;
  for (const [id, texto] of textos) {
    const fin = inicio + texto.length;
    indice.set(id, { inicio, fin, texto });
    // Los extremos guardados son relativos a sus versículos. Separarlos en el
    // índice evita confundir el final de uno con el comienzo del siguiente.
    inicio = fin + 1;
  }
  return indice;
}

function intervalo(indice: Indice, { de, hasta, fragmento }: Rango): Intervalo | null {
  const primero = indice.get(de), ultimo = indice.get(hasta);
  if (!primero || !ultimo || primero.inicio > ultimo.inicio) return null;
  const inicio = primero.inicio + (fragmento?.inicio ?? 0);
  const fin = fragmento ? ultimo.inicio + fragmento.fin : ultimo.fin;
  return inicio >= primero.inicio && inicio < primero.fin &&
    fin > ultimo.inicio && fin <= ultimo.fin && inicio < fin ? { inicio, fin } : null;
}

function rangoDelIntervalo(indice: Indice, { inicio, fin }: Intervalo): Rango | null {
  let de = '', hasta = '', primero = 0, ultimo = 0, longitud = 0;
  for (const [id, parte] of indice) {
    if (parte.inicio >= fin) break;
    if (parte.fin <= inicio) continue;
    const a = Math.max(0, inicio - parte.inicio);
    const z = Math.min(fin, parte.fin) - parte.inicio;
    if (!parte.texto.slice(a, z).trim()) continue;
    if (!de) {
      de = id;
      primero = a;
    }
    hasta = id;
    ultimo = z;
    longitud = parte.texto.length;
  }
  if (!de) return null;
  return primero === 0 && ultimo === longitud
    ? { de, hasta }
    : { de, hasta, fragmento: { inicio: primero, fin: ultimo } };
}

function sinSolape<T extends Intervalo>(tramo: T, { inicio, fin }: Intervalo): T[] {
  if (tramo.fin <= inicio || tramo.inicio >= fin) return [tramo];
  const partes: T[] = [];
  if (tramo.inicio < inicio) partes.push({ ...tramo, fin: inicio });
  if (tramo.fin > fin) partes.push({ ...tramo, inicio: fin });
  return partes;
}

export function tonosDelCapitulo(indice: Indice, pasajes: Pasaje[]): Tono[] {
  let tonos: Tono[] = [];
  for (const pasaje of [...pasajes].reverse()) {
    if (!pasaje.color) continue;
    const tramo = intervalo(indice, pasaje);
    if (tramo) tonos = [...tonos.flatMap((t) => sinSolape(t, tramo)), { ...tramo, color: pasaje.color }];
  }
  return tonos.sort((a, b) => a.inicio - b.inicio);
}

export function colorDelRango(indice: Indice, tonos: Tono[], rango: Rango) {
  const tramo = intervalo(indice, rango);
  return tramo ? tonos.find((t) => t.inicio <= tramo.inicio && t.fin >= tramo.fin)?.color ?? '' : '';
}

export function trozosDeTexto(texto: string, inicio: number, tonos: Tono[]) {
  const piezas: { texto: string; color?: string }[] = [];
  let desde = 0;
  for (const tono of tonos) {
    if (tono.fin <= inicio) continue;
    if (tono.inicio >= inicio + texto.length) break;
    const a = Math.max(0, tono.inicio - inicio), z = Math.min(texto.length, tono.fin - inicio);
    if (desde < a) piezas.push({ texto: texto.slice(desde, a) });
    piezas.push({ texto: texto.slice(a, z), color: tono.color });
    desde = z;
  }
  if (desde < texto.length) piezas.push({ texto: texto.slice(desde) });
  return piezas;
}

export function editarSubrayado(
  pasajes: Pasaje[], punto: Punto, indice: Indice, rango: Rango, color: string,
): Pasaje[] {
  const corte = intervalo(indice, rango);
  if (!corte) return pasajes;
  const candidatos = pasajes.flatMap((pasaje) => {
    if (pasaje.b !== punto.b || pasaje.c !== punto.c || !pasaje.color) return [pasaje];
    const tramo = intervalo(indice, pasaje);
    if (!tramo) return [pasaje];
    const partes = sinSolape(tramo, corte);
    if (partes[0] === tramo) return [pasaje];
    const piezas = partes.flatMap((parte) => {
      const limites = rangoDelIntervalo(indice, parte);
      return limites ? [{ ...punto, ...limites, t: pasaje.t, color: pasaje.color, nota: '', favorito: false }] : [];
    });
    return pasaje.nota || pasaje.favorito ? [{ ...pasaje, color: '' }, ...piezas] : piezas;
  });
  const vistos = new Set<string>();
  const restantes = candidatos.filter((p) => {
    if (!p.color || p.b !== punto.b || p.c !== punto.c) return true;
    const tramo = intervalo(indice, p);
    if (!tramo) return true;
    const clave = tramo.inicio + '-' + tramo.fin;
    if (vistos.has(clave) && !p.nota && !p.favorito) return false;
    vistos.add(clave);
    return true;
  });
  if (!color) return restantes;
  const marcado = rangoDelIntervalo(indice, corte);
  if (!marcado) return pasajes;
  const t = Date.now();
  const existente = restantes.findIndex((p) => p.b === punto.b && p.c === punto.c &&
    p.de === marcado.de && p.hasta === marcado.hasta &&
    p.fragmento?.inicio === marcado.fragmento?.inicio && p.fragmento?.fin === marcado.fragmento?.fin);
  if (existente >= 0) {
    const [pasaje] = restantes.splice(existente, 1);
    return [{ ...pasaje, t, color }, ...restantes];
  }
  return [{ ...punto, ...marcado, t, color, nota: '', favorito: false }, ...restantes];
}

export function leerSeleccion(contenedor: HTMLElement, seleccion: Selection | null): Rango | null {
  if (!seleccion || seleccion.isCollapsed || !seleccion.rangeCount) return null;
  const rango = seleccion.getRangeAt(0);
  if (!contenedor.contains(rango.startContainer) || !contenedor.contains(rango.endContainer)) return null;
  let primero: { verso: string; inicio: number } | undefined;
  let ultimo: { verso: string; fin: number } | undefined;
  const medida = contenedor.ownerDocument.createRange();
  for (const texto of contenedor.querySelectorAll<HTMLElement>('[data-verso][data-inicio]')) {
    if (!rango.intersectsNode(texto)) continue;
    const contenido = texto.textContent ?? '';
    const offset = (nodo: Node, posicion: number, otro: number) => {
      if (!texto.contains(nodo)) return otro;
      medida.selectNodeContents(texto);
      medida.setEnd(nodo, posicion);
      return medida.toString().length;
    };
    const inicio = offset(rango.startContainer, rango.startOffset, 0);
    const fin = offset(rango.endContainer, rango.endOffset, contenido.length);
    if (!contenido.slice(inicio, fin).trim()) continue;
    const posicion = Number(texto.dataset.inicio), verso = texto.dataset.verso!;
    primero ??= { verso, inicio: posicion + inicio };
    ultimo = { verso, fin: posicion + fin };
  }
  if (!primero || !ultimo) return null;
  return { de: primero.verso, hasta: ultimo.verso, fragmento: { inicio: primero.inicio, fin: ultimo.fin } };
}
