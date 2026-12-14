const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const H=require('../dist/hex7'),seeds=require('../dist/hex7-baselines');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
assert.equal(sha(JSON.stringify(H.mesh)),'ebcf4b966e64620ff23235f83d9fe2d6cffeafd8bb9508cf94b652597e2719b4');
for(const [name,expected] of [['hex7','5b6b4ff02d4e93a6c37ab5966b71343368aaf6cbb37d2b4fbfa47715a9d6b54e'],['network','479b681d2fcf0017f3f152e7003ee68c8dd67effd117996de6dac33900a8da9b']]){
 assert.equal(sha(fs.readFileSync(require.resolve('../dist/'+name))),expected);
}
const def=H.measure(H.example());
assert.equal(def.frames.filter(f=>f.pass).length,0);
const mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
for(const t of ['B','C','D']){
 const r=H.measure(seeds[t]),subset=r.frames.filter(f=>f.task===t),passed=subset.filter(f=>f.pass).length;
 if(t==='B')assert(passed>=2);else{
  assert.equal(passed,0);
  assert(subset[0].meanF>def.frames.find(f=>f.task===t).meanF+.2);
 }
 for(const {F,U} of r.matrices){
  assert(F<=.75+1e-9);
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
   const a=mul(U[1][i],U[3][j]),b=mul(U[1][j],U[3][i]);assert(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-12);
  }
 }
 console.log(t,passed+'/'+subset.length,subset[0].meanF||'');
}
