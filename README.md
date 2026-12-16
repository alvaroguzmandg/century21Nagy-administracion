# sof-ia-administracion

Herramienta pública y gratuita para cargar gastos, repartir expensas entre 24 unidades funcionales y descargar una liquidación PDF A4 para imprimir. Basada en el modelo de diciembre de 2026, con gastos de noviembre.

- Ocho rubros y 24 unidades precargadas. Los titulares se pueden editar.
- Tipologías fijas: 18 monoambientes (coeficiente 1) y 6 dos ambientes (coeficiente 1,25).
- El total se divide por la suma de coeficientes (25,5). El original dividía por 24 y luego incrementaba los dos ambientes, cobrando un 6,25% adicional. La herramienta conserva la proporción y corrige ese exceso.
- Cálculo en centavos; distribución de restos por mayor fracción, desempate por orden de unidad. La suma de las unidades coincide con los gastos.
- Beneficio editable por pago en término: porcentaje y día límite exclusivo. El modelo aplica 5% a los pagos anteriores al día 10.
- PDF de una página, con tablas de gastos y unidades, total destacado y columna con el importe final con descuento. Sin textos promocionales.
- Guardado automático del borrador y registro mediante «Guardar liquidación». Cada registro es una copia independiente con fecha de guardado. Se puede abrir o descargar su PDF. Guardar dos veces la misma liquidación no duplica el registro.
- El registro utiliza localStorage del navegador, sin cuentas ni backend. No se sincroniza entre dispositivos y se elimina al borrar los datos del sitio. Si el guardado falla, la interfaz lo informa y conserva el registro anterior. Cambiar el borrador no modifica los registros guardados.
- Los borradores de la versión anterior conservan nombres, gastos y descuento; se restauran las tipologías y coeficientes definidos.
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
