// Read the selected unit, drive codes and field solution from the seven-cell bench.
function openTbuDetail(){
 const unit=M.nodes[selected],offset=unit.index*4,frameIndex=index;
 const names=['上臂相移器','下臂相移器','上臂微环','下臂微环'];
 const short=['上臂相移','下臂相移','上环','下环'];
 const dialog=$('tbuDetail'),slider=$('tbuSlider');
 let drive=0;
 function selectDrive(j){
  drive=j;
  $('tbuDrive').textContent='DAC '+(offset+j+1)+' · '+names[j];
  slider.value=config.dac[offset+j];
  $('tbuCode').value=slider.value;
  for(const part of dialog.querySelectorAll('[data-drive]'))part.setAttribute('aria-pressed',String(+part.dataset.drive===j));
 }
 function table(id,heading,rows){
  $(id).innerHTML='<thead><tr>'+[heading,'调前','调后','变化'].map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr><th scope="row">'+row[0]+'</th>'+row.slice(1).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody>';
 }
 function readings(previous,current){
  const a=previous.frames[frameIndex],b=current.frames[frameIndex];
  const signed=(x,d)=>x===0?'0':(x>0?'+':'−')+(Math.abs(x)<10**-d?Math.abs(x).toExponential(1):Math.abs(x).toFixed(d));
  table('tbuPower','端口',Object.keys(b.values).map(port=>[port,a.values[port].toFixed(6),b.values[port].toFixed(6),signed(b.values[port]-a.values[port],6)]));
  table('tbuPass','任务',['B','C','D','合计'].map(task=>{
   const rows=r=>r.frames.filter(f=>task==='合计'||f.task===task);
   const before=rows(previous).filter(f=>f.pass).length,after=rows(current).filter(f=>f.pass).length,total=rows(current).length;
   return [task,before+'/'+total,after+'/'+total,signed(after-before,0)];
  }));
 }
 const f=report.frames[frameIndex];
 $('tbuTitle').textContent=unit.id+' · MRR–MZI 单元';
 $('tbuCase').textContent='任务 '+f.task+'　'+f.input+' → '+f.target+'　'+f.w+' nm';
 for(const part of dialog.querySelectorAll('[data-drive]')){
  const j=+part.dataset.drive;
  part.querySelector('text').textContent=short[j]+' #'+(offset+j+1);
  part.setAttribute('aria-label','DAC '+(offset+j+1)+' '+names[j]);
  part.onclick=()=>selectDrive(j);
  part.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectDrive(j)}};
 }
 slider.oninput=()=>$('tbuCode').value=slider.value;
 slider.onchange=()=>{
  const pos=offset+drive,before=report,old=config.dac[pos],next=Number(slider.value);
  if(old===next)return;
  const design=structuredClone(config);design.dac[pos]=next;
  submit(design,'已调节 '+unit.id);
  readings(before,report);
  $('tbuEdit').textContent='本次调整　'+names[drive]+' · DAC '+(pos+1)+'　'+old+' → '+config.dac[pos];
  selectDrive(drive);
 };
 $('tbuClose').onclick=()=>dialog.close();
 $('tbuEdit').textContent='点击图中的相移器或微环，再调节 DAC。每次松开滑块，比较这一步前后的结果。';
 Experiment.inspector($('tbuPDK'),'hex7',unit.id);
 dialog.querySelector('details').open=false;selectDrive(0);readings(report,report);dialog.showModal();
}
