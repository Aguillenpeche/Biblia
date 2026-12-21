# Sagrada Biblia · Esencial

Versión de prueba independiente basada en Sagrada Biblia 1.2.3. La aplicación habitual conserva todos sus archivos y sus datos. Los 73 libros y el índice son idénticos a los originales.

## Compilación

Desde esta carpeta ejecuta `npm ci` y `npm run build` con Node 22.12 o posterior. El contenido de `dist/` se publica exclusivamente en `pruebas/esencial/`. Mantén esta carpeta `fuente/` para futuras pruebas.

El manifiesto y el servicio sin conexión se limitan al directorio de prueba. Los datos se guardan bajo `esencial:escritura:v1:`, con un historial de copias independiente. No se migran datos de la instalación habitual. Las copias locales se pueden importar manualmente desde Ajustes.

El script de compilación genera enlaces a los recursos de Esencial para cuando la aplicación instalada devuelve su portada en la primera visita a la prueba. Si cambian los nombres de los ficheros de la aplicación habitual, añade sus entradas a la lista de versiones del generador. No se debe cambiar el servicio sin conexión de la aplicación habitual.
