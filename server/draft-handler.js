import {readBody,send} from './handler.js';
export function createDraftHandler(store){return async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, PUT, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='OPTIONS'){res.statusCode=204;res.end();return;}
 try{
  if(req.method==='GET'){send(res,200,{draft:await store.get()});return;}
  if(req.method==='PUT'){const body=await readBody(req);send(res,200,{draft:await store.save(body.state,body.baseRevision)});return;}
  res.setHeader('Allow','GET, PUT, OPTIONS');send(res,405,{error:'Método no permitido.'});
 }catch(error){const status=error.status||503;send(res,status,{error:status<500?error.message:'No se pudo guardar o cargar el borrador del servidor. Intentá nuevamente.'});}
};}
