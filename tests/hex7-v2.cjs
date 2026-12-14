const assert=require('node:assert/strict'),H=require('../dist/hex7'),V=require('../dist/hex7-v2'),svd=require('../dist/hex7-rank'),B=require('../dist/hex7-v2-baselines');
for(const key of ['nodes','ports','links','cells'])assert.deepEqual(V.mesh[key],H.mesh[key]);
for(const b of H.mesh.boundary){
 const replacement={in1:'testW',testW:'in1',out4:'testE',testE:'out4'}[b.name]||b.name;
 assert.equal(V.io[b.name],H.io[replacement]);
}
const def=V.example(),old=H.measure(def.dac),fresh=V.measure(def);
const rank=u=>{const v=svd(u);return v.filter(s=>s>1e-9*v[0]).length};
assert.equal(fresh.matrices.length,13);
for(const [i,m] of fresh.matrices.entries()){assert.equal(rank(m.U),4);assert.equal(rank(old.matrices[i].U),3);}
const expected=[.821957,.649710,.374426,.048816]; // Independent NumPy complex SVD, default DAC at 1541.134 nm.
svd(fresh.matrices[0].U).forEach((v,i)=>assert(Math.abs(v-expected[i])<1e-6));
for(const t of ['C','D']){
 const r=V.measure(B[t]),frames=r.frames.filter(f=>f.task===t);
 assert.equal(frames.length,t==='C'?8:44);assert(frames.every(f=>f.pass));
 assert(r.matrices.filter(m=>m.task===t).every(m=>rank(m.U)===4));
 console.log(t,frames.length,'passed',frames[0].meanF,Math.min(...frames.map(f=>f.F)),Math.max(...frames.map(f=>f.xt)),Math.max(...frames.map(f=>f.il)));
}
assert.throws(()=>V.normalize(H.example()));
