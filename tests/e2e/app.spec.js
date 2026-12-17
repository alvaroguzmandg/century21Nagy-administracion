import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {initial} from '../../src/model.js';
test.beforeEach(async({request})=>{await request.post('/__test/reset-archive');});
test('save and reopen independent settlements, editable benefit and fixed unit types',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
 await expect(page.locator('#total')).toContainText('2.011.071,00');
 await expect(page.locator('.paper-total')).toHaveCSS('background-color','rgb(23, 23, 23)');
 await page.getByRole('button',{name:'Guardar liquidación',exact:true}).click();
 await expect(page.locator('.history-row')).toHaveCount(1);
 await page.getByRole('spinbutton',{name:'LIMPIEZA',exact:true}).fill('400000');
 await expect(page.locator('#total')).toContainText('2.061.071,00');
 await page.getByRole('button',{name:'Guardar liquidación',exact:true}).click();
 await expect(page.locator('.history-row')).toHaveCount(2);
 await page.getByRole('button',{name:'Guardar liquidación',exact:true}).click();
 await expect(page.locator('.history-row')).toHaveCount(2);
 await page.reload();await expect(page.locator('.history-row')).toHaveCount(2);
 await page.locator('.history-row').last().getByRole('button',{name:'Abrir',exact:true}).click();
 await expect(page.locator('#total')).toContainText('2.011.071,00');
 await expect(page.getByRole('spinbutton',{name:'LIMPIEZA',exact:true})).toHaveValue('350000');
 await page.getByRole('tab',{name:'Unidades'}).click();await expect(page.locator('.unit-row')).toHaveCount(24);
 await expect(page.locator('.unit-row select')).toHaveCount(0);await expect(page.locator('.unit-type').nth(16)).toHaveText('Dos ambientes');
 await page.locator('#name-0').fill('Titular actualizado');await page.locator('#save-draft').click();await expect(page.locator('#save-state')).toHaveText('Cambios guardados');await page.reload();await page.getByRole('tab',{name:'Unidades'}).click();await expect(page.locator('#name-0')).toHaveValue('Titular actualizado');
 await page.getByRole('tab',{name:'Descuento'}).click();await expect(page.locator('#twoWeight,#payment-date')).toHaveCount(0);
 await page.locator('#discount').fill('10');await page.locator('#deadlineDay').fill('15');
 await expect(page.locator('.paper-note')).toContainText('día 15');await expect(page.locator('.paper-note')).toContainText('10%');
 const dl=page.waitForEvent('download');await page.locator('#download').click();expect((await dl).suggestedFilename()).toBe('expensas-2026-12.pdf');
 const historyDl=page.waitForEvent('download');await page.locator('.history-row').last().getByRole('button',{name:'Descargar PDF'}).click();expect((await historyDl).suggestedFilename()).toBe('expensas-2026-12.pdf');
 expect(errors).toEqual([]);await page.screenshot({path:'test-results/desktop.png',fullPage:true});
});
test('mobile layout and removed text',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('heading',{name:'Liquidación de expensas',exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);await expect(page.locator('body')).not.toContainText('Tus cuentas');await expect(page.locator('body')).not.toContainText('Expensas claras');await expect(page.locator('#import,#export')).toHaveCount(0);await page.screenshot({path:'test-results/mobile.png',fullPage:true});});

test('all units display the exact reference PDF values after loading and reopening',async({page})=>{
 const fixture=JSON.parse(readFileSync(new URL('../fixtures/reference-december2026.json',import.meta.url)));
 await page.goto('/');
 for(const [i,row] of fixture.rows.entries()){
  const cells=page.locator('.paper-units tbody tr').nth(i).locator('td');
  await expect(cells.nth(0)).toHaveText(row.id);
  await expect(cells.nth(3)).toHaveText(new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:2,maximumFractionDigits:row.rooms===1?4:3}).format(row.amount));
  await expect(cells.nth(4)).toHaveText(new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:2}).format(row.discounted));
 }
 await page.locator('#save-settlement').click();await expect(page.locator('.history-row')).toHaveCount(1);await page.reload();await page.locator('.history-row button[data-open]').click();
 await expect(page.locator('.paper-units tbody tr').first()).toContainText('79.605,53');
 await expect(page.locator('.paper-units tbody tr').nth(16)).toContainText('99.505,48');
});

test('delete a chosen settlement only after typing borrar, with cancellation and persistence',async({page})=>{
 await page.goto('/');await page.locator('#save-settlement').click();await expect(page.locator('.history-row')).toHaveCount(1);
 await page.getByRole('spinbutton',{name:'LIMPIEZA',exact:true}).fill('400000');await page.locator('#save-draft').click();await expect(page.locator('#save-state')).toHaveText('Cambios guardados');await page.locator('#save-settlement').click();
 await expect(page.locator('.history-row')).toHaveCount(2);
 const original=page.locator('.history-row').last();await original.getByRole('button',{name:'Eliminar',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Eliminar liquidación'}),input=dialog.getByLabel('Palabra de confirmación'),confirm=dialog.getByRole('button',{name:'Eliminar liquidación',exact:true});
 await expect(dialog).toBeVisible();await expect(input).toBeFocused();await expect(confirm).toBeDisabled();await expect(dialog.locator('#delete-entry')).toContainText('2.011.071,00');
 await input.fill('borra');await expect(confirm).toBeDisabled();await input.fill('BORRAR');await expect(confirm).toBeDisabled();await input.fill('borrar');await expect(confirm).toBeEnabled();
 await dialog.getByRole('button',{name:'Cancelar'}).click();await expect(dialog).not.toBeVisible();await expect(page.locator('.history-row')).toHaveCount(2);
 await original.getByRole('button',{name:'Eliminar',exact:true}).click();await expect(input).toHaveValue('');await expect(confirm).toBeDisabled();await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();
 await original.getByRole('button',{name:'Eliminar',exact:true}).click();await input.fill('borrar');await confirm.click();
 await expect(dialog).not.toBeVisible();await expect(page.locator('.history-row')).toHaveCount(1);await expect(page.locator('.history-row')).toContainText('2.061.071,00');await expect(page.locator('#total')).toContainText('2.061.071,00');
 await page.reload();await expect(page.locator('.history-row')).toHaveCount(1);await expect(page.locator('#total')).toContainText('2.061.071,00');
 const dl=page.waitForEvent('download');await page.locator('#download').click();expect((await dl).suggestedFilename()).toBe('expensas-2026-12.pdf');
 await page.setViewportSize({width:390,height:844});await page.locator('.history-row').getByRole('button',{name:'Eliminar',exact:true}).click();await expect(dialog).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 await page.screenshot({path:'test-results/delete-mobile.png',fullPage:true});await input.fill('borrar');await input.press('Enter');await expect(dialog).not.toBeVisible();await expect(page.locator('.history-empty')).toHaveText('Todavía no guardaste liquidaciones.');await page.reload();await expect(page.locator('.history-row')).toHaveCount(0);
});

test('server archive survives cleared browser data and is visible in a fresh device context',async({page,browser})=>{
 await page.goto('/');await page.locator('#save-settlement').click();await expect(page.locator('.history-row')).toHaveCount(1);
 await page.evaluate(()=>localStorage.clear());await page.reload();await expect(page.locator('.history-row')).toHaveCount(1);
 const otherContext=await browser.newContext(),other=await otherContext.newPage();try{await other.goto('http://127.0.0.1:5173/');await expect(other.locator('.history-row')).toHaveCount(1);await other.locator('.history-row').getByRole('button',{name:'Abrir',exact:true}).click();await expect(other.locator('.paper-units tbody tr').first()).toContainText('79.605,53');}finally{await otherContext.close();}
});
test('previous browser records can be moved to the shared server archive',async({page})=>{
 const fixture=JSON.parse(readFileSync(new URL('../fixtures/reference-december2026.json',import.meta.url)));await page.goto('/');
 const state=structuredClone(initial);expect(state.expenses.reduce((sum,e)=>sum+e.amount,0)).toBe(fixture.total);
 await page.evaluate(state=>localStorage.setItem('sof-ia-administracion-history-v1',JSON.stringify([{id:'legacy',savedAt:'2026-12-01T12:00:00Z',state}])),state);
 await page.reload();await expect(page.locator('#migrate-history')).toBeVisible();await page.locator('#migrate-history').click();await expect(page.locator('.history-row')).toHaveCount(1);await expect(page.locator('#migrate-history')).toHaveCount(0);await page.evaluate(()=>localStorage.clear());await page.reload();await expect(page.locator('.history-row')).toHaveCount(1);
});
