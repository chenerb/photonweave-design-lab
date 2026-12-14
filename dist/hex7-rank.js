// A real representation has two copies of each complex singular value.
function hexSingularValues(U){
 const cols=[];
 for(let j=0;j<8;j++)cols.push(U.map(row=>j<4?row[j][0]:-row[j-4][1]).concat(U.map(row=>j<4?row[j][1]:row[j-4][0])));
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 for(let sweep=0;sweep<45;sweep++){
  let rotated=false;
  for(let p=0;p<7;p++)for(let q=p+1;q<8;q++){
   const a=cols[p],b=cols[q],aa=dot(a,a),bb=dot(b,b),ab=dot(a,b);
   if(Math.abs(ab)<=1e-14*Math.sqrt(aa*bb))continue;
   const tau=(bb-aa)/(2*ab),t=(tau<0?-1:1)/(Math.abs(tau)+Math.hypot(1,tau)),c=1/Math.hypot(1,t),s=t*c;
   for(let i=0;i<8;i++){const x=a[i],y=b[i];a[i]=c*x-s*y;b[i]=s*x+c*y;}
   rotated=true;
  }
  if(!rotated)break;
 }
 return cols.map(a=>Math.sqrt(dot(a,a))).sort((a,b)=>b-a).filter((_,i)=>i%2===0);
}
if(typeof module!=='undefined')module.exports=hexSingularValues;
