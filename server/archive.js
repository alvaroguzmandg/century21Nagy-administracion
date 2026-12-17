import {createHash} from 'node:crypto';
import {restoreConfiguration} from '../src/model.js';
import {createPdf} from '../src/pdf.js';
import {documentTemplateId} from '../src/brand.js';
export function canonicalSnapshot(input){
 let s;try{s=restoreConfiguration(input);}catch{throw Object.assign(Error('Datos de liquidación inválidos.'),{status:400});}
 return {version:1,period:s.period,expensesPeriod:s.expensesPeriod,discount:s.discount,deadlineDay:s.deadlineDay,twoWeight:1.25,expenses:s.expenses.map(e=>({name:e.name,amount:e.amount})),units:s.units.map(u=>({id:u.id,name:u.name,rooms:u.rooms}))};
}
export function createArchive(blob){
 const validId=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
 const path=id=>{if(!validId(id))throw Object.assign(Error('Liquidación inválida.'),{status:400});return `settlements/${id}.json`;};
 const read=async id=>{const result=await blob.get(path(id),{access:'private',useCache:false});if(!result)return null;return new Response(result.stream).json();};
 const publicEntry=({id,savedAt,state})=>({id,savedAt,state});
 return {
  async list(){
   const entries=[];let cursor;
   do{const page=await blob.list({prefix:'settlements/',limit:1000,...(cursor?{cursor}:{})});
    for(let offset=0;offset<page.blobs.length;offset+=8){const batch=await Promise.all(page.blobs.slice(offset,offset+8).map(async b=>{const id=b.pathname.slice('settlements/'.length,-5);return validId(id)?read(id):null;}));entries.push(...batch.filter(Boolean).map(publicEntry));}
    cursor=page.hasMore?page.cursor:undefined;
   }while(cursor);
   return entries.sort((a,b)=>b.savedAt.localeCompare(a.savedAt)||a.id.localeCompare(b.id));
  },
  async get(id){const entry=await read(id);if(!entry)throw Object.assign(Error('No se encontró la liquidación.'),{status:404});return entry;},
  async save(input,savedAt){
   const state=canonicalSnapshot(input),id=createHash('sha256').update(JSON.stringify({template:documentTemplateId,state})).digest('hex');
   const existing=await read(id);if(existing)return {entry:publicEntry(existing),duplicate:true};
   const date=savedAt===undefined?new Date():new Date(savedAt);if(!Number.isFinite(date.getTime())||date.getTime()>Date.now()+60000)throw Object.assign(Error('Fecha de guardado inválida.'),{status:400});
   const entry={id,savedAt:date.toISOString(),state,pdfBase64:Buffer.from(await createPdf(state)).toString('base64')};
   try{await blob.put(path(id),JSON.stringify(entry),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});}
   catch(error){const concurrent=await read(id);if(concurrent)return {entry:publicEntry(concurrent),duplicate:true};throw error;}
   return {entry:publicEntry(entry),duplicate:false};
  },
  async remove(id,confirmation){if(confirmation!=='borrar')throw Object.assign(Error('Escribí borrar para confirmar.'),{status:400});await this.get(id);await blob.del(path(id));}
 };
}
