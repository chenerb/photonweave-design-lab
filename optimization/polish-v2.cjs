const fs=require('node:fs'),H=require('../dist/hex7-v2');
const [task,src,out]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(src,'utf8'));
const grid=task==='C'?[1541.134,1554.350]:Array.from({length:11},(_,i)=>1540+2*i);
const inputs=['in1','in2','in3','in4'];
function cost(){
 let total=0;
 for(const [j,w] of grid.entries()){
  const s=H.fields(d.dac,w,inputs);let re=0,im=0,sum=0;
  inputs.forEach((input,i)=>{
   const vals=inputs.map((_,k)=>s[input][H.io['out'+(k+1)]]),target=task==='C'&&j===1?i^1:i,[x,y]=vals[target],p=x*x+y*y;
   re+=x;im+=y;total+=8*Math.max(0,.10-p)**2;
   vals.forEach(([a,b],k)=>{const v=a*a+b*b;sum+=v;if(k!==target)total+=4*Math.max(0,v/(p+1e-18)-.004)**2;});
  });
  const F=(re*re+im*im)/(4*sum+1e-20);total+=10*Math.max(0,.987-F)**2+.002*(1-F);
 }
 return total;
}
let best=cost();
for(const step of [3,2,1,1,2,1,1,1]){
 for(let n=0;n<34;n++)for(const offsets of [[0],[1],[2],[3],[2,3],[0,1]]){
  const ids=offsets.map(k=>4*n+k),initial=ids.map(i=>d.dac[i]);let delta=0;
  for(const v of [-step,step]){
   ids.forEach((i,k)=>d.dac[i]=Math.max(0,Math.min(255,initial[k]+v)));
   const c=cost();if(c<best){best=c;delta=v;}
  }
  ids.forEach((i,k)=>d.dac[i]=Math.max(0,Math.min(255,initial[k]+delta)));
 }
 fs.writeFileSync(out,JSON.stringify(d));
}
