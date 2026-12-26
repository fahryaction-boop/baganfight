const express=require('express'),http=require('http'),vm=require('vm'),fs=require('fs');
const {Server}=require('socket.io');
const makeGame=require('./sim');
const app=express(),srv=http.createServer(app),io=new Server(srv,{pingInterval:5000,pingTimeout:5000});
for(const [u,f] of [['/','index.html'],['/net.js','net.js']])app.get(u,(q,res)=>res.sendFile(__dirname+'/'+f));
const html=fs.readFileSync(__dirname+'/index.html','utf8'),rooms=new Map();
const newCode=()=>{let c;do c=Math.random().toString(36).slice(2,7).toUpperCase().padEnd(5,'X');while(rooms.has(c));return c};
const lobby=r=>io.to(r.code).emit('lobby',{code:r.code,playing:!!r.g,p:r.p.map(p=>({name:p.name,who:p.who,ok:p.ok,ready:p.ready,on:!!p.sid,id:p.pub}))});
function begin(r){r.g=makeGame(html,r.p.map(p=>p.who));r.wait=2;r.over=false;r.p.forEach(p=>{p.ready=false;p.inp={}});
 io.to(r.code).emit('go',{p:r.p.map(p=>({name:p.name,who:p.who,id:p.pub}))})}
function drop(r,p){r.p.splice(r.p.indexOf(p),1);r.g=null;io.to(r.code).emit('left',p.name);if(!r.p.length)rooms.delete(r.code);else lobby(r)}
io.on('connection',s=>{let r,me;
 const enter=(room,d,ack)=>{const token=String(d.token||'').slice(0,40);if(!token)return ack({err:'Permintaan tidak valid'});
  let p=room.p.find(x=>x.token===token);
  if(!p){if(room.p.length>=2)return ack({err:'Room penuh'});
   p={token,pub:s.id,name:String(d.name||'Pemain').slice(0,14),who:null,ok:false,ready:false,inp:{}};room.p.push(p)}
  clearTimeout(p.kill);p.sid=s.id;r=room;me=p;s.join(r.code);ack({code:r.code,id:p.pub});lobby(r)};
 const on=(e,f)=>s.on(e,(d,ack)=>f(d||{},typeof ack==='function'?ack:()=>{}));
 on('create',(d,ack)=>{if(me)return;const code=newCode(),room={code,p:[]};rooms.set(code,room);enter(room,d,ack)});
 on('join',(d,ack)=>{if(me)return;const room=rooms.get(String(d.code||'').trim().toUpperCase());room?enter(room,d,ack):ack({err:'Kode room tidak ditemukan'})});
 on('pick',d=>{if(me&&!r.g&&['bagan','merah','otniel'].includes(d.who)){me.who=d.who;me.ok=!!d.ok;me.ready=false;lobby(r)}});
 on('ready',()=>{if(me&&me.ok&&(!r.g||r.over)){me.ready=!me.ready;lobby(r);if(r.over&&r.p.length===2&&r.p.every(p=>p.ready))begin(r)}});
 on('tolobby',()=>{if(!me||!r.g||!r.over)return;r.g=null;r.p.forEach(p=>p.ready=false);io.to(r.code).emit('tolobby');lobby(r)});
 on('start',()=>{if(me&&!r.g&&r.p[0]===me&&r.p.length===2&&r.p.every(p=>p.ready&&p.sid))begin(r)});
 on('input',d=>{if(!me)return;const n=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0;me.inp={mx:n(d.mx),mz:n(d.mz),run:!!d.run,block:!!d.block}});
 on('act',d=>{if(!me||!r.g||r.wait>0||r.over||r.p.some(p=>!p.sid))return;const i=r.p.indexOf(me);
  if(['punch','kick','special','skill'].includes(d.k)&&r.g.act(i,d.k))io.to(r.code).emit('act',{id:me.pub,k:d.k})});
 s.on('pingx',ack=>typeof ack==='function'&&ack());
 const leave=()=>{if(me){s.leave(r.code);clearTimeout(me.kill);drop(r,me);me=r=null}};
 on('leave',leave);
 s.on('disconnect',()=>{if(!me||me.sid!==s.id)return;const room=r,p=me;p.sid=null;lobby(room);p.kill=setTimeout(()=>drop(room,p),180000)});
});
let last=Date.now(),n=0;
setInterval(()=>{const now=Date.now(),dt=Math.min(.05,(now-last)/1000);last=now;n++;
 for(const r of rooms.values()){if(!r.g||r.over||r.p.some(p=>!p.sid))continue;
  if(r.wait>0){r.wait-=dt;continue}
  r.g.step(dt,r.p.map(p=>p.inp));const snap=r.g.snap(),ids=r.p.map(p=>p.pub);
  const end=snap.timer<=0||snap.f.some(f=>f.hp<=0);
  if(end){r.over=true;const[a,b]=snap.f;io.to(r.code).emit('over',{...snap,ids,win:Math.abs(a.hp-b.hp)<.01?null:ids[a.hp>b.hp?0:1]})}
  else if(n%2===0)io.to(r.code).volatile.emit('snap',{...snap,ids,inp:r.p.map(p=>p.inp)})}
},1000/60);
srv.listen(process.env.PORT||3000,()=>console.log('siap'));
