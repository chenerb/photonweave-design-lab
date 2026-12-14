// Complex fields use [real, imaginary]. All external powers are in mW.
const Z=[0,0], ONE=[1,0], pi=Math.PI;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const power=a=>a[0]**2+a[1]**2;
const div=(a,b)=>mul(a,[b[0]/power(b),-b[1]/power(b)]);
const polar=(r,p)=>[r*Math.cos(p),r*Math.sin(p)];
const waves=[1548,1549,1550,1551];
function network(type){
 const nodes=[],edges=[],ports={};
 const link=(a,b,feedback=false)=>edges.push({a,b,feedback});
 function ext(id,x,y){ports[id]=[x,y];return id}
 function cell(id,x,y){
  const n={id,x,y,q:140,p:64,r:10,ra:50,rb:105};nodes.push(n);
  for(const [port,dx,dy] of [['a',-30,-7],['b',-30,7],['c',30,-7],['d',30,7]])ports[id+'.'+port]=[x+dx,y+dy];
  return id;
 }
 if(type==='mzi'){
  const lines=Array.from({length:4},(_,i)=>ext('I'+(i+1),36,45+52*i));
  for(const [stage,pairs] of [[0,[0,2]],[1,[1]],[2,[0,2]],[3,[1]]]){
   for(const i of pairs){const id=cell('M'+(nodes.length+1),147+stage*137,71+52*i);
    link(lines[i],id+'.a');link(lines[i+1],id+'.b');lines[i]=id+'.c';lines[i+1]=id+'.d';}
  }
  lines.forEach((v,i)=>link(v,ext('O'+(i+1),717,45+52*i)));
 }else if(type==='bank'){
  let bus=ext('WDM',35,90);
  waves.forEach((w,i)=>{const x=137+153*i,id=cell('R'+(i+1),x,97);nodes[i].q=0;
   link(ext('TERM'+(i+1),x-47,154),id+'.b');link(bus,id+'.a');link(id+'.d',ext('D'+(i+1),x+44,186));bus=id+'.c';});
  link(bus,ext('THRU',716,90));
 }else{
  for(let i=0;i<6;i++){
   const a=(i-2)*pi/3,x=375+174*Math.cos(a),y=134+88*Math.sin(a),id=cell('T'+(i+1),x,y);
   // Local port a/c face the perimeter, b/d face the clockwise loop.
   const ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;
   for(const [suffix,tangent,radial] of [['a',-27,9],['b',-27,-9],['c',27,9],['d',27,-9]])
    ports[id+'.'+suffix]=[x+tangent*vx+radial*ux,y+tangent*vy+radial*uy];
   link(ext('I'+(i+1),x-40*vx+35*ux,y-40*vy+35*uy),id+'.a');
   link(id+'.c',ext('O'+(i+1),x+40*vx+35*ux,y+40*vy+35*uy));
  }
  nodes.forEach(({id},i)=>link(id+'.d',nodes[(i+1)%6].id+'.b',i===5));
 }
 return {type,nodes,edges,ports,input:0,wavelength:1550};
}
// Quantized heater model. Full code is bounded by both heater and lead J limits.
const heaterOhms=202, imax=Math.min(.05*.2*3,.10*.6*3); // A; dimensions in µm
const pFull=imax**2*heaterOhms*1000;
const phase=q=>pi*pFull*(q/255)**2/80; // illustrative Pπ = 80 mW
function roundTrip(r,w,ref,q){
 const length=2*pi*r+8;
 const angle=2*pi*(2.4*2*pi*(r-10)*1000/ref+4.2*length*(1000/w-1000/ref))+phase(q);
 return polar(10**(-3*length/200000),angle);
}
function allpass(z){const t=[.94,0];return div(sub(t,z),sub(ONE,mul(t,z)))}
function scatter(type,n,a,b,w,i){
 if(type==='bank'){
  const z=roundTrip(n.r,w,waves[i],n.q),t=.94,den=sub(ONE,mul([t*t,0],z));
  const thru=div(mul([t,0],sub(ONE,z)),den);
  // Drop phase is immaterial at independent square-law detectors.
  const drop=div([-(1-t*t)*Math.sqrt(Math.sqrt(power(z))),0],den);
  return [mul(thru,a),mul(drop,a)];
 }
 const C=(a,b)=>mul([Math.SQRT1_2,0],add(a,mul([0,1],b)));
 let u=mul(C(a,b),polar(1,phase(n.q)*1550/w)),v=C(b,a);
 if(type==='hex'){
  u=mul(u,allpass(roundTrip(n.r,w,1550,n.ra)));
  v=mul(v,allpass(roundTrip(n.r,w,1550,n.rb)));
  v=mul(v,polar(1,phase(n.p)*1550/w));
 }
 const c=C(u,v),d=C(v,u);
 return [type==='mzi'?mul(c,polar(1,phase(n.p)*1550/w)):c,d];
}
function solve(g,w,input){
 const drivers=new Map(g.edges.map(e=>[e.b,e.a]));
 const back=g.edges.find(e=>e.feedback);
 const propagation=polar(.98,2*pi*4.2*100*(1000/w-1000/1550));
 function sweep(seed){
  const field={['I'+(input+1)]:ONE,WDM:[.5,0]};
  function read(port){const src=drivers.get(port);if(back&&port===back.b)return seed;
   const value=field[src]||Z;return g.type==='hex'&&src?.endsWith('.d')?mul(propagation,value):value;}
  g.nodes.forEach((n,i)=>{const [c,d]=scatter(g.type,n,read(n.id+'.a'),read(n.id+'.b'),w,i);field[n.id+'.c']=c;field[n.id+'.d']=d;});
  return {outputs:Object.keys(g.ports).filter(k=>/^(O|D|THRU)/.test(k)).map(k=>[k,power(read(k))]),end:back?mul(propagation,field[back.a]):Z};
 }
 const zero=sweep(Z);
 if(!back)return zero.outputs;
 const gain=sub(sweep(ONE).end,zero.end);
 return sweep(div(zero.end,sub(ONE,gain))).outputs;
}

const PhotonicCore={network,scatter,pFull,waves,add,sub,mul,div,power,polar,Z,ONE};

if(typeof module!=='undefined')module.exports=PhotonicCore;
