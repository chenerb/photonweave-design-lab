function openTbuDetail(){
 const unit=M.nodes[selected],offset=unit.index*4,frameIndex=index,f=report.frames[frameIndex];
 openUnitView({
  type:'hex7',unit,title:'MRR–MZI 单元',condition:'任务 '+f.task+'　'+f.input+' → '+f.target+'　'+f.w+' nm',
  caption:'沿 a、b 至 c、d 读图。上下臂分别侧耦合一只全通微环。',drives:['上臂相移器','下臂相移器','上臂微环','下臂微环'],offset,
  readCode:j=>config.dac[offset+j],
  applyCode(j,value){const d=structuredClone(config);d.dac[offset+j]=value;submit(d,'已调节 '+unit.id)},
  snapshot(){
   const tasks={};
   for(const t of ['B','C','D','合计']){
    const frames=report.frames.filter(f=>t==='合计'||f.task===t);
    tasks[t]=[frames.filter(f=>f.pass).length,frames.length];
   }
   return {outputs:report.frames[frameIndex].values,tasks};
  }
 });
}
