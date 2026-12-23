import assert from 'node:assert/strict';
import test from 'node:test';
import {
  editarSubrayado, indiceDeSubrayado, tonosDelCapitulo, trozosDeTexto,
} from '../src/subrayados.ts';
import { parrafosDeLectura } from '../src/parrafos.ts';

const punto = { b: 0, c: 1 };
const textos = new Map([['1', 'Uno dos tres. '], ['2a', 'Cuatro cinco. '], ['2b', 'Seis siete.']]);
const indice = indiceDeSubrayado(textos);
const original = { ...punto, de: '1', hasta: '2a', nota: 'Mi nota', color: 'Oro', favorito: true, t: 1 };
const seleccionar = (de, inicio, hasta, fin) => ({ de, hasta, fragmento: { inicio, fin } });
const pintado = (pasajes, verso) => trozosDeTexto(
  textos.get(verso), indice.get(verso).inicio, tonosDelCapitulo(indice, pasajes),
).filter(({ color }) => color).map(({ texto, color }) => [texto, color]);

test('cambiar de color entre versículos conserva los extremos y las anotaciones anteriores', () => {
  const nuevos = editarSubrayado([original], punto, indice, seleccionar('1', 4, '2a', 6), 'Cielo');
  assert.deepEqual(pintado(nuevos, '1'), [['Uno ', 'Oro'], ['dos tres. ', 'Cielo']]);
  assert.deepEqual(pintado(nuevos, '2a'), [['Cuatro', 'Cielo'], [' cinco. ', 'Oro']]);
  assert.deepEqual(nuevos.find((p) => p.favorito), { ...original, color: '' });
  assert.equal(pintado(nuevos, '2b').length, 0);
});

test('al borrar no reaparece un color anterior ni se guardan espacios sueltos', () => {
  const nuevo = { ...punto, ...seleccionar('1', 0, '1', 8), nota: '', favorito: false, color: 'Rosa', t: 2 };
  const quitado = editarSubrayado([nuevo, original], punto, indice, seleccionar('1', 0, '1', 7), '');
  assert.deepEqual(pintado(quitado, '1'), [[' tres. ', 'Oro']]);
  assert.ok(quitado.every((p) => p.color !== 'Rosa'));
  assert.equal(quitado.find((p) => p.nota).nota, original.nota);
});

test('justificar conserva las posiciones originales de un versículo con varios renglones', () => {
  const bloques = [
    { tipo: 'l', titulo: '', segmentos: [{ v: '1', numero: '1', texto: 'Uno dos ', inicio: 0 }] },
    { tipo: 'l', titulo: '', segmentos: [{ v: '1', numero: '', texto: ' tres.', inicio: 8 }] },
  ];
  assert.deepEqual(parrafosDeLectura(bloques)[0].segmentos, [
    { v: '1', numero: '1', texto: 'Uno dos', inicio: 0 },
    { v: '1', numero: '', texto: 'tres.', inicio: 9, separado: true },
  ]);
  assert.equal(bloques[0].segmentos[0].texto, 'Uno dos ');
});
