// Menjalankan aturan pertarungan asli dari index.html di server
const vm=require('vm');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error('penanda hilang: '+a);return s.slice(i,j)};
module.exports=(html,who)=>{
 const stub=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:stub,apply:()=>stub,construct:()=>stub,set:()=>true});
 const ctx={Math,console,document:stub,gl:stub,builder:()=>stub,$:()=>stub,tone(){},noise(){},banner(){},number(){},setTimeout(){},CFG:{gfx:0,diff:1}};
 const code=cut(html,'const clamp=','function prog(')+cut(html,'const CH={','/* ==== AI')+`
 buildArena();state='fight';F=[mk('${who[0]}',0,5,Math.PI),mk('${who[1]}',0,-5,0)];
 const K=['x','z','h','hp','en','cd','act','t','stun','down','boost','combo'];
 ({act:(i,k)=>act(F[i],k),
  step(dt,inp){slow=Math.max(0,slow-dt);const g=dt*(slow>0?.45:1);beams=[];
   F.forEach((c,i)=>updateFighter(c,g,{mx:0,mz:0,run:false,block:false,...inp[i]}));
   const[a,b]=F,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1;if(d<1.25&&a.down<=0&&b.down<=0){const k=(1.25-d)/2;a.x-=dx/d*k;a.z-=dz/d*k;b.x+=dx/d*k;b.z+=dz/d*k}
   updateShots(g);parts=[];lights=[];debris=[];zaps=[];timer=Math.max(0,timer-g)},
  snap:()=>({timer,f:F.map(c=>Object.fromEntries(K.map(k=>[k,c[k]])))})})`;
 return vm.runInNewContext(code,ctx);
};
