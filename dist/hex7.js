// Geometry and connectivity use the same exact integer honeycomb vertex keys.
const Hex7=(()=>{
 const core=typeof module==='undefined'?PhotonicCore:require('./network.js');
 const {scatter,power,polar,ONE,Z,mul}=core;
 const channels=[1546.866,1548.286,1549.471,1550.824,1552.244],keys=['q','p','ra','rb'];
 const version='hex7-portmap-1',nPort=136;
 function build(){
  const cells=[],nodes=[],ports=[],links=[],boundary=[],edgeMap=new Map(),free=new Map();
  const corner=[[2,0],[1,1],[-1,1],[-2,0],[-1,-1],[1,-1]];
  const xy=([x,y])=>[x/2,y*Math.sqrt(3)/2];
  const attach=(a,b)=>links.push({id:'L'+(links.length+1),a,b,length_um:15*Math.PI/3});
  for(const [q,r] of [[0,0],[1,0],[2,0],[3,0],[0,1],[3,-1],[0,2]]){
   const cx=3*(q+r),cy=q-r,vertices=corner.map(([x,y])=>[cx+x,cy+y]);
   const cell={id:'H'+(cells.length+1),center:xy([cx,cy]),sides:[]};cells.push(cell);
   const lanes=[];
   for(let j=0;j<6;j++){
    const start=vertices[j],end=vertices[(j+1)%6];
    const pair=[start,end].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),key=pair.join('|');
    let n=edgeMap.get(key);
    if(!n){
     n={id:'T'+String(nodes.length+1).padStart(2,'0'),vertices:pair.map(xy),faces:[],index:nodes.length};
     const [[x,y],[u,v]]=n.vertices;n.angle=Math.atan2(v-y,u-x);n.center=[(x+u)/2,(y+v)/2];
     edgeMap.set(key,n);nodes.push(n);
     for(let k=0;k<4;k++){
      const side=k>>1,lane=k%2,along=(side?1:-1)*.32,across=(lane?1:-1)*.075;
      ports.push({id:n.id+'.'+['a','b','c','d'][k],vertex:pair[side].join(','),xy:[n.center[0]+along*(u-x)-across*(v-y),n.center[1]+along*(v-y)+across*(u-x)]});
     }
    }
    const forward=start.join(',')===pair[0].join(',');
    // In increasing vertex direction the face interior is on the left.
    const lane=forward?1:0,base=n.index*4;
    lanes.push([base+lane+(forward?0:2),base+lane+(forward?2:0)]);
    n.faces.push(cell.id);cell.sides.push(n.id);
   }
   lanes.forEach((pair,j)=>attach(pair[1],lanes[(j+1)%6][0]));
  }
  const used=new Set(links.flatMap(l=>[l.a,l.b]));
  ports.forEach((p,i)=>{if(!used.has(i)){if(!free.has(p.vertex))free.set(p.vertex,[]);free.get(p.vertex).push(i);}});
  const vertices=[...free].map(([key,ends])=>({key,ends,xy:xy(key.split(',').map(Number))})).sort((a,b)=>a.xy[0]-b.xy[0]||a.xy[1]-b.xy[1]);
  const west=vertices.slice(0,3),east=vertices.slice(-3);
  for(const v of vertices)if(!west.includes(v)&&!east.includes(v))attach(...v.ends);
  function breakPorts(vs,names){vs.sort((a,b)=>a.xy[1]-b.xy[1]);const ends=[...vs.map(v=>v.ends[0]),...vs.map(v=>v.ends[1])];ends.forEach((port,i)=>boundary.push({name:names[i],port}));}
  breakPorts(west,['in1','in2','in3','in4','testW','termW']);breakPorts(east,['out1','out2','out3','out4','out5','testE']);
  const count=[...links.flatMap(l=>[l.a,l.b]),...boundary.map(b=>b.port)];
  if(nodes.length!==34||count.length!==136||new Set(count).size!==136||vertices.some(v=>v.ends.length!==2))throw Error('七胞端点不闭合');
  return {version,cells,nodes,ports,links,boundary};
 }
 const mesh=build(),io=Object.fromEntries(mesh.boundary.map(b=>[b.name,b.port])),outputs=['out1','out2','out3','out4','out5'];
 const mates=new Int16Array(nPort).fill(-1);for(const {a,b} of mesh.links){mates[a]=b;mates[b]=a;}
 function example(){return {type:'hex7',topology:version,dac:Array.from({length:136},(_,k)=>[108,48,67,95][k%4]+(Math.floor(k/4)*13)%32)};}
 function normalize(x){
  if(Array.isArray(x))x={type:'hex7',dac:x};
  if(!x||x.type!=='hex7'||(x.topology!==undefined&&x.topology!==version)||!Array.isArray(x.dac)||x.dac.length!==136)throw Error('需要 hex7 固定拓扑与恰好 136 个 DAC 码');
  if(Object.keys(x).some(k=>!['type','topology','dac'].includes(k)))throw Error('固定硬件仅接受 DAC 配置');
  for(const [i,v] of x.dac.entries())if(!Number.isInteger(v)||v<0||v>255)throw Error(mesh.nodes[i>>2].id+'.'+keys[i%4]+'：DAC 必须为 0–255 整数');
  return {type:'hex7',topology:version,dac:[...x.dac]};
 }
 // All waves are referred to the four physical pins of each reciprocal TBU.
 // Solve outgoing = S (incident_external + propagation * mate_outgoing).
 function fields(dac,w,names){
  const N=nPort,K=names.length,cols=N+K,stride=2*cols,A=new Float64Array(N*stride);
  const L=mesh.links[0].length_um,g=polar(10**(-3*L/200000),2*Math.PI*L*(2.4/1.55+4.2*(1000/w-1000/1550)));
  for(const n of mesh.nodes){
   const i=4*n.index,unit={r:10,...Object.fromEntries(keys.map((k,j)=>[k,dac[i+j]]))};
   const matrix=[scatter('hex',unit,ONE,Z,w,0),scatter('hex',unit,Z,ONE,w,0)];
   for(let j=0;j<4;j++){
    const row=i+j,base=row*stride;A[base+2*row]=1;
    for(let k=0;k<2;k++){
     const pin=i+(j<2?k+2:k),s=j<2?matrix[j][k]:matrix[k][j-2],mate=mates[pin];
     if(mate>=0){const z=mul(s,g);A[base+2*mate]-=z[0];A[base+2*mate+1]-=z[1];}
     else names.forEach((name,m)=>{if(io[name]===pin){A[base+2*(N+m)]+=s[0];A[base+2*(N+m)+1]+=s[1];}});
    }
   }
  }
  for(let k=0;k<N;k++){
   let pivot=k,best=0;
   for(let i=k;i<N;i++){const idx=i*stride+2*k,v=A[idx]**2+A[idx+1]**2;if(v>best){best=v;pivot=i;}}
   if(best<1e-20)throw Error('闭环求解奇异');
   if(pivot!==k)for(let j=2*k;j<stride;j++){const a=k*stride+j,b=pivot*stride+j,v=A[a];A[a]=A[b];A[b]=v;}
   const base=k*stride,diag=base+2*k,dr=A[diag]/best,di=-A[diag+1]/best;
   for(let i=k+1;i<N;i++){
    const row=i*stride,idx=row+2*k,x=A[idx],y=A[idx+1];if(x===0&&y===0)continue;
    const fr=x*dr-y*di,fi=x*di+y*dr;
    for(let j=2*k+2;j<stride;j+=2){const a=A[base+j],b=A[base+j+1];A[row+j]-=fr*a-fi*b;A[row+j+1]-=fr*b+fi*a;}
   }
  }
  const result={};
  names.forEach((name,m)=>{
   const y=Array(N);
   for(let i=N-1;i>=0;i--){const row=i*stride,idx=row+2*(N+m);let x=A[idx],v=A[idx+1];
    for(let j=i+1;j<N;j++){const a=A[row+2*j],b=A[row+2*j+1];x-=a*y[j][0]-b*y[j][1];v-=a*y[j][1]+b*y[j][0];}
    const a=A[row+2*i],b=A[row+2*i+1],den=a*a+b*b;y[i]=[(x*a+v*b)/den,(v*a-x*b)/den];
   }
   const total=mesh.boundary.reduce((s,b)=>s+power(y[b.port]),0);
   if(!Number.isFinite(total)||total>1+1e-8)throw Error('端口功率不满足无源性');result[name]=y;
  });
  return result;
 }
 const db=p=>10*Math.log10(Math.max(1e-30,p));
 function measure(x){
  const design=normalize(x),frames=[],spectrum=[],matrices=[];
  const inputs=['in1','in2','in3','in4'];
  function frame(task,w,input,target,sol){
   const y=sol[input],values=Object.fromEntries(outputs.map(k=>[k,power(y[io[k]])]));
   const eligible=task==='B'?outputs:outputs.slice(0,4);
   const leak=eligible.filter(k=>k!==target).sort((a,b)=>values[b]-values[a])[0];
   const il=-db(values[target]),xt=db(values[leak])-db(values[target]);
   const linkPower=mesh.links.map(({a,b})=>power(y[a])+power(y[b]));
   // Forward/reverse field overlap ranks links contributing to a selected port.
   const suspect=values[leak]>values[target]?leak:target,back=sol[suspect];
   const related=mesh.links.map(({a,b,id},i)=>({id,i,overlap:Math.sqrt(power(y[a])*power(back[b]))+Math.sqrt(power(y[b])*power(back[a]))})).sort((a,b)=>b.overlap-a.overlap).filter(v=>v.overlap>1e-14).slice(0,6);
   const method=related.length?'forward_reverse_overlap':'energized_links';
   if(!related.length)related.push(...mesh.links.map(({id},i)=>({id,i,link_mW:linkPower[i]})).filter(v=>v.link_mW>1e-14).sort((a,b)=>b.link_mW-a.link_mW).slice(0,6));
   const boundaryPower=Object.fromEntries(mesh.boundary.map(b=>[b.name,power(y[b.port])]));
   frames.push({task,w,input,target,values,boundaryPower,method,il,xt,leak,suspect,related,linkPower,pins:y.map(power),pass:il<=(task==='B'?6:12)&&xt<=-(task==='B'?25:20)});
  }
  for(let k=0;k<channels.length;k++){const w=channels[k],sol=fields(design.dac,w,['in1',...outputs]);frame('B',w,'in1',outputs[k],sol);}
  for(const [task,grid] of [['C',[1541.134,1554.350]],['D',Array.from({length:11},(_,i)=>1540+2*i)]]){
   const metrics=[];
   for(const [l,w] of grid.entries()){
    const sol=fields(design.dac,w,[...inputs,...outputs]);let re=0,im=0,norm=0;
    const U=outputs.slice(0,4).map(out=>inputs.map(input=>sol[input][io[out]]));
    for(const [i,input] of inputs.entries()){
     const target=task==='C'&&l===1?i^1:i;const z=U[target][i];re+=z[0];im+=z[1];for(let j=0;j<4;j++)norm+=power(U[j][i]);
     frame(task,w,input,outputs[target],sol);
    }
    const F=norm?(re*re+im*im)/(4*norm):0;metrics.push(F);matrices.push({task,w,U,F,efficiency:norm/4});
    for(const f of frames.slice(-4)){f.F=F;f.pass&&=F>=.90;}
   }
   const mean=metrics.reduce((s,v)=>s+v,0)/metrics.length;
   for(const f of frames.filter(f=>f.task===task)){f.meanF=mean;f.pass&&=mean>=.95;}
  }
  for(let k=0;k<=400;k++){const w=1540+k*.05,y=fields(design.dac,w,['in1']).in1;spectrum.push({w,p:outputs.map(o=>power(y[io[o]]))});}
  const filters=channels.map((ref,k)=>{
   const lo=k?(ref+channels[k-1])/2:ref-.7,hi=k===4?ref+.7:(ref+channels[k+1])/2;
   const peaks=spectrum.filter((v,i)=>v.w>=lo&&v.w<=hi&&i>0&&i<400&&v.p[k]>=spectrum[i-1].p[k]&&v.p[k]>spectrum[i+1].p[k]).sort((a,b)=>b.p[k]-a.p[k]);
   const peak=peaks[0];if(!peak)return {ref,output:outputs[k],peak_nm:null,pass:false};
   const delays=[];
   for(let j=-10;j<=10;j++){const w=peak.w+j*.02,delta=.001;
    const z0=fields(design.dac,w-delta,['in1']).in1[io[outputs[k]]],z1=fields(design.dac,w+delta,['in1']).in1[io[outputs[k]]];
    const dp=Math.atan2(z0[0]*z1[1]-z0[1]*z1[0],z0[0]*z1[0]+z0[1]*z1[1]);
    delays.push(dp/(2*Math.PI*299792458*(1/(w+delta)-1/(w-delta))*.001));
   }
   const delayRipple=Math.max(...delays)-Math.min(...delays);
   return {ref,output:outputs[k],peak_nm:peak.w,il_dB:-db(peak.p[k]),delay_ripple_ps:delayRipple,pass:Math.abs(peak.w-ref)<=.15&&-db(peak.p[k])<=6&&delayRipple<=.5};
  });
  for(let k=0;k<5;k++){
   const f=filters[k];f.spacing_ok=[k-1,k+1].filter(i=>i>=0&&i<5).every(i=>f.peak_nm!==null&&filters[i].peak_nm!==null&&(f.peak_nm-filters[i].peak_nm)*Math.sign(k-i)>=1-1e-10);
   frames[k].filter=f;frames[k].pass&&=f.pass&&f.spacing_ok;
  }
  return {version,filters,scope:'nominal compact-model screening',status:frames.every(f=>f.pass)?'pass':'fail',design,frames,spectrum,matrices,mesh};
 }
 return {mesh,example,normalize,measure,fields,keys,channels,version,io};
})();
if(typeof module!=='undefined')module.exports=Hex7;
