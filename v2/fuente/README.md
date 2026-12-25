# Sagrada Biblia 2.0.7

[Abrir Sagrada Biblia](https://antonio-guillen-peche.github.io/Biblia/v2/)

El menú inferior permite cambiar de sección con un toque o arrastrando la pestaña. En **Guardados → Cuadernos** puedes crear, renombrar y eliminar cuadernos, reunir pasajes con notas y descargar el PDF. Los cuadernos se incluyen en las copias de seguridad de esta edición.

La zona de la hora y la batería conserva el color de la cabecera durante el cierre de las ventanas. Al comprobar la transición, revisar también el desplazamiento largo y los fondos Claro y Noche.

En **Ajustes → Menús emergentes → Desenfocar el fondo** se puede volver al oscurecimiento anterior. Esta preferencia queda guardada en el dispositivo y respeta las opciones del sistema de reducir el movimiento y la transparencia.

Al probar el desenfoque revisar Aa, voz, copias, actualización y la edición de un pasaje en lectura normal y en pantalla completa. Comprobar que al cerrar se conserva el punto de lectura. La rama `respaldo/biblia-2.0.1-antes-del-ajuste-superior` conserva la versión anterior.

Requiere Node 24. Desde esta carpeta, ejecutar `npm ci` y `npm run build`. Publicar el contenido de dist en v2/ sin borrar las fuentes ni los recursos de versiones anteriores. El manifiesto y el servicio sin conexión se limitan a ese directorio.
