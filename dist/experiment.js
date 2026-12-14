// Tab-local experiment state. Standalone CLI reports never overwrite an online experiment.
const Experiment=(()=>{
 const params=new URLSearchParams(location.search),key='photonweave:experiment:1';
 const standalone=Boolean(document.querySelector('meta[name="standalone-report"]'));
 function get(){try{return standalone?null:JSON.parse(sessionStorage.getItem(key))}catch{return null}}
 function save(value){if(!standalone){try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}}}
 function href(dest){
  const e=get();if(!e)return {home:'index.html',verify:'validate.html',sim:'simulator.html',library:'library.html'}[dest];
  if(dest==='home')return 'index.html';
  if(dest==='library')return 'library.html?lab=1';
  const hex=e.design?.type==='hex7';
  return (hex?'hex7.html':'validate.html')+'?lab=1&mode='+dest;
 }
 function nav(){
  for(const a of document.querySelectorAll('.site-nav a[data-dest]'))a.href=href(a.dataset.dest);
 }
 const taskNames={mzi:'4×4 反序路由',bank:'四通道波长分配',B:'五通道滤波',C:'双波长路由',D:'宽带路由',hex:'单胞顺时针路由'};
 function persist(design,task,unit,frame,source,probe=null){
  if(standalone||!design)return;
  save({design,task,unit,frame,probe,source:source||'当前配置',origin:location.pathname.split('/').pop()||'index.html',mode:params.get('mode')||(design.type==='hex7'?'sim':'verify')});nav();
 }
 function inspector(host,type,id,values={}){
  const hex=type==='hex7'||type==='hex',bank=type==='bank';
  const parts=bank?[['双总线加下载微环','ring_double.py'],['总线耦合区','coupler.py']]:[['干涉双臂','mzi.py'],['分束与合束 · 两只 3 dB 耦合器','coupler.py'],...(hex?[['两臂各一只全通微环','ring_single.py']]:[])];
  host.replaceChildren();
  const h=document.createElement('strong');h.textContent=id+' · '+(bank?'波长权重单元':hex?'双环 MZI 单元':'MZI 干涉单元');host.append(h);
  const p=document.createElement('p');p.textContent=bank?'输入总线耦合到环，谐振光从下载端读出，剩余功率传往下一单元。':hex?'分束后，两臂各经过相移器与全通环，再由第二只耦合器合束。':'两只耦合器连接干涉双臂；上臂加热器调节分束，输出相移器调节相位。';host.append(p);
  const ul=document.createElement('ul');for(const [name,file] of parts){const li=document.createElement('li');if(standalone){li.textContent=name}else{const a=document.createElement('a');a.textContent=name+' · 器件参考';a.href='library.html?lab=1&device='+file;li.append(a)}ul.append(li)}host.append(ul);
  const rows=[['开源 PDK · strip','波导宽度默认 0.5 µm；布线弯曲半径默认 10 µm，最小 3.5 µm。']];
  if(bank)rows.push(['设计变量','本单元环半径 '+(values.r??10)+' µm；下限采用 strip 最小半径，30 µm 上限为演示搜索范围。']);
  if(hex)rows.push(['项目设计约束','环半径范围 6–18 µm；当前 '+(values.r??10)+' µm。七胞互连采用半径 15 µm 的 60° 等效弧。']);
  rows.push(['驱动模型','每路 DAC 取 0–255 整数；按任务书截面及电流密度估算 30 mA 上限。Pπ = 80 mW 为模型假设。']);
  const dl=document.createElement('dl');for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd)}host.append(dl);
  if(!standalone){const a=document.createElement('a');a.href='sources/presets.py';a.textContent='查看 strip 截面定义';host.append(a)}
 }
 function inspect(type,id,values){
  let dlg=document.getElementById('unitSheet');
  if(!dlg){
   dlg=document.createElement('dialog');dlg.id='unitSheet';dlg.setAttribute('aria-label','单元构造与约束');
   const close=document.createElement('button');close.textContent='关闭';close.onclick=()=>dlg.close();
   dlg.append(close,document.createElement('section'));document.body.append(dlg);
  }
  inspector(dlg.lastElementChild,type,id,values);dlg.showModal();
 }
 function active(dest){for(const a of document.querySelectorAll('.site-nav a')){if(a.dataset.dest===dest)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
 return {get,save,href,nav,persist,inspector,inspect,active,taskNames,resume:params.has('lab'),mode:params.get('mode'),standalone};
})();
