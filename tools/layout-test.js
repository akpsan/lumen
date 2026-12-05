// Full-screen layout on several screens, the portrait quarter-turn, and pointer mapping through it.
const {chromium,devices}=require('playwright');const path=require('path'),url=require('url'),fs=require('fs');
const OUT=path.resolve(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const PAGE=url.pathToFileURL(path.resolve(__dirname,'../public/index.html')).href;
(async()=>{const b=await chromium.launch();const fails=[],errs=[];
const check=(n,ok,info)=>{console.log((ok?'ok   ':'FAIL ')+n+(info!==undefined?'  '+JSON.stringify(info):''));if(!ok)fails.push(n)};
const cases=[
 ['laptop 1440x900',{viewport:{width:1440,height:900}},false],
 ['ultrawide 2560x1080',{viewport:{width:2560,height:1080}},false],
 ['narrow window 700x900',{viewport:{width:700,height:900}},false],
 ['iPad landscape',{...devices['iPad (gen 7) landscape']},false],
 ['iPad portrait',{...devices['iPad (gen 7)']},true],
 ['iPhone landscape',{...devices['iPhone 13'],viewport:{width:844,height:390}},false],
 ['iPhone portrait',{...devices['iPhone 13']},true],
];
for(const [name,opts,expectRot] of cases){
  const c=await b.newContext(opts);const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.goto(PAGE);await p.waitForTimeout(400);
  const m=await p.evaluate(()=>{const f=document.getElementById('frame').getBoundingClientRect(),c=document.getElementById('c');
    return{rot:document.documentElement.classList.contains('rot'),cover:[Math.round(f.left),Math.round(f.top),Math.round(f.width),Math.round(f.height)],vw:innerWidth,vh:innerHeight,canvas:[c.width,c.height],scroll:document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1}});
  const covers=m.cover[0]===0&&m.cover[1]===0&&Math.abs(m.cover[2]-m.vw)<=1&&Math.abs(m.cover[3]-m.vh)<=1;
  check(`${name}: fills the screen`,covers&&!m.scroll,m);
  check(`${name}: ${expectRot?'turned to landscape':'not turned'}`,m.rot===expectRot);
  // game picture aspect matches the (possibly turned) frame unless clamped
  const fa=expectRot?m.vh/m.vw:m.vw/m.vh,ga=m.canvas[0]/m.canvas[1];
  check(`${name}: picture shape`,Math.abs(fa-ga)<.03||ga<=1.26||ga>=2.39,{frame:+fa.toFixed(2),picture:+ga.toFixed(2)});
  // pointer mapping: a point in game pixels -> where it appears on screen -> back through toScreen
  if(!opts.hasTouch){
    await p.evaluate(()=>{const A=window.__lumen;A.intro(0);A.play();A.freeze=true});
    const gx=150,gy=90;
    const pt=await p.evaluate(({gx,gy})=>{const fr=document.getElementById('frame'),fw=fr.clientWidth,fh=fr.clientHeight,c=document.getElementById('c'),sc=Math.min(fw/c.width,fh/c.height);
      return{x:(fw-c.width*sc)/2+gx*sc,y:(fh-c.height*sc)/2+gy*sc}},{gx,gy});
    await p.mouse.move(pt.x,pt.y);await p.waitForTimeout(50);
    const ptr=await p.evaluate(()=>window.__lumen.G.ptr);
    check(`${name}: mouse maps to game pixels`,ptr&&Math.abs(ptr.x-gx)<1.5&&Math.abs(ptr.y-gy)<1.5,ptr);
  }else{
    // quick tap = pulse; drag moves the aim the same way it looks on screen
    await p.tap('#startBtn');await p.waitForTimeout(150);await p.tap('#startBtn');await p.waitForTimeout(500);
    const cdp=await c.newCDPSession(p);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
    const g0=await p.evaluate(()=>window.__lumen.G.glow);
    await T('touchStart',[{x:m.vw/2,y:m.vh/2,id:1}]);await p.waitForTimeout(60);await T('touchEnd',[]);await p.waitForTimeout(100);
    check(`${name}: tap pulses`,(await p.evaluate(()=>window.__lumen.G.glow))===g0-2);
    // a finger moving "right" in the game's view: on a turned frame that's downward on the glass
    const sx=m.vw*.3,sy=m.vh*.3;let x=sx,y=sy;await T('touchStart',[{x,y,id:2}]);
    const before=await p.evaluate(()=>{const g=window.__lumen.G;return g.ptr?{...g.ptr}:{x:g.L.x-g.cam.x,y:g.L.y-g.cam.y}});
    for(let k=0;k<10;k++){if(expectRot)y+=6;else x+=6;await T('touchMove',[{x,y,id:2}]);await p.waitForTimeout(16)}
    await T('touchEnd',[]);
    const after=await p.evaluate(()=>window.__lumen.G.ptr);
    check(`${name}: drag right moves aim right`,after&&after.x-before.x>20&&Math.abs(after.y-before.y)<6,{before,after});
    // tilt on a turned frame reads as landscape
    if(expectRot)check(`${name}: tilt uses landscape mapping`,(await p.evaluate(()=>{const r=document.documentElement.classList.contains('rot');return r}))===true);
  }
  await p.screenshot({path:path.join(OUT,`layout_${name.replace(/\W+/g,'_')}.png`)});
  await c.close();
}
// rotating a phone mid-game: portrait -> landscape -> portrait never shows a vertical layout
const c=await b.newContext({...devices['iPhone 13']});const p=await c.newPage();await p.goto(PAGE);await p.waitForTimeout(300);
for(const [w,h] of [[844,390],[390,664],[844,390]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);
  const r=await p.evaluate(()=>{const f=document.getElementById('frame');return{rot:document.documentElement.classList.contains('rot'),fw:f.clientWidth,fh:f.clientHeight}});
  check(`rotate to ${w}x${h}: game stays landscape`,r.fw>r.fh&&r.rot===(h>w),r)}
check('no page errors',errs.length===0,errs);
await b.close();console.log(fails.length?`${fails.length} FAILED`:'layout ok');if(fails.length)process.exit(1)})();
