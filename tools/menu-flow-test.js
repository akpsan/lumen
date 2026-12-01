// Walks the whole menu flow with real clicks/keys and checks state + saved data. Screenshots go to tools/out/.
const {chromium}=require('playwright');const path=require('path'),url=require('url'),fs=require('fs');
const OUT=path.resolve(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:680}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(url.pathToFileURL(path.resolve(__dirname,'../public/index.html')).href);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);
const fails=[];const check=(name,ok,info)=>{console.log((ok?'ok   ':'FAIL ')+name+(info!==undefined?'  '+JSON.stringify(info):''));if(!ok)fails.push(name)};
const btns=()=>p.evaluate(()=>[...document.querySelectorAll('#cardIn .btns .btn')].map(b=>b.firstChild.textContent));
const title=()=>p.evaluate(()=>document.getElementById('cardTitle')?.textContent);
const shot=n=>p.screenshot({path:path.join(OUT,`screen_${n}.png`)});
const clickBtn=l=>p.locator('#cardIn .btns .btn',{hasText:l}).first().click();
const G=()=>p.evaluate(()=>{const g=window.__lumen.G;return{mode:g.mode,paused:!!g.paused,t:+g.t.toFixed(2)}});

check('main menu, fresh save',(await title())==='LUMEN'&&(await btns()).join()==='New dive,Levels,How to play,Settings',await btns());await shot('1_menu');
await clickBtn('Levels');
const lv=await p.evaluate(()=>[...document.querySelectorAll('.lvcard')].map(c=>c.disabled?'locked':'open'));
check('level select: only 1 open',lv.join()===['open',...Array(9).fill('locked')].join(),lv);await shot('2_levels');
await p.keyboard.press('Escape');check('Esc goes back to menu',(await title())==='LUMEN');
await clickBtn('How to play');check('how to play',(await title())==='How to play');await shot('3_howto');await clickBtn('Back');
await clickBtn('New dive');check('briefing',(await title())==='The Cut Line'&&(await btns())[0]==='Dive');await shot('4_brief');
await p.keyboard.press('Space');await p.waitForTimeout(300);check('Space starts dive',(await G()).mode==='play');
await p.waitForTimeout(500);await shot('5_play');
check('sound engine started',['running','suspended'].includes(await p.evaluate(()=>window.__lumen.audio)),await p.evaluate(()=>window.__lumen.audio));

await p.keyboard.press('Escape');await p.waitForTimeout(100);const t1=(await G()).t;await p.waitForTimeout(500);const g1=await G();
check('Esc pauses and freezes time',g1.paused&&g1.t===t1&&(await title())==='Paused',g1);await shot('6_pause');
await p.keyboard.press('Escape');await p.waitForTimeout(300);const g2=await G();check('Esc resumes',!g2.paused&&g2.t>t1,g2);
await p.click('#pauseBtn');check('pause button',(await G()).paused);await clickBtn('Restart');await p.waitForTimeout(200);check('restart',(await G()).t<.5&&!(await G()).paused);
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
check('auto-pause when app hidden',(await G()).paused);await p.evaluate(()=>{delete document.hidden});await clickBtn('Resume');
// win each level by teleporting to the exit with a known gas amount
const win=async(i,gas)=>{await p.evaluate(({i,gas})=>{const A=window.__lumen;A.intro(i);A.play();const g=A.G;A.stops.forEach(s=>s.done=true);g.o2=gas;g.t=95;g.D.x=A.LV.exit;g.D.y=60;g.D.vx=g.D.vy=0},{i,gas});await p.waitForTimeout(250)};
await win(0,40);await p.waitForTimeout(1200);
const r=await p.evaluate(()=>({stars:document.querySelectorAll('.stars.big .star.on').length,shown:document.querySelectorAll('.stars.big .star.shown').length,save:window.__lumen.save}));
check('results: 3 stars at 40% gas, saved, level 2 unlocked',r.stars===3&&r.shown===3&&r.save.u===2&&r.save.best[0].s===3,{stars:r.stars,u:r.save.u});await shot('7_results');
check('results buttons',(await btns()).join()==='Next level,Replay,Levels',await btns());
await win(1,10);check('1 star at 10% gas',(await p.evaluate(()=>window.__lumen.save.best[1].s))===1);
await win(2,25);await win(3,20);await win(4,31);
check('level 5 now leads on to level 6',(await btns())[0]==='Next level');
for(const [i,g] of [[5,45],[6,40],[7,25],[8,20],[9,40]])await win(i,g);
check('level 10 leads to ending',(await btns())[0]==='Continue');await clickBtn('Continue');check('ending',(await title())==='Home');await shot('8_ending');
await clickBtn('Main menu');check('menu after finishing: no Ending button',(await btns()).join()==='Levels,How to play,Settings',await btns());
await clickBtn('Levels');check('all levels open',(await p.evaluate(()=>[...document.querySelectorAll('.lvcard')].every(c=>!c.disabled))));
check('total stars shown',(await p.evaluate(()=>document.querySelector('.kick').textContent))==='23 / 30 stars',await p.evaluate(()=>document.querySelector('.kick').textContent));
await shot('9_levels_done');await p.keyboard.press('Escape');
// lose
await p.evaluate(()=>{const A=window.__lumen;A.intro(2);A.play();A.G.o2=.001});await p.waitForTimeout(250);check('lost screen',(await title())==='Lost'&&(await btns())[0]==='Try again');
await clickBtn('Main menu');
// settings: audio + video tabs persist across reload
await clickBtn('Settings');
check('settings tabs',(await p.locator('.tabs button').allTextContents()).join()==='Audio,Video,Game');
await p.locator('input[data-key=music]').fill('20');await p.locator('input[data-key=sfx]').fill('30');await p.locator('input[data-key=water]').fill('0');
await shot('10_settings');
await p.locator('.tabs button',{hasText:'Video'}).click();
const amb0=await p.evaluate(()=>{const d=document.getElementById('c').getContext('2d').getImageData(0,0,400,225).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s});
await p.locator('input[data-key=bright]').fill('100');await p.waitForTimeout(150);
const amb1=await p.evaluate(()=>{const d=document.getElementById('c').getContext('2d').getImageData(0,0,400,225).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s});
check('brightness brightens the cave',amb1>amb0*1.3,{amb0,amb1});
await p.locator('.r',{hasText:'Retro dithering'}).locator('button',{hasText:'Off'}).click();
await p.locator('.r',{hasText:'Pixels'}).locator('button',{hasText:'Smooth'}).click();
await p.locator('.r',{hasText:'Damage flash'}).locator('button',{hasText:'Off'}).click();
check('pixel scaling applied',(await p.evaluate(()=>document.getElementById('c').style.imageRendering))==='auto');
await shot('11_video');
await p.reload();await p.waitForTimeout(400);
const set=await p.evaluate(()=>window.__lumen.save.set);
check('settings persist',set.music===.2&&set.sfx===.3&&set.water===0&&set.bright===1&&set.dither===false&&set.smooth===true&&set.flash===false,set);
check('progress persists',(await p.evaluate(()=>window.__lumen.save.b))===10);
// an old-format save (single volume + ambience switch) carries over
await p.evaluate(()=>localStorage.setItem('lumen.save.v2',JSON.stringify({u:3,b:2,best:{},set:{vol:.4,amb:false,vib:true}})));await p.reload();await p.waitForTimeout(300);
const mig=await p.evaluate(()=>window.__lumen.save);
check('old settings migrate',mig.set.sfx===.4&&mig.set.water===0&&mig.set.music===.5&&mig.u===3&&!('vol' in mig.set),mig.set);
await clickBtn('Settings');await p.locator('.tabs button',{hasText:'Game'}).click();const rb=p.locator('.danger');await rb.click();await rb.click();await p.reload();await p.waitForTimeout(300);
check('reset progress',(await p.evaluate(()=>window.__lumen.save.b))===0&&(await btns())[0]==='New dive');
check('no page errors',errs.length===0,errs);
await b.close();console.log(fails.length?`${fails.length} FAILED`:'menu flow ok');if(fails.length)process.exit(1)})();
