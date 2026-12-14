const $=id=>document.getElementById(id);
const choices={hex7:['七胞 MRR–MZI 网格','34 个双环单元','B C D'],mzi:['前馈 MZI 网格','6 个干涉单元','mzi'],bank:['MRR 权重阵列','4 个微环单元','bank']};
let type='hex7';
function reference(){
 const task=$('task').value,v2=$('net').value==='v2';
 return type==='hex7'?(v2?Hex7V2:Hex7).normalize((v2&&task!=='B'?Hex7V2Baselines:Hex7Baselines)[task]):Bench.example(type);
}
function prepare(raw){
 const ref=reference();
 if(type==='hex7')return ($('net').value==='v2'?Hex7V2:Hex7).normalize(raw);
 const dac=Array.isArray(raw)?raw:raw?.dac,keys=Bench.controls(type);
 if(!Array.isArray(dac)||dac.length!==ref.nodes.length*keys.length||!dac.every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw Error('此阵列需要 '+ref.nodes.length*keys.length+' 个 0–255 整数。');
 ref.nodes.forEach((n,i)=>keys.forEach((k,j)=>n[k]=dac[i*keys.length+j]));return ref;
}
function preview(){
 const d=reference(),custom=document.querySelector('[name=source]:checked').value==='custom';
 $('custom').hidden=!custom;$('error').textContent='';$('name').textContent=choices[type][0];
 $('desc').textContent=Experiment.taskNames[$('task').value]+' · '+choices[type][1];
 const count=type==='hex7'?136:type==='mzi'?12:4;
 $('format').textContent='JSON 数组，'+count+' 个 0–255 整数。'+({hex7:'T01–T34 依次填写上臂、下臂、上环、下环。',mzi:'M1–M6 依次填写上臂和输出相位 DAC。',bank:'R1–R4 各填写一个环 DAC。'})[type];
 $('sourceInfo').textContent=custom?'使用提交的 '+count+' 路 DAC':type==='hex7'&&$('net').value==='v2'&&$('task').value==='B'?'载入 v1 滤波参考码，在 v2 网表上验证。':'载入此任务的 '+count+' 路参考 DAC。';
 const mesh=type==='hex7'?Hex7.mesh:null;
 let paths='',nodes='';
 if(mesh){
  const tr=([x,y])=>[92+x*29,76+y*18];for(const e of mesh.links)paths+='<path d="M'+tr(mesh.ports[e.a].xy)+'L'+tr(mesh.ports[e.b].xy)+'"/>';
  for(const n of mesh.nodes){const [x,y]=tr(n.center);nodes+='<rect x="'+(x-7)+'" y="'+(y-3)+'" width="14" height="6" rx="2" transform="rotate('+(-n.angle*180/Math.PI)+' '+x+' '+y+')"/>';}
 }else{
  const g=network(type),tr=([x,y])=>[x*.40+8,y*.65+8];for(const e of g.edges)paths+='<path d="M'+tr(g.ports[e.a])+'L'+tr(g.ports[e.b])+'"/>';
  for(const n of g.nodes){const [x,y]=tr([n.x,n.y]);nodes+=type==='bank'?'<circle cx="'+x+'" cy="'+(y-6)+'" r="9" fill="none" stroke="#9af0c4" stroke-width="2"/>':'<rect x="'+(x-10)+'" y="'+(y-6)+'" width="20" height="12" rx="3"/>'}
 }
 $('preview').innerHTML='<g stroke="#7fc2b2" fill="none">'+paths+'</g><g fill="#9af0c4">'+nodes+'</g>';
}
function select(t){type=t;const tasks=choices[t][2].split(' ');$('task').replaceChildren(...tasks.map(k=>new Option(Experiment.taskNames[k],k)));if(t==='hex7')$('task').value='C';
 $('netrow').hidden=t!=='hex7';document.querySelectorAll('#arrays button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===type)));preview();}
for(const [t,[name,desc]] of Object.entries(choices)){const b=document.createElement('button');b.dataset.type=t;b.innerHTML='<strong>'+name+'</strong><small>'+desc+'</small>';b.onclick=()=>select(t);$('arrays').append(b)}
$('task').onchange=$('net').onchange=preview;document.querySelectorAll('[name=source]').forEach(r=>r.onchange=preview);
$('file').onchange=async e=>{if(e.target.files[0])$('codes').value=await e.target.files[0].text()};
$('start').onclick=()=>{try{
 const custom=document.querySelector('[name=source]:checked').value==='custom',design=custom?prepare(JSON.parse($('codes').value)):reference();
 Experiment.save({design,task:$('task').value,unit:null,frame:null,source:custom?'自定义 DAC':type==='hex7'?($('task').value+($('net').value==='v2'&&$('task').value==='B'?' 旧版码':' 基线')):'参考设计',mode:'sim'});location.href=Experiment.href('sim');
}catch(e){$('error').textContent='无法载入：'+e.message}};
const prior=Experiment.get();if(prior){$('resume').hidden=false;$('resume').href=Experiment.href(prior.mode==='sim'?'sim':'verify');$('resume').textContent='继续 '+(choices[prior.design?.type]?.[0]||'阵列实验')}
select('hex7');Experiment.nav();
