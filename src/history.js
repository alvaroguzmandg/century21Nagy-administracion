import {restoreConfiguration} from './model.js';
export const historyKey='sof-ia-administracion-history-v1';
export function readHistory(storage){
 const raw=storage.getItem(historyKey);if(!raw)return [];
 const entries=JSON.parse(raw);if(!Array.isArray(entries))throw Error('El registro guardado no es válido.');
 return entries.map(entry=>{if(typeof entry.id!=='string'||!Number.isFinite(Date.parse(entry.savedAt)))throw Error('Una liquidación guardada no es válida.');return {...entry,state:restoreConfiguration(entry.state)};});
}
export function saveSettlement(storage,state){
 const snapshot=restoreConfiguration(state),entries=readHistory(storage);
 const existing=entries.find(e=>JSON.stringify(e.state)===JSON.stringify(snapshot));
 if(existing)return {entry:existing,duplicate:true,entries};
 const entry={id:crypto.randomUUID(),savedAt:new Date().toISOString(),state:snapshot};
 entries.unshift(entry);storage.setItem(historyKey,JSON.stringify(entries));
 return {entry,duplicate:false,entries};
}
