// Cada fragmento conserva el número original y el identificador de sus notas.
// Solo se reúnen los renglones del mismo versículo en la vista justificada.
export type Segmento = { v: string; numero: string; texto: string; inicio: number; separado?: boolean };
type Parte = { tipo: string; titulo: string; segmentos: Segmento[] };

export function parrafosDeLectura(bloques: Parte[]): Parte[] {
  const salida: Parte[] = [];
  for (const bloque of bloques) {
    const anterior = salida.at(-1);
    const ultimo = anterior?.segmentos.at(-1);
    const inicio = bloque.segmentos[0];
    const poesia = bloque.tipo === 'l' || bloque.tipo === 'm';
    const mismoEstilo = poesia
      ? anterior?.tipo === 'l' || anterior?.tipo === 'm'
      : bloque.tipo === 'p' && anterior?.tipo === 'p';
    if (!anterior || !ultimo || !inicio || !inicio.v || inicio.numero ||
        inicio.v !== ultimo.v || !mismoEstilo ||
        /^\s*[—–«»“]/u.test(inicio.texto) ||
        (!poesia && /[.!?…:][»”’"')\]]*\s*$/u.test(ultimo.texto))) {
      salida.push({ ...bloque, segmentos: [...bloque.segmentos] });
      continue;
    }
    // Trabajar en una copia para poder volver a la disposición original con Aa.
    const texto = inicio.texto.trimStart();
    anterior.segmentos[anterior.segmentos.length - 1] = { ...ultimo, texto: ultimo.texto.trimEnd() };
    anterior.segmentos.push({
      ...inicio,
      texto,
      inicio: inicio.inicio + inicio.texto.length - texto.length,
      separado: true,
    }, ...bloque.segmentos.slice(1));
  }
  return salida;
}
