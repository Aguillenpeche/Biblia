# Sagrada Biblia 2.0.1

[Abrir Sagrada Biblia](https://aguillenpeche.github.io/Biblia/v2/)

En **Ajustes → Menús emergentes → Desenfocar el fondo** se puede volver al oscurecimiento anterior. Esta preferencia queda guardada en el dispositivo y respeta las opciones del sistema de reducir el movimiento y la transparencia.

Al probar el desenfoque revisar Aa, voz, copias, actualización y la edición de un pasaje en lectura normal y en pantalla completa. Comprobar que al cerrar se conserva el punto de lectura. La rama `respaldo/biblia-2.0.0-antes-del-desenfoque` conserva la versión anterior.

Requiere Node 24. Desde esta carpeta, ejecutar `npm ci` y `npm run build`. Publicar el contenido de dist en v2/ sin borrar las fuentes ni los recursos de versiones anteriores. El manifiesto y el servicio sin conexión se limitan a ese directorio.
