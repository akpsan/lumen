// Motion-permission rules and the steering ring/arrow indicator.
const {chromium,devices}=require('playwright');const path=require('path'),url=require('url'),fs=require('fs');
const OUT=path.resolve(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const PAGE=url.pathToFileURL(path.resolve(__dirname,'../public/index.html')).href;
(async()=>{const b=await chromium.launch();const fails=[],errs=[];
const check=(n,ok,info)=>{console.log((ok?'ok   ':'FAIL ')+n+(info!==undefined?'  '+JSON.stringify(info):''));if(!ok)fails.push(n)};
// Count permission requests; the answer comes from localStorage so it survives reloads.
const MOCK=()=>{window.__perm={calls:0};const ans=()=>{try{return localStorage.getItem('test.perm')||'granted'}catch(e){return 'granted'}};
  if(window.DeviceOrientationEvent)DeviceOrientationEvent.requestPermission=()=>{window.__perm.calls++;return Promise.resolve(ans())}};
const phone=async(dev,perm)=>{const d={...devices[dev]};d.viewport=d.viewport.width<d.viewport.height?{width:d.viewport.height,height:d.viewport.width}:d.viewport;
  const c=await b.newContext(d);await c.addInitScript(MOCK);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto(PAGE);await p.evaluate(perm=>{localStorage.clear();localStorage.setItem('test.perm',perm)},perm);await p.reload();await p.waitForTimeout(300);return [c,p]};
const calls=p=>p.evaluate(()=>window.__perm.calls);
const tapBtn=(p,t)=>p.locator('#cardIn .btn',{hasText:t}).first().tap();

// iPhone, fresh player
let [c,p]=await phone('iPhone 13','granted');
check('iPhone: new player starts on Drag',(await p.evaluate(()=>window.__lumen.save.set.steer))==='drag');
await tapBtn(p,'Levels');await p.keyboard.press('Escape');await tapBtn(p,'How to play');await tapBtn(p,'Back');await tapBtn(p,'Settings');await tapBtn(p,'Done');
check('iPhone: menus never ask for motion',(await calls(p))===0,await calls(p));
await tapBtn(p,'New dive');await tapBtn(p,'Dive');await p.waitForTimeout(200);
check('iPhone: diving in Drag mode never asks',(await calls(p))===0,await calls(p));
await p.click('#pauseBtn');await tapBtn(p,'Settings');await p.locator('.tabs button',{hasText:'Game'}).tap();
await p.locator('.r',{hasText:'Steering'}).locator('button',{hasText:'Tilt'}).tap();await p.waitForTimeout(100);
check('iPhone: choosing Tilt asks once',(await calls(p))===1,await calls(p));
await tapBtn(p,'Done');await tapBtn(p,'Restart');await p.waitForTimeout(100);await p.click('#pauseBtn');await tapBtn(p,'Restart');await p.waitForTimeout(100);
check('iPhone: further dives in the same page load don’t ask again',(await calls(p))===1,await calls(p));
await p.reload();await p.waitForTimeout(300);await tapBtn(p,'Continue').catch(()=>tapBtn(p,'New dive'));await tapBtn(p,'Dive');await p.waitForTimeout(100);
check('iPhone: a fresh page load asks once when diving with Tilt',(await calls(p))===1,await calls(p));
await c.close();

// refusal: switch to Drag and remember it
[c,p]=await phone('iPhone 13','denied');
await p.evaluate(()=>{const s=window.__lumen.save;s.set.steer='tilt';localStorage.setItem('lumen.save.v2',JSON.stringify(s))});await p.reload();await p.waitForTimeout(300);
await tapBtn(p,'New dive');await tapBtn(p,'Dive');await p.waitForTimeout(1900);
const st=await p.evaluate(()=>({now:window.__lumen.save.set.steer,saved:JSON.parse(localStorage.getItem('lumen.save.v2')).set.steer}));
check('refused permission: falls back to Drag and saves it',st.now==='drag'&&st.saved==='drag',st);
await p.reload();await p.waitForTimeout(300);await tapBtn(p,'New dive');await tapBtn(p,'Dive');await p.waitForTimeout(200);
check('refused permission: stops asking on later visits',(await calls(p))===0,await calls(p));
await c.close();

// Android: Tilt by default, asks only when diving
[c,p]=await phone('Pixel 7','granted');
check('Android: new player starts on Tilt',(await p.evaluate(()=>window.__lumen.save.set.steer))==='tilt');
await tapBtn(p,'Levels');await p.keyboard.press('Escape');await tapBtn(p,'Settings');await tapBtn(p,'Done');
check('Android: menus never ask',(await calls(p))===0,await calls(p));
await tapBtn(p,'New dive');await tapBtn(p,'Dive');await p.waitForTimeout(100);
check('Android: Dive with Tilt asks once',(await calls(p))===1,await calls(p));
// drag-mode dot + ring screenshot
await p.evaluate(()=>{window.__lumen.save.set.steer='drag'});
const cdp=await c.newCDPSession(p);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
let x=200,y=250;await T('touchStart',[{x,y,id:1}]);for(let k=0;k<12;k++){x+=7;y-=2;await T('touchMove',[{x,y,id:1}]);await p.waitForTimeout(16)}
await p.waitForTimeout(150);await p.screenshot({path:path.join(OUT,'indicator_drag.png')});await T('touchEnd',[]);
await c.close();

// indicator behaviour (desktop mouse)
c=await b.newContext({viewport:{width:1100,height:680}});p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(PAGE);await p.waitForTimeout(300);
const run=(gx,gy,frames)=>p.evaluate(({gx,gy,frames})=>{const A=window.__lumen,G=A.G;for(let k=0;k<frames;k++){G.ptr={x:G.L.x+gx-G.cam.x,y:G.L.y+gy-G.cam.y};A.update(1/60)}A.render();const I=A.ind;return{alpha:+I.alpha.toFixed(2),ang:+I.ang.toFixed(2)}},{gx,gy,frames});
await p.evaluate(()=>{const A=window.__lumen;A.freeze=true;A.intro(0);A.play()});
let r=await run(80,0,12);check('arrow appears when steering, pointing right',r.alpha>.5&&Math.abs(r.ang)<.3,r);
await p.screenshot({path:path.join(OUT,'indicator_mouse.png')});
r=await run(80,0,90);check('arrow fades after holding one direction',r.alpha<.1,r);
r=await run(0,-80,14);check('arrow comes back on a turn, pointing up',r.alpha>.5&&Math.abs(r.ang+Math.PI/2)<.4,r);
r=await run(0,0,60);check('arrow hidden when Lumen is not being steered',r.alpha<.05,r);
check('no page errors',errs.length===0,errs);
await b.close();console.log(fails.length?`${fails.length} FAILED`:'steering ok');if(fails.length)process.exit(1)})();
