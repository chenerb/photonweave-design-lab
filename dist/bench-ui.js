const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const architectures={mzi:'前馈 MZI 网格',bank:'MRR 权重阵列',hex:'六边形 MRR–MZI 网格'};
let design,run,frame=0,selected,timer,zoom=false;
const shared=Share.read('small');
const prior=shared||(Experiment.resume?Experiment.get():null);
let source=prior?.source||'参考设计',chip=null,threeView=true;
let probe=null;
$('stimulus').hidden=Experiment.mode!=='sim';
$('excite').onclick=()=>{if(!run.frames.length||!$('wavelength').reportValidity()||!$('wavelength').value)return;probe={input:$('inputPort').value,w:+$('wavelength').value};render()};
$('follow').onclick=()=>{probe=null;render()};
function inspectUnit(){
 const unit=design?.nodes?.find(n=>n.id===selected);if(!unit)return;
 const type=design.type;
 if(!run.metrics||!['bank','mzi'].includes(type)){Experiment.inspect(type,unit.id,unit);return}
 stop();
 const fixedFrame=frame,f=run.frames[fixedFrame],input=probe?.input??f.input,wavelength=probe?.w??f.wavelength_nm;
 const keys=Bench.controls(type),nodeIndex=design.nodes.indexOf(unit),bank=type==='bank';
 const peer=pin=>design.edges.find(e=>e.includes(unit.id+'.'+pin))?.find(p=>p!==unit.id+'.'+pin);
 openUnitView({
  type,unit,title:bank?'加下载微环':'前馈 MZI 单元',
  condition:(probe?'自由激励':'验证工况')+'　'+input+' · '+wavelength+' nm · 1 mW',
  caption:bank?'总线从 '+peer('a')+' 输入，直通端接 '+peer('c')+'。微环将谐振光耦合到下载端 '+peer('d')+'，加光端接 '+peer('b')+'。':'第一只耦合器分束，上臂相移后由第二只耦合器合束。输出相移器位于 c 端，连接 '+peer('c')+'。',
  drives:bank?['微环加热器']:['上臂相移器','输出相移器'],offset:nodeIndex*keys.length,
  readCode:j=>design.nodes[nodeIndex][keys[j]],
  applyCode(j,value){
   const updated=structuredClone(design);updated.nodes[nodeIndex][keys[j]]=value;
   source='已调节 '+unit.id;applyDesign(updated,unit.id,fixedFrame,true);
  },
  snapshot(){
   const sample=probe?Bench.evaluate(design,input,wavelength):run.frames[fixedFrame];
   return {outputs:sample.outputs,tasks:{[Bench.tasks[type].name]:[run.metrics.passed,run.metrics.total]}};
  }
 });
}
$('structure').onclick=inspectUnit;
function switchView(){
 $('small3d').hidden=!threeView;$('drawing').hidden=threeView;
 $('switchView').textContent=threeView?'查看二维端口图':'查看三维光路';
}
$('switchView').onclick=()=>{threeView=!threeView;switchView();render()};
function buildChip(){
 chip?.dispose();chip=null;$('switchView').disabled=false;
 try{
  if(!run.frames.length)throw Error();
  const {coords,pins,outer}=layout(),point=([x,y])=>[x/92,y/68],keys=[...pins.keys()];
  const mesh={type:design.type,nodes:design.nodes.map((n,index)=>({index,id:n.id,angle:0,center:point(coords.get(n.id))})),ports:[...pins.values()].map(p=>({xy:point(p)})),links:design.edges.map(([a,b])=>({a:keys.indexOf(a),b:keys.indexOf(b)})),cells:[...outer].map(([id,p])=>({id,center:point(p)})),boundary:[]};
  chip=makeChipScene($('small3d'),mesh,hit=>{if(hit.unit!==undefined){selected=design.nodes[hit.unit].id;render();inspectUnit()}});
 }catch{threeView=false;$('switchView').disabled=true}
 switchView();
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='播放'}
function applyDesign(value,focus,activeFrame=0,reuseGeometry=false){
 stop();if(design?.type!==value?.type)probe=null;
 $('inputPort').replaceChildren(...(Bench.tasks[value?.type]?.inputs||[]).map(v=>new Option(v,v)));
 if(probe)$('inputPort').value=probe.input;
 design=value;run=Bench.verify(value);frame=Math.min(activeFrame,Math.max(0,run.frames.length-1));
 selected=focus||value?.nodes?.[0]?.id;
 $('json').value=JSON.stringify(value,null,2);$('parse').textContent='';
 const ready=Boolean(run.metrics)&&run.frames.length>0,task=Object.hasOwn(Bench.tasks,value?.type)?Bench.tasks[value.type]:null;
 $('badge').textContent={invalid:'结构错误',pass:'验收通过',fail:'验收失败'}[run.status];$('badge').className=run.status==='pass'?'':'bad';
 $('summary').textContent=ready?task.name+'　·　'+run.metrics?.passed+' / '+run.frames.length+' 工况通过　·　总热功耗 '+run.metrics?.heater_mW.toFixed(1)+' mW':'请查看诊断并修正网表';
 document.querySelector('.actions [data-share]').disabled=!ready;
 $('version').textContent=Bench.version;
 $('presets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===value?.type)));
 $('contract').textContent=task?'任务为'+task.name+'。最多 '+task.budget+' 个单元，每工况目标端 ≥ '+task.limits[0]+' mW，最大非目标端 ≤ '+task.limits[1]+' mW，全阵列热功耗 ≤ '+task.limits[2]+' mW。':'未识别任务';
 $('seek').max=Math.max(0,run.frames.length-1);$('seek').disabled=$('play').disabled=!ready;
 $('unit').replaceChildren();if(Array.isArray(value?.nodes))for(const n of value.nodes.slice(0,32))if(typeof n?.id==='string')$('unit').add(new Option(n.id,n.id));
 $('unit').value=selected;$('issues').replaceChildren();
 if(!run.issues.length)$('issues').textContent='全部工况满足当前合同。';
 for(const item of run.issues){
  const b=document.createElement('button');b.className='issue '+item.severity;b.textContent=(item.severity==='warning'?'警告':'错误')+' · '+item.code+' · '+item.part+'　'+item.message;
  b.onclick=()=>{stop();if(item.part.startsWith('edge ')){const e=value.edges[Number(item.part.slice(5))];selected=Array.isArray(e)?e.find(p=>typeof p==='string'&&p.includes('.'))?.split('.')[0]:selected;}if(item.frame!==undefined)frame=item.frame;if(value?.nodes?.some?.(n=>n?.id===item.part))selected=item.part;else if(item.frame!==undefined)selected=value.edges.find(e=>e[1]===item.part)?.[0]?.split('.')[0];render();};$('issues').append(b);
 }
 if(!reuseGeometry)buildChip();render();
}
function layout(){
 const ns=design.nodes,t=design.type,coords=new Map(),pins=new Map(),outer=new Map(),level=new Map();
 const inputY=i=>64+i*52;
 const inbound=new Map(design.edges.map(([a,b])=>[b,a]));
 function depth(id,trail=new Set()){
  if(level.has(id))return level.get(id);if(trail.has(id))return 0;
  const up=['a','b'].map(p=>inbound.get(id+'.'+p)).filter(p=>p?.includes('.'));
  const l=up.length?1+Math.max(...up.map(p=>depth(p.split('.')[0],new Set([...trail,id])))):0;
  level.set(id,l);return l;
 }
 if(t!=='hex')ns.forEach(n=>depth(n.id));
 let ordered=ns;
 if(t==='hex'){ordered=[];let n=ns[0];while(n&&!ordered.includes(n)){ordered.push(n);const next=design.edges.find(e=>e[0]===n.id+'.d')?.[1]?.split('.')[0];n=ns.find(n=>n.id===next);}ordered.push(...ns.filter(n=>!ordered.includes(n)));}
 ordered.forEach((n,i)=>{
  const l=level.get(n.id),group=ns.filter(o=>level.get(o.id)===l),j=group.indexOf(n);
  const angle=i*Math.PI/3-Math.PI/2;
  const x=t==='hex'?400+221*Math.cos(angle):132+(l||0)*515/Math.max(1,...level.values());
  const y=t==='hex'?154+93*Math.sin(angle):t==='bank'?110:group.length===1?142:85+j*112;
  coords.set(n.id,[x,y]);
  for(const [k,dx,dy] of [['a',-33,-9],['b',-33,9],['c',33,-9],['d',33,9]])pins.set(n.id+'.'+k,[x+dx,y+dy]);
 });
 for(const [a,b] of design.edges){
  if(a.includes('.')===b.includes('.'))continue;
  const input=!a.includes('.'),key=input?a:b,internal=input?b:a;
  if(!pins.has(internal))continue;
  const [x,y]=coords.get(internal.split('.')[0]),i=Number(key.slice(1))-1;
  let p;
  if(t==='hex'){
   const angle=Math.atan2((y-154)/93,(x-400)/221),side=input?-1:1;
   p=[x+50*Math.cos(angle)-side*27*Math.sin(angle),y+34*Math.sin(angle)+side*26*Math.cos(angle)];
  }else if(t==='bank'){p=key==='WDM'?[40,100]:key==='THRU'?[752,100]:[x+(input?-35:35),input?182:227];}
  else p=[input?36:758,inputY(i)];
  outer.set(key,p);pins.set(key,p);
 }
 return {coords,pins,outer};
}
function scene(f){
 if(!Array.isArray(design?.nodes)||!design.nodes.length||design.nodes.length>12||!Array.isArray(design.edges)||design.edges.length>64||!design.nodes.every(n=>typeof n?.id==='string'&&/^[A-Z][A-Z0-9_]{0,11}$/.test(n.id))||!design.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(k=>typeof k==='string'))){$('drawing').textContent='修正网表格式后生成工程图';return;}
 const {coords,pins,outer}=layout(),diagnostics=run.issues.filter(e=>e.frame===undefined||e.frame===frame);
 let svg='<defs><pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#35515c"/></pattern></defs><rect width="800" height="310" fill="url(#grid)"/>';
 design.edges.forEach(([a,b],i)=>{
  const p=pins.get(a),q=pins.get(b);if(!p||!q)return;
  const v=Math.min(1,f?.links[i]||0),h=(p[0]+q[0])/2,hot=a.startsWith(selected+'.')||b.startsWith(selected+'.');
  const faulty=diagnostics.some(e=>e.part==='edge '+i);const stroke=faulty?'#ff8979':v>.0001?'rgb('+[75+65*v,140+109*v,133+57*v].map(Math.round).join(',')+')':'#49626d';
  const d='M'+p.join(' ')+' C'+h+' '+p[1]+' '+h+' '+q[1]+' '+q.join(' ');
  svg+='<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+(1.6+3*Math.sqrt(v)+(hot?1:0))+'"><title>'+esc(a+' → '+b)+' · '+(f?f.links[i].toFixed(5)+' mW':'未求解')+'</title></path>';
  if(faulty||v>.0001){const vx=q[0]-p[0],vy=q[1]-p[1];svg+='<path transform="translate('+h+' '+((p[1]+q[1])/2)+') rotate('+(Math.atan2(2*vy,vx)*180/Math.PI)+')" d="M-4 -3L3 0L-4 3" fill="none" stroke="'+stroke+'" stroke-width="2"/>';}
 });
 for(const [id,[x,y]] of coords){
  const err=diagnostics.find(e=>e.part===id),sel=id===selected;
  const color=err?(err.severity==='error'?'#ff8979':'#ffc269'):sel?'#a3f3cb':'#8db6ba';
  const watts=f?.units[id]?.heater_mW||0, thermal=$('layer').value==='heater', fill=thermal?'rgb('+[33+Math.min(166,watts),58,56].map(Math.round).join(',')+')':'#173d48';
  const symbol=design.type==='bank'?'<circle cx="0" cy="-4" r="6"/><path d="M-20 4H20"/>':'<path d="M-21 -3h5l6 -6h19l6 6h6 M-16 -3l6 6h19l6 -6"/>'+(design.type==='hex'?'<circle cx="0" cy="-3" r="3"/>':'');
  svg+='<g class="node" role="button" aria-label="'+esc(id)+'" tabindex="0" data-node="'+esc(id)+'" transform="translate('+x+' '+y+')"><rect x="-33" y="-18" width="66" height="38" rx="6" fill="'+fill+'" stroke="'+color+'" stroke-width="'+(sel?3:1.5)+'"/><g fill="none" stroke="'+color+'">'+symbol+'</g><text y="15" fill="white" text-anchor="middle" font-size="11">'+esc(id)+'</text>'+(thermal?'<text y="35" text-anchor="middle" fill="#f6c9a7" font-size="11">'+watts.toFixed(1)+' mW</text>':'')+'</g>';
 }
 for(const [id,[x,y]] of outer){const failed=diagnostics.some(e=>e.part===id);svg+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+(failed?'#ff8979':'#c7e8dc')+'"/><text x="'+x+'" y="'+(y-8)+'" fill="'+(failed?'#ff8979':'#d3e8e4')+'" text-anchor="middle" font-size="12">'+esc(id)+'</text>'}
 $('drawing').innerHTML='<svg xmlns="http://www.w3.org/2000/svg" style="background:#112e39" viewBox="0 0 800 310" aria-label="从设计网表生成的光路工程图" font-family="monospace">'+svg+'</svg>';
 $('drawing').querySelectorAll('[data-node]').forEach(el=>{const pick=()=>{selected=el.dataset.node;render();inspectUnit()};el.onclick=pick;el.onkeydown=e=>{if(e.key==='Enter')pick()};});
}
function render(){
 const verified=run.frames[frame],f=verified&&probe?Bench.evaluate(design,probe.input,probe.w):verified,n=Array.isArray(design?.nodes)?design.nodes.find(n=>n?.id===selected):null;
 $('drawing').classList.toggle('zoom',zoom);$('unit').value=selected;$('seek').value=frame;$('caption').textContent=(design?.nodes?.length||0)+' 个单元 · '+(design?.edges?.length||0)+' 条连接';
 $('context').textContent=(architectures[design?.type]||'')+' · '+source;
 $('excitation').textContent=f?(probe?'自由激励':'跟随验证工况')+' · '+f.input+' · '+f.wavelength_nm+' nm · 1 mW':'';
 if(f){
  Experiment.persist(design,design.type,selected,frame,source,probe);
  if(threeView&&chip)chip.update({related:[],linkPower:f.links},Math.max(0,design.nodes.findIndex(n=>n.id===selected)),null);
 }
 scene(f);$('ports').replaceChildren();
 if(f)for(const [id,v] of Object.entries(f.outputs)){
  const row=document.createElement('div');row.className='meter';row.innerHTML='<b>'+esc(id)+'</b><i><b style="width:'+Math.min(100,v*100)+'%"></b></i><output>'+v.toFixed(4)+'</output>';$('ports').append(row);
 }else $('ports').textContent='等待有效连接';
 const u=f?.units[selected];$('unitinfo').textContent=u?'输入 '+u.input_mW.toFixed(4)+' mW · 输出 '+u.output_mW.toFixed(4)+' mW · 加热 '+u.heater_mW.toFixed(2)+' mW':'暂无单元读数';
 $('frameinfo').textContent=f?(frame+1)+' / '+run.frames.length+'　'+verified.input+' → '+verified.target+'　'+verified.wavelength_nm+' nm　'+(verified.pass?'通过':'失败'):'无可回放工况';
 $('trend').innerHTML='';
 if(f){
  const pts=run.frames,xx=i=>42+i*840/Math.max(1,pts.length-1),yy=p=>84-72*p;
  let s='<g fill="#647b7a" font-size="11"><text x="0" y="14">1 mW</text><text x="15" y="86">0</text></g>';
  const lim=yy(Bench.tasks[design.type].limits[0]);s+='<path d="M42 '+lim+'H882" stroke="#9eaaa7" stroke-dasharray="4 4"/>';
  s+='<text x="42" y="99" fill="#597272" font-size="10">工况 1</text><text x="882" y="99" text-anchor="end" fill="#597272" font-size="10">工况 '+pts.length+'</text>';
  for(const [color,get] of [['#14866b',v=>v.outputs[v.target]],['#db8743',v=>v.leakage]]){
   s+='<polyline fill="none" stroke="'+color+'" stroke-width="2" points="'+pts.map((p,i)=>xx(i)+','+yy(get(p))).join(' ')+'"/>';
  }
  s+='<path d="M'+xx(frame)+' 5V90" stroke="#314d58"/>';pts.forEach((p,i)=>s+='<circle cx="'+xx(i)+'" cy="'+yy(p.outputs[p.target])+'" r="4" fill="'+(p.pass?'#14866b':'#cb5341')+'"/>');$('trend').innerHTML=s;
 }
 $('controls').replaceChildren();
 if(n&&Object.hasOwn(Bench.tasks,design.type))for(const k of [...Bench.controls(design.type),...(design.type==='mzi'?[]:['r'])]){
  const label=document.createElement('label'),s=document.createElement('input'),o=document.createElement('output');s.type='range';
  Object.assign(s,k==='r'?{min:design.type==='hex'?6:3.5,max:design.type==='hex'?18:30,step:.1}:{min:0,max:255,step:1});
  s.value=n[k];o.value=n[k];label.append(({q:design.type==='bank'?'环 DAC':'上臂 DAC',p:design.type==='hex'?'下臂 DAC':'输出 DAC',ra:'上环 DAC',rb:'下环 DAC',r:'半径 µm'})[k],s,o);
  s.oninput=()=>o.value=s.value;s.onchange=()=>{source="已编辑 DAC";const old=frame;n[k]=Number(s.value);applyDesign(design,n.id);frame=Math.min(old,Math.max(0,run.frames.length-1));render()};$('controls').append(label);
 }
}
$('layer').onchange=render;
$('zoom').onclick=()=>{zoom=!zoom;$('zoom').textContent=zoom?'适应视口':'放大图纸';render()};
$('svgout').onclick=()=>{const svg=$('drawing').querySelector('svg');if(svg)saveBlob('engineering-frame-'+(frame+1)+'.svg',new XMLSerializer().serializeToString(svg),'image/svg+xml')};
$('fault').onclick=()=>{source='故障样例';const d=Bench.example(Object.hasOwn(Bench.tasks,design?.type)?design.type:'mzi');d.nodes[0].q=255;applyDesign(d);const failed=run.frames.findIndex(f=>!f.pass);if(failed>=0){frame=failed;render();}};
function loadText(t){try{source='自定义配置';const parsed=JSON.parse(t);if(typeof embeddedDesign==='undefined'&&(Array.isArray(parsed)||parsed?.type==='hex7')){sessionStorage.setItem('hex7-import',JSON.stringify(parsed));location.href='hex7.html';return;}applyDesign(parsed);}catch(e){applyDesign(null);$('json').value=t;$('parse').textContent='JSON 错误：'+e.message;$('editor').open=true;}}
for(const [type,name] of Object.entries(architectures)){const b=document.createElement('button');b.dataset.type=type;b.textContent=type==='hex'?'六边形阵列 · 7 胞 34 TBU':name;b.onclick=()=>{source='参考设计';return type==='hex'&&typeof embeddedDesign==='undefined'?(location.href='hex7.html'):applyDesign(Bench.example(type))};$('presets').append(b)}
$('apply').onclick=()=>loadText($('json').value);
$('upload').onchange=async e=>{const file=e.target.files[0];if(file)loadText(await file.text());e.target.value=''};
$('unit').onchange=e=>{selected=e.target.value;render()};
$('seek').oninput=e=>{stop();probe=null;frame=+e.target.value;render()};
$('trend').onclick=e=>{if(!run.frames.length)return;const rect=e.currentTarget.getBoundingClientRect();stop();frame=Math.max(0,Math.min(run.frames.length-1,Math.round((((e.clientX-rect.left)/rect.width*900)-42)/840*(run.frames.length-1))));render()};
$('play').onclick=()=>{if(timer){stop();return} $('play').textContent='暂停';timer=setInterval(()=>{frame=(frame+1)%run.frames.length;render()},700)};
function download(name,value){saveBlob(name,JSON.stringify(value,null,2),'application/json')}
function saveBlob(name,content,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('export').onclick=()=>download('design.json',design);$('report').onclick=()=>download('verification.json',{design,...run});
applyDesign(typeof embeddedDesign==='undefined'?(prior?.design||Bench.example('mzi')):embeddedDesign,prior?.unit);
if(prior&&run.frames.length){if(prior.probe&&Experiment.mode==='sim'){probe=prior.probe;$('inputPort').value=probe.input;$('wavelength').value=probe.w}frame=Math.min(prior.frame||0,run.frames.length-1);render()}
if(Experiment.mode==='sim'){document.querySelector('h1').textContent='阵列仿真';Experiment.active('sim')}

if(shared){
 threeView=shared.three!==false&&!!chip;switchView();render();
 if(shared.detail===true)inspectUnit();
}
Share.bind(()=>run.metrics?{design,task:design.type,unit:selected,frame,probe,three:threeView}:null);
