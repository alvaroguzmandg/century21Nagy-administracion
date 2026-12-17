const base=import.meta.env.DEV?'':(import.meta.env.VITE_ARCHIVE_URL||'https://century21nagy-administracion.vercel.app');
async function request(options={}){
 let response;try{response=await fetch(base+'/api/draft',{...options,cache:'no-store',headers:{'Content-Type':'application/json'}});}catch{throw Error('No se pudo conectar con el servidor. Intentá guardar nuevamente.');}
 const body=await response.json().catch(()=>null);
 if(!response.ok)throw Object.assign(Error(body?.error||'No se pudo conectar con el borrador del servidor.'),{status:response.status});
 if(!body||!Object.hasOwn(body,'draft'))throw Error('No se pudo leer el borrador del servidor. Intentá nuevamente.');
 return body.draft;
}
export const loadDraft=()=>request();
export const saveDraft=(state,baseRevision)=>request({method:'PUT',body:JSON.stringify({state,baseRevision})});
