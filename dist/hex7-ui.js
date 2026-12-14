const $=id=>document.getElementById(id),M=Hex7.mesh,colors=['#008b73','#3164cd','#9761aa','#c2701c','#a84056'];
let config,report,index=0,selected=0,linkFocus=null;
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
  const group=M.boundary.filter(b=>west?b.name.startsWith('in')||b.name.endsWith('W'):b.name.startsWith('out')||b.name.endsWith('E')).sort((a,b)=>point(a.port)[1]-point(b.port)[1]);
  group.forEach((b,j)=>{const p=point(b.port),x=west?49:704,y=46+j*69,color=b.name===f.target?'#ffb55e':b.name===f.input?'#c4ffda':'#84a5ab';
   s+='<path d="M'+p+' L'+(west?86:677)+' '+y+' H'+x+'" fill="none" stroke="'+color+'" stroke-width="1.5"/><text x="'+(x+(west?-3:3))+'" y="'+(y+4)+'" text-anchor="'+(west?'end':'start')+'" fill="'+color+'" font-size="12">'+b.name+'</text>';
  });
 }
 M.nodes.forEach(n=>{const [x,y]=pt(n.center),active=n.index===selected;
  const a=pt(n.vertices[0]),b=pt(n.vertices[1]),angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
  s+='<g tabindex="0" role="button" aria-label="'+n.id+'" data-tbu="'+n.index+'" transform="translate('+x+' '+y+')"><rect transform="rotate('+angle+')" x="-24" y="-10" width="48" height="20" rx="5" fill="'+(active?'#bcf6d4':'#19424d')+'" stroke="'+(units.has(n.index)?'#ffb55e':'#89b6bb')+'" stroke-width="'+(active?3:1.6)+'"/><text text-anchor="middle" dy="4" fill="'+(active?'#163c37':'white')+'" font-size="11">'+n.id+'</text></g>';
 });
 const maxY=Math.max(422,...M.ports.map(p=>sy(p.xy[1])+30)),minY=Math.min(0,...M.ports.map(p=>sy(p.xy[1])-20));
 $('schematic').innerHTML='<svg viewBox="0 '+minY+' 760 '+(maxY-minY)+'" font-family="monospace" aria-label="七胞四端口网表">'+s+'</svg>';
 $('schematic').querySelectorAll('[data-tbu]').forEach(g=>{g.onclick=()=>{selected=+g.dataset.tbu;render()};g.onkeydown=e=>{if(e.key==='Enter')g.onclick()}});
}
function spectrum(f){
 const X=w=>45+(w-1540)*34.5,Y=p=>151-2.5*(60+Math.max(-60,Math.min(0,10*Math.log10(Math.max(1e-30,p)))));
 let s='';for(let i=0;i<4;i++){const y=1+i*50;s+='<path d="M45 '+y+'H735" stroke="#dde6e2"/><text x="2" y="'+(y+12)+'" font-size="11">'+(-20*i)+' dB</text>';}
 for(let k=0;k<5;k++){const pts=report.spectrum.map(v=>X(v.w)+','+Y(v.p[k])).join(' ');s+='<polyline fill="none" stroke="'+colors[k]+'" stroke-width="1.5" points="'+pts+'"/>';}
 for(let i=0;i<5;i++)s+='<text x="'+X(1540+5*i)+'" y="174" text-anchor="middle" font-size="12">'+(1540+5*i)+'</text>';
 s+='<path d="M'+X(f.w)+' 0V151" stroke="#253c46" stroke-dasharray="3 3"/>';$('spectrum').innerHTML=s;
 $('bands').innerHTML=report.filters.map((v,i)=>'<span style="color:'+colors[i]+'">'+v.output+' 峰 '+fmt(v.peak_nm,2)+' nm</span>').join('　');
}
function render(){
 const f=report.frames[index],n=M.nodes[selected];$('unit').value=selected;graph(f);spectrum(f);
 $('condition').textContent=f.task+' · '+f.input+' → '+f.target+' · '+f.w+' nm';
 $('meters').innerHTML=Object.entries(f.values).map(([k,v])=>'<div class="meter"><b>'+k+'</b><i><b style="width:'+Math.min(100,v*100)+'%"></b></i><output>'+fmt(v,5)+'</output></div>').join('');
 $('why').textContent=(f.pass?'通过':'失败')+' · 插损 '+fmt(f.il)+' dB（≤ '+(f.task==='B'?6:12)+'），串扰 '+fmt(f.xt)+' dB（≤ '+(f.task==='B'?-25:-20)+'）'+(f.F!==undefined?'，F '+fmt(f.F,4)+'（≥ 0.90），均值 '+fmt(f.meanF,4)+'（≥ 0.95）':'，峰位 '+fmt(f.filter.peak_nm,3)+' nm（±0.15），相邻间距 '+(f.filter.spacing_ok?'通过':'失败')+'，群延迟起伏 '+fmt(f.filter.delay_ripple_ps,3)+' ps（≤ 0.5）');
 $('path').innerHTML=(f.method==='energized_links'?'未检出目标场重叠，列出已激励链路。':'观测端 '+f.suspect+' · 正反向场重叠排序')+'<br>'+f.related.map(v=>{const l=M.links[v.i];return '<button data-link="'+v.i+'" data-pin="'+(l.a>>2)+'">'+l.id+' '+M.ports[l.a].id+' ↔ '+M.ports[l.b].id+'</button>';}).join('')||'当前观测端无可测场重叠';
 $('path').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=+b.dataset.pin;linkFocus=+b.dataset.link;render()});
 $('pins').textContent='出射功率 (mW)　'+['a','b','c','d'].map((k,j)=>k+' '+fmt(f.pins[selected*4+j],4)).join('　');
 $('controls').replaceChildren();Hex7.keys.forEach((key,j)=>{const pos=selected*4+j,l=document.createElement('label'),s=document.createElement('input'),o=document.createElement('output');Object.assign(s,{type:'range',min:0,max:255,step:1,value:config.dac[pos]});o.value=s.value;s.oninput=()=>o.value=s.value;s.onchange=()=>{const d=structuredClone(config);d.dac[pos]=+s.value;submit(d)};l.append(['上臂','下臂','上环','下环'][j]+' #'+(pos+1),s,o);$('controls').append(l)});
 $('frames').replaceChildren();
 report.frames.forEach((v,i)=>{if(($('failed').checked&&v.pass)||($('task').value&&$('task').value!==v.task))return;
  const b=document.createElement('button');b.textContent=(v.pass?'通过':'失败')+'　'+v.task+' · '+v.input+' → '+v.target+'　'+v.w+' nm';b.setAttribute('aria-current',String(index===i));b.onclick=()=>{index=i;linkFocus=null;const first=v.related[0];if(first)selected=M.links[first.i].a>>2;render()};$('frames').append(b);
 });
 const mat=report.matrices.find(m=>m.task===f.task&&m.w===f.w);
 $('matrix').textContent=mat?'行 out1–4，列 in1–4 · 复振幅\n'+mat.U.map(row=>row.map(([r,i])=>r.toFixed(3)+(i<0?'':'+')+i.toFixed(3)+'i').join('    ')).join('\n')+'\n效率 '+fmt(mat.efficiency*100)+'% · F '+fmt(mat.F,4):'B 工况从 in1 注入；五个输出见端口功率与透射谱。';
}
function submit(value){
 try{const d=Hex7.normalize(value),r=Hex7.measure(d);config=d;report=r;linkFocus=null;$('json').value=JSON.stringify(d);$('err').textContent='';$('status').textContent=r.status==='pass'?'初筛通过':'初筛失败';$('status').className=r.status==='pass'?'':'bad';$('summary').textContent=r.frames.filter(f=>f.pass).length+' / 57 工况通过　·　136 路 DAC　·　1 mW 输入';render();}
 catch(e){$('err').closest('details').open=true;$('err').textContent=e.message;$('status').textContent='配置被拒绝';$('status').className='bad';$('summary').textContent='下方保留上一次有效配置的结果';}
}
function read(s){try{submit(JSON.parse(s))}catch(e){$('err').closest('details').open=true;$('err').textContent=e.message;$('status').textContent='JSON 无效';$('summary').textContent='下方保留上一次有效配置的结果';}}
$('unit').replaceChildren(...M.nodes.map(n=>new Option(n.id,n.index)));$('unit').onchange=()=>{selected=+$('unit').value;render()};
$('failed').onchange=$('task').onchange=()=>{const i=report.frames.findIndex(f=>(!$('failed').checked||!f.pass)&&(!$('task').value||$('task').value===f.task));if(i>=0)index=i;linkFocus=null;render()};
$('apply').onclick=()=>read($('json').value);$('file').onchange=async e=>{if(e.target.files[0])read(await e.target.files[0].text());e.target.value=''};
$('report').onclick=()=>save('hex7-report.json',report);$('export').onclick=()=>save('hex7-dac.json',config);$('netlist').onclick=()=>save('hex7-netlist.json',M);
let initial=typeof embeddedDesign==='undefined'?Hex7.example():embeddedDesign;
if(typeof embeddedDesign==='undefined'){try{const saved=sessionStorage.getItem('hex7-import');if(saved){initial=JSON.parse(saved);sessionStorage.removeItem('hex7-import')}}catch{}}
try{Hex7.normalize(initial)}catch{submit(Hex7.example())}
submit(initial);
