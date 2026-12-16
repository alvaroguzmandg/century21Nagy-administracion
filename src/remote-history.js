const base=import.meta.env.DEV?'':(import.meta.env.VITE_ARCHIVE_URL||'https://sof-ia-administracion-alvaroguzmandgs-projects.vercel.app');
const endpoint=base+'/api/settlements';
async function request(query='',options={}){
 let response;try{response=await fetch(endpoint+query,{...options,cache:'no-store',headers:{'Content-Type':'application/json',...options.headers}});}catch{throw Error('No se pudo conectar con el servidor. Intentá nuevamente.');}
 if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||'El servidor no pudo completar la operación.');}
 return response;
}
export async function readHistory(){return (await (await request()).json()).entries;}
export async function getSettlement(id){return (await (await request('?id='+encodeURIComponent(id))).json()).entry;}
export async function saveSettlement(state,savedAt){return (await (await request('',{method:'POST',body:JSON.stringify({state,...(savedAt?{savedAt}:{})})})).json());}
export async function deleteSettlement(id,confirmation){await request('?id='+encodeURIComponent(id),{method:'DELETE',body:JSON.stringify({confirmation})});}
export async function downloadSettlement(id){const response=await request('?id='+encodeURIComponent(id)+'&format=pdf');const filename=/filename="([^"]+)"/.exec(response.headers.get('Content-Disposition')||'')?.[1]||'liquidacion.pdf';return {blob:await response.blob(),filename};}
