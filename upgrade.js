/* Tab navigation and the bridge shared with the 3D renderer. */
const navLinks=$$('nav a'),panels=$$('main > section');
navLinks.forEach(a=>{a.id='tab-'+a.hash.slice(1);a.setAttribute('role','tab');a.setAttribute('aria-controls',a.hash.slice(1));a.onclick=e=>{e.preventDefault();showTab(a.hash.slice(1))};a.onkeydown=e=>{const i=navLinks.indexOf(a);let j;if(e.key==='ArrowRight')j=(i+1)%navLinks.length;if(e.key==='ArrowLeft')j=(i+navLinks.length-1)%navLinks.length;if(e.key==='Home')j=0;if(e.key==='End')j=navLinks.length-1;if(j!==undefined){e.preventDefault();showTab(navLinks[j].hash.slice(1));navLinks[j].focus()}}});
function showTab(id,update=true){if(!panels.some(p=>p.id===id))id='garden';panels.forEach(p=>{p.hidden=p.id!==id;p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby','tab-'+p.id)});navLinks.forEach(a=>{const on=a.hash==='#'+id;a.setAttribute('aria-selected',on);a.tabIndex=on?0:-1});if(update)history.pushState(null,'','#'+id);scrollTo(0,0);requestAnimationFrame(()=>{tabs.filter(t=>!t.root.closest('[hidden]')).forEach(t=>t.size());window.dispatchEvent(new Event('garden-tab'))})}
addEventListener('popstate',()=>showTab(location.hash.slice(1),false));showTab(location.hash.slice(1),false);
for (const [key, pattern] of patternsByName) {
 const button=document.createElement('button');
 button.className='btn';
 button.dataset.p=key;
 button.textContent=pattern.n;
 button.setAttribute('aria-pressed',key===S.pat);
 button.onclick=()=>{
  clearTimeout(tm);
  S.pat=key;
  ledT.paused=stud.paused=false;
  $('#bPause').textContent='Pause';
  refresh(false,false);
  if(S.dev.trim())$('#bSend').click();
 };
 $('#quickPatterns').append(button);
}
let livePosition=null,liveAt=0,telemetryBusy=false,nextPoll=0,pollFails=0;
function acceptTelemetry(data){const p=data?.position_mm||data?.position||data?.ball||data;const x=p?.x_mm??p?.x,y=p?.y_mm??p?.y;
 if(typeof x==='number'&&typeof y==='number'&&Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)<=RMM*1.05){livePosition=[x/RMM,y/RMM];liveAt=performance.now();pollFails=0}
}
$('#gardenSend').onclick=()=>$('#bSend').click();
const originalTest=$('#bTest').onclick;
$('#bTest').onclick=async()=>{
 const address=S.dev.trim(),feedback=$('#connectionFeedback');
 if(!address){feedback.textContent='Enter your garden address to test the connection.';return}
 feedback.textContent='Checking the connection…';
 const ok=await originalTest();
 if(address===S.dev.trim())feedback.textContent=ok?'Garden connected.':'Could not verify the garden connection.';
 nextPoll=0;
};
setInterval(async()=>{if(!S.dev.trim()||document.hidden||telemetryBusy||performance.now()<nextPoll)return;
 const revision=connectionRevision,dev=S.dev;telemetryBusy=true;const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),3500);
 try{const r=await fetch(new URL('/api/status',deviceOrigin(dev)),{signal:abort.signal});if(dev!==S.dev||revision!==connectionRevision)return;if(!r.ok)throw Error('status');acceptTelemetry(await r.json());pollFails=0;}
 catch(e){if(dev===S.dev)pollFails++}finally{clearTimeout(timer);telemetryBusy=false;nextPoll=performance.now()+Math.min(12000,500*2**pollFails)}
},300);
$('#dev').addEventListener('input',()=>{liveAt=0;livePosition=null;nextPoll=0;pollFails=0;$('#connectionFeedback').textContent=''});
window.gardenBridge={snapshot(){const live=livePosition&&performance.now()-liveAt<2500;return{P:cur.P,mm:cur.mm,speed:S.speed,paused:stud.paused,loop:S.loop,smooth:S.smooth,position:live?livePosition:null,color:S.color,brightness:S.bright,led:S.led,sound:sound.level}}};

/* Microphone audio never leaves this browser. Only brightness commands are sent. */
$('#soundControls').innerHTML=`<div class="lab">Listen to the room</div><div class="btns"><button class="btn p" id="micStart">Enable microphone</button></div><p id="micStatus" class="hint" role="status">Microphone off</p><div class="meter" role="meter" aria-label="Sound level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="micLevel"></span></div><label class="tog"><span>Send reactive light to garden</span><input type="checkbox" id="soundSend"><i class="sw"></i></label>`;
const sound={level:0,stream:null,ctx:null,source:null,analyser:null,frame:0,active:false,pending:false,last:0,enabled:false,version:0,wait:false};
function stopMic(message='Microphone off'){sound.version++;sound.active=false;cancelAnimationFrame(sound.frame);sound.source?.disconnect();sound.stream?.getTracks().forEach(t=>t.stop());sound.ctx?.close().catch(()=>{});sound.ctx=null;sound.stream=null;sound.level=0;$('#micLevel').style.width='0%';$('.meter').setAttribute('aria-valuenow','0');$('#micStart').textContent='Enable microphone';$('#micStatus').textContent=message;if($('#soundSend').checked)restoreLight();}
async function restoreLight(){if(sound.pending){sound.wait=true;return}sound.wait=false;if(S.dev.trim())await send('/api/led',payload().led)}
$('#soundSend').onchange=()=>{if(!$('#soundSend').checked)restoreLight()};
$('#micStart').onclick=async()=>{if(sound.active){stopMic();return}if(sound.enabled)return;if(!navigator.mediaDevices?.getUserMedia){$('#micStatus').textContent='Microphone requires a supported browser and HTTPS or localhost.';return}
 sound.enabled=true;const version=++sound.version;let stream,ctx;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});if(version!==sound.version){stream.getTracks().forEach(t=>t.stop());return}ctx=new(window.AudioContext||window.webkitAudioContext)();await ctx.resume();sound.ctx=ctx;sound.stream=stream;sound.source=ctx.createMediaStreamSource(stream);sound.analyser=ctx.createAnalyser();sound.analyser.fftSize=1024;sound.source.connect(sound.analyser);sound.active=true;stream.getAudioTracks()[0].onended=()=>{if(sound.active)stopMic('Microphone disconnected')};$('#micStart').textContent='Stop microphone';$('#micStatus').textContent='Listening';const samples=new Float32Array(sound.analyser.fftSize);
 const tick=()=>{if(!sound.active)return;sound.analyser.getFloatTimeDomainData(samples);const rms=Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length);const target=Math.min(1,rms*10);sound.level+= (target-sound.level)*(target>sound.level?.5:.12);const pct=Math.round(sound.level*100);$('#micLevel').style.width=pct+'%';$('.meter').setAttribute('aria-valuenow',pct);reactiveSend();sound.frame=requestAnimationFrame(tick)};tick();
 }catch(e){stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{});stopMic(e.name==='NotAllowedError'?'Microphone permission denied. Allow access in your browser to listen.':'Could not start microphone. Check your input device.')}finally{sound.enabled=false}
};
async function reactiveSend(){if(!$('#soundSend').checked||!S.dev.trim()||sound.pending||document.hidden||performance.now()-sound.last<250)return;let origin;try{origin=deviceOrigin(S.dev)}catch(e){return}sound.last=performance.now();sound.pending=true;const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),2000);
 try{const r=await fetch(new URL('/api/led',origin),{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({mode:'solid',color:S.color,brightness:Math.round(S.bright*(.08+.92*sound.level))}),signal:abort.signal});if(!r.ok)throw Error('led');$('#micStatus').textContent='Listening · reactive light sent to garden'}catch(e){$('#micStatus').textContent='Listening · preview only, garden not reachable';sound.last=performance.now()+2000}finally{clearTimeout(timer);sound.pending=false;if(sound.wait)restoreLight()}}
addEventListener('pagehide',()=>stopMic());
