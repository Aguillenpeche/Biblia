# Sagrada Biblia

App web para leer la Sagrada Biblia (Universidad de Navarra, EUNSA) en el móvil, con la misma estética que el Misal: Manrope, menú **Aa** (Auto / Blanco / Claro / Noche, letra, interlineado, justificado y voz) y color propio morado.

- Índice de los 73 libros, Antiguo y Nuevo Testamento, por grupos.
- Buscador de citas (`Jn 3,16`, `1 Co 13`, `Apocalipsis`) y de palabras en toda la Biblia.
- Lectura en voz alta como en el Misal: pausa, párrafo anterior y siguiente, y paso automático al capítulo siguiente.
- **Guardados**: marcador en cada capítulo. «Seguir leyendo» abre el último capítulo leído.
- Funciona sin conexión una vez abierta (todo el texto queda en el teléfono).

## Datos

El texto se genera desde el ePub, que no está en el repositorio:

```sh
python3 scripts/extraer.py Sagrada_Biblia.epub public/libros
```

## Desarrollo

```sh
npm ci
npm run dev
npm run build   # crea dist/ con sw.js para uso sin conexión
```

Para publicar, sube el contenido de `dist/`.
