const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:760}});
const errs=[];p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>errs.push(e.message));
await p.goto(require('url').pathToFileURL(require('path').resolve(__dirname,'../public/index.html')).href);await p.waitForTimeout(500);
const levels=process.argv[2]?process.argv[2].split(',').map(Number):[0,1,2,3,4];
const smart=process.argv[3]||'';
for(const i of levels){
 const r=await p.evaluate(({i,smart})=>{const A=window.__lumen;A.freeze=true;A.intro(i);A.play();
  const GW=A.GW,GH=A.GH,grid=A.grid,LV=A.LV,N=GW*GH;
  const wd=new Int32Array(N).fill(99);{const q=[];for(let j=0;j<N;j++)if(grid[j]){wd[j]=0;q.push(j)}for(let h=0;h<q.length;h++){const j=q[h],x=j%GW,y=j/GW|0;if(wd[j]>=10)continue;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const k=ny*GW+nx;if(wd[k]>wd[j]+1){wd[k]=wd[j]+1;q.push(k)}}}}
  function field(seeds){const D=new Int32Array(N).fill(-1),B=[];const push=(j,c)=>{(B[c]||(B[c]=[])).push(j)};for(const j of seeds){D[j]=0;push(j,0)}
    for(let c=0;c<B.length+8;c++){const bk=B[c];if(!bk)continue;for(const j of bk){if(D[j]!==c)continue;const x=j%GW,y=j/GW|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const k=ny*GW+nx;if(grid[k])continue;const nc=c+1+Math.max(0,7-wd[k]);if(D[k]<0||nc<D[k]){D[k]=nc;push(k,nc)}}}}return D}
  const ec=Math.floor(LV.exit/4),es=[];for(let x=ec-6;x<=ec+6;x++)for(let y=0;y<3;y++){const j=y*GW+x;if(!grid[j])es.push(j)}
  const FE=field(es);
  const airs=(LV.airs||[]).map(([x,y])=>({F:field([Math.floor((y+8)/4)*GW+Math.floor(x/4)]),done:false,x,y}));
  const losP=(a,b)=>{const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/3);for(let k=1;k<n;k++){const t=k/n;if(A.solid(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false}return true};
  let stats={murkMax:0,lostT:0,air:0,bites:0,panicT:0,sweptT:0,luredT:0,o2AtAir:[]};let wasAir=false,t=0,goal=null,waitT=0;
  while(t<(smart.includes('long')?900:420)&&A.G.mode==='play'){const G=A.G,d=G.D;
    // pick field
    let F=FE;goal=null;
    const dj=Math.floor(d.y/4)*GW+Math.floor(d.x/4);for(const a of airs){if(a.done)continue;if(a.feJ===undefined){a.feJ=1e9;for(let j=0;j<a.F.length;j++)if(a.F[j]>=0&&a.F[j]<160&&FE[j]>=0&&FE[j]<a.feJ)a.feJ=FE[j]}if(FE[dj]>=0&&FE[dj]<a.feJ-40){a.done=true;continue}const v=a.F[dj];if(!smart.includes('noair')&&(a.active||G.o2<(smart.includes('air')?70:55))&&v>=0&&v<260){a.active=true;F=a.F;goal=a;break}}
    if(goal&&d.inAir){goal.t=(goal.t||0)+1/60;if(goal.t>5||G.o2>97)goal.done=true}
    let px=Math.floor(d.x/4),py=Math.floor(d.y/4),pts=[];
    for(let s=0;s<16;s++){let best=null,bv=F[py*GW+px];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const v=F[ny*GW+nx];if(v>=0&&(bv<0||v<bv)){bv=v;best=[nx,ny]}}if(!best)break;px=best[0];py=best[1];pts.push({x:px*4+2,y:py*4+2})}
    let tgt=pts.length?pts[0]:{x:d.x,y:d.y-20};for(const q of pts){if(losP({x:d.x,y:d.y-2},q))tgt=q;else break}
    if(smart.includes('sloppy')){tgt=pts[pts.length-1]||tgt;tgt={x:tgt.x+20,y:tgt.y+14}}
    if(goal&&(d.inAir||Math.hypot(d.x-goal.x,d.y-goal.y)<70))tgt={x:goal.x,y:goal.y-24};
    const st=A.stops.find(s=>!s.done);
    const FX=A.flowX;const calm=j=>{const x=j%GW,y=j/GW|0;for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){const k=(y+dy)*GW+x+dx;if(k>=0&&k<FX.length&&(FX[k]||A.flowY[k]))return false}return true};
    const nearCur=FX&&(()=>{const x=Math.floor(d.x/4),y=Math.floor(d.y/4);for(let dy=-30;dy<=30;dy+=2)for(let dx=-30;dx<=30;dx+=2){const k=(y+dy)*GW+x+dx;if(k>=0&&k<FX.length&&(FX[k]||A.flowY[k]))return true}return false})();
    if(smart.includes('surge')&&nearCur&&(G.pullState==='rising'||G.pullState==='surge')){
      // BFS from diver to nearest sheltered cell
      const sx=Math.floor(d.x/4),sy=Math.floor(d.y/4),seen=new Map([[sy*GW+sx,-1]]),q=[sy*GW+sx],dep=new Map([[sy*GW+sx,0]]);let found=-1,fb=1e9;
      for(let h=0;h<q.length&&h<5000;h++){const j=q[h];if(FX[j]===0&&A.flowY[j]===0&&wd[j]>=6&&FE[j]<fb&&calm(j)){found=j;fb=FE[j]}if(dep.get(j)>=34)continue;const x=j%GW,y=j/GW|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(y+dy)*GW+x+dx;if(grid[k]||seen.has(k))continue;seen.set(k,j);dep.set(k,dep.get(j)+1);q.push(k)}}
      if(found>=0){let j=found,chain=[];while(j>=0){chain.push(j);j=seen.get(j)}chain.reverse();const c=chain[chain.length-1];
        const fxp=(c%GW)*4+2,fyp=(c/GW|0)*4+2;tgt={x:fxp+(fxp-d.x)*.4,y:fyp+(fyp-d.y)*.4}}}
    if(st&&d.deco)tgt={x:d.x,y:st.ceil-14};
    G.ptr={x:tgt.x-G.cam.x,y:tgt.y-G.cam.y};
    if(!smart.includes('sloppy'))for(const l of A.lures)if(l.off<=0&&Math.hypot(l.x-d.x,l.y-d.y)<150&&G.glow>=2&&Math.hypot(l.x-G.L.x,l.y-G.L.y)<165)A.pulse();
    if(smart.includes('dbg')&&(t%2)<1/60){const th=G.murk.filter(m=>m.thick);console.log(JSON.stringify({t:t|0,d:[d.x|0,d.y|0],L:[G.L.x|0,G.L.y|0],n:th.length,near:th.filter(m=>Math.hypot(m.x-d.x,m.y-d.y)<30).length,ex:th.slice(-2).map(m=>[m.x|0,m.y|0,m.r|0,m.a.toFixed(2)]),lures:A.lures.map(l=>Math.hypot(l.x-d.x,l.y-d.y)|0).join(',')}))}
    if(smart.includes('trace')&&(t%1)<1/60&&t>60&&t<140)console.log(JSON.stringify({t:Math.round(t),ps:G.pullState,d:[d.x|0,d.y|0],L:[G.L.x|0,G.L.y|0],tg:[tgt.x|0,tgt.y|0],seen:d.seen,sw:d.swept}));if(smart.includes('inf'))G.o2=100;const prevO=G.o2;A.update(1/60);t+=1/60;
    if(A.G.D.inAir&&!wasAir){stats.air++;stats.o2AtAir.push(Math.round(A.G.o2))}wasAir=A.G.D.inAir;
    if(A.G.o2<prevO-3)stats.bites++;
    stats.murkMax=Math.max(stats.murkMax,A.G.murk.filter(m=>m.thick).length);if(!A.G.D.seen)stats.lostT+=1/60;if(A.G.D.calm<.35)stats.panicT+=1/60;if(A.G.D.swept)stats.sweptT+=1/60;if(A.G.D.lured)stats.luredT+=1/60;
  }
  const G=A.G;return {level:i+1,mode:G.mode,t:Math.round(G.t),o2:Math.round(G.o2),x:Math.round(G.D.x),y:Math.round(G.D.y),...stats,panicT:Math.round(stats.panicT),lostT:Math.round(stats.lostT),sweptT:Math.round(stats.sweptT),luredT:Math.round(stats.luredT),stops:A.stops.map(s=>s.done)}},{i,smart});
 console.log(JSON.stringify(r));
}
if(errs.length)console.log('errors',errs);await b.close()})();
