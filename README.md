# Sagrada Biblia

App web para leer la Sagrada Biblia (Universidad de Navarra, EUNSA) en el móvil: índice de los 73 libros, buscador de citas y palabras, lectura en voz alta, capítulos guardados y uso sin conexión.

Abrir: https://aguillenpeche.github.io/Biblia/ · En iPhone, en Safari: **Compartir → Añadir a pantalla de inicio**.

La raíz contiene la app ya compilada. El código está en `fuente/`. Para recompilar, copia la carpeta `libros/` de la raíz en `fuente/public/libros/` y ejecuta `npm ci && npm run build` dentro de `fuente/`. Después copia el contenido de `fuente/dist/` en la raíz.
