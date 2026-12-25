// Generado por scripts/offline.mjs.
const PREFIJO = 'biblia:cuaderno-pruebas:';
const CACHE = PREFIJO + '67d1e4388ea4';
const BASE = self.registration.scope;
const LIBROS = new Set(["01.json","02.json","03.json","04.json","05.json","06.json","07.json","08.json","09.json","10.json","11.json","12.json","13.json","14.json","15.json","16.json","17.json","18.json","19.json","20.json","21.json","22.json","23.json","24.json","25.json","26.json","27.json","28.json","29.json","30.json","31.json","32.json","33.json","34.json","35.json","36.json","37.json","38.json","39.json","40.json","41.json","42.json","43.json","44.json","45.json","46.json","47.json","48.json","49.json","50.json","51.json","52.json","53.json","54.json","55.json","56.json","57.json","58.json","59.json","60.json","61.json","62.json","63.json","64.json","65.json","66.json","67.json","68.json","69.json","70.json","71.json","72.json","73.json","indice.json"].map(a => new URL('../../v2/libros/' + a, BASE).href));
const ARCHIVOS = ["./","CuadernoPdf-CvKT9vj9.js","html2canvas.esm-DXEQVQnt.js","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","index-B_S5aDY1.js","index-obQR6B4Y.css","index.es-CjnleEnr.js","manifest.webmanifest","manrope-cyrillic-ext-wght-normal-CjXd_BBD.woff2","manrope-cyrillic-wght-normal-DfGDO6bq.woff2","manrope-greek-wght-normal-DYTlBpHj.woff2","manrope-latin-ext-wght-normal-C-cYlMBm.woff2","manrope-latin-wght-normal-B6Sd7_ZV.woff2","manrope-vietnamese-wght-normal-CYN2vEce.woff2","purify.es-C5D72I_B.js"];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const rutas = ARCHIVOS.map(a => new URL(a === './' ? './?edicion=' + CACHE : a, BASE).href);
    await cache.addAll([...rutas, ...LIBROS].map(url => new Request(url, { cache: 'reload' })));
  })());
});
self.addEventListener('message', e => {
  if (e.data?.type === 'INSTALAR_BIBLIA_CUADERNO') e.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const pagina = request.mode === 'navigate';
  const propia = request.url.startsWith(BASE);
  if (!propia && (pagina || !LIBROS.has(request.url))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = propia && pagina
      ? await cache.match(BASE, { ignoreSearch: true })
      : await cache.match(request);
    return guardado || fetch(request);
  })());
});
