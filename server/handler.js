const send=(res,status,body)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(body));};
async function readBody(req){
 let body=req.body;if(body===undefined){let size=0,chunks=[];for await(const chunk of req){size+=Buffer.byteLength(chunk);if(size>65536)throw Object.assign(Error('La liquidación supera el tamaño permitido.'),{status:413});chunks.push(Buffer.from(chunk));}body=Buffer.concat(chunks).toString('utf8');}
 if(Buffer.byteLength(typeof body==='string'?body:JSON.stringify(body))>65536)throw Object.assign(Error('La liquidación supera el tamaño permitido.'),{status:413});
 try{const parsed=typeof body==='string'?JSON.parse(body):body;if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error();return parsed;}catch{throw Object.assign(Error('Datos inválidos.'),{status:400});}
}
export function createHandler(archive){return async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Expose-Headers','Content-Disposition');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='OPTIONS'){res.statusCode=204;res.end();return;}
 try{
  const url=new URL(req.url,'https://sof-ia-administracion-alvaroguzmandgs-projects.vercel.app'),id=url.searchParams.get('id');
  if(req.method==='GET'){
   if(!id){send(res,200,{entries:await archive.list()});return;}
   const entry=await archive.get(id);
   if(url.searchParams.get('format')==='pdf'){res.statusCode=200;res.setHeader('Content-Type','application/pdf');res.setHeader('Content-Disposition',`attachment; filename="expensas-${entry.state.period}.pdf"`);res.end(Buffer.from(entry.pdfBase64,'base64'));return;}
   send(res,200,{entry:{id:entry.id,savedAt:entry.savedAt,state:entry.state}});return;
  }
  if(req.method==='POST'){const body=await readBody(req);let result;try{result=await archive.save(body.state,body.savedAt);}catch(error){if(!error.status&&/inválid|Revisá/.test(error.message))error.status=400;throw error;}send(res,result.duplicate?200:201,result);return;}
  if(req.method==='DELETE'){const body=await readBody(req);await archive.remove(id,body.confirmation);send(res,200,{deleted:true});return;}
  res.setHeader('Allow','GET, POST, DELETE, OPTIONS');send(res,405,{error:'Método no permitido.'});
 }catch(error){const status=error.status||503;send(res,status,{error:status<500?error.message:'El servidor no pudo completar la operación. Intentá nuevamente.'});}
};}
