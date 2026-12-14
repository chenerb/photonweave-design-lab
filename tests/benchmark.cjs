const assert=require('node:assert/strict');
const B=require('../dist/verify');
const {waves}=require('../dist/network');
function rejected(d,code){const r=B.verify(d);assert.equal(r.status,'invalid');assert(r.issues.some(v=>v.code===code),code);}
for(const t of Object.keys(B.tasks)){
 const d=B.example(t),r=B.verify(d);assert.equal(r.status,'pass');assert.equal(r.frames.length,{mzi:12,bank:4,hex:18}[t]);
 assert.deepEqual(B.verify({...d,nodes:[...d.nodes].reverse()}).frames.map(f=>f.outputs),r.frames.map(f=>f.outputs));
 const open=structuredClone(d);open.edges.pop();rejected(open,'OPEN_PORT');
 const dup=structuredClone(d);dup.edges.push(dup.edges[0]);rejected(dup,'PORT_REUSE');
 d.nodes[0].q=255;assert(B.verify(d).issues.some(e=>e.part===d.nodes[0].id&&e.code==='DAC_HEADROOM'));
 d.nodes[0].q=-1;rejected(d,'DAC_RANGE');
}
const m=B.example('mzi');for(const f of B.verify(m).frames){assert(Math.abs(f.outputs[f.target]-1)<1e-12);assert.equal(f.leakage,0);}
for(const n of m.nodes)n.q=200;
const failure=B.verify(m);assert.equal(failure.status,'fail');assert(failure.issues.some(e=>e.code==='ROUTE_SPEC'&&e.frame===0));
const bank=B.example('bank'),r=B.verify(bank);
// Independent analytical drop power of first ring at resonance.
const a=10**(-3*(2*Math.PI*10+8)/200000),t=.94;
assert(Math.abs(r.frames[0].outputs.D1-(1-t*t)**2*a/(1-t*t*a)**2)<1e-12);
bank.nodes[0].r=3.4;rejected(bank,'RADIUS_RANGE');
const hex=B.example('hex');hex.nodes[0].r=18.1;rejected(hex,'RADIUS_RANGE');
for(const d of [null,{},[],false,{schema:1,type:'mzi',nodes:[null],edges:[]}, {schema:1,type:'hex',nodes:[{id:'T1'}],edges:[[]]}])assert.equal(B.verify(d).status,'invalid');
// Cross-check asymmetric feedback against the earlier independent one-loop closure.
const fs=require('node:fs'),vm=require('node:vm');
const legacy=vm.runInNewContext(fs.readFileSync(require.resolve('../dist/network'),'utf8')+';({network,solve})');
const g=legacy.network('hex'),h=B.example('hex');
g.nodes.forEach((n,i)=>{for(const k of ['q','p','ra','rb'])h.nodes[i][k]=n[k]=(27*i+13*k.charCodeAt(0))%256});
for(const f of B.verify(h).frames)for(const [port,p] of legacy.solve(g,f.wavelength_nm,Number(f.input.slice(1))-1))assert(Math.abs(f.outputs[port]-p)<1e-10);
console.log('PASS: reference contracts, topology, thresholds, heater warnings, analytic optics and independent feedback solver');
// A distinct legal wiring changes the design result; the fixed grader catches it.
const perm=B.example('mzi');for(const edge of perm.edges){if(edge[1]==='O1')edge[1]='O4';else if(edge[1]==='O4')edge[1]='O1';}
assert.equal(B.verify(perm).status,'fail');
assert.equal(B.verify(perm).metrics.passed,6);
const cyclic=B.example('mzi'),first=cyclic.edges.find(e=>e[1]==='M1.a'),last=cyclic.edges.find(e=>e[0]==='M1.c');[first[0],last[0]]=[last[0],first[0]];rejected(cyclic,'FEEDFORWARD_CYCLE');
const hot=B.example('mzi');hot.nodes.forEach(n=>n.p=255);assert(B.verify(hot).issues.some(e=>e.code==='HEAT_BUDGET'));
const wrong=B.example('bank');wrong.nodes[0].gap=2;rejected(wrong,'UNKNOWN_PARAMETER');
