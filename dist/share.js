// Link snapshots travel in the fragment, independent of the recipient's tab storage.
const Share=(()=>{
 const prefix='#experiment=';
 window.addEventListener('hashchange',e=>{
  if([e.oldURL,e.newURL].some(url=>new URL(url).hash.startsWith(prefix)))location.reload();
 });
 const model=typeof Bench==='undefined'?'seven-cell-1':Bench.version;
 function read(kind){
  if(Experiment.standalone||!location.hash.startsWith(prefix))return null;
  try{
   const encoded=location.hash.slice(prefix.length);
   if(encoded.length>24000||!/^v1\.[A-Za-z0-9_-]+$/.test(encoded))throw Error();
   const bytes=Uint8Array.from(atob(encoded.slice(3).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   const s=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   if(s.model!==model)throw Error();
   const d=s.design;
   let ids,total;
   if(kind==='hex7'){
    const engine=[Hex7,Hex7V2].find(e=>e.version===d.topology);
    if(!engine||!['','B','C','D'].includes(s.task))throw Error();
    s.design=engine.normalize(d);ids=engine.mesh.nodes.map(n=>n.id);total=57;
    if(!['trace','configure','compare'].includes(s.page))throw Error();
   }else{
    if(!['bank','mzi','hex'].includes(d.type)||s.task!==d.type)throw Error();
    const verified=Bench.verify(d);if(!verified.metrics)throw Error();
    ids=d.nodes.map(n=>n.id);total=verified.frames.length;
    if(s.probe&&(!Bench.tasks[d.type].inputs.includes(s.probe.input)||!Number.isFinite(s.probe.w)||s.probe.w<1530||s.probe.w>1570))throw Error();
   }
   if(!ids.includes(s.unit)||!Number.isInteger(s.frame)||s.frame<0||s.frame>=total)throw Error();
   s.source='分享的配置';return s;
  }catch{
   const msg=document.createElement('p');msg.textContent='无法还原此实验。链接可能不完整，或使用了不同的模型版本。';
   const home=document.createElement('a');home.href='index.html';home.textContent='返回首页选择实验';
   document.querySelector('main').replaceChildren(msg,home);
   throw Error('Invalid experiment link');
  }
 }
 function bind(snapshot){
  if(Experiment.standalone||location.protocol==='file:'){document.body.classList.add('no-share');return}
  document.addEventListener('click',e=>{
   if(!e.target.closest('[data-share]'))return;
   const s=snapshot();if(!s)return;
   const bytes=new TextEncoder().encode(JSON.stringify({...s,model,detail:Boolean(document.querySelector('#tbuDetail[open]'))}));
   const encoded=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
   const url=new URL(s.design.type==='hex7'?'hex7.html':'validate.html',location.href);
   url.searchParams.set('mode',Experiment.mode==='verify'?'verify':Experiment.mode==='sim'||s.design.type==='hex7'?'sim':'verify');
   url.hash=prefix.slice(1)+'v1.'+encoded;
   let dialog=document.getElementById('shareDialog');
   if(!dialog){
    dialog=document.createElement('dialog');dialog.id='shareDialog';dialog.setAttribute('aria-labelledby','shareTitle');
    dialog.innerHTML='<h2 id="shareTitle">分享当前实验</h2><p id="shareInfo"></p><label>实验链接<input readonly id="shareUrl"></label><p role="status" id="copyStatus"></p><button id="copyUrl">复制链接</button> <button id="closeShare">关闭</button>';
    document.body.append(dialog);
    dialog.querySelector('#closeShare').onclick=()=>dialog.close();
    dialog.querySelector('#copyUrl').onclick=async()=>{
     const input=dialog.querySelector('input');input.select();
     try{await navigator.clipboard.writeText(input.value);dialog.querySelector('[role=status]').textContent='已复制实验链接。'}
     catch{dialog.querySelector('[role=status]').textContent='已选中链接，请手动复制。'}
    };
   }
   const name={mzi:'前馈 MZI 网格',bank:'MRR 权重阵列',hex7:'七胞 MRR–MZI 网格',hex:'单胞 MRR–MZI 网格'}[s.design.type];
   dialog.querySelector('#shareInfo').textContent=[name,Experiment.taskNames[s.task]||'全部任务',s.unit].join(' · ')+'。打开链接即可按这组配置重新计算。';
   dialog.querySelector('input').value=url.href;dialog.querySelector('[role=status]').textContent='';dialog.showModal();
  });
 }
 return {read,bind};
})();
