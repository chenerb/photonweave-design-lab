const $=id=>document.getElementById(id),colors=['#008b73','#3164cd','#9761aa','#c2701c','#a84056'];
let config,report,index=0,selected=0,linkFocus=null;
const shared=Share.read('hex7');
const prior=shared||(Experiment.resume&&Experiment.get()?.design?.type==='hex7'?Experiment.get():null);
const embeddedNet=typeof embeddedDesign==='undefined'?prior?.design.topology:embeddedDesign?.topology;
let engine=(embeddedNet?embeddedNet===Hex7V2.version:new URLSearchParams(location.search).get('net')!=='v1')?Hex7V2:Hex7;
let M=engine.mesh, defaultReport=engine.measure(engine.example());
const baselineCache=new Map();
function seeds(model,t){return model===Hex7V2&&t!=='B'?Hex7V2Baselines[t]:Hex7Baselines[t]}
function reference(model,t){const key=model.version+t;if(!baselineCache.has(key))baselineCache.set(key,model.measure(seeds(model,t)));return baselineCache.get(key);}
let oppositeReport;
let currentBase='',chipScene,threeView=true;
const fmt=(v,n=2)=>v==null?'—':v.toFixed(n);
function save(name,value){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500);}
function graph(f){
 const sx=x=>120+(x+1)*78,sy=y=>40+(y+2.6)*78,pt=p=>[sx(p[0]),sy(p[1])],point=i=>pt(M.ports[i].xy);
 const hits=new Set(f.related.map(r=>r.id)),units=new Set(f.related.flatMap(r=>[M.links[r.i].a>>2,M.links[r.i].b>>2]));
 let s='';
 M.cells.forEach(c=>{const [x,y]=pt(c.center);s+='<text x="'+x+'" y="'+y+'" fill="#698d97" text-anchor="middle" font-size="14">'+c.id+'</text>'});
 M.links.forEach((l,i)=>{const [a,b]=[point(l.a),point(l.b)],v=f.linkPower[i],hot=hits.has(l.id);
  const color=linkFocus===i?'#ffffcc':hot?'#ffb55e':v>.005?'#82e8b3':'#466774';
  s+='<path d="M'+a+' L'+b+'" fill="none" stroke="'+color+'" stroke-width="'+(linkFocus===i?6:hot?3.6:1.4+2*Math.min(1,Math.sqrt(v)))+'"><title>'+l.id+' · '+M.ports[l.a].id+' ↔ '+M.ports[l.b].id+' · '+fmt(v,5)+' mW</title></path>';
 });
 for(const west of [true,false]){
  const group=M.boundary.filter(b=>west?b.name.startsWith('in')||b.name.endsWith('W'):b.name.startsWith('out')||b.name.endsWith('E')).sort((a,b)=>point(Hex7.io[a.name])[1]-point(Hex7.io[b.name])[1]);
  group.forEach((b,j)=>{const p=point(b.port),x=west?49:704,y=46+j*69,color=b.name===f.target?'#ffb55e':b.name===f.input?'#c4ffda':['in1','testW','out4','testE'].includes(b.name)?'#d79bff':'#84a5ab';
   s+='<path d="M'+p+' L'+(west?86:677)+' '+y+' H'+x+'" fill="none" stroke="'+color+'" stroke-width="1.5"/><text x="'+(x+(west?-3:3))+'" y="'+(y+4)+'" text-anchor="'+(west?'end':'start')+'" fill="'+color+'" font-size="12">'+b.name+'</text>';
  });
 }
 M.nodes.forEach(n=>{const [x,y]=pt(n.center),active=n.index===selected;
  const a=pt(n.vertices[0]),b=pt(n.vertices[1]),angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
  s+='<g tabindex="0" role="button" aria-label="'+n.id+'" data-tbu="'+n.index+'" transform="translate('+x+' '+y+')"><rect transform="rotate('+angle+')" x="-24" y="-10" width="48" height="20" rx="5" fill="'+(active?'#bcf6d4':'#19424d')+'" stroke="'+(units.has(n.index)?'#ffb55e':'#89b6bb')+'" stroke-width="'+(active?3:1.6)+'"/><text text-anchor="middle" dy="4" fill="'+(active?'#163c37':'white')+'" font-size="11">'+n.id+'</text></g>';
 });
 const maxY=Math.max(422,...M.ports.map(p=>sy(p.xy[1])+30)),minY=Math.min(0,...M.ports.map(p=>sy(p.xy[1])-20));
 $('schematic').innerHTML='<svg viewBox="0 '+minY+' 760 '+(maxY-minY)+'" font-family="monospace" aria-label="七胞四端口网表">'+s+'</svg>';
 $('schematic').querySelectorAll('[data-tbu]').forEach(g=>{g.onclick=()=>{selected=+g.dataset.tbu;render();inspectUnit()};g.onkeydown=e=>{if(e.key==='Enter')g.onclick()}});
}
function spectrum(f){
 const X=w=>45+(w-1540)*34.5,Y=p=>151-2.5*(60+Math.max(-60,Math.min(0,10*Math.log10(Math.max(1e-30,p)))));
 let s='';for(let i=0;i<4;i++){const y=1+i*50;s+='<path d="M45 '+y+'H735" stroke="#dde6e2"/><text x="2" y="'+(y+12)+'" font-size="11">'+(-20*i)+' dB</text>';}
 for(let k=0;k<5;k++){if(+$('specport').value>=0&&+$('specport').value!==k)continue;
  const base=defaultReport.spectrum.map(v=>X(v.w)+','+Y(v.p[k])).join(' ');
  s+='<polyline fill="none" stroke="'+colors[k]+'" stroke-dasharray="4 4" opacity=".55" points="'+base+'"/>';
  const pts=report.spectrum.map(v=>X(v.w)+','+Y(v.p[k])).join(' ');s+='<polyline fill="none" stroke="'+colors[k]+'" stroke-width="1.5" points="'+pts+'"/>';}
 for(let i=0;i<5;i++)s+='<text x="'+X(1540+5*i)+'" y="174" text-anchor="middle" font-size="12">'+(1540+5*i)+'</text>';
 s+='<path d="M'+X(f.w)+' 0V151" stroke="#253c46" stroke-dasharray="3 3"/>';$('spectrum').innerHTML=s;
 $('bands').innerHTML=report.filters.map((v,i)=>'<span style="color:'+colors[i]+'">'+v.output+' 峰 '+fmt(v.peak_nm,2)+' nm</span>').join('　');
}
function inspectUnit(){openTbuDetail()}
$('structure').onclick=inspectUnit;
function render(){
 Experiment.persist(config,$('task').value,M.nodes[selected].id,index,currentBase);
 const f=report.frames[index],n=M.nodes[selected];$('unit').value=selected;graph(f);if(threeView&&chipScene)chipScene.update(f,selected,linkFocus);spectrum(f);comparison(f);
 $('condition').textContent=f.task+' · '+f.input+' → '+f.target+' · '+f.w+' nm';
 $('meters').innerHTML=Object.entries(f.values).map(([k,v])=>'<div class="meter"><b>'+k+'</b><i><b style="width:'+Math.min(100,v*100)+'%"></b></i><output>'+fmt(v,5)+'</output></div>').join('');
 $('toUnit').textContent='调节 '+n.id+' 的 DAC';
 $('why').style.color=f.pass?'#16694f':'#944735';$('why').textContent=(f.pass?'此工况通过。':'此工况未通过。')+'目标 '+f.target+' 插损 '+fmt(f.il)+' dB，最大串扰 '+fmt(f.xt)+' dB。';
 $('path').innerHTML=(f.method==='energized_links'?'未检出目标场重叠，列出已激励链路。':'观测端 '+f.suspect+' · 正反向场重叠排序')+'<br>'+f.related.map(v=>{const l=M.links[v.i];return '<button data-link="'+v.i+'" data-pin="'+(l.a>>2)+'">'+l.id+' '+M.ports[l.a].id+' ↔ '+M.ports[l.b].id+'</button>';}).join('')||'当前观测端无可测场重叠';
 $('path').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=+b.dataset.pin;linkFocus=+b.dataset.link;render()});
 $('pins').textContent='出射功率 (mW)　'+['a','b','c','d'].map((k,j)=>k+' '+fmt(f.pins[selected*4+j],4)).join('　');
 $('controls').replaceChildren();Hex7.keys.forEach((key,j)=>{const pos=selected*4+j,l=document.createElement('label'),s=document.createElement('input'),o=document.createElement('output');Object.assign(s,{type:'range',min:0,max:255,step:1,value:config.dac[pos]});o.value=s.value;s.oninput=()=>o.value=s.value;s.onchange=()=>{const d=structuredClone(config);d.dac[pos]=+s.value;submit(d)};l.append(['上臂','下臂','上环','下环'][j]+' #'+(pos+1),s,o);$('controls').append(l)});
 $('frames').replaceChildren();$('caseMobile').replaceChildren();
 report.frames.forEach((v,i)=>{if(($('failed').checked&&v.pass)||($('task').value&&$('task').value!==v.task))return;
  const b=document.createElement('button');b.innerHTML='<b>'+v.input+' → '+v.target+'</b><i class="'+(v.pass?'':'failed')+'">'+(v.pass?'通过':'失败')+'</i><small>'+v.task+' · '+v.w+' nm</small>';$('caseMobile').add(new Option(v.task+' · '+v.input+' → '+v.target+' · '+v.w+' nm · '+(v.pass?'通过':'失败'),i));b.setAttribute('aria-current',String(index===i));b.onclick=()=>pickCase(i);$('frames').append(b);
 });
 $('caseMobile').value=index;
 $('caseMobile').disabled=!$('caseMobile').options.length;
 $('emptyCases').hidden=!!$('caseMobile').options.length;
 drawMatrices();
}
function submit(value,label='自定义'){
 try{const d=engine.normalize(value),r=engine.measure(d);oppositeReport=(engine===Hex7?Hex7V2:Hex7).measure(d.dac);currentBase=label;config=d;report=r;linkFocus=null;$('json').value=JSON.stringify(d);$('err').textContent='';$('status').textContent=r.status==='pass'?'全项通过':'部分工况未通过';$('status').className=r.status==='pass'?'':'bad';$('summary').textContent=r.frames.filter(f=>f.pass).length+' / 57 工况通过　·　136 路 DAC　·　1 mW 输入';render();}
 catch(e){showPage('configure');$('err').closest('details').open=true;$('err').textContent=e.message;$('status').textContent='配置被拒绝';$('status').className='bad';$('summary').textContent='下方保留上一次有效配置的结果';}
}
function Hex7Validator(x){(x?.topology===Hex7V2.version?Hex7V2:x?.topology===Hex7.version?Hex7:engine).normalize(x)}
function read(s){try{const x=JSON.parse(s);try{Hex7Validator(x)}catch(e){submit(x);return;}if(x?.topology===Hex7.version||x?.topology===Hex7V2.version)setModel(x.topology===Hex7.version?Hex7:Hex7V2);submit(x)}catch(e){showPage('configure');$('err').closest('details').open=true;$('err').textContent=e.message;$('status').textContent='JSON 无效';$('summary').textContent='下方保留上一次有效配置的结果';}}
function showPage(name){
 for(const page of ['trace','compare','configure'])$(page).hidden=page!==name;
 document.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.page===name)));
 if(name==='trace'&&threeView&&chipScene&&report)chipScene.update(report.frames[index],selected,linkFocus);
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>showPage(b.dataset.page));
$('toUnit').onclick=()=>{showPage('configure');$('unit').focus()};
$('toTrace').onclick=()=>{showPage('trace');document.querySelector('[data-page=trace]').focus()};
function pickCase(i){index=i;linkFocus=null;const f=report.frames[i],first=f.related[0];if(first)selected=M.links[first.i].a>>2;$('gapDetails').open=!f.pass;render();}
$('caseMobile').onchange=()=>pickCase(+$('caseMobile').value);
$('unit').replaceChildren(...M.nodes.map(n=>new Option(n.id,n.index)));$('unit').onchange=()=>{selected=+$('unit').value;render()};
$('failed').onchange=$('task').onchange=()=>{const i=report.frames.findIndex(f=>(!$('failed').checked||!f.pass)&&(!$('task').value||$('task').value===f.task));if(i>=0)pickCase(i);else render()};
$('apply').onclick=()=>read($('json').value);$('file').onchange=async e=>{if(e.target.files[0])read(await e.target.files[0].text());e.target.value=''};
$('report').onclick=()=>save('hex7-report.json',report);$('export').onclick=()=>save('hex7-dac.json',config);$('netlist').onclick=()=>save('hex7-netlist.json',M);
function compareHardware(i){
 const fmtStats=(r,t)=>{const f=r.frames.filter(v=>v.task===t);return fmt(f[0].meanF,4)+' · '+f.filter(v=>v.pass).length+'/'+f.length};
 const label=engine===Hex7?'v1':'v2';
 const a=engine===Hex7?report:oppositeReport,b=engine===Hex7V2?report:oppositeReport;
 const bbtn=[...$('baselines').querySelectorAll('button')].find(b=>b.dataset.task==='B');
 if(bbtn)bbtn.textContent=engine===Hex7V2?'B 滤波（v1 码）':'B 五通道滤波';
 if($('task').value){const group=report.frames.filter(f=>f.task===$('task').value),passed=group.filter(f=>f.pass).length;
 $('status').textContent=$('task').value+' · '+passed+' / '+group.length+' 通过';$('status').className=passed===group.length?'':'bad';
 }else{$('status').textContent=report.status==='pass'?'全项通过':'部分工况未通过';$('status').className=report.status==='pass'?'':'bad';}
 $('net1').setAttribute('aria-pressed',String(engine===Hex7));$('net2').setAttribute('aria-pressed',String(engine===Hex7V2));
 $('hardwareCompare').innerHTML='<table><tr><th>驱动方式</th><th>任务</th><th>原版 v1 · 平均 F / 通过数</th><th>改线 v2 · 平均 F / 通过数</th></tr>'+['C','D'].flatMap(t=>[['同一组当前 DAC',a,b],['各自优化 DAC',reference(Hex7,t),reference(Hex7V2,t)]].map(([name,x,y])=>'<tr><td>'+name+'</td><td>'+t+'</td><td>'+fmtStats(x,t)+'</td><td>'+fmtStats(y,t)+'</td></tr>')).join('')+'</table>';
 const stats=r=>{const s=hexSingularValues(r.matrices[i].U);return 'F '+fmt(r.matrices[i].F,4)+'，秩 '+s.filter(v=>v>s[0]*1e-9).length+'，σₘᵢₙ '+s[3].toExponential(3)};
 $('witness').textContent='当前 3D 网表 '+label+'　｜　同组 DAC，'+a.matrices[i].w+' nm　｜　v1 '+stats(a)+'　｜　v2 '+stats(b)+'（相对容差 10⁻⁹）';
}
function drawMatrices(){
 const i=+$('matrixwave').value||0;compareHardware(i);
 for(const [r,id] of [[report,'matrix'],[defaultReport,'defaultmatrix']]){
  const m=r.matrices[i];$(id).textContent='行 out1–4，列 in1–4 · 复振幅\n'+m.U.map(row=>row.map(([a,b])=>a.toFixed(3)+(b<0?'':'+')+b.toFixed(3)+'i').join('   ')).join('\n')+'\n效率 '+fmt(m.efficiency*100)+'% · F '+fmt(m.F,4);
 }
}
function comparison(f){
 const old=defaultReport.frames[index],rows=[];
 function metric(label,a,b,limit,upper,unit=''){
  const delta=a==null?null:Math.max(0,upper?a-limit:limit-a);
  rows.push([label,fmt(b,3),fmt(a,3),(upper?'≤':'≥')+limit+unit,delta==null?'未检出':delta<1e-9?'通过':fmt(delta,3),delta==null||delta>1e-9]);
 }
 metric('目标插损 dB',f.il,old.il,f.task==='B'?6:12,true);metric('串扰 dB',f.xt,old.xt,f.task==='B'?-25:-20,true);
 if(f.task==='B'){
  const a=f.filter,b=old.filter;
  metric('峰偏差 nm',a.peak_nm==null?null:Math.abs(a.ref-a.peak_nm),b.peak_nm==null?null:Math.abs(b.ref-b.peak_nm),.15,true);
  metric('峰插损 dB',a.il_dB,b.il_dB,6,true);metric('群时延 ps',a.delay_ripple_ps,b.delay_ripple_ps,.5,true);
  const spacing=(r,i)=>{const v=r.filters[i].peak_nm,others=[i-1,i+1].filter(j=>j>=0&&j<5);if(v===null||others.some(j=>r.filters[j].peak_nm===null))return null;return Math.min(...others.map(j=>(v-r.filters[j].peak_nm)*Math.sign(i-j)))};
  metric('相邻间距 nm',spacing(report,index),spacing(defaultReport,index),1,false);
 }else{metric('波长 F',f.F,old.F,.90,false);metric('均值 F',f.meanF,old.meanF,.95,false);}
 $('gaps').innerHTML='<table><tr><th>指标</th><th>默认</th><th>当前</th><th>门槛</th><th>差距</th></tr>'+rows.map(r=>'<tr class="'+(r[5]?'miss':'')+'">'+r.slice(0,5).map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</table>';
 const count=(r,t)=>r.frames.filter(f=>(t==='全部'||f.task===t)&&f.pass).length;
 $('activeConfig').textContent='当前 DAC：'+currentBase;
 $('scoreline').textContent=currentBase+'　｜　通过数（默认 → 当前）　'+['B','C','D','全部'].map((t,j)=>t+' '+count(defaultReport,t)+' → '+count(report,t)+' / '+[5,8,44,57][j]).join('　');
 $('baselines').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(currentBase==='默认'?b.dataset.task==='默认':/^[BCD] /.test(currentBase)&&currentBase[0]===b.dataset.task)));
 if(f.task!=='B')$('matrixwave').value=report.matrices.findIndex(v=>v.task===f.task&&v.w===f.w);
}
function baseline(t){
 const d=t==='默认'?engine.example():{type:'hex7',dac:[...seeds(engine,t)]};
 $('task').value=t==='默认'?'':t;$('failed').checked=false;
 const sample=engine.measure(d);index=sample.frames.findIndex(f=>f.task===t&&f.pass);if(index<0)index=Math.max(0,sample.frames.findIndex(f=>f.task===t));const hit=sample.frames[index].related[0];selected=hit?M.links[hit.i].a>>2:0;submit(d,t==='默认'?t:t==='B'&&engine===Hex7V2?'B 旧版码':t+' 基线');
}
for(const t of ['默认','B','C','D']){const b=document.createElement('button');b.dataset.task=t;b.textContent=({'默认':'默认码',B:'B 五通道滤波',C:'C 双波长路由',D:'D 宽带路由'})[t];b.onclick=()=>baseline(t);$('baselines').append(b)}
defaultReport.matrices.forEach((v,i)=>$('matrixwave').add(new Option(v.task+' · '+v.w+' nm',i)));$('matrixwave').onchange=drawMatrices;
for(let i=0;i<5;i++)$('specport').add(new Option('out'+(i+1),i));$('specport').onchange=()=>spectrum(report.frames[index]);
function view(three){
 threeView=three;$('chip3').hidden=!three;$('schematic').hidden=three;$('homeview').hidden=!three;$('inspect3').hidden=!three;
 $('view3').setAttribute('aria-pressed',String(three));$('view2').setAttribute('aria-pressed',String(!three));
 if(three&&chipScene&&report)chipScene.update(report.frames[index],selected,linkFocus);
}
function prepareScene(){const pose=chipScene?.pose();chipScene?.dispose();chipScene=null;$('view3').disabled=false;try{chipScene=makeChipScene($('chip3'),M,hit=>{if(hit.unit!==undefined)selected=hit.unit;if(hit.link!==undefined){linkFocus=hit.link;selected=M.links[hit.link].a>>2}render();if(hit.unit!==undefined)inspectUnit()},Hex7.mesh);chipScene.restore(pose);view(threeView)}
catch(e){view(false);$('view3').disabled=true;$('viewhint').textContent='此浏览器无法创建 WebGL 场景，已显示同网表二维端口图。'}
}
function setModel(next){
 if(engine===next)return;
 engine=next;M=engine.mesh;defaultReport=engine.measure(engine.example());
 // Drop the old field result before rebuilding geometry.
 report=null;prepareScene();
}
function changeModel(next){
 if(engine===next)return;const dac=[...config.dac];setModel(next);submit(dac,'跨网表 · 同组 DAC');
}
$('net1').onclick=()=>changeModel(Hex7);$('net2').onclick=()=>changeModel(Hex7V2);
prepareScene();
$('view3').onclick=()=>view(true);$('view2').onclick=()=>view(false);$('inspect3').onclick=()=>chipScene?.inspect(selected);$('homeview').onclick=()=>chipScene?.reset();
let initial=typeof embeddedDesign==='undefined'?prior?.design??null:embeddedDesign;
if(!shared&&typeof embeddedDesign==='undefined'){try{const saved=sessionStorage.getItem('hex7-import');if(saved){initial=JSON.parse(saved);sessionStorage.removeItem('hex7-import')}}catch{}}
if(initial===null)baseline(engine===Hex7V2?'C':'B');else{
 if(initial?.topology===Hex7.version||initial?.topology===Hex7V2.version)setModel(initial.topology===Hex7.version?Hex7:Hex7V2);
 try{engine.normalize(initial)}catch{baseline(engine===Hex7V2?'C':'B')}submit(initial,prior?.source||'自定义 DAC')
}

if(prior){
 $('task').value=prior.task||'';
 index=prior.frame??Math.max(0,report.frames.findIndex(f=>f.task===prior.task&&f.pass));
 if(!shared&&report.frames[index]?.task!==prior.task&&prior.task)index=Math.max(0,report.frames.findIndex(f=>f.task===prior.task));
 selected=Math.max(0,M.nodes.findIndex(n=>n.id===prior.unit));render();
}
Experiment.active(Experiment.mode==='verify'?'verify':'sim');
if(Experiment.mode==='verify')showPage('compare');

if(shared){
 $('failed').checked=shared.failed===true;
 view(shared.three!==false&&!!chipScene);showPage(shared.page);render();
 if(shared.detail===true)inspectUnit();
}
Share.bind(()=>({design:config,task:$('task').value,unit:M.nodes[selected].id,frame:index,three:threeView,
 failed:$('failed').checked,page:document.querySelector('[data-page][aria-pressed=true]').dataset.page}));
