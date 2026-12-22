# Controles comunes de Esencial

La fuente de los menús está en `Biblia/pruebas/esencial/fuente/src/menus`. Las cuatro pruebas incluyen estos componentes en su propia compilación. Funcionan sin cargar código de otra aplicación y sin compartir datos del usuario.

## Actualizar los proyectos

Modifica los componentes en Biblia. Desde la carpeta que contiene los tres repositorios, ejecuta en Bash lo siguiente.

```bash
script=Biblia/pruebas/esencial/fuente/scripts/sincronizar-menus.mjs
destinos=(MisalRomano/react/esencial OracionesMovil/react/esencial OracionesMovil/mental-prueba/esencial/src)
node "$script" "${destinos[@]}"
node "$script" --comprobar "${destinos[@]}"
```

El primer comando de Node copia los ficheros de la carpeta `menus` en los destinos indicados. El segundo compara byte a byte sin escribir y devuelve un error si falta un archivo o ha cambiado. Revisa las diferencias, aumenta las versiones de las pruebas afectadas y usa sus procesos de compilación y publicación habituales. Cada proyecto puede actualizarse de manera independiente.

## Incorporar otra aplicación React

1. Añade al comando el directorio que contendrá `menus/`. Importa `BotonAa`, `PanelAa` y `AjustesLectura` de `./menus/Menus`. La hoja de estilos se importa con el componente. Usa `--app` para el color y las variables de superficie y texto definidas en `menus.css`.
2. Adapta los datos locales al formato de `PanelAa`. El tamaño va de 18 a 31 de uno en uno, la alineación se indica con `justificado` y el fondo admite `auto`, `blanco`, `claro` y `noche`. Usa `PanelLibro` si la aplicación guarda `scale`, `theme` y `align`. Conserva la medida anterior al cambiar solo el fondo o la alineación.
3. Conecta `cerrar`, `aplicar` y `mas`. Cerrar con el aspa, el fondo o Escape descarta la edición. Aplicar guarda. Entrar en interlineado también guarda la selección. Los lectores de texto usan `PanelVoz`. Los de audio pueden usar `Hoja` e `Interlineado` con sus controles de reproducción.
4. Usa `AjustesLectura` para las filas comunes. Añade las preferencias específicas como hijos mediante `Grupo`, `Fila`, `Interruptor` y `Selector`. La aplicación debe aportar sus propias acciones de copias, actualización e instalación. `VersionElegida` requiere que el servicio admita los mensajes `consultar-version` e `instalar-version`. Adapta el pie de versión y el aislamiento de datos antes de salir de pruebas.
5. Comprueba los extremos de tamaño, los cuatro fondos, el interlineado, la alineación, las preferencias previas y la restauración de copias. Prueba la navegación atrás y la reapertura sin red. Verifica que el menú se pueda usar en un móvil estrecho y que la barra de la aplicación quede inmóvil.

## Transiciones entre pantallas

Usa `Indicador` de `./menus/Transiciones` para la selección del menú inferior. Recibe el desplazamiento del indicador y, si el ancho de cada opción varía, el identificador de la pestaña. El movimiento dura 310 ms.

La pantalla nueva entra durante 340 ms. Al pulsar una pestaña sube 7 px. Al entrar en un detalle se desplaza 30 px desde la derecha. Al volver entra desde la izquierda. La cabecera, el reproductor y el menú inferior se mantienen fuera del elemento animado.

Cada pantalla tiene una clave React y un elemento de contenido propio. Usa `usePaso(ref, ruta, sentido)` al cambiar de ruta o llama a `mostrarPantalla(elemento, paso)` al montar la vista nueva con el enrutador. Los valores admitidos son `tab`, `forward` y `back`. Omite la animación al arrancar, al actualizar datos en la misma vista y al saltar a un ancla dentro del texto. No combines la entrada con una segunda transición de la página completa. Al reducir el movimiento se conservan los cambios de vista sin desplazamientos.

Prueba la ida y la vuelta, los cambios rápidos de pestaña, la lectura desde un marcador y la opción de reducir movimiento del sistema.

## Color de la barra superior

Los proyectos que usan el generador de arranque añaden `--arranque` al comando de sincronización. En el compilador, `arranqueEsencial` recibe un par de colores por cada fondo. El primero es el de la zona del reloj y el segundo el del resto de la pantalla de arranque. El estilo se integra en el HTML y funciona antes de iniciar React. En proyectos sin Vite se puede inyectar el resultado de `fondoInicial` dentro de `head`.

Resuelve el tema antes de mostrar el logotipo. El color de `theme-color`, el de `html` y los píxeles superiores del logotipo y de la cabecera deben coincidir durante toda la apertura. Compruébalo con fondo blanco, claro, noche y automático en ambos modos del sistema. Oración Mental incluye ya este degradado en su HTML.
