const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto(require('url').pathToFileURL(require('path').resolve(__dirname,'../public/index.html')).href);await p.waitForTimeout(300);
for(const i of process.argv[2].split(',').map(Number)){
const url=await p.evaluate((i)=>{const A=window.__lumen;A.freeze=true;A.intro(i);const GW=A.GW,GH=A.GH,g=A.grid,FX=A.flowX,FY=A.flowY;
 const c=document.createElement('canvas');c.width=GW;c.height=GH;const x=c.getContext('2d'),im=x.createImageData(GW,GH);
 for(let j=0;j<GW*GH;j++){let r=10,gg=20,bb=30;if(g[j]){r=60;gg=60;bb=70}else if(FX&&(FX[j]||FY[j])){const m=Math.hypot(FX[j],FY[j]);r=40;gg=120+m*130;bb=200}else{r=0;gg=0;bb=0}
  im.data[j*4]=r;im.data[j*4+1]=gg;im.data[j*4+2]=bb;im.data[j*4+3]=255}x.putImageData(im,0,0);
 x.fillStyle='#f0f';for(const l of A.lures){x.fillRect(l.x/4-2,l.y/4-2,4,4)}
 x.fillStyle='#ff0';for(const s of A.stops){x.fillRect(s.x/4-20,s.ceil/4,40,1)}
 x.fillStyle='#0f0';x.fillRect(A.LV.start[0]/4-2,A.LV.start[1]/4-2,4,4);
 return c.toDataURL()},i);
require('fs').mkdirSync(require('path').resolve(__dirname,'out'),{recursive:true});require('fs').writeFileSync(require('path').resolve(__dirname,`out/map${i+1}.png`),Buffer.from(url.split(',')[1],'base64'))}
await b.close()})();
