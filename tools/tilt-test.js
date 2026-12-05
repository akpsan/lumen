// Emulated phone + synthetic deviceorientation events: checks zoom, tilt steering, recenter, tap-to-pulse.
const {chromium,devices}=require('playwright');const path=require('path'),url=require('url');
(async()=>{const b=await chromium.launch();const errs=[];
const d={...devices['iPhone 13']};d.viewport={width:844,height:390};
const c=await b.newContext(d);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(url.pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);await p.waitForTimeout(500);
// play as someone who picked Tilt in Settings (new iPhone players start on Drag)
await p.evaluate(()=>{const s=window.__lumen.save;s.set.steer='tilt';localStorage.setItem('lumen.save.v2',JSON.stringify(s))});await p.reload();await p.waitForTimeout(400);
console.log('canvas',await p.evaluate(()=>[document.getElementById('c').width,document.getElementById('c').height].join('x')));
await p.tap('#startBtn');await p.waitForTimeout(150);
console.log('tip:',await p.evaluate(()=>document.querySelector('#cardIn ul li').textContent));
await p.tap('#startBtn');
const fails=[];
for(const angle of [90,270]){
  const send=(beta,gamma)=>p.evaluate(({beta,gamma,angle})=>{Object.defineProperty(screen.orientation,'angle',{configurable:true,get:()=>angle});dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta,gamma}))},{beta,gamma,angle});
  // neutral pose: phone held at ~40 degrees
  await p.evaluate(()=>{window.__lumen.intro(0);window.__lumen.play()});
  for(let k=0;k<30;k++){await send(0,angle===90?-40:40);await p.waitForTimeout(16)}
  const L0=await p.evaluate(()=>({x:window.__lumen.G.L.x,y:window.__lumen.G.L.y,on:document.documentElement.classList.contains('tilt-on')}));
  await p.waitForTimeout(600);
  const Lh=await p.evaluate(()=>({x:window.__lumen.G.L.x,y:window.__lumen.G.L.y}));
  // tilt "right": angle 90 -> +beta; angle 270 -> -beta
  for(let k=0;k<70;k++){await send(angle===90?15:-15,angle===90?-40:40);await p.waitForTimeout(16)}
  const L1=await p.evaluate(()=>({x:window.__lumen.G.L.x,y:window.__lumen.G.L.y}));
  // tilt "up": screen top edge dips. angle 90 -> gamma more positive(y=-g); angle 270 -> gamma more negative
  for(let k=0;k<70;k++){await send(0,angle===90?-25:25);await p.waitForTimeout(16)}
  const L2=await p.evaluate(()=>({x:window.__lumen.G.L.x,y:window.__lumen.G.L.y}));
  // back to level -> should slow to a stop
  for(let k=0;k<70;k++){await send(0,angle===90?-40:40);await p.waitForTimeout(16)}
  const v=await p.evaluate(()=>Math.hypot(window.__lumen.G.L.vx,window.__lumen.G.L.vy));
  // recenter at a tilted pose -> that pose is now level
  for(let k=0;k<20;k++){await send(15,angle===90?-40:40);await p.waitForTimeout(16)}
  await p.tap('#rcBtn');await p.waitForTimeout(500);
  for(let k=0;k<20;k++){await send(15,angle===90?-40:40);await p.waitForTimeout(16)}
  const v2=await p.evaluate(()=>Math.hypot(window.__lumen.G.L.vx,window.__lumen.G.L.vy));
  const g0=await p.evaluate(()=>window.__lumen.G.glow);await p.tap('#frame',{position:{x:400,y:200}});await p.waitForTimeout(80);
  const g1=await p.evaluate(()=>window.__lumen.G.glow);
  const r={angle,tiltOn:L0.on,holdDrift:Math.round(Math.hypot(Lh.x-L0.x,Lh.y-L0.y)),right:Math.round(L1.x-Lh.x),up:Math.round(L2.y-L1.y),stopSpeed:v.toFixed(2),afterRecenter:v2.toFixed(2),pulse:g0-g1};
  console.log(JSON.stringify(r));
  if(!(r.tiltOn&&r.right>40&&r.up<-30&&v<.3&&v2<.3&&r.pulse===2&&r.holdDrift<25))fails.push(angle);
}
await p.screenshot({path:path.resolve(__dirname,'out/m_tilt_play.png')});
console.log(fails.length?'FAIL '+fails:'tilt ok','errors',errs);await b.close();if(fails.length||errs.length)process.exit(1)})();
