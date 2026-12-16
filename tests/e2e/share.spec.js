import {test,expect} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
import {readFile} from 'node:fs/promises';
test('WhatsApp and mail fallback download the PDF and prepare a message',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});});
 await page.goto('/');await page.locator('#share').click();const dialog=page.getByRole('dialog',{name:'Compartir liquidación'});await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('link',{name:'WhatsApp',exact:true})).toHaveAttribute('href',/^https:\/\/wa.me\/\?text=/);
 await expect(dialog.getByRole('link',{name:'Mail',exact:true})).toHaveAttribute('href',/^mailto:\?subject=/);
 await expect(page.locator('#share-file')).toBeHidden();await expect(page.locator('#share-description')).toContainText('Adjuntalo al mensaje');
 await page.evaluate(()=>{for(const id of ['share-whatsapp','share-mail'])document.getElementById(id).addEventListener('click',e=>e.preventDefault());});
 for(const id of ['share-whatsapp','share-mail']){const dl=page.waitForEvent('download');await page.locator('#'+id).click();const file=await dl;expect(file.suggestedFilename()).toBe('expensas-2026-12.pdf');const pdf=await PDFDocument.load(await readFile(await file.path()));expect(pdf.getPageCount()).toBe(1);expect(pdf.getTitle()).toContain('diciembre de 2026');}
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);await page.screenshot({path:'test-results/share-mobile.png',fullPage:true});await page.locator('#close-share').click();
 await page.locator('#save-settlement').click();await page.locator('#period').fill('2027-01');await page.locator('[data-share]').click();await expect(page.locator('#share-period')).toHaveText('diciembre de 2026');await expect(page.locator('#share-mail')).toHaveAttribute('href',/2026/);
});
test('native sharing includes the PDF and runs within the button activation',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'canShare',{value:({files})=>files.length===1&&files[0].type==='application/pdf',configurable:true});
  Object.defineProperty(navigator,'share',{value:async({files,title,text})=>{window.shared={name:files[0].name,type:files[0].type,size:files[0].size,title,text,active:navigator.userActivation.isActive};},configurable:true});
 });
 await page.goto('/');await page.locator('#share').click();await expect(page.locator('#share-file')).toBeVisible();await page.locator('#share-file').click();await expect(page.locator('#share-dialog')).not.toBeVisible();
 const shared=await page.evaluate(()=>window.shared);expect(shared.name).toBe('expensas-2026-12.pdf');expect(shared.type).toBe('application/pdf');expect(shared.size).toBeGreaterThan(1000);expect(shared.active).toBe(true);expect(shared.text).toContain('diciembre de 2026');
});
test('cancel and sharing failure preserve the fallback and the settlement',async({page})=>{
 await page.addInitScript(()=>{
  window.shareError='AbortError';Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true});Object.defineProperty(navigator,'share',{value:async()=>{throw new DOMException('Share failed',window.shareError);},configurable:true});
 });
 await page.goto('/');await page.locator('#share').click();await page.locator('#share-file').click();await expect(page.locator('#share-dialog')).toBeVisible();await expect(page.locator('#share-error')).toBeHidden();
 await page.evaluate(()=>window.shareError='NotAllowedError');await page.locator('#share-file').click();await expect(page.locator('#share-error')).toContainText('Podés usar WhatsApp o Mail');await expect(page.locator('#share-file')).toBeEnabled();await page.keyboard.press('Escape');
 await expect(page.locator('.paper-units tbody tr').first()).toContainText('79.605,53');await page.locator('#share').click();await expect(page.locator('#share-error')).toBeHidden();
});
