(()=>{
const token=sessionStorage.tk||(sessionStorage.tk=Math.random().toString(36).slice(2)+Date.now());
let sock,net=null,code='',id='',L=null,sent=0;
const orig={press,update,finish,results,playerInput,aiInput,toMain};
document.head.insertAdjacentHTML('beforeend','<style>#mp .box{max-height:92vh;overflow:auto;display:flex;flex-direction:column;gap:8px;align-items:center}#mp input,#mp select{font:inherit;padding:8px;text-align:center}#stat{position:fixed;z-index:99;top:2px;left:50%;transform:translateX(-50%);font:12px sans-serif;color:#fff;pointer-events:none}body.mp #t_pause{display:none}</style>');
document.body.insertAdjacentHTML('beforeend',`<div id="mp" class="layer"><div class="box"><div class="logo" style="font-size:24px">MULTIPLAYER ONLINE</div>
<div id="mp_a"><input id="mp_name" maxlength="14" placeholder="Nama kamu"><br><button class="b" id="mp_new">CREATE ROOM</button><br><input id="mp_code" maxlength="5" placeholder="INPUT ROOM CODE"><button class="b" id="mp_join">JOIN ROOM</button></div>
<div id="mp_b" hidden><div class="sub" id="mp_room"></div><button class="b g" id="mp_copy">SALIN KODE</button> <button class="b" id="mp_wa">KIRIM KE WA</button><div id="mp_list" class="sub"></div><div><div class="sub">PILIH KARAKTER</div><button class="b g" id="mp_prev">‹ PREVIOUS</button> <b id="mp_char" style="color:#fde047;display:inline-block;min-width:80px"></b> <button class="b g" id="mp_next">NEXT ›</button><br><button class="b" id="mp_ok">CONFIRM</button></div><button class="b" id="mp_ready">READY</button> <button class="b" id="mp_start">START MATCH</button></div>
<div class="sub" id="mp_msg"></div><button class="b g" id="mp_back">BACK</button></div></div><div id="stat"></div>`);
$('m_play').textContent='SINGLE PLAYER';$('m_set').textContent='SETTINGS';
$('m_play').insertAdjacentHTML('afterend','<button class="b" id="m_mp">MULTIPLAYER ONLINE</button>');
const say=t=>$('mp_msg').textContent=t;
const view=inRoom=>{$('mp_a').hidden=inRoom;$('mp_b').hidden=!inRoom;$('mp_back').textContent=inRoom?'EXIT ROOM':'BACK'};
function exit(){sock&&sock.emit('leave');code='';net=null;L=null;document.body.classList.remove('mp');orig.toMain();view(false);show('mp')}
function connect(){if(sock)return;sock=io();
 sock.on('connect',()=>{if(code)sock.emit('join',{code,token},r=>{if(r.err){exit();say(r.err)}})});
 sock.on('disconnect',()=>say('Koneksi terputus, menyambung ulang…'));
 sock.on('lobby',l=>{L=l;const off=l.p.some(p=>!p.on);
  if(net){if(off)banner('LAWAN/KONEKSI TERPUTUS, MENUNGGU…',30);else if(bannerT>2)bannerT=0;return}
  $('mp_room').textContent='KODE ROOM: '+l.code;$('mp_list').textContent='';
  [0,1].forEach(i=>{const p=l.p[i],d=document.createElement('div');d.textContent='P'+(i+1)+': '+(p?`${p.name} · ${p.who?CH[p.who].name+(p.ok?' ✓':' (memilih)'):'belum memilih'} · ${p.on?'ONLINE':'OFFLINE'} · ${p.ready?'READY':'belum siap'}`:'menunggu pemain…');$('mp_list').appendChild(d)});
  const m=me(),lock=!!(m&&m.ok);$('mp_char').textContent=m&&m.who?CH[m.who].name:'?';
  $('mp_prev').disabled=$('mp_next').disabled=lock;$('mp_ok').disabled=!(m&&m.who);$('mp_ok').textContent=lock?'UBAH PILIHAN':'CONFIRM';$('mp_ready').disabled=!lock;
  $('mp_start').hidden=!l.p[0]||l.p[0].id!==id;$('mp_start').disabled=!(l.p.length===2&&l.p.every(p=>p.ready&&p.on));say('')});
 sock.on('go',d=>{const i=d.p.findIndex(p=>p.id===id);net={i,p:d.p,over:null};
  paused=false;fresh();const spot=[[0,5,Math.PI],[0,-5,0]];
  F=[i,1-i].map(j=>mk(d.p[j].who,...spot[j]));state='intro';endT=2;timer=60;winner=-1;cam.yaw=i?.62+Math.PI:.62;cam.pitch=.3;cam.zoom=1;cam.drag=0;cam.p=[i?-9:9,8,i?-16:16];cam.t=[0,1,0];
  $('n0').textContent=d.p[i].name;$('n1').textContent=d.p[1-i].name;$('k_skill').querySelector('span').textContent=CH[F[0].who].skill;$('k_special').querySelector('span').textContent=F[0].who==='otniel'?'PUKULAN PETIR':'JURUS';
  show('');document.body.classList.add('fight','mp');banner('BERSIAP',1.2);music('battle')});
 const local=pid=>F[pid===id?0:1];
 sock.on('act',({id:pid,k})=>{if(!net)return;const c=local(pid);Object.assign(c,{act:null,stun:0,down:0,block:false,en:100,cd:0});const s=state;state='fight';act(c,k);state=s});
 function sync(d,hard){d.f.forEach((f,j)=>{const c=local(d.ids[j]),{x,z,h,act:a,t,...rest}=f,far=hard||Math.hypot(x-c.x,z-c.z)>2.5,k=far?1:.2;
   Object.assign(c,rest);c.x=lerp(c.x,x,k);c.z=lerp(c.z,z,k);c.h+=angDiff(h,c.h)*k;if(a!==c.act||Math.abs(t-c.t)>.15){c.act=a;c.t=t}
   if(c!==F[0]&&d.inp)c.inp=d.inp[j]});timer=d.timer}
 sock.on('snap',d=>{if(!net)return;if(paused){paused=false;show('')}state='fight';sync(d)});
 sock.on('over',d=>{if(!net)return;net.over=d;paused=false;show('');state='fight';sync(d,true);orig.finish()});
 sock.on('tolobby',()=>{net=null;document.body.classList.remove('mp');orig.toMain();view(true);show('mp')});
 sock.on('left',n=>{if(!code)return;const was=net;net=null;if(was){document.body.classList.remove('mp');orig.toMain();show('mp');view(true)}setTimeout(()=>say(n+' keluar dari room'),50)});
}
playerInput=()=>{const v=orig.playerInput();if(net&&Date.now()-sent>33){sent=Date.now();sock.volatile.emit('input',v)}return v};
aiInput=(c,dt)=>net?c.inp||{mx:0,mz:0,run:false,block:false}:orig.aiInput(c,dt);
press=k=>{if(!net)return orig.press(k);if(k!=='block'&&k!=='run'&&state==='fight')sock.emit('act',{k})};
finish=()=>{if(!net||net.over)orig.finish()};
results=()=>{if(!net){$('r_char').hidden=true;return orig.results()}const w=net.over.win,names=net.p.map(p=>p.name),wi=net.p.findIndex(p=>p.id===w);
 orig.results();$('r_char').hidden=false;winner=w===null?-1:w===id?0:1;
 $('r_title').textContent=w===null?'DRAW':'WINNER: '+names[wi];$('r_sub').textContent=w===null?names.join(' vs '):'LOSER: '+names[1-wi];$('r_menu').textContent='EXIT ROOM'};
$('r_menu').insertAdjacentHTML('beforebegin','<button class="b g" id="r_char">GANTI KARAKTER</button> ');
$('r_char').onclick=()=>sock.emit('tolobby');
$('r_again').addEventListener('click',e=>{if(net){e.stopImmediatePropagation();sock.emit('ready');$('r_sub').textContent='Menunggu lawan menyetujui rematch…'}},true);
$('r_menu').addEventListener('click',e=>{if(net){e.stopImmediatePropagation();exit()}else $('r_menu').textContent='BACK TO MAIN MENU'},true);
function join(ev){connect();const d={token,name:$('mp_name').value,code:$('mp_code').value};
 if(ev==='join'&&!/^[a-z0-9]{5}$/i.test(d.code.trim()))return say('Kode room harus 5 karakter');
 say('Menghubungkan…');sock.emit(ev,d,r=>{if(r.err)return say(r.err);code=r.code;id=r.id;view(true);say('')})}
$('m_mp').onclick=()=>{audio();connect();state='main';view(false);show('mp')};
$('mp_new').onclick=()=>join('create');$('mp_join').onclick=()=>join('join');
const me=()=>L&&L.p.find(p=>p.id===id);
const choose=(step,ok)=>{const m=me();if(!m)return;audio();const i=m.who?IDS.indexOf(m.who):step>0?-1:0;sock.emit('pick',{who:IDS[(i+step+IDS.length)%IDS.length]||IDS[0],ok})};
$('mp_copy').onclick=()=>{const t=document.createElement('textarea');t.value=code;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();say('Kode disalin')};
$('mp_wa').onclick=()=>window.open('https://wa.me/?text='+encodeURIComponent('Ayo mabar Bagan vs Alvin! Kode room: '+code),'_blank');
$('mp_ready').onclick=()=>sock.emit('ready');$('mp_start').onclick=()=>sock.emit('start');
$('mp_prev').onclick=()=>choose(-1,false);$('mp_next').onclick=()=>choose(1,false);$('mp_ok').onclick=()=>choose(0,!me().ok);
$('mp_back').onclick=()=>{if(code)exit();else orig.toMain()};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')e.stopImmediatePropagation()},true);
setInterval(()=>{if(!sock)return;if(!sock.connected){$('stat').textContent='🔴 OFFLINE';return}const t=Date.now();sock.timeout(3000).emit('pingx',e=>{if(!e)$('stat').textContent='🟢 ONLINE · PING '+(Date.now()-t)+' ms'})},2000);
})();
