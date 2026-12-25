# Cuaderno bíblico de pruebas

En **Guardados → Cuadernos** puedes crear un cuaderno. Desde un versículo, elige el rango y pulsa **Añadir al cuaderno**. Dentro de cada cuaderno puedes ordenar los pasajes, guardar tus notas y descargar el PDF. En **Editar cuaderno** puedes cambiar el nombre o eliminarlo tras confirmar. Los borradores de nombres y notas se conservan en este dispositivo mientras los editas.

El manifiesto, el trabajador de servicio, la caché, los ajustes y las copias pertenecen a esta edición. Los 73 libros se leen de los archivos estáticos de la Biblia. Tras la primera carga con conexión, el trabajador de servicio guarda los textos en la caché del Cuaderno para usarlos sin conexión.

## Código y compilación

El código de esta edición está en [fuente.patch](fuente.patch), que se aplica en una copia de la revisión `1bbd37ac890560e1bb2ddd82dc9ab5d7b5398af5`. El comando `npm run build` genera `v2/fuente/dist/`. Publica su contenido en `pruebas/cuaderno/`.

```sh
git worktree add --detach /tmp/biblia-cuaderno 1bbd37ac890560e1bb2ddd82dc9ab5d7b5398af5
git -C /tmp/biblia-cuaderno apply "$PWD/pruebas/cuaderno/fuente.patch"
cd /tmp/biblia-cuaderno/v2/fuente
npm ci
npm run build
```
