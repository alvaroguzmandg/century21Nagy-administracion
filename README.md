# Century 21 Nagy · Administración

Herramienta de Century 21 Nagy Administración de Consorcios para la liquidación de expensas con archivo compartido en servidor y descarga de PDF A4. Basada en el modelo de diciembre de 2026, con gastos de noviembre.

- Ocho rubros y 24 unidades precargadas; titulares editables, tipologías fijas (18 monoambientes y 6 dos ambientes).
- Importes exactos del PDF de referencia: para $2.011.071 de gastos, cada monoambiente tiene $83.795,2954 y cada dos ambientes $104.742,611. Con 5% de descuento resultan $79.605,53 y $99.505,48.
- Para nuevos gastos, se escala cada base por el nuevo total dividido por $2.011.071. Se conserva el reparto del archivo, sin normalizar ni forzar el cierre contra el total. Descuento con aritmética racional y redondeo final a centavos.
- Beneficio editable por pago en término: porcentaje y día límite exclusivo. El modelo aplica 5% antes del día 10.
- «Guardar liquidación» guarda los datos y el PDF definitivo en Vercel Blob. Solo informa éxito después de que el servidor confirma la escritura. No hay guardado local alternativo si falla el servidor.
- Registro público y compartido: cualquiera que abra el enlace puede guardar, abrir, descargar o eliminar una liquidación. Eliminar requiere escribir exactamente «borrar», verificado también en el servidor.
- Los registros se conservan al cambiar de dispositivo o borrar los datos del navegador. Cada registro es un archivo independiente, evitando que dos personas sobrescriban el registro completo. Guardados idénticos se deduplican mediante SHA-256.
- El PDF descargado desde el registro es el mismo archivo generado al guardar. Editar el borrador no modifica registros anteriores.
- El borrador actual se sigue guardando localmente para conservar cambios sin publicar. Las liquidaciones locales de versiones anteriores pueden subirse al registro con el botón temporal «Subir al registro compartido». Se retiran de la lista local solo después de confirmar todas las subidas.
- El período de gastos se conserva como dato de trabajo; el PDF muestra el mes de liquidación. Las opciones principales son guardar y descargar.

## Arquitectura y publicación

GitHub Pages sirve la interfaz desde `docs` de `main`. La API está en `https://century21nagy-administracion.vercel.app/api/settlements`, desplegada en el proyecto Vercel `century21nagy-administracion`. El mismo proyecto también sirve la interfaz.

La función `api/settlements.js` usa Vercel Blob privado con credenciales OIDC del proyecto. Los archivos no exponen credenciales ni URLs de almacenamiento al navegador; la API entrega los registros públicamente según el acceso solicitado. Cada JSON guarda datos y PDF en base64, de modo que una sola escritura conserva la liquidación completa. CORS permite usar la API desde GitHub Pages. No se guardan datos en el repositorio ni en el disco temporal de la función.

`VITE_ARCHIVE_URL` permite cambiar el origen de la API al compilar. El valor por defecto es el proyecto anterior. No se publican variables secretas en el frontend. Google Fonts provee las fuentes de la interfaz.

## Desarrollo

Node.js 22.12 o posterior.

```sh
npm ci
npm run dev
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

El servidor de desarrollo Vite incluye una implementación en memoria de la API, solo para desarrollo y pruebas. Los tests verifican contratos HTTP, persistencia entre clientes independientes, migración local, fallos de escritura, deduplicación y confirmación de borrado. La producción importa `@vercel/blob` directamente y no tiene ninguna alternativa en memoria.

Para publicar: confirmar y subir código y `docs` a GitHub; desplegar el mismo commit en el proyecto Vercel conectado. El almacenamiento se administra desde la sección Storage de ese proyecto. Las credenciales OIDC y los archivos `.env`/`.vercel` no se versionan.

Enlace público: https://alvaroguzmandg.github.io/century21Nagy-administracion/ . Las claves antiguas del borrador local se conservan por compatibilidad. Los PDF de liquidaciones anteriores se conservan como fueron guardados; las nuevas usan la plantilla Century 21 Nagy.
