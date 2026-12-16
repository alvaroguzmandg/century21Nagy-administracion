// Only for local development and tests. Production uses @vercel/blob.
export function memoryBlob(){
 const files=new Map();
 return {files,
  async get(path){const content=files.get(path);return content===undefined?null:{statusCode:200,stream:new Blob([content]).stream()};},
  async put(path,content){if(files.has(path))throw Error('File already exists');files.set(path,content);return {pathname:path};},
  async del(path){files.delete(path);},
  async list({prefix='',limit=1000,cursor='0'}={}){const paths=[...files.keys()].filter(p=>p.startsWith(prefix)).sort(),start=Number(cursor),end=start+limit;return {blobs:paths.slice(start,end).map(pathname=>({pathname})),hasMore:end<paths.length,cursor:end<paths.length?String(end):undefined};}
 };
}
