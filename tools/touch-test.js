const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const land of [true,false]){
const d={...devices['iPhone 13']};if(land)d.viewport={width:844,height:390};
const c=await b.newContext(d);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(require('url').pathToFileURL(require('path').resolve(__dirname,'../public/index.html')).href);await p.waitForTimeout(500);
const fit=await p.evaluate(()=>{const r=document.getElementById('frame').getBoundingClientRect();return{frame:[Math.round(r.width),Math.round(r.height)],vh:innerHeight,vw:innerWidth,scroll:document.documentElement.scrollHeight>innerHeight+1,rotate:getComputedStyle(document.querySelector('.rotate')).display}});
console.log(land?'LANDSCAPE':'PORTRAIT',JSON.stringify(fit));
if(!land){await p.screenshot({path:require('path').resolve(__dirname,'out/m_port_title.png')});await c.close();continue}
await p.tap('#startBtn');await p.waitForTimeout(200);
console.log('tips:',await p.evaluate(()=>[...document.querySelectorAll('#cardIn ul li')].map(l=>l.textContent).join(' | ')));
await p.screenshot({path:require('path').resolve(__dirname,'out/m_land_intro.png')});
await p.tap('#startBtn');await p.waitForTimeout(800);
const cdp=await c.newCDPSession(p);
const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
const st=()=>p.evaluate(()=>{const G=window.__lumen.G;return{ptr:G.ptr&&[G.ptr.x|0,G.ptr.y|0],L:[G.L.x|0,G.L.y|0],glow:G.glow}});
console.log('before',JSON.stringify(await st()));
// drag from bottom-left corner area rightward/upward
let x=150,y=300;await T('touchStart',[{x,y,id:1}]);
for(let k=0;k<20;k++){x+=6;y-=1;await T('touchMove',[{x,y,id:1}]);await p.waitForTimeout(16)}
console.log('mid-drag',JSON.stringify(await st()));
await p.waitForTimeout(400);await p.screenshot({path:require('path').resolve(__dirname,'out/m_land_play.png')});
await T('touchEnd',[]);await p.waitForTimeout(800);
console.log('after drag (finger far from Lumen)',JSON.stringify(await st()));
// quick tap = pulse
await T('touchStart',[{x:500,y:200,id:2}]);await p.waitForTimeout(60);await T('touchEnd',[]);await p.waitForTimeout(100);
console.log('after tap',JSON.stringify(await st()));
// second finger tap while dragging
await T('touchStart',[{x:150,y:300,id:3}]);await T('touchMove',[{x:170,y:300,id:3}]);
await T('touchStart',[{x:170,y:300,id:3},{x:600,y:150,id:4}]);await p.waitForTimeout(60);await T('touchEnd',[{x:170,y:300,id:3}]);await p.waitForTimeout(50);await T('touchEnd',[]);
await p.waitForTimeout(100);console.log('after 2-finger tap',JSON.stringify(await st()));
await p.waitForTimeout(2600);
await p.tap('#pulseBtn');await p.waitForTimeout(100);console.log('after button',JSON.stringify(await st()));
await c.close()}
console.log('errors',errs);await b.close()})();
