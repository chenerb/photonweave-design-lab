// Integer coordinate search of the exact JS transfer model, with the contract fixed.
const H=require('../dist/hex7'),fs=require('node:fs');
const [task,start,out]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(start));
const inputs=['in1','in2','in3','in4'],grid=task==='C'?[1541.134,1554.350]:Array.from({length:11},(_,i)=>1540+2*i);
function score(){
 let total=0;
 for(const [j,w] of grid.entries()){
  const sol=H.fields(d.dac,w,inputs);let norm=0,re=0,im=0,pen=0;
  inputs.forEach((input,i)=>{for(let k=0;k<4;k++){
   const [a,b]=sol[input][H.io['out'+(k+1)]],p=a*a+b*b;norm+=p;
   if(k===(task==='C'&&j===1?i^1:i)){re+=a;im+=b;pen+=2*Math.max(0,.08-p)**2;}
  }});
  total+=(re*re+im*im)/(4*norm+1e-30)-pen;
 }
 return total/grid.length;
}
let best=score();
for(const step of [5,3,2,1,1,1,1]){
 for(let i=0;i<136;i++){
  const initial=d.dac[i];let code=initial;
  for(const delta of [-step,step]){
   d.dac[i]=Math.max(0,Math.min(255,initial+delta));const value=score();if(value>best){code=d.dac[i];best=value;}
  }
  d.dac[i]=code;
 }
 fs.writeFileSync(out,JSON.stringify(d));
}
console.log(task,best);
