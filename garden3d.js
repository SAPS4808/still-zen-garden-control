import * as THREE from 'three';
import {STLLoader} from './vendor/STLLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';
const root=document.querySelector('#garden3d'),status=document.querySelector('#modelStatus');
try{
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));root.prepend(renderer.domElement);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0,0);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,1,3000);camera.up.set(0,0,1);camera.position.set(380,-440,410);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,80);controls.enableDamping=true;controls.minDistance=230;controls.maxDistance=1100;controls.maxPolarAngle=Math.PI*.94;controls.update();
scene.add(new THREE.HemisphereLight(0xffefcf,0x344e43,3));const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(200,-180,500);scene.add(key);
const response=await fetch('./assets/garden.stl.gz');if(!response.ok)throw Error('Model download failed');const unpacked=response.body.pipeThrough(new DecompressionStream('gzip'));const model=new STLLoader().parse(await new Response(unpacked).arrayBuffer());model.computeVertexNormals();const mesh=new THREE.Mesh(model,new THREE.MeshStandardMaterial({color:0x8b9689,metalness:.3,roughness:.65}));scene.add(mesh);
const textureCanvas=document.createElement('canvas');textureCanvas.width=textureCanvas.height=1024;const ctx=textureCanvas.getContext('2d');function clearSand(){ctx.fillStyle='#d8c5a0';ctx.fillRect(0,0,1024,1024);for(let i=0;i<15000;i++){ctx.fillStyle=i%2?'#d1be98':'#e0cfaf';ctx.fillRect(Math.random()*1024,Math.random()*1024,1,1)}}clearSand();
const tex=new THREE.CanvasTexture(textureCanvas);tex.colorSpace=THREE.SRGBColorSpace;const sand=new THREE.Mesh(new THREE.CircleGeometry(145,128),new THREE.MeshStandardMaterial({map:tex,roughness:1,side:THREE.DoubleSide}));sand.position.z=147.1;scene.add(sand);
const ball=new THREE.Mesh(new THREE.SphereGeometry(4,24,16),new THREE.MeshStandardMaterial({color:0xdce1e2,metalness:.9,roughness:.22}));scene.add(ball);
const ring=new THREE.Mesh(new THREE.TorusGeometry(156,1.6,8,128),new THREE.MeshBasicMaterial({color:0xe9b86b,transparent:true}));ring.position.z=150;scene.add(ring);
const resize=()=>{if(!root.clientWidth)return;camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight)};new ResizeObserver(resize).observe(root);resize();
document.querySelector('#resetView').onclick=()=>{camera.position.set(380,-440,410);controls.target.set(0,0,80);controls.update()};document.querySelector('#showSand').onchange=e=>sand.visible=e.target.checked;
root.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const offset=camera.position.clone().sub(controls.target),spherical=new THREE.Spherical().setFromVector3(new THREE.Vector3(offset.x,offset.z,-offset.y));spherical.theta+=(e.key==='ArrowLeft'?.1:e.key==='ArrowRight'?-.1:0);spherical.phi=THREE.MathUtils.clamp(spherical.phi+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),.1,3);const v=new THREE.Vector3().setFromSpherical(spherical);camera.position.set(v.x,v.z*-1,v.y).add(controls.target);controls.update()});
status.textContent='Your uploaded assembly · drag to explore';root.dataset.modelLoaded='true';
let last=performance.now(),progress=0,points=null,previous=null,previousLive=false,drawPhase='draw',hold=0,lastText='';
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;if(root.closest('[hidden]'))return;const s=window.gardenBridge.snapshot();if(points!==s.P){points=s.P;progress=0;drawPhase='draw';previous=null;clearSand();tex.needsUpdate=true}
 let p=s.position;
 if(!p){if(previousLive)previous=null;if(!s.paused){if(drawPhase==='draw'){progress=Math.min(1,progress+dt*s.speed/s.mm);if(progress===1){drawPhase='hold';hold=0}}else if(s.loop){hold+=dt;if(hold>1.6){progress=0;drawPhase='draw';previous=null;if(s.smooth)clearSand()}}}const n=progress*(points.length-1),i=Math.min(points.length-2,Math.floor(n)),f=n-i;p=[points[i][0]*(1-f)+points[i+1][0]*f,points[i][1]*(1-f)+points[i+1][1]*f]}
 else if(!previousLive){previous=null;clearSand()}
 if(previous){ctx.beginPath();ctx.moveTo(512+previous[0]*512,512+previous[1]*512);ctx.lineTo(512+p[0]*512,512+p[1]*512);ctx.lineCap='round';ctx.lineWidth=4;ctx.strokeStyle='#a48b66';ctx.stroke();tex.needsUpdate=true}previous=[...p];previousLive=!!s.position;
 // Canvas texture's vertical axis flips on the XY-facing disk.
 ball.position.set(p[0]*145,-p[1]*145,151.2);ring.material.color.set(s.color);ring.material.opacity=s.brightness/100*(s.sound>0?.08+.92*s.sound:s.led==='breathe'?.35+.65*Math.sin(now*.0016)**2:1);if(s.led==='rainbow'&&s.sound===0)ring.material.color.setHSL(now*.00005%1,.7,.65);
 const text=s.position?'Live · ball position reported by garden':s.source==='unavailable'?'Preview · live coordinates unavailable':'Preview · connect your garden for live position.';if(text!==lastText||s.position){window.gardenBridge.status(text,s.position?p:null);lastText=text}
 controls.update();renderer.render(scene,camera)}requestAnimationFrame(frame);
}catch(e){status.textContent='3D view unavailable. Pattern previews and garden controls are still available.';console.error('Garden 3D:',e)}
