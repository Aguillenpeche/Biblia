# Sagrada Biblia · Desarrollo

La aplicación usa React, TypeScript y Vite. El texto y los encabezados proceden del EPUB de la Sagrada Biblia de la Universidad de Navarra (EUNSA). El EPUB queda fuera del repositorio.

## Comprobar los datos

Desde esta carpeta, ejecuta la comprobación de los 73 libros de la raíz con Python 3.

```sh
python3 scripts/verificar.py
```

Si tienes el EPUB original y `lxml`, puedes volver a extraerlo en una carpeta temporal y comparar cada archivo con su copia publicada. La comprobación no sobrescribe los libros.

```sh
python3 scripts/verificar.py /ruta/Sagrada_Biblia.epub
```

La versión 1.1.0 recupera el epílogo de Apocalipsis 22,16-21, que empieza en el siguiente archivo del EPUB. También reconoce las numeraciones dobles de Josué, Nehemías, Tobías, 1 Macabeos y Daniel, y los sufijos dobles de Ester. En una numeración como «92 (25)» se muestra la etiqueta completa y se busca por el primer número.

## Compilar

```sh
mkdir -p public/libros
cp ../libros/*.json public/libros/
npm ci
npm run build
```

Usa `npm run dev` para desarrollar y `npm run preview` para probar la compilación, incluidas las funciones sin conexión. Para publicar, copia el contenido de `dist/` en la raíz del proyecto. Conserva los archivos de la versión anterior hasta que los dispositivos hayan recibido la actualización.
