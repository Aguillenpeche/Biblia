// Genera dist/sw.js con la lista de todos los archivos de la app, para leer sin conexión.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = 'dist';
const archivos = [];
(function recorrer(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) recorrer(p);
    else if (n !== 'sw.js') archivos.push(relative(dist, p).split('\\').join('/'));
  }
})(dist);
archivos.sort();
const h = createHash('sha256');
for (const a of archivos) h.update(a).update(readFileSync(join(dist, a)));
const version = h.digest('hex').slice(0, 12);

writeFileSync(
  join(dist, 'sw.js'),
  `// Generado por scripts/offline.mjs. No editar.
const CACHE = 'biblia-${version}';
const ARCHIVOS = ${JSON.stringify(['./', ...archivos.filter((a) => a !== 'index.html')])};
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // La portada no lleva una huella en su nombre. Evitar que HTTP nos devuelva la antigua.
    const rutas = ARCHIVOS.map(ruta => new Request(new URL(ruta === './' ? './?edicion=' + CACHE : ruta, self.registration.scope), {cache:'reload'}));
    await cache.addAll(rutas);
    // La edición inicial no tenía diálogo para activar una actualización.
    if (await caches.has('biblia-18a65e72a56c')) await self.skipWaiting();
  })());
});
self.addEventListener("message", e => { if(e.data?.type==="INSTALAR_BIBLIA")e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('biblia-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const pagina = e.request.mode === 'navigate';
  e.respondWith(
    caches.open(CACHE).then(c=>c.match(pagina ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)),
  );
});
`,
);
console.log('sw.js: versión', version, '·', archivos.length, 'archivos');
