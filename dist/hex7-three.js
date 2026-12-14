// All positions, ports and optical link IDs come from the frozen mesh.
function makeChipScene(host, mesh, pick, padMap=mesh){
 const T=THREE,scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setClearColor(0x0c202a);
 host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','可旋转的阵列光路');
 const camera=new T.OrthographicCamera(-6,6,5,-5,.1,90);
 const points=mesh.ports.map(p=>new T.Vector3(p.xy[0],0,p.xy[1]));
 const bounds=new T.Box3().setFromPoints(points),center=bounds.getCenter(new T.Vector3());
 const size=bounds.getSize(new T.Vector3()),chip=new T.Group();scene.add(chip);
 scene.add(new T.HemisphereLight(0xe4fff7,0x43566a,2.1));
 const key=new T.DirectionalLight(0xffe8ce,3.1);key.position.set(0,9,4);scene.add(key);
 const fill=new T.DirectionalLight(0x81abff,1.7);fill.position.set(-6,4,-6);scene.add(fill);
 function material(color,metalness=.25){return new T.MeshStandardMaterial({color,metalness,roughness:.38})}
 const silicon=material(0x253b4d),oxide=material(0x345865),top=material(0x203f49),gold=material(0xd39c55,.58),strip=material(0x9cffe0),resonator=material(0x7bb8ef,.35);
 function box(parent,mat,x,y,z,w,h,d){
  const obj=new T.Mesh(new T.BoxGeometry(w,h,d),mat);obj.position.set(x,y,z);parent.add(obj);return obj;
 }
 function label(text,color,scale){
  const c=document.createElement('canvas');c.width=160;c.height=52;const ctx=c.getContext('2d');ctx.font='bold 34px monospace';ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(text,80,37);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const obj=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));obj.scale.set(scale,scale*.325,1);return obj;
 }
 const W=size.x+1.65,D=size.z+1.1;
 box(chip,silicon,center.x,-.23,center.z,W,.35,D);
 box(chip,oxide,center.x,-.035,center.z,W,.038,D);
 box(chip,top,center.x,-.005,center.z,W,.022,D);
 const grid=new T.GridHelper(22,88,0x27444c,0x1b343e);grid.position.set(center.x,-.435,center.z);scene.add(grid);
 const units=[],hitObjects=[],wires=[];
 const ringGeom=new T.TorusGeometry(.071,.013,8,36);
 for(const n of mesh.nodes){
  const group=new T.Group();group.position.set(n.center[0],.02,n.center[1]);group.rotation.y=-n.angle;chip.add(group);
  const mat=material(0x367979),base=box(group,mat,0,.023,0,.67,.046,.32);
  for(const side of [-1,1]){
   box(group,strip,0,.064,.075*side,.64,.018,.023);
   const ring=new T.Mesh(ringGeom,resonator);ring.rotation.x=-Math.PI/2;ring.position.set(.105*side,.083,.005*side);if(mesh.type!=='mzi'&&(mesh.type!=='bank'||side===1))group.add(ring);
   box(group,gold,-.11*side,.084,.11*side,.14,.014,.024);
   if(mesh.type!=='bank')box(group,strip,.222*side,.066,0,.062,.018,.16);
  }
  group.traverse(o=>{if(o.isMesh){o.userData.unit=n.index;hitObjects.push(o)}});units.push(base);
 }
 const up=new T.Vector3(0,1,0);
 function segment(a,b,mat,r=.017){
  const vec=b.clone().sub(a),len=vec.length(),tube=new T.Mesh(new T.CylinderGeometry(r,r,len,8),mat);
  tube.position.copy(a).add(b).multiplyScalar(.5);tube.quaternion.setFromUnitVectors(up,vec.normalize());chip.add(tube);return tube;
 }
 for(const l of mesh.links){
  const a=points[l.a].clone(),b=points[l.b].clone();a.y=b.y=.085;
  const wire=segment(a,b,material(0x408b89));wire.userData.link=wires.length;hitObjects.push(wire);wires.push(wire);
 }
 for(const cell of mesh.cells){const t=label(cell.id,'#a3c3cd',.46);t.position.set(cell.center[0],.05,cell.center[1]);chip.add(t)}
 for(const b of mesh.boundary){
  const p=points[b.port].clone(),west=/^(in|testW|termW)/.test(b.name),x=center.x+(west?-1:1)*(W/2-.18);
  const siblings=padMap.boundary.filter(v=>(/^(in|testW|termW)/.test(v.name))===west).sort((a,b)=>points[a.port].z-points[b.port].z);
  const z=center.z+(siblings.findIndex(v=>v.name===b.name)-2.5)*D/7,pad=new T.Vector3(x,.082,z);p.y=.082;
  segment(p,pad,material(['in1','testW','out4','testE'].includes(b.name)?0xd79bff:0x7daba9),.011);box(chip,gold,x,.043,z,.18,.042,.14);
  const t=label(b.name,'#d8e9df',.52);t.position.set(x,.19,z);chip.add(t);
 }
 const tag=label('T01','#ffefbd',.58);chip.add(tag);
 const aim=center.clone();let az=-.36,el=.91,zoom=1,drag=null;
 function draw(){
  if(!host.clientWidth||!host.clientHeight)return;
  const width=host.clientWidth,height=host.clientHeight,ratio=width/height;
  renderer.setSize(width,height,false);
  const span=Math.max(D*.60,W*.66/ratio)/zoom;camera.left=-span*ratio;camera.right=span*ratio;camera.top=span;camera.bottom=-span;
  camera.position.set(aim.x+15*Math.cos(el)*Math.sin(az),15*Math.sin(el),aim.z+15*Math.cos(el)*Math.cos(az));
  camera.lookAt(aim);camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 function reset(){aim.copy(center);az=-.36;el=.91;zoom=1;draw()}
 const canvas=renderer.domElement;canvas.style.touchAction='none';
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,az,el};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;az=drag.az-(e.clientX-drag.x)*.008;el=Math.max(.22,Math.min(1.52,drag.el+(e.clientY-drag.y)*.006));draw()};
 canvas.onpointercancel=()=>drag=null;
 canvas.onpointerup=e=>{if(!drag)return;const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5;drag=null;if(!click)return;
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  const hit=ray.intersectObjects(hitObjects,false)[0];if(hit)pick(hit.object.userData);
 };
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.7,Math.min(9,zoom*Math.exp(-e.deltaY*.001)));draw()},{passive:false});
 const observer=new ResizeObserver(draw);observer.observe(host);
 return {reset,pose(){return {az,el,zoom,target:aim.toArray()}},restore(v){if(v){az=v.az;el=v.el;zoom=v.zoom;aim.fromArray(v.target);draw()}},dispose(){observer.disconnect();scene.traverse(o=>{o.geometry?.dispose();const m=o.material;if(m){m.map?.dispose();m.dispose()}});renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()},inspect(i){const n=mesh.nodes[i];aim.set(n.center[0],.09,n.center[1]);zoom=7;el=.72;draw()},update(f,selected,focus){
  const related=new Set(f.related.map(r=>r.i));
  wires.forEach((o,i)=>{const c=o.material.color;if(i===focus)c.setHex(0xfff0ab);else if(related.has(i))c.setHex(0xffa03e);else c.setRGB(.035,.16+Math.min(.7,Math.sqrt(f.linkPower[i])),.15+Math.min(.5,Math.sqrt(f.linkPower[i])));});
  units.forEach((o,i)=>o.material.color.setHex(i===selected?0xf6c26b:0x367979));
  const n=mesh.nodes[selected];tag.material.map.dispose();const next=label(n.id,'#ffefbd',.58);tag.material.map=next.material.map;tag.material.needsUpdate=true;next.material.dispose();tag.position.set(n.center[0],.32,n.center[1]);draw();
 }};
}
