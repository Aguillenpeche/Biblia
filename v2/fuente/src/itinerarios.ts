// Cada referencia se resuelve sobre la edición ya descargada; no copiamos los textos.
import { listaLibros } from './datos';

export type Evangelista = 'Mt' | 'Mc' | 'Lc' | 'Jn';
export type Cita = readonly [Evangelista, number, number, number];
export const referenciaBreve = ([sigla, c, de, hasta]: Cita) =>
  sigla + ' ' + c + ', ' + de + (hasta === de ? '' : '–' + hasta);
export function destinoCita([sigla, c, de, hasta]: Cita) {
  return { b: listaLibros().findIndex((l) => l.a === sigla), c, ver: String(de), hasta: String(hasta) };
}
export type Tema = { id: string; titulo: string; icono: string; pasajes: [string, Cita][] };
export const temas: Tema[] = [
  { id: 'miedo', titulo: 'Cuando tengo miedo', icono: 'olas', pasajes: [
    ['Jesús calma la tempestad', ['Mc', 4, 35, 41]],
    ['Pedro camina hacia Jesús', ['Mt', 14, 22, 33]],
    ['La paz que da Jesús', ['Jn', 14, 25, 27]],
  ] },
  { id: 'dolor', titulo: 'Cuando sufro', icono: 'cruz', pasajes: [
    ['Descansar en Jesús', ['Mt', 11, 28, 30]],
    ['Jesús llora con María', ['Jn', 11, 32, 36]],
    ['La oración en el huerto', ['Lc', 22, 39, 46]],
  ] },
  { id: 'perdon', titulo: 'Cuando necesito perdonar', icono: 'perdon', pasajes: [
    ['La pregunta de Pedro', ['Mt', 18, 21, 22]],
    ['Amar a los enemigos', ['Lc', 6, 27, 36]],
    ['El abrazo del padre', ['Lc', 15, 11, 32]],
  ] },
  { id: 'fe', titulo: 'Cuando me falta la fe', icono: 'brote', pasajes: [
    ['El padre que pide ayuda', ['Mc', 9, 17, 27]],
    ['La fe como un grano de mostaza', ['Lc', 17, 5, 6]],
    ['El encuentro con Tomás', ['Jn', 20, 24, 29]],
  ] },
  { id: 'gracias', titulo: 'Cuando quiero dar gracias', icono: 'sol', pasajes: [
    ['El que volvió para dar gracias', ['Lc', 17, 11, 19]],
    ['El cántico de María', ['Lc', 1, 46, 55]],
    ['Jesús da gracias al Padre', ['Mt', 11, 25, 27]],
  ] },
  { id: 'soledad', titulo: 'Cuando me siento solo', icono: 'casa', pasajes: [
    ['La oveja perdida', ['Lc', 15, 3, 7]],
    ['Jesús se queda con los de Emaús', ['Lc', 24, 28, 35]],
    ['La promesa de Jesús', ['Mt', 28, 16, 20]],
  ] },
  { id: 'decision', titulo: 'Cuando tengo que decidir', icono: 'camino', pasajes: [
    ['Jesús reza antes de elegir a los Doce', ['Lc', 6, 12, 16]],
    ['Pedir, buscar y llamar', ['Mt', 7, 7, 11]],
    ['La casa sobre roca', ['Mt', 7, 24, 27]],
  ] },
  { id: 'esperanza', titulo: 'Cuando necesito esperanza', icono: 'luz', pasajes: [
    ['Los lirios del campo', ['Mt', 6, 25, 34]],
    ['Jesús y Marta ante la muerte de Lázaro', ['Jn', 11, 17, 27]],
    ['María Magdalena reconoce al Señor', ['Jn', 20, 11, 18]],
  ] },
];

export type Relato = { id: string; titulo: string; citas: Cita[] };
export const relatos: Relato[] = [
  { id: 'bautismo', titulo: 'El bautismo de Jesús', citas: [['Mt',3,13,17], ['Mc',1,9,11], ['Lc',3,21,22]] },
  { id: 'desierto', titulo: 'Las tentaciones en el desierto', citas: [['Mt',4,1,11], ['Mc',1,12,13], ['Lc',4,1,13]] },
  { id: 'llamada', titulo: 'La llamada de los primeros discípulos', citas: [['Mt',4,18,22], ['Mc',1,16,20]] },
  { id: 'leproso', titulo: 'La curación de un leproso', citas: [['Mt',8,1,4], ['Mc',1,40,45], ['Lc',5,12,16]] },
  { id: 'paralitico', titulo: 'La curación del paralítico', citas: [['Mt',9,1,8], ['Mc',2,1,12], ['Lc',5,17,26]] },
  { id: 'sembrador', titulo: 'La parábola del sembrador', citas: [['Mt',13,1,9], ['Mc',4,1,9], ['Lc',8,4,8]] },
  { id: 'tempestad', titulo: 'La tempestad calmada', citas: [['Mt',8,23,27], ['Mc',4,35,41], ['Lc',8,22,25]] },
  { id: 'jairo', titulo: 'La hija de Jairo y la mujer enferma', citas: [['Mt',9,18,26], ['Mc',5,21,43], ['Lc',8,40,56]] },
  { id: 'panes', titulo: 'La multiplicación de los panes', citas: [['Mt',14,13,21], ['Mc',6,30,44], ['Lc',9,10,17], ['Jn',6,1,15]] },
  { id: 'aguas', titulo: 'Jesús camina sobre las aguas', citas: [['Mt',14,22,33], ['Mc',6,45,52], ['Jn',6,16,21]] },
  { id: 'pedro', titulo: 'La confesión de Pedro', citas: [['Mt',16,13,20], ['Mc',8,27,30], ['Lc',9,18,21]] },
  { id: 'transfiguracion', titulo: 'La Transfiguración', citas: [['Mt',17,1,9], ['Mc',9,2,10], ['Lc',9,28,36]] },
  { id: 'ninos', titulo: 'Jesús bendice a los niños', citas: [['Mt',19,13,15], ['Mc',10,13,16], ['Lc',18,15,17]] },
  { id: 'rico', titulo: 'El joven rico', citas: [['Mt',19,16,26], ['Mc',10,17,27], ['Lc',18,18,27]] },
  { id: 'viuda', titulo: 'La ofrenda de la viuda', citas: [['Mc',12,41,44], ['Lc',21,1,4]] },
  { id: 'jerusalen', titulo: 'La entrada en Jerusalén', citas: [['Mt',21,1,11], ['Mc',11,1,11], ['Lc',19,28,40], ['Jn',12,12,19]] },
  { id: 'cena', titulo: 'La institución de la Eucaristía', citas: [['Mt',26,26,29], ['Mc',14,22,25], ['Lc',22,14,20]] },
  { id: 'huerto', titulo: 'La oración en el huerto', citas: [['Mt',26,36,46], ['Mc',14,32,42], ['Lc',22,39,46]] },
  { id: 'negaciones', titulo: 'Las negaciones de Pedro', citas: [['Mt',26,69,75], ['Mc',14,66,72], ['Lc',22,54,62], ['Jn',18,15,27]] },
  { id: 'cruz', titulo: 'La crucifixión y muerte de Jesús', citas: [['Mt',27,32,56], ['Mc',15,21,41], ['Lc',23,26,49], ['Jn',19,17,37]] },
  { id: 'sepultura', titulo: 'La sepultura de Jesús', citas: [['Mt',27,57,61], ['Mc',15,42,47], ['Lc',23,50,56], ['Jn',19,38,42]] },
  { id: 'sepulcro', titulo: 'El sepulcro vacío', citas: [['Mt',28,1,10], ['Mc',16,1,8], ['Lc',24,1,12], ['Jn',20,1,10]] },
];

export const evangelistas = { Mt: 'Mateo', Mc: 'Marcos', Lc: 'Lucas', Jn: 'Juan' };

export function comparar(sigla: string, c: number, v: number) {
  return relatos.find((r) =>
    r.citas.some(([a, cap, de, hasta]) => sigla === a && cap === c && v >= de && v <= hasta),
  );
}
