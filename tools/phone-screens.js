// Screenshots of the menus on an emulated phone (landscape), to check layout and fit.
const {chromium,devices}=require('playwright');const path=require('path'),url=require('url'),fs=require('fs');
const OUT=path.resolve(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const d={...devices['iPhone 13']};d.viewport={width:844,height:390};
const c=await b.newContext(d);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(url.pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);await p.waitForTimeout(500);
const over=()=>p.evaluate(()=>{const c=document.getElementById('card');return{scrolls:c.scrollHeight>c.clientHeight+1,page:document.documentElement.scrollHeight>innerHeight+1}});
const s=async n=>{await p.screenshot({path:path.join(OUT,`phone_${n}.png`)});console.log(n,JSON.stringify(await over()))};
await s('menu');await p.evaluate(()=>{const A=window.__lumen;for(let i=0;i<7;i++)A.save.best[i]={s:1+i%3,t:80+i,g:30};A.save.u=8;A.save.b=7;A.mainMenu()});await p.tap('.btn >> text=Levels');await s('levels');
await p.evaluate(()=>window.__lumen.intro(4));await s('brief5');
await p.tap('#startBtn');await p.waitForTimeout(400);await s('play');
await p.tap('#pauseBtn');await s('pause');
await p.tap('.btn >> text=Settings');await s('settings');await p.tap('.tabs button >> text=Video');await s('settings_video');await p.tap('.tabs button >> text=Game');await s('settings_game');
console.log('errors',errs);await b.close()})();
