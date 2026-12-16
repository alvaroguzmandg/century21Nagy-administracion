# sof-ia-administracion

Herramienta pública y gratuita para cargar gastos, repartir expensas entre 24 unidades funcionales y descargar una liquidación PDF A4 para imprimir. Basada en el modelo de diciembre de 2026, con gastos de noviembre.

- Ocho rubros y 24 unidades precargadas, con titulares y tipologías editables.
- 18 monoambientes (coeficiente 1) y 6 dos ambientes (coeficiente 1,25). Se puede elegir coeficiente 2.
- El total se divide por la suma de coeficientes (25,5 en el modelo). El PDF original dividía por 24 y luego incrementaba los dos ambientes: cobraba un 6,25% de más. Esta herramienta conserva la proporción y corrige ese exceso.
- Cálculo en centavos y distribución de restos por mayor fracción, desempate por orden de unidad. La suma de las unidades coincide con los gastos; puede haber diferencias de un centavo entre unidades de igual tipo.
- Descuento del 5% para pagos dentro del mes de liquidación y anteriores al día 10. Porcentaje y día editables. La columna celeste muestra el importe final con descuento.
- PDF de una página que conserva la estructura, tablas y columna celeste del modelo e integra la nota del descuento. Importes con dos decimales. Tipografía Helvetica en lugar de Aptos Narrow del archivo de referencia.
- Guardado local automático, importación/exportación de copias JSON, sin cuentas ni servidor. Cada navegador tiene su propia carga; no hay sincronización entre dispositivos.
- El período de gastos se guarda como dato de trabajo. El encabezado del PDF usa el mes de liquidación, igual que el modelo.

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

Publicado en GitHub Pages desde la carpeta `docs` de `main`. Para actualizar: ejecutar `npm ci` y `npm run build`, luego confirmar y subir los cambios de código y de `docs`. No necesita secretos ni backend. Los nombres precargados y la tipología son datos del modelo público solicitado; los cambios que hace cada visitante permanecen en su dispositivo. Google Fonts provee las fuentes de la interfaz; el PDF se genera enteramente en el navegador y no transmite los datos de la liquidación.
