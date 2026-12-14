const $=id=>document.getElementById(id);
const names={mzi:'MZI',mesh:'MZI LATTICE',ring:'RESONATOR',coupler:'COUPLER',delay:'DELAY LINE'};
let current=designs[0];
let values={};
function menu(){
 const q=$('search').value.trim().toLowerCase();
 const hits=designs.filter(d=>(d.zh+' '+d.name+' '+d.family).toLowerCase().includes(q));
 $('count').textContent=hits.length+' / '+designs.length;
 $('list').replaceChildren(...hits.map(d=>{
  const b=document.createElement('button'); b.innerHTML='<strong>'+d.zh+'</strong><span>'+d.name+'</span>';
  b.classList.toggle('active',d===current);b.onclick=()=>selectDesign(d);return b;
 }));
 if(!hits.length)$('list').textContent='没有匹配的设计';
}
const path=d=>'<path d="'+d+'"/>';
function diagram(){
 const {family:f,stages:n}=current;
 let shape='';
 if(f==='mzi'||f==='mesh'){
  shape=path('M45 95H140 M610 95H705');
  for(let i=0;i<n;i++){
   const x=140+i*470/n,w=470/n;
   for(const a of [-48,48])shape+=path('M'+x+' 95 c'+w*.14+' 0 '+w*.14+' '+a+' '+w*.28+' '+a+' h'+w*.44+' c'+w*.14+' 0 '+w*.14+' '+(-a)+' '+w*.28+' '+(-a));
  }
 }else if(f==='ring'){
  shape=path('M45 133H705');for(let i=1;i<=n;i++)shape+='<circle cx="'+(65+620*i/(n+1))+'" cy="89" r="38"/>';
  if(current.sourceFunction.includes('double'))shape+=path('M45 45H705');
 }else if(f==='coupler'){
  shape=path('M45 49H187 C250 49 243 88 303 88H447 Q491 88 520 60 T584 49H705 M45 141H187 C250 141 243 102 303 102H447 Q491 102 520 130 T584 141H705');
 }else shape=path('M45 94H152V52Q152 35 169 35H538Q561 35 561 56T538 77H226Q205 77 205 98T226 119H538Q560 119 560 140T538 161H181');
 $('circuit').innerHTML='<g stroke="#a1f4c4" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">'+shape+'</g><g fill="#c4e2df" font-family="monospace" font-size="12"><text x="39" y="23">IN 01</text><text x="650" y="23">THROUGH</text><text x="335" y="182">'+names[f]+'</text></g>';
}
function control(key,label,min,max,step,initial){
 values[key]=initial;
 const l=document.createElement('label'),r=document.createElement('input'),o=document.createElement('output');
 l.append(label,o,r);Object.assign(r,{type:'range',min,max,step,value:initial});o.value=initial;
 r.oninput=()=>{values[key]=+r.value;o.value=r.value;draw()};$('controls').append(l);
}
function selectDesign(d){
 current=d;menu();$('title').textContent=d.zh;$('intro').textContent=d.name+'　·　'+d.desc;
 $('family').textContent=names[d.family];$('origin').href=d.source;$('raw').href=d.file;
 $('controls').replaceChildren();values={};
 const f=d.family;
 if(f==='ring')control('radius','环半径 / μm',3.5,60,0.5,Number.isFinite(d.sourceDefaults.radius)?d.sourceDefaults.radius:10);
 if(f==='mzi'||f==='mesh')control('delta','两臂长度差 / μm',2,120,1,d.sourceDefaults.delta_length||10);
 if(f==='delay')control('length','波导长度 / μm',100,6000,10,1600);
 if(f!=='delay')control('k','功率耦合比',0.01,0.99,0.01,f==='ring'?0.08:0.5);
 if(['ring','mzi','mesh'].includes(f))control('bias','相位偏置 / π',-1,1,0.01,0);
 if(f==='delay'||f==='ring')control('loss','传播损耗 / dB·cm⁻¹',0.5,12,0.1,3);
 $('limits').textContent='演示截面 220 × 500 nm（TE₀） · 群折射率 4.2 · 扫描 1530–1570 nm。gdsfactory strip 默认布线半径 10 μm，最小 3.5 μm，环半径滑块按该下限约束。';
 $('note').textContent='曲线来自器件族等效模型，参数为演示预设。'+({ring:'采用直通端环传递函数，双总线加入第二耦合器。多环为独立级联近似，忽略环间超模、电热与载流子动力学。',mesh:'用无损耦合器矩阵与各级差分传播相位相乘，演示三个延迟级。',mzi:'两理想耦合器之间加入差分相位，忽略反射与耦合器色散。',coupler:'使用无色散、无损分束近似，显示选定支路功率；实际耦合谱需导入 S 参数。',delay:'传播损耗按波导长度累积，群时延按 nɡL/c 计算，忽略弯曲附加损耗。'})[f]+' 源文件是版图生成器。代工厂模型卡、角点和 DRC/LVS 尚未接入。';
 $('defaults').textContent=d.sourceFunction+'　'+JSON.stringify(d.sourceDefaults,null,2);
 diagram();draw();
}
function power(w){
 const {family:f,stages:n}=current,{k,bias,delta,loss,radius,length}=values;
 const detune=2*Math.PI*4.2*(1000/w-1000/1550);
 if(f==='delay')return 10**(-loss*length/100000);
 if(f==='coupler')return k;
 if(f==='ring'){
  const L=2*Math.PI*radius+2*((current.sourceDefaults.length_x||0)+(current.sourceDefaults.length_y||0)),a=10**(-loss*L/200000),t=Math.sqrt(1-k),b=current.sourceFunction.includes('double')?a*t:a;
  const c=Math.cos(detune*L+Math.PI*bias);
  return ((t*t+b*b-2*t*b*c)/(1+t*t*b*b-2*t*b*c))**n;
 }
 // Each coupler maps (A,B) to (tA+i sB, i sA+tB).
 let ar=1,ai=0,br=0,bi=0;const t=Math.sqrt(1-k),s=Math.sqrt(k);
 for(let j=0;j<=n;j++){
  [ar,ai,br,bi]=[t*ar-s*bi,t*ai+s*br,t*br-s*ai,t*bi+s*ar];
  if(j<n){const p=detune*delta*(1+j)+Math.PI*bias,c=Math.cos(p),v=Math.sin(p);[ar,ai]=[ar*c-ai*v,ar*v+ai*c];}
 }
 return ar*ar+ai*ai;
}
function draw(){
 const data=Array.from({length:1601},(_,i)=>10*Math.log10(Math.max(1e-12,power(1530+i/40))));
 const x=i=>45+685*i/1600,y=v=>15+120*Math.min(1,Math.max(0,-v/40));
 const pts=data.map((v,i)=>x(i).toFixed(2)+','+y(v).toFixed(2)).join(' ');
 let grid='';for(let i=0;i<=4;i++){let a=15+30*i,b=45+i*685/4;grid+='<path d="M45 '+a+'H730 M'+b+' 15V135" stroke="#e0e8e6"/><text x="8" y="'+(a+4)+'">'+(-10*i)+'</text><text x="'+b+'" y="159" text-anchor="middle">'+(1530+10*i)+'</text>';}
 $('plot').innerHTML='<g font-family="monospace" font-size="12" fill="#637779">'+grid+'</g><polygon points="45,135 '+pts+' 730,135" fill="#2e9c79" opacity=".09"/><polyline fill="none" stroke="#178269" stroke-width="2" points="'+pts+'"/>';
 $('metric').textContent='1550 nm　'+data[800].toFixed(2)+' dB　 ·　'+(current.family==='delay'?'群时延 '+(values.length*4.2/299.792458).toFixed(2)+' ps':'扫描步长 0.025 nm')+'　 ·　显示下限 −40 dB';
}
$('search').oninput=menu;selectDesign(designs.find(d=>d.file==='sources/'+new URLSearchParams(location.search).get('device'))||current);
Experiment.nav();const lab=Experiment.get();if(lab){$('returnLab').hidden=false;$('returnLab').href=Experiment.href(lab.mode);$('returnLab').textContent='← 返回实验 · '+(lab.unit||Experiment.taskNames[lab.task]||'当前阵列')}
