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
const CACHE = 'esencial:escritura:${version}';
const ARCHIVOS = ${JSON.stringify(['./', ...archivos.filter((a) => a !== 'index.html')])};
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // La portada no lleva una huella en su nombre. Evitar que HTTP nos devuelva la antigua.
    const rutas = ARCHIVOS.map(ruta => new Request(new URL(ruta === './' ? './?edicion=' + CACHE : ruta, self.registration.scope), {cache:'reload'}));
    await cache.addAll(rutas);
  })());
});
self.addEventListener("message", e => { if(e.data?.type==="INSTALAR_ESENCIAL_BIBLIA")e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('esencial:escritura:') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  const pagina = e.request.mode === 'navigate';
  e.respondWith(
    caches.open(CACHE).then(c=>c.match(pagina ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)),
  );
});
`,
);
console.log('sw.js: versión', version, '·', archivos.length, 'archivos');

// La instalación habitual puede servir su HTML guardado en la primera visita a
// una subcarpeta. Sus rutas relativas se resuelven aquí, dentro de Esencial.
// Estos enlaces locales solo cubren esa visita. Después manda el SW de la prueba.
const versiones = ["index-BHOOkauJ.css","index-BLUuVda9.js","index-Bz_iHrOn.js","index-C3JwX-bU.css","index-D1AAljMW.js","index-D7Zhr3oN.js","index-DG6ng-Y9.css","index-DM8fNdcS.js","index-DOw-DFxT.css","index-DX1OK14C.js","index-MauNhXRh.css","index-U2_OXODi.js","index-jva_MxEc.js","index-vkENCGEQ.js","index-BihNBVPW.js","index-DAP6WzI9.css","index-CYByiHZu.js","index-rVfVY8sm.css","index-Cv8Mzs_W.js","index-CHZ0Z4e6.js"];
const js = archivos.find(p=>p.startsWith('assets/index-') && p.endsWith('.js')).slice(7);
const css = archivos.find(p=>p.startsWith('assets/index-') && p.endsWith('.css')).slice(7);
for (const nombre of versiones) {
  if(nombre === js || nombre === css) continue;
  const enlace = nombre.endsWith('.css') ? '@import "./'+css+'";\n' :
    'import "./'+js+'";\n' +
    'document.title="Sagrada Biblia · Esencial";\n' +
    'const titulo = document.querySelector("meta[name=apple-mobile-web-app-title]");\n' +
    'if(titulo) titulo.content = "Biblia prueba";\n';
  writeFileSync(join(dist,'assets',nombre),enlace);
}
