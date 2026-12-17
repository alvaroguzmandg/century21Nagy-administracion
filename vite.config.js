import {defineConfig} from 'vite';
import {createArchive} from './server/archive.js';
import {createHandler} from './server/handler.js';
import {createDraftStore} from './server/draft.js';
import {createDraftHandler} from './server/draft-handler.js';
import {memoryBlob} from './server/memory-blob.js';
export default defineConfig({plugins:[{name:'local-archive',configureServer(server){
 const blob=memoryBlob(),handler=createHandler(createArchive(blob));
 if(process.env.SOFIA_TEST_MODE==='1')server.middlewares.use('/__test/reset-archive',(req,res)=>{blob.files.clear();res.end('ok');});
 server.middlewares.use('/api/draft',(req,res)=>createDraftHandler(createDraftStore(blob))(req,res));
 server.middlewares.use('/api/settlements',(req,res)=>handler(req,res));
}}]});
