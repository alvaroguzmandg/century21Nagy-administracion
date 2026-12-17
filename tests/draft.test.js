import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {initial} from '../src/model.js';
import {createDraftStore} from '../server/draft.js';
import {createDraftHandler} from '../server/draft-handler.js';
import {memoryBlob} from '../server/memory-blob.js';
test('shared draft persists every editable field between independent clients',async()=>{
 const blob=memoryBlob(),a=createDraftStore(blob),b=createDraftStore(blob);assert.equal(await a.get(),null);
 const state=structuredClone(initial);state.period='2027-01';state.expensesPeriod='2026-12';state.discount=8;state.deadlineDay=15;state.units[3].name='Nuevo titular';state.expenses[0].amount=123.45;
 const saved=await a.save(state,null),loaded=await b.get();assert.deepEqual(loaded,saved);assert.deepEqual(loaded.state,state);assert.ok(saved.revision);assert.equal((await a.save(state,saved.revision)).revision,saved.revision);
});
test('concurrent edits to different expenses merge without losing either person’s work',async()=>{
 const blob=memoryBlob(),store=createDraftStore(blob),base=await store.save(initial,null),a=structuredClone(base.state),b=structuredClone(base.state);a.expenses[0].amount=10;b.expenses[4].amount=20;
 await Promise.all([store.save(a,base.revision),createDraftStore(blob).save(b,base.revision)]);const saved=await store.get();assert.equal(saved.state.expenses[0].amount,10);assert.equal(saved.state.expenses[4].amount,20);
});
test('concurrent first saves merge separate fields using the initial model as base',async()=>{
 const store=createDraftStore(memoryBlob()),a=structuredClone(initial),b=structuredClone(initial);a.discount=8;b.units[0].name='Nombre compartido';await Promise.all([store.save(a,null),store.save(b,null)]);const current=await store.get();assert.equal(current.state.discount,8);assert.equal(current.state.units[0].name,'Nombre compartido');
});
test('same-field conflicts and cross-month stale edits never overwrite newer data',async()=>{
 const store=createDraftStore(memoryBlob()),base=await store.save(initial,null),a=structuredClone(initial),b=structuredClone(initial);a.expenses[0].amount=10;b.expenses[0].amount=20;await store.save(a,base.revision);await assert.rejects(()=>store.save(b,base.revision),{status:409});assert.equal((await store.get()).state.expenses[0].amount,10);
 const previous=await store.get(),next=structuredClone(previous.state);next.period='2027-01';await store.save(next,previous.revision);const stale=structuredClone(previous.state);stale.expenses[4].amount=100;await assert.rejects(()=>store.save(stale,previous.revision),{status:409});assert.equal((await store.get()).state.period,'2027-01');
});
test('failed writes keep the last saved draft intact',async()=>{
 const blob=memoryBlob(),store=createDraftStore(blob),original=await store.save(initial,null),oldPut=blob.put;blob.put=async(path,...rest)=>{if(path==='draft/current.json')throw Error('Storage unavailable');return oldPut(path,...rest);};const next=structuredClone(initial);next.discount=10;await assert.rejects(()=>store.save(next,original.revision),/Storage unavailable/);assert.deepEqual(await store.get(),original);
});
test('draft HTTP API validates revisions, supports PUT across origins, and reports conflicts',async()=>{
 const store=createDraftStore(memoryBlob()),server=createServer(createDraftHandler(store));await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/api/draft`;
 try{
  let response=await fetch(url,{method:'OPTIONS'});assert.match(response.headers.get('access-control-allow-methods'),/PUT/);response=await fetch(url);assert.deepEqual(await response.json(),{draft:null});
  response=await fetch(url,{method:'PUT',body:JSON.stringify({state:initial,baseRevision:null})});assert.equal(response.status,200);const {draft}=await response.json();assert.equal((await(await fetch(url)).json()).draft.revision,draft.revision);
  response=await fetch(url,{method:'PUT',body:JSON.stringify({state:initial})});assert.equal(response.status,400);
  response=await fetch(url,{method:'PUT',body:JSON.stringify({state:initial,baseRevision:'../../etc/passwd'})});assert.equal(response.status,400);
  response=await fetch(url,{method:'PUT',body:JSON.stringify({state:{},baseRevision:null})});assert.equal(response.status,400);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
