const assert=require('node:assert/strict');
const H=require('../dist/hex7'),C=require('../dist/network'),m=H.mesh,d=H.example();
assert.equal(m.cells.length,7);assert.equal(m.nodes.length,34);assert.equal(m.nodes.filter(n=>n.faces.length===2).length,8);
const occupied=[...m.links.flatMap(l=>[l.a,l.b]),...m.boundary.map(p=>p.port)].sort((a,b)=>a-b);
assert.deepEqual(occupied,Array.from({length:136},(_,i)=>i));
for(const cell of m.cells){assert.equal(new Set(cell.sides).size,6);for(let i=0;i<6;i++){
 const a=cell.sides[i],b=cell.sides[(i+1)%6];assert(m.links.some(l=>[m.nodes[l.a>>2].id,m.nodes[l.b>>2].id].sort().join() ===[a,b].sort().join()));
}}
for(const bad of [[],Array(135).fill(0),Array(137).fill(0),Array(136).fill(256),Array(136).fill(2.5)])assert.throws(()=>H.normalize(bad));
const names=m.boundary.map(b=>b.name),w=1549.471,s=H.fields(d.dac,w,names);
for(const a of names)for(const b of names){assert(C.power(C.sub(s[a][H.io[b]],s[b][H.io[a]]))<1e-20);}
const y=s.in1,incident=Array(136).fill(C.Z);incident[H.io.in1]=C.ONE;
for(const l of m.links){
 const L=l.length_um,g=C.polar(10**(-3*L/200000),2*Math.PI*L*(2.4/1.55+4.2*(1000/w-1000/1550)));
 incident[l.a]=C.mul(g,y[l.b]);incident[l.b]=C.mul(g,y[l.a]);
}
for(const n of m.nodes){
 const j=n.index*4,unit={r:10,...Object.fromEntries(H.keys.map((k,i)=>[k,d.dac[j+i]]))};
 const expected=C.scatter('hex',unit,incident[j],incident[j+1],w,0);
 assert(C.power(C.sub(expected[0],y[j+2]))<1e-20);assert(C.power(C.sub(expected[1],y[j+3]))<1e-20);
}
for(let i=0;i<136;i++){
 const q=[...d.dac];q[i]+=10;
 const y1=H.fields(q,w,['in1']).in1;
 assert(names.some(k=>C.power(C.sub(y1[H.io[k]],y[H.io[k]]))>1e-20),'inactive DAC '+i);
}
const r=H.measure(d);assert.equal(r.frames.length,57);assert.equal(r.spectrum.length,401);
assert.equal(r.matrices.length,13);assert.equal(r.filters.length,5);assert(r.frames.some(f=>!f.pass&&f.related.length));
for(const f of r.frames){assert.equal(f.linkPower.length,62);assert.equal(f.pins.length,136);for(const v of f.related)assert.equal(v.id,m.links[v.i].id);}
console.log('PASS 7 cycles, 34 TBUs, complete port inventory, all 136 controls, reciprocity, field residuals, routing/filter frames');
