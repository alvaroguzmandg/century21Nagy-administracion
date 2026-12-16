import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {PDFDocument} from 'pdf-lib';
import {createArchive} from '../server/archive.js';
import {createHandler} from '../server/handler.js';
import {memoryBlob} from '../server/memory-blob.js';
import {initial} from '../src/model.js';
test('server archive persists independently of client and stores the original PDF',async()=>{
 const blob=memoryBlob(),archive=createArchive(blob);const saved=await archive.save(initial);const otherClient=createArchive(blob);
 const entries=await otherClient.list();assert.equal(entries.length,1);assert.equal(entries[0].id,saved.entry.id);
 const record=await otherClient.get(saved.entry.id);const pdf=await PDFDocument.load(Buffer.from(record.pdfBase64,'base64'));assert.equal(pdf.getPageCount(),1);assert.equal(pdf.getTitle(),'Liquidación de expensas diciembre de 2026');assert.equal((await otherClient.save(initial)).duplicate,true);assert.equal(blob.files.size,1);
 const changed=structuredClone(initial);changed.expenses[0].amount=1;await otherClient.save(changed);assert.equal((await archive.get(saved.entry.id)).state.expenses[0].amount,156871);
});
test('concurrent identical saves deduplicate without overwriting the saved record',async()=>{
 const blob=memoryBlob(),archive=createArchive(blob),results=await Promise.all([archive.save(initial),archive.save(initial)]);assert.equal(blob.files.size,1);assert.equal(results.filter(r=>r.duplicate).length,1);
});
test('server deletion requires borrar and preserves unrelated records',async()=>{
 const blob=memoryBlob(),archive=createArchive(blob),a=await archive.save(initial),changed=structuredClone(initial);changed.period='2027-01';const b=await archive.save(changed);
 await assert.rejects(()=>archive.remove(a.entry.id,'borra'),{status:400});assert.equal((await archive.list()).length,2);await archive.remove(a.entry.id,'borrar');assert.deepEqual((await archive.list()).map(e=>e.id),[b.entry.id]);await assert.rejects(()=>archive.get('../../etc/passwd'),{status:400});
});
test('HTTP endpoints validate input, share records across clients, and serve saved PDF',async()=>{
 const archive=createArchive(memoryBlob()),server=createServer(createHandler(archive));await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/api/settlements`;
 try{
  let response=await fetch(url,{method:'OPTIONS'});assert.equal(response.status,204);assert.equal(response.headers.get('access-control-allow-origin'),'*');
  response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:initial})});assert.equal(response.status,201);const {entry}=await response.json();
  response=await fetch(url);assert.equal((await response.json()).entries[0].id,entry.id);assert.equal(response.headers.get('cache-control'),'no-store');
  response=await fetch(`${url}?id=${entry.id}&format=pdf`);assert.equal(response.headers.get('content-type'),'application/pdf');assert.match(response.headers.get('content-disposition'),/expensas-2026-12.pdf/);assert.equal((await PDFDocument.load(await response.arrayBuffer())).getPageCount(),1);
  response=await fetch(url,{method:'POST',body:JSON.stringify({state:{}})});assert.equal(response.status,400);
  response=await fetch(url,{method:'POST',body:'x'.repeat(65537)});assert.equal(response.status,413);
  response=await fetch(`${url}?id=${entry.id}`,{method:'DELETE',body:JSON.stringify({confirmation:'borrar'})});assert.equal(response.status,200);assert.equal((await (await fetch(url)).json()).entries.length,0);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
test('failed server writes do not claim a successful save',async()=>{
 const blob=memoryBlob();blob.put=async()=>{throw Error('Storage offline');};const archive=createArchive(blob);await assert.rejects(()=>archive.save(initial),/Storage offline/);assert.equal((await archive.list()).length,0);
});
