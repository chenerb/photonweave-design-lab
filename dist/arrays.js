const el=id=>document.getElementById(id);
const modes={
 mzi:['前馈 MZI 网格','4 × 4 · 6 MZI','四条空间通道经过四列交错干涉单元。选择输入端口，再改变某一级的分束与输出相位。'],
 bank:['MRR 权重阵列','4 λ · 4 MRR','四个等功率波长沿公共总线传播。每个加下载微环把部分功率送入独立探测端，其余光继续流向下一环。'],
 hex:['六边形 MRR–MZI 网格','1 HEX · 6 TBU','沿六边形顺时针闭合一条反馈波导。每条边的 TBU 用双微环干涉仪连接外部端口与循环通道。']
};
const graphs=Object.fromEntries(Object.keys(modes).map(k=>[k,network(k)]));
let g,selected;
function renderGraph(){
 const marker='<defs><marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8" fill="#8be2b9"/></marker></defs>';
 const lines=g.edges.map(e=>{
  const [x,y]=g.ports[e.a],[xx,yy]=g.ports[e.b];
  return '<path d="M'+x+' '+y+' L'+(x+xx)/2+' '+(y+yy)/2+' L'+xx+' '+yy+'" stroke="#8be2b9" stroke-width="2" fill="none" marker-mid="url(#arrow)"><title>'+e.a+' → '+e.b+'</title></path>';
 });
 const units=g.nodes.map((n,i)=>'<g transform="rotate('+(g.type==='hex'?(i-2)*60+90:0)+' '+n.x+' '+n.y+')" class="cell '+(n===selected?'selected':'')+'" data-id="'+n.id+'"><rect x="'+(n.x-29)+'" y="'+(n.y-13)+'" width="58" height="26" rx="6"/><text x="'+n.x+'" y="'+(n.y+4)+'" text-anchor="middle">'+n.id+'</text></g>');
 const ext=Object.entries(g.ports).filter(([k])=>!k.includes('.')).map(([k,[x,y]])=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#baf4d6"/><text class="port" x="'+x+'" y="'+(y-6)+'" text-anchor="middle">'+k+'</text>');
 el('net').innerHTML=marker+lines.join('')+units.join('')+ext.join('');
 el('net').querySelectorAll('[data-id]').forEach(e=>e.onclick=()=>choose(e.dataset.id));
 el('edges').textContent='a、b 为输入，c、d 为输出。'+(g.type==='bank'?' TERM 为匹配终止端。':'')+'\n\n'+g.edges.map(e=>e.a+' → '+e.b+(e.feedback?'　闭环':'')).join('\n');
}
function results(){
 const rows=solve(g,g.wavelength,g.input);
 if(g.type==='bank'){
  const sums=rows.map(()=>0);
  for(const w of waves)solve(g,w,0).forEach(([,p],i)=>sums[i]+=p);
  rows.forEach((r,i)=>r[1]=sums[i]);
 }
 el('meters').innerHTML=rows.map(([k,p])=>'<div class="meter"><b>'+k+'</b><div class="track"><i style="width:'+Math.min(100,p*100)+'%"></i></div><output>'+p.toFixed(5)+'</output></div>').join('');
 el('total').textContent='总输出 '+rows.reduce((s,r)=>s+r[1],0).toFixed(5)+' mW　/　输入 1 mW';
}
function knob(key,title,min,max,step,unit){
 const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
 Object.assign(input,{type:'range',min,max,step,value:selected[key]});
 function show(){out.value=input.value+' '+unit+(unit==='DAC'?' · '+(pFull*(input.value/255)**2).toFixed(1)+' mW':'');}
 input.oninput=()=>{selected[key]=Number(input.value);show();results()};show();label.append(title,out,input);el('knobs').append(label);
}
function choose(id){
 selected=g.nodes.find(n=>n.id===id);
 const ring=g.type==='bank', hybrid=g.type==='hex';
 const circuit=ring?'<path d="M16 24H304 M16 68H304"/><circle cx="160" cy="46" r="18"/>':'<path d="M16 32H65L96 17H222L253 32H304 M16 58H65L96 75H222L253 58H304 M65 32L76 58 M65 58L76 32 M242 32L253 58 M242 58L253 32"/>'+(hybrid?'<circle cx="173" cy="32" r="12"/><circle cx="173" cy="60" r="12"/>':'');
 el('inside').innerHTML='<svg viewBox="0 0 320 90" role="img" aria-label="单元内部结构"><g fill="none" stroke="#32856e" stroke-width="2">'+circuit+'</g></svg><span>'+(ring?'双总线加下载环 · 上方总线直通，下方连接探测端':hybrid?'3 dB 分束器 · 双微环干涉臂 · 3 dB 合束器':'3 dB 分束器 · 可调干涉臂 · 3 dB 合束器与输出相移器')+'</span>';
 el('unit').value=id;renderGraph();el('knobs').replaceChildren();
 knob('q',g.type==='bank'?'微环加热器':'上臂加热器',0,255,1,'DAC');
 if(g.type!=='bank')knob('p',g.type==='hex'?'下臂加热器':'输出相移器',0,255,1,'DAC');
 if(g.type==='hex'){knob('ra','上臂微环',0,255,1,'DAC');knob('rb','下臂微环',0,255,1,'DAC')}
 if(g.type!=='mzi')knob('r','设计半径',g.type==='hex'?6:3.5,g.type==='hex'?18:30,.1,'µm');
 results();
}
function activate(type){
 g=graphs[type];el('title').textContent=modes[type][0];el('intro').textContent=modes[type][2];el('legend').textContent=modes[type][1];
 el('tabs').replaceChildren(...Object.keys(modes).map(k=>{const b=document.createElement('button');b.innerHTML='<strong>'+modes[k][0]+'</strong><span>'+modes[k][1]+'</span>';b.classList.toggle('active',k===type);if(k==='hex')b.innerHTML='<strong>六边形 MRR–MZI 阵列</strong><span>7 HEX · 34 TBU</span>';b.onclick=()=>k==='hex'?(location.href='hex7.html'):activate(k);return b;}));
 el('unit').innerHTML=g.nodes.map(n=>'<option>'+n.id+'</option>').join('');el('unit').onchange=e=>choose(e.target.value);
 const exc=el('excite');exc.replaceChildren();
 if(type==='bank')exc.textContent='1548 / 1549 / 1550 / 1551 nm · 各 0.25 mW';
 else{
  for(const [key,opts] of [['input',Array.from({length:type==='mzi'?4:6},(_,i)=>[i,'I'+(i+1)])],['wavelength',[1548,1549,1550,1551,1552].map(w=>[w,w+' nm'])]]){
   const s=document.createElement('select');s.setAttribute('aria-label',key==='input'?'输入端口':'输入波长');
   s.innerHTML=opts.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('');s.value=g[key];s.onchange=()=>{g[key]=+s.value;results()};exc.append(s);
  }
 }
 el('profile').textContent={mzi:'MZI 由两只 3 dB 耦合器、差分臂与输出相移器构成。按连线逐级传播复振幅。',bank:'采用双总线加下载传递函数，每环 add 端匹配终止。四个探测端分别累加各波长功率；THRU 为剩余总线功率。半径上限 30 µm 是演示截断。',hex:'单胞演示有 6 个四端口 TBU，每臂含一只全通环。每段内部互连场透射率假设为 0.98，参考长度 100 µm。通过复振幅闭环方程求稳态，外部未激励输入匹配终止。'}[type];
 choose(g.nodes[0].id);
}
activate('mzi');
