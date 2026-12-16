# sof-ia-administracion

Herramienta pública y gratuita para cargar gastos, repartir expensas entre 24 unidades funcionales y descargar una liquidación PDF A4 para imprimir. Basada en el modelo de diciembre de 2026, con gastos de noviembre.

- Ocho rubros y 24 unidades precargadas. Los titulares se pueden editar.
- Tipologías fijas: 18 monoambientes y 6 dos ambientes.
- Se reproducen los importes exactos del PDF de referencia: para $2.011.071 de gastos, cada monoambiente tiene $83.795,2954 y cada dos ambientes $104.742,611 antes del descuento. Con 5% de descuento resultan $79.605,53 y $99.505,48.
- Si cambian los gastos, cada importe base se multiplica por el nuevo total dividido por $2.011.071. Se usan las dos bases exactas del archivo: su proporción es aproximadamente 1:1,25 y no surge exactamente de dividir los gastos por 24. No se normalizan importes ni se fuerza el cierre contra el total: la suma de importes por unidad supera el gasto en el propio PDF. El descuento se calcula sobre el importe sin redondear, con aritmética racional y redondeo final a centavos. Se conservan hasta cuatro decimales para monoambientes y tres para dos ambientes en la columna de expensas.
- Beneficio editable por pago en término: porcentaje y día límite exclusivo. El modelo aplica 5% a los pagos anteriores al día 10.
- PDF de una página, con tablas de gastos y unidades, total destacado y columna con el importe final con descuento. Sin textos promocionales.
- Compartir desde el borrador o una liquidación guardada. En dispositivos que admiten compartir PDF, se abre el selector de aplicaciones del sistema. También hay opciones WhatsApp y Mail: descargan el PDF y abren un mensaje para adjuntarlo manualmente. El usuario elige destinatario y envía; no se publican los PDF ni se suben a un servidor. Los enlaces contienen solo un texto con el período.
- Guardado automático del borrador y registro mediante «Guardar liquidación». Cada registro es una copia independiente con fecha de guardado. Se puede abrir, descargar su PDF o eliminarlo. Eliminar requiere confirmar escribiendo exactamente «borrar»; se borra únicamente el registro elegido y se conserva el borrador actual. Guardar dos veces la misma liquidación no duplica el registro.
- El registro utiliza localStorage del navegador, sin cuentas ni backend. No se sincroniza entre dispositivos y se elimina al borrar los datos del sitio. Si el guardado falla, la interfaz lo informa y conserva el registro anterior. Cambiar el borrador no modifica los registros guardados.
- Los borradores de la versión anterior conservan nombres, gastos y descuento; se restauran las tipologías definidas y los importes se recalculan con la referencia exacta del PDF.
- El período de gastos es un dato de trabajo; el PDF indica el mes de liquidación.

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

Publicado en GitHub Pages desde `docs` de `main`. Para actualizar, ejecutar `npm ci` y `npm run build`, confirmar y subir código y `docs`. Sin secretos ni servidor. Los nombres y tipologías precargados son los del modelo solicitado. Los cambios de cada visitante quedan en su dispositivo. Google Fonts provee las fuentes de la interfaz; los PDF se generan en el navegador sin transmitir los datos de la liquidación.
