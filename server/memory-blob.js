// Only for local development and tests. Production uses @vercel/blob.
import {createHash} from 'node:crypto';
export function memoryBlob(){
 const files=new Map(),etag=content=>createHash('sha256').update(content).digest('hex');
 return {files,
  async get(path){const content=files.get(path);return content===undefined?null:{statusCode:200,stream:new Blob([content]).stream(),blob:{etag:etag(content)}};},
  async put(path,content,options={}){const existing=files.get(path);if(options.ifMatch&&(existing===undefined||etag(existing)!==options.ifMatch))throw Object.assign(Error('ETag changed'),{name:'BlobPreconditionFailedError'});if(existing!==undefined&&!options.allowOverwrite)throw Error('File already exists');files.set(path,content);return {pathname:path,etag:etag(content)};},
  async del(path){files.delete(path);},
  async list({prefix='',limit=1000,cursor='0'}={}){const paths=[...files.keys()].filter(p=>p.startsWith(prefix)).sort(),start=Number(cursor),end=start+limit;return {blobs:paths.slice(start,end).map(pathname=>({pathname})),hasMore:end<paths.length,cursor:end<paths.length?String(end):undefined};}
 };
}
