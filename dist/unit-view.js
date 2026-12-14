const unitDiagrams={
hex7:`
 <g class="tbu-wire" fill="none" stroke-width="3"><path d="M30 86H89 M30 108H89 M123 86 C149 86 149 62 175 62 H425 C451 62 451 86 477 86 M123 108 C149 108 149 135 175 135 H425 C451 135 451 108 477 108 M511 86H568 M511 108H568"/></g>
 <g class="tbu-coupler"><rect x="87" y="77" width="38" height="42" rx="5"/><rect x="475" y="77" width="38" height="42" rx="5"/><path d="M91 86L121 108 M91 108L121 86 M479 86L509 108 M479 108L509 86"/></g>
 <g class="tbu-label"><text x="18" y="90">a</text><text x="18" y="114">b</text><text x="580" y="90">c</text><text x="580" y="114">d</text><text x="106" y="146">耦合器 1</text><text x="494" y="146">耦合器 2</text><text x="106" y="165">3 dB</text><text x="494" y="165">3 dB</text></g>
 <g data-drive="0" role="button" tabindex="0"><rect class="hit" x="176" y="17" width="103" height="56"/><rect class="phase" x="199" y="56" width="58" height="12" rx="4"/><text x="228" y="43"></text></g>
 <g data-drive="2" role="button" tabindex="0"><rect class="hit" x="322" y="4" width="108" height="62"/><circle cx="375" cy="44" r="14"/><text x="375" y="21"></text></g>
 <g data-drive="3" role="button" tabindex="0"><rect class="hit" x="174" y="132" width="108" height="59"/><circle cx="228" cy="153" r="14"/><text x="228" y="185"></text></g>
 <g data-drive="1" role="button" tabindex="0"><rect class="hit" x="321" y="125" width="108" height="51"/><rect class="phase" x="346" y="129" width="58" height="12" rx="4"/><text x="375" y="165"></text></g>
 `,
mzi:`
 <g class="tbu-wire" fill="none" stroke-width="3"><path d="M30 86H89 M30 108H89 M123 86 C149 86 149 62 175 62 H325 C351 62 351 86 377 86 M123 108 C149 108 149 135 175 135 H325 C351 135 351 108 377 108 M411 86H568 M411 108H568"/></g>
 <g class="tbu-coupler"><rect x="87" y="77" width="38" height="42" rx="5"/><rect x="375" y="77" width="38" height="42" rx="5"/><path d="M91 86L121 108 M91 108L121 86 M379 86L409 108 M379 108L409 86"/></g>
 <g class="tbu-label"><text x="18" y="90">a</text><text x="18" y="114">b</text><text x="580" y="90">c</text><text x="580" y="114">d</text><text x="106" y="146">耦合器 1</text><text x="394" y="146">耦合器 2</text><text x="106" y="165">3 dB</text><text x="394" y="165">3 dB</text></g>
 <g data-drive="0" role="button" tabindex="0"><rect class="hit" x="176" y="17" width="103" height="56"/><rect class="phase" x="199" y="56" width="58" height="12" rx="4"/><text x="228" y="43"></text></g>
 <g data-drive="1" role="button" tabindex="0"><rect class="hit" x="426" y="40" width="130" height="55"/><rect class="phase" x="460" y="80" width="58" height="12" rx="4"/><text x="489" y="65"></text></g>`,
bank:`<g class="tbu-wire" stroke-width="3" fill="none"><path d="M55 52H545 M55 140H545 M175 48l6 4-6 4 M425 136l-6 4 6 4"/></g>
 <g class="tbu-label"><text x="78" y="35">a · 总线输入</text><text x="519" y="35">c · 直通</text><text x="78" y="165">d · 下载</text><text x="518" y="165">b · 匹配端</text></g>
 <g data-drive="0" role="button" tabindex="0"><rect class="hit" x="243" y="55" width="114" height="82"/><circle cx="300" cy="96" r="38"/><text x="300" y="101"></text></g>`
};
const unitDialogMarkup=`<dialog id="tbuDetail" aria-labelledby="tbuTitle">
 <div class="tbu-heading"><div><h2 id="tbuTitle"></h2><p id="tbuCase"></p></div><button type="button" data-share>分享当前实验</button><button id="tbuClose" autofocus>返回阵列</button></div>
 <figure class="tbu-figure"><svg id="tbuDiagram" viewBox="0 0 600 192" role="group"></svg><figcaption></figcaption></figure>
 <div class="tbu-tuner"><label for="tbuSlider" id="tbuDrive"></label><input id="tbuSlider" type="range" min="0" max="255" step="1"><output for="tbuSlider" id="tbuCode"></output></div>
 <p id="tbuEdit" aria-live="polite"></p>
 <div class="tbu-readings"><section><h3>整阵列输出 <small>mW</small></h3><table id="tbuPower"></table></section><section><h3>任务通过数 <small>工况</small></h3><table id="tbuPass"></table></section></div>
 <details><summary>器件参考与 PDK 约束</summary><section id="tbuPDK"></section></details>
</dialog>`;
function openUnitView({type,unit,title,condition,caption,drives,offset,readCode,applyCode,snapshot}){
 if(!$('tbuDetail'))document.body.insertAdjacentHTML('beforeend',unitDialogMarkup);
 const dialog=$('tbuDetail'),diagram=$('tbuDiagram'),slider=$('tbuSlider');
 diagram.innerHTML=unitDiagrams[type];diagram.setAttribute('aria-label',title+' 内部连接');
 dialog.querySelector('figcaption').textContent=caption;
 $('tbuTitle').textContent=unit.id+' · '+title;
 $('tbuCase').textContent=condition;
 let drive=0;
 function select(j){
  drive=j;$('tbuDrive').textContent='DAC '+(offset+j+1)+' · '+drives[j];
  slider.value=readCode(j);$('tbuCode').value=slider.value;
  for(const part of diagram.querySelectorAll('[data-drive]'))part.setAttribute('aria-pressed',String(+part.dataset.drive===j));
 }
 for(const part of diagram.querySelectorAll('[data-drive]')){
  const j=+part.dataset.drive,label=drives[j]+' #'+(offset+j+1);
  part.querySelector('text').textContent=type==='bank'?'DAC '+(offset+j+1):label;
  part.setAttribute('aria-label',label);part.onclick=()=>select(j);
  part.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(j)}};
 }
 function table(id,heading,rows){
  $(id).innerHTML='<thead><tr>'+[heading,'调前','调后','变化'].map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr><th scope="row">'+row[0]+'</th>'+row.slice(1).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody>';
 }
 function signed(x,d){return x===0?'0':(x>0?'+':'−')+(Math.abs(x)<10**-d?Math.abs(x).toExponential(1):Math.abs(x).toFixed(d))}
 function compare(a,b){
  table('tbuPower','端口',Object.entries(b.outputs).map(([port,v])=>[port,a.outputs[port].toFixed(6),v.toFixed(6),signed(v-a.outputs[port],6)]));
  table('tbuPass','任务',Object.entries(b.tasks).map(([name,[pass,total]])=>[name,a.tasks[name][0]+'/'+total,pass+'/'+total,signed(pass-a.tasks[name][0],0)]));
 }
 slider.oninput=()=>$('tbuCode').value=slider.value;
 slider.onchange=()=>{
  const old=readCode(drive),next=Number(slider.value);if(next===old)return;
  const previous=snapshot();applyCode(drive,next);compare(previous,snapshot());
  $('tbuEdit').textContent='本次调整　'+drives[drive]+' · DAC '+(offset+drive+1)+'　'+old+' → '+readCode(drive);
  select(drive);
 };
 $('tbuClose').onclick=()=>dialog.close();
 $('tbuEdit').textContent='每次松开滑块，比较本次调整前后的阵列结果。';
 Experiment.inspector($('tbuPDK'),type,unit.id,unit);
 dialog.querySelector('details').open=false;
 select(0);const initial=snapshot();compare(initial,initial);dialog.showModal();
}
