#!/usr/bin/env node
const fs=require('node:fs');
const path=require('node:path');
const Bench=require('./dist/verify.js');

const [command,task,file,html,...extra]=process.argv.slice(2);
const isHex=task==='hex7'||task==='hex7-v2';
const Hex7=task==='hex7-v2'?require('./dist/hex7-v2'):require('./dist/hex7');
function emit(x){process.stdout.write(JSON.stringify(x,null,2)+'\n')}
function usage(){throw Error('用法: node bench.cjs example mzi|bank|hex|hex7|hex7-v2 或 node bench.cjs verify mzi|bank|hex|hex7|hex7-v2 design.json [工程图.html]；文件名 - 表示标准输入。')}
try{
 if((!Object.hasOwn(Bench.tasks,task)&&!isHex)||extra.length)usage();
 if(command==='baseline'&&isHex&&(task==='hex7-v2'?['C','D']:['B','C','D']).includes(file)&&!html)emit(Hex7.normalize((task==='hex7-v2'?require('./dist/hex7-v2-baselines'):require('./dist/hex7-baselines'))[file]));
 else if(command==='example'&&!file)emit(isHex?Hex7.example():Bench.example(task));
 else if(command==='verify'&&file){
  const design=JSON.parse(fs.readFileSync(file==='-'?0:file,'utf8'));
  if(!isHex&&design?.type!==task)throw Error('设计类型与指定合同不一致');
  const report=isHex?Hex7.measure(design):Bench.verify(design);
  if(html){
   const asset=name=>fs.readFileSync(path.join(__dirname,'dist',name),'utf8');
   const json=JSON.stringify(isHex?Hex7.normalize(design):design).replaceAll('<','\\u003c');
   const page=asset(isHex?'hex7.html':'validate.html').replace('<meta charset=', '<meta name="standalone-report"><meta charset=').replace(/<nav class="site-nav"[^>]*>[\s\S]*?<\/nav>/,'').replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,name)=>'<style>'+asset(name)+'</style>')
     .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>'<script>'+((name==='bench-ui.js'||name==='hex7-ui.js')?'const embeddedDesign='+json+';\n':'')+asset(name)+'</script>')
     .replace(/<a href="agent-kit.zip" download>[^<]*<\/a>/g,'')
     .replace(/<a href="(?:simulator\.html|library\.html|sources\/presets\.py)">[^<]*<\/a>/g,'');
   fs.writeFileSync(html,page,{flag:'wx'});
  }
  emit({task,design,...report});process.exitCode=report.status==='pass'?0:report.status==='fail'?1:2;
 }else usage();
}catch(e){emit({version:isHex?Hex7.version:Bench.version,status:'invalid',issues:[{severity:'error',code:'INPUT',part:'design',message:e.message}]});process.exitCode=2}
