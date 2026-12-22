// Generado por scripts/offline.mjs. No editar.
const CACHE = 'biblia-dc757fcb353c';
const ARCHIVOS = ["./","adviento.webp","assets/index-Cv8Mzs_W.js","assets/index-rVfVY8sm.css","assets/manrope-cyrillic-ext-wght-normal-CjXd_BBD.woff2","assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","assets/manrope-greek-wght-normal-DYTlBpHj.woff2","assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","cuaresma.webp","emaus.webp","galilea.svg","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","libros/01.json","libros/02.json","libros/03.json","libros/04.json","libros/05.json","libros/06.json","libros/07.json","libros/08.json","libros/09.json","libros/10.json","libros/11.json","libros/12.json","libros/13.json","libros/14.json","libros/15.json","libros/16.json","libros/17.json","libros/18.json","libros/19.json","libros/20.json","libros/21.json","libros/22.json","libros/23.json","libros/24.json","libros/25.json","libros/26.json","libros/27.json","libros/28.json","libros/29.json","libros/30.json","libros/31.json","libros/32.json","libros/33.json","libros/34.json","libros/35.json","libros/36.json","libros/37.json","libros/38.json","libros/39.json","libros/40.json","libros/41.json","libros/42.json","libros/43.json","libros/44.json","libros/45.json","libros/46.json","libros/47.json","libros/48.json","libros/49.json","libros/50.json","libros/51.json","libros/52.json","libros/53.json","libros/54.json","libros/55.json","libros/56.json","libros/57.json","libros/58.json","libros/59.json","libros/60.json","libros/61.json","libros/62.json","libros/63.json","libros/64.json","libros/65.json","libros/66.json","libros/67.json","libros/68.json","libros/69.json","libros/70.json","libros/71.json","libros/72.json","libros/73.json","libros/indice.json","llamada.webp","manifest.webmanifest","navidad.webp","nicodemo.webp","oracion.webp","pascua.webp","samaritana.webp","semana-santa.webp","senor.webp","virgen.webp"];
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
