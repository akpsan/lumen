const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.addInitScript(()=>{window.requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),7)});
await p.goto(require('url').pathToFileURL(require('path').resolve(__dirname,'../public/index.html')).href);await p.waitForTimeout(400);
for(let k=0;k<15;k++){await p.evaluate(i=>{window.__lumen.intro(i)},k%5);await p.waitForTimeout(30);await p.click('#startBtn');await p.waitForTimeout(400);
 console.log(k%5+1,await p.evaluate(()=>window.__lumen.G.t.toFixed(2)))}
console.log('errors',errs.length);await b.close()})();
