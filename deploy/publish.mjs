import assert from 'node:assert/strict';
import { bundle, digest } from './bundle.mjs';
const {GITHUB_SHA:sha,GITHUB_RUN_ID:run,SITES_SERVICE_ACCESS,SITES_RELEASE_KEY}=process.env;
if(!SITES_SERVICE_ACCESS||!SITES_RELEASE_KEY)throw Error('Missing release credentials');
const url='https://photonweave-design-lab.cfeiyang370.chatgpt.site';
const body=bundle(sha),files=JSON.parse(body),checksum=digest(body);
const access={'OAI-Sites-Authorization':'Bearer '+SITES_SERVICE_ACCESS};
async function request(path,options={}){
 const r=await fetch(url+path,{...options,redirect:'error',headers:{...access,...options.headers}});
 if(!r.ok)throw Error(path+' returned '+r.status);
 return r;
}
const path='/_deployment/release';
await request(path,{method:'PUT',body,headers:{'Content-Type':'application/json','X-Release-Key':SITES_RELEASE_KEY,'X-Release-Commit':sha,'X-Release-Run':run,'X-Release-Digest':checksum}});
const live=await (await request(path)).json();
assert.equal(live.sha,sha);assert.equal(live.digest,checksum);
for(const [route,file] of [['/','index.html'],['/hex7','hex7.html'],['/hex7-ui.js','hex7-ui.js'],['/agent-kit.zip','agent-kit.zip']]){
 const response=await request(route);
 assert.equal(response.headers.get('x-release-commit'),sha);
 const expected=Buffer.from(files[file],'base64'),actual=Buffer.from(await response.arrayBuffer());
 if(file.endsWith('.html')){
  // Sites inserts platform markup into HTML on its way to the visitor.
  const main=expected.toString().match(/<main\b[^>]*>[\s\S]*?<\/main>/i);
  assert.ok(main&&actual.toString().includes(main[0]),route+' main content differs');
 }else assert.equal(digest(actual),digest(expected),route+' asset differs');
}
console.log('Verified production release '+sha+' · '+Object.keys(files).length+' assets · SHA-256 '+checksum);
