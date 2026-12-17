import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initial,calculate,validate,restoreConfiguration,unitMoney} from '../src/model.js';
import {saveSettlement,readHistory,deleteSettlement} from '../src/history.js';
import {createPdf} from '../src/pdf.js';
import {PDFDocument} from 'pdf-lib';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/reference-december2026.json',import.meta.url)));
test('all 24 units match original PDF amounts and discounts exactly',()=>{
 const actual=calculate(initial);assert.equal(actual.total,fixture.total);assert.equal(actual.rows.length,24);
 for(const expected of fixture.rows){const row=actual.rows.find(r=>r.id===expected.id);assert.equal(row.name,expected.name);assert.equal(row.rooms,expected.rooms);assert.equal(row.amount,expected.amount,`UF ${row.id}: full precision amount`);assert.equal(row.discounted,expected.discounted,`UF ${row.id}: discounted amount`);}
 assert.match(unitMoney(actual.rows[0].amount,1),/83\.795,2954/);
 assert.match(unitMoney(actual.rows[16].amount,2),/104\.742,611/);
});
test('changing expenses scales the reference amounts instead of normalizing them',()=>{let s=structuredClone(initial);s.expenses.forEach(e=>e.amount*=2);const data=calculate(s);assert.equal(data.total,4022142);assert.equal(data.rows[0].amount,167590.5908);assert.equal(data.rows[0].discounted,159211.06);assert.equal(data.rows[16].amount,209485.222);assert.equal(data.rows[16].discounted,199010.96);});
test('zero expenses and editable discount round directly from full precision',()=>{const s=structuredClone(initial);s.discount=0;let data=calculate(s);assert.equal(data.rows[0].discounted,83795.30);assert.equal(data.rows[16].discounted,104742.61);s.discount=10;assert.equal(calculate(s).rows[0].discounted,75415.77);s.discount=100;assert.ok(calculate(s).rows.every(r=>r.discounted===0));s.expenses.forEach(e=>e.amount=0);assert.ok(calculate(s).rows.every(r=>r.amount===0&&r.discounted===0));});
test('old drafts retain names, expenses and benefit with fixed unit types',()=>{const s=structuredClone(initial);s.twoWeight=2;s.units[0].rooms=2;s.units[0].name='Nuevo titular';s.discount=7;s.expenses[0].amount=50;assert.throws(()=>validate(s));const restored=restoreConfiguration(s);assert.equal(restored.units[0].rooms,1);assert.equal(restored.twoWeight,1.25);assert.equal(restored.units[0].name,'Nuevo titular');assert.equal(restored.discount,7);assert.equal(restored.expenses[0].amount,50);});
test('saved records reopen with the exact reference calculation',()=>{const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};let draft=structuredClone(initial);saveSettlement(storage,draft);draft.expenses[0].amount=1;saveSettlement(storage,draft);assert.equal(readHistory(storage).length,2);const original=readHistory(storage)[1].state;assert.equal(calculate(original).rows[0].discounted,79605.53);assert.equal(calculate(original).rows[16].discounted,99505.48);assert.equal(saveSettlement(storage,draft).duplicate,true);assert.equal(readHistory(storage).length,2);});
test('storage failures are reported',()=>{const storage={getItem:()=>null,setItem:()=>{throw Error('QuotaExceededError');}};assert.throws(()=>saveSettlement(storage,initial));});
test('reference PDF is one A4 page',async()=>{const pdf=await PDFDocument.load(await createPdf(initial));assert.equal(pdf.getPageCount(),1);assert.equal(pdf.getPages()[0].getWidth(),595.2);assert.equal(pdf.getAuthor(),'Century 21 Nagy · Administración de consorcios');});

test('deletion requires the exact confirmation and removes only the selected settlement',()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const original=saveSettlement(storage,initial).entry;const next=structuredClone(initial);next.period='2027-01';const second=saveSettlement(storage,next).entry;
 const before=JSON.stringify(readHistory(storage));
 for(const word of ['', 'borra','BORRAR',' borrar ']){assert.throws(()=>deleteSettlement(storage,original.id,word));assert.equal(JSON.stringify(readHistory(storage)),before);}
 assert.throws(()=>deleteSettlement(storage,'missing','borrar'));assert.equal(JSON.stringify(readHistory(storage)),before);
 deleteSettlement(storage,original.id,'borrar');assert.deepEqual(readHistory(storage).map(e=>e.id),[second.id]);
 storage.setItem=()=>{throw Error('Storage unavailable');};assert.throws(()=>deleteSettlement(storage,second.id,'borrar'));assert.equal(readHistory(storage)[0].id,second.id);
});
