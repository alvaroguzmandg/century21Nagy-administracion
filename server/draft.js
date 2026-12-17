import {randomUUID} from 'node:crypto';
import {initial} from '../src/model.js';
import {canonicalSnapshot} from './snapshot.js';
const fields=[['period'],['expensesPeriod'],['discount'],['deadlineDay'],...initial.expenses.flatMap((_,i)=>[['expenses',i,'name'],['expenses',i,'amount']]),...initial.units.map((_,i)=>['units',i,'name'])];
const value=(state,path)=>path.reduce((item,key)=>item[key],state);
const assign=(state,path,v)=>{const parent=path.slice(0,-1).reduce((item,key)=>item[key],state);parent[path.at(-1)]=v;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function merge(base,ours,current){
 const merged=structuredClone(current),conflicts=[];
 // A month change must not absorb edits made for a different liquidation month.
 if((ours.period!==base.period&&current.period!==ours.period&&!equal(current,base))||(current.period!==base.period&&ours.period!==current.period&&!equal(ours,base)))conflicts.push('period');
 for(const path of fields){const before=value(base,path),mine=value(ours,path),theirs=value(current,path);if(mine===before)continue;if(theirs!==before&&mine!==theirs)conflicts.push(path.join('.'));else assign(merged,path,mine);}
 if(conflicts.length)throw Object.assign(Error('Otra persona cambió los mismos datos. Cargá los gastos actualizados antes de continuar.'),{status:409});
 return canonicalSnapshot(merged);
}
export function createDraftStore(blob){
 const pointerPath='draft/current.json';
 const revisionPath=revision=>{if(typeof revision!=='string'||!/^[a-f0-9-]{36}$/.test(revision))throw Object.assign(Error('Versión de borrador inválida.'),{status:400});return `draft/versions/${revision}.json`;};
 const readJson=async path=>{const result=await blob.get(path,{access:'private',useCache:false});if(!result)return null;return {data:await new Response(result.stream).json(),etag:result.blob.etag};};
 const current=async()=>{const pointer=await readJson(pointerPath);if(!pointer)return {draft:null,etag:null};const version=await readJson(revisionPath(pointer.data.revision));if(!version)throw Error('No se pudo leer el borrador guardado.');return {draft:version.data,etag:pointer.etag};};
 return {
  async get(){return (await current()).draft;},
  async save(input,baseRevision){
   if(baseRevision!==null&&typeof baseRevision!=='string')throw Object.assign(Error('Falta la versión del borrador.'),{status:400});
   const ours=canonicalSnapshot(input);let base=canonicalSnapshot(initial);
   if(baseRevision!==null){const version=await readJson(revisionPath(baseRevision));if(!version)throw Object.assign(Error('El borrador cambió. Cargá los gastos actualizados antes de continuar.'),{status:409});base=version.data.state;}
   for(let attempt=0;attempt<5;attempt++){
    const previous=await current(),latest=previous.draft?.state||canonicalSnapshot(initial);
    const state=merge(base,ours,latest);
    if(previous.draft&&equal(state,latest))return previous.draft;
    const draft={revision:randomUUID(),savedAt:new Date().toISOString(),state};const path=revisionPath(draft.revision);
    await blob.put(path,JSON.stringify(draft),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});
    try{
     if(previous.draft&&!previous.etag)throw Error('No se pudo verificar la versión actual del borrador.');
     await blob.put(pointerPath,JSON.stringify({revision:draft.revision}),{access:'private',addRandomSuffix:false,allowOverwrite:!!previous.draft,contentType:'application/json',...(previous.draft?{ifMatch:previous.etag}:{})});
     return draft;
    }catch(error){
     const newer=await current();if(newer.draft?.revision===draft.revision)return draft;
     if(newer.draft?.revision!==previous.draft?.revision)continue;
     throw error;
    }
   }
   throw Object.assign(Error('El borrador está siendo actualizado. Intentá guardar nuevamente.'),{status:409});
  }
 };
}
