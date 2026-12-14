// The current release is one R2 object. Readers see either the previous complete
// bundle or the new one. The embedded release serves the initial rollout.
const releasePath='/_deployment/release',objectKey='production';
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json',zip:'application/zip',py:'text/plain; charset=utf-8',txt:'text/plain; charset=utf-8',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',ico:'image/x-icon'};
let cache;
async function hash(value){
 const result=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('');
}
async function publish(request,bucket){
 if(await hash(request.headers.get('X-Release-Key')||'')!==keyHash)return new Response('Forbidden',{status:403});
 const sha=request.headers.get('X-Release-Commit'),run=Number(request.headers.get('X-Release-Run'));
 if(!/^[a-f0-9]{40}$/.test(sha)||!Number.isSafeInteger(run)||run<1)return new Response('Invalid revision',{status:400});
 const limit=16*1024*1024;
 if(Number(request.headers.get('content-length'))>limit)return new Response('Bundle too large',{status:413});
 const payload=await request.text();
 if(payload.length>limit)return new Response('Bundle too large',{status:413});
 const digest=await hash(payload);
 if(digest!==request.headers.get('X-Release-Digest'))return new Response('Digest mismatch',{status:400});
 let files;try{files=JSON.parse(payload)}catch{return new Response('Invalid JSON',{status:400})}
 if(!files?.['index.html']||Array.isArray(files)||Object.values(files).some(v=>typeof v!=='string'))return new Response('Invalid site bundle',{status:400});
 const previous=await bucket.head(objectKey),meta=previous?.customMetadata;
 if(meta&&Number(meta.run)>=run){
  if(meta.sha===sha&&meta.digest===digest)return Response.json(meta);
  return new Response('Superseded release',{status:409});
 }
 const metadata={sha,run:String(run),digest};
 const onlyIf=previous?{etagMatches:previous.etag}:{etagDoesNotMatch:'*'};
 const saved=await bucket.put(objectKey,payload,{onlyIf,customMetadata:metadata});
 if(!saved)return new Response('Concurrent update; retry',{status:409});
 cache={etag:saved.etag,files,sha};
 return Response.json(metadata);
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname,bucket=env.RELEASES;
 if(path===releasePath&&request.method==='PUT')return publish(request,bucket);
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
 const head=await bucket.head(objectKey);
 if(path===releasePath)return Response.json(head?.customMetadata||{sha:bootstrapSha,run:'0'},{headers:{'Cache-Control':'no-store'}});
 let files=bootstrap,sha=bootstrapSha;
 if(head){
  if(cache?.etag!==head.etag){
   const obj=await bucket.get(objectKey);
   cache={etag:obj.etag,files:await obj.json(),sha:obj.customMetadata.sha};
  }
  ({files,sha}=cache);
 }
 let name;try{name=decodeURIComponent(path).slice(1)||'index.html'}catch{return new Response(null,{status:400})}
 if(!Object.hasOwn(files,name)&&!name.includes('.'))name+='.html';
 if(!Object.hasOwn(files,name))return new Response('Not found',{status:404});
 const mime=types[name.split('.').pop()]||'application/octet-stream';
 const headers={'Content-Type':mime,'Cache-Control':'private, no-cache','X-Release-Commit':sha};
 const bytes=request.method==='HEAD'?null:Uint8Array.from(atob(files[name]),c=>c.charCodeAt(0));
 return new Response(bytes,{headers});
}};
