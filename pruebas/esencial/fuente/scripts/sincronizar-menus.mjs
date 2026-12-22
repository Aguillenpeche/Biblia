// Desde la fuente de Biblia Esencial, con las carpetas de destino indicadas en MENUS.md.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const comprobar = process.argv.includes('--comprobar');
const destinos = process.argv.slice(2).filter(s=>s!=='--comprobar' && s!=='--arranque');
if (!destinos.length) throw Error('Indica las carpetas que importan los menús.');
const origen = fileURLToPath(new URL('../src/menus/',import.meta.url));
const archivos = ['Menus.tsx','menus.css','Voz.tsx','Version.tsx','Transiciones.tsx'];
if (process.argv.includes('--arranque')) archivos.push('Arranque.mjs');
for (const destino of destinos) {
  const dir = resolve(destino,'menus');
  if (!comprobar) await mkdir(dir,{recursive:true});
  for (const archivo of archivos) {
    const fuente = await readFile(join(origen,archivo));
    const ruta = join(dir,archivo);
    if (!comprobar) await writeFile(ruta, fuente);
    if (!(await readFile(ruta)).equals(fuente)) throw Error('Hay diferencias en '+ruta);
  }
  console.log(comprobar ? 'Verificado' : 'Sincronizado',dir);
}
