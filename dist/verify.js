// Fixed task contracts and deterministic, complex-valued port-network evaluator.
const Bench=(()=>{
 const lib=typeof module!=='undefined'?require('./network.js'):PhotonicCore;
 const {network,scatter,pFull,waves,add,sub,mul,div,power,polar,Z,ONE}=lib;
 const version='pw-compact-1.0';
 const types=['mzi','bank','hex'];
 const tasks={
  mzi:{name:'4 × 4 反序路由',inputs:['I1','I2','I3','I4'],outputs:['O1','O2','O3','O4'],limits:[.95,.02,600],budget:6},
  bank:{name:'四通道波长分配',inputs:['WDM'],outputs:['D1','D2','D3','D4','THRU'],limits:[.75,.15,250],budget:4},
  hex:{name:'六端口顺时针路由',inputs:Array.from({length:6},(_,i)=>'I'+(i+1)),outputs:Array.from({length:6},(_,i)=>'O'+(i+1)),limits:[.8,.1,900],budget:6}
 };
 const controls=t=>t==='bank'?['q']:t==='hex'?['q','p','ra','rb']:['q','p'];
 function example(t){
  const g=network(t);
  return {schema:1,type:t,nodes:g.nodes.map((n,i)=>({id:n.id,...Object.fromEntries(controls(t).map(k=>[k,k==='ra'||k==='rb'?50:0])),...(t==='mzi'?{}:{r:10}),...(t==='bank'?{channel:i+1}:{})})),edges:g.edges.map(({a,b})=>[a,b])};
 }
 function validate(d){
  const issues=[];
  const fail=(code,part,message)=>issues.push({severity:'error',code,part,message});
  if(!d||d.schema!==1||!types.includes(d.type)||!Array.isArray(d.nodes)||!Array.isArray(d.edges)){fail('FORMAT','design','需要 schema=1、支持的 type、nodes 与 edges 数组');return issues;}
  const {type:t,nodes,edges}=d,task=tasks[t];
  if(!nodes.length||nodes.length>task.budget||edges.length>64){fail('RESOURCE','design','单元或连线数量超出任务预算');return issues;}
  const origins=new Set(task.inputs),ends=new Set(task.outputs),ids=new Set();
  if(t==='bank')for(let i=1;i<=nodes.length;i++)origins.add('TERM'+i);
  for(const n of nodes){
   if(!n||typeof n.id!=='string'||!/^[A-Z][A-Z0-9_]{0,11}$/.test(n.id)||ids.has(n.id)||origins.has(n.id)||ends.has(n.id)){fail('UNIT_ID','design','单元标识非法、重复或与外部端口冲突');continue;}
   ids.add(n.id);
   const supported=new Set(['id',...controls(t),...(t==='mzi'?[]:['r']),...(t==='bank'?['channel']:[])]);
   for(const k of Object.keys(n))if(!supported.has(k))fail('UNKNOWN_PARAMETER',n.id,'未建模的单元参数 '+k);
   for(const k of controls(t))if(!Number.isInteger(n[k])||n[k]<0||n[k]>255)fail('DAC_RANGE',n.id,k+' 需要 0–255 整数');
   if(t!=='mzi'&&(!Number.isFinite(n.r)||n.r<(t==='hex'?6:3.5)||n.r>(t==='hex'?18:30)))fail('RADIUS_RANGE',n.id,'环半径超出当前设计窗口 (µm)');
   if(t==='bank'&&(!Number.isInteger(n.channel)||n.channel<1||n.channel>4))fail('CHANNEL',n.id,'设计谐振通道应为 1–4');
   for(const p of ['a','b'])ends.add(n.id+'.'+p);
   for(const p of ['c','d'])origins.add(n.id+'.'+p);
  }
  const from=new Set(),to=new Set();
  for(const [i,e] of edges.entries()){
   if(!Array.isArray(e)||e.length!==2||!e.every(x=>typeof x==='string')){fail('EDGE','edge '+i,'连线须包含两个端口名');continue;}
   const [a,b]=e,part='edge '+i;
   if(!origins.has(a)||!ends.has(b))fail('PORT',part,'端口不存在或方向错误');
   if(from.has(a)||to.has(b))fail('PORT_REUSE',part,'光端口已占用');
   if(!a.includes('.')&&!b.includes('.'))fail('BYPASS',part,'外部端口须经过光学单元');
   if(t==='bank'&&(/^TERM[0-9]+$/.test(a)!==b.endsWith('.b')))fail('ADD_PORT',part,'微环 add 端须匹配终止');
   from.add(a);to.add(b);
  }
  for(const [all,used] of [[origins,from],[ends,to]])for(const p of all)if(!used.has(p))fail('OPEN_PORT',p.split('.')[0],p+' 悬空');
  if(!issues.length){
   const inside=edges.filter(([a,b])=>a.includes('.')&&b.includes('.'));
   if(t==='mzi'){
    const done=new Set();
    for(let step=0;step<nodes.length;step++)for(const {id} of nodes)
     if(inside.every(([a,b])=>!b.startsWith(id+'.')||done.has(a.split('.')[0])))done.add(id);
    if(done.size!==nodes.length)fail('FEEDFORWARD_CYCLE','design','前馈网格中检测到反馈环');
   }else{
    const chain=new Map(inside.map(([a,b])=>[a.split('.')[0],b.split('.')[0]]));
    let id=t==='hex'?nodes[0].id:edges.find(([a])=>a==='WDM')[1].split('.')[0];
    const first=id,seen=new Set();
    while(id&&!seen.has(id)){seen.add(id);id=chain.get(id);}
    const allowed=inside.every(([a,b])=>t==='hex'?a.endsWith('.d')&&b.endsWith('.b'):a.endsWith('.c')&&b.endsWith('.a'));
    const external=edges.every(([a,b])=>t==='hex'?(!/^I/.test(a)||a.includes('.')||b.endsWith('.a'))&&(!/^O\d+$/.test(b)||a.endsWith('.c')):(!/^D\d+$/.test(b)||a.endsWith('.d'))&&(b!=='THRU'||a.endsWith('.c')));
    if(!allowed||!external||seen.size!==nodes.length||(t==='hex'?id!==first||nodes.length!==6:id!==undefined))
     fail('ARRAY_TOPOLOGY','design','连接未形成任务指定的完整总线或六边形闭环');
   }
  }
  return issues;
 }
 // Solve (I - S C)y = Sx using complex Gaussian elimination with pivoting.
 function linear(A,b){
  const n=b.length;
  for(let k=0;k<n;k++){
   let j=k;for(let i=k+1;i<n;i++)if(power(A[i][k])>power(A[j][k]))j=i;
   if(power(A[j][k])<1e-20)throw Error('反馈方程奇异');
   [A[j],A[k]]=[A[k],A[j]];[b[j],b[k]]=[b[k],b[j]];
   for(let i=k+1;i<n;i++){
    if(power(A[i][k])===0)continue;const f=div(A[i][k],A[k][k]);
    for(let l=k+1;l<n;l++)A[i][l]=sub(A[i][l],mul(f,A[k][l]));
    b[i]=sub(b[i],mul(f,b[k]));
   }
  }
  const y=Array(n);
  for(let i=n-1;i>=0;i--){let v=b[i];for(let j=i+1;j<n;j++)v=sub(v,mul(A[i][j],y[j]));y[i]=div(v,A[i][i]);}
  return y;
 }
 function evaluate(d,input,w){
  const {nodes,type:t}=d,src=new Map(d.edges.map(([a,b])=>[b,a])),index=new Map(),N=2*nodes.length;
  const A=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>i===j?ONE:Z)),b=Array(N).fill(Z);
  nodes.forEach((n,i)=>['c','d'].forEach((p,j)=>index.set(n.id+'.'+p,2*i+j)));
  function factor(s,dest){return t==='hex'&&index.has(s)&&dest.includes('.')?polar(.98,2*Math.PI*4.2*100*(1000/w-1000/1550)):ONE;}
  nodes.forEach((n,i)=>['a','b'].forEach((p,j)=>{
   const dst=n.id+'.'+p,s=src.get(dst),k=index.get(s);
   const col=scatter(t,n,j?Z:ONE,j?ONE:Z,w,(n.channel||1)-1);
   col.forEach((v,l)=>{const row=2*i+l,h=mul(v,factor(s,dst));if(k!==undefined)A[row][k]=sub(A[row][k],h);else if(s===input)b[row]=add(b[row],h);});
  }));
  const y=linear(A,b),links=d.edges.map(([s,dst])=>power(mul(factor(s,dst),index.has(s)?y[index.get(s)]:s===input?ONE:Z)));
  const at=new Map(d.edges.map((e,i)=>[e[1],links[i]]));
  const outputs=Object.fromEntries(tasks[t].outputs.map(p=>[p,at.get(p)]));
  const units=Object.fromEntries(nodes.map((n,i)=>[n.id,{input_mW:at.get(n.id+'.a')+at.get(n.id+'.b'),output_mW:power(y[2*i])+power(y[2*i+1]),heater_mW:controls(t).reduce((s,k)=>s+pFull*(n[k]/255)**2,0)}]));
  return {input,wavelength_nm:w,outputs,units,links};
 }
 function verify(d){
  const issues=validate(d),frames=[],report={version,status:'invalid',issues,frames};
  if(issues.length)return report;
  const t=d.type,task=tasks[t],[eff,xt,heat]=task.limits;
  try{
   for(const [i,input] of task.inputs.entries())for(const w of t==='bank'?waves:[1548,1550,1552]){
    const f=evaluate(d,input,w),target=t==='bank'?'D'+(waves.indexOf(w)+1):t==='mzi'?'O'+(4-i):'O'+((i+1)%6+1);
    const leakage=Math.max(...Object.entries(f.outputs).filter(([p])=>p!==target).map(([,v])=>v));
    const total=Object.values(f.outputs).reduce((s,v)=>s+v,0);
    if(!Number.isFinite(total)||total>1+1e-8)throw Error('输出非有限或违反无源性');
    Object.assign(f,{target,leakage,pass:f.outputs[target]>=eff&&leakage<=xt});
    frames.push(f);
    if(!f.pass)issues.push({severity:'error',code:'ROUTE_SPEC',part:target,frame:frames.length-1,message:input+' / '+w+' nm，目标 '+f.outputs[target].toFixed(4)+' mW，最大旁路 '+leakage.toFixed(4)+' mW'});
   }
   const heaters=Object.values(frames[0].units).reduce((s,v)=>s+v.heater_mW,0);
   report.metrics={worst_target_mW:Math.min(...frames.map(f=>f.outputs[f.target])),peak_leakage_mW:Math.max(...frames.map(f=>f.leakage)),heater_mW:heaters,passed:frames.filter(f=>f.pass).length,total:frames.length};
   if(heaters>heat)issues.push({severity:'error',code:'HEAT_BUDGET',part:'design',message:'总加热功耗超过 '+heat+' mW'});
   for(const n of d.nodes)if(controls(t).some(k=>n[k]>=245))issues.push({severity:'warning',code:'DAC_HEADROOM',part:n.id,message:'DAC ≥ 245，向上调谐余量不足'});
   report.status=issues.some(x=>x.severity==='error')?'fail':'pass';
  }catch(e){issues.push({severity:'error',code:'SOLVE',part:'design',message:e.message});}
  return report;
 }
 return {version,tasks,example,verify,controls,evaluate};
})();
if(typeof module!=='undefined')module.exports=Bench;
