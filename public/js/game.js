(()=>{
// The game draws a low-res picture VH pixels tall; its width VW follows the screen's shape so the
// cave fills the whole screen. Phones and tablets get VH=180 instead of 225, so everything is 25% bigger.
const ZOOMED=matchMedia('(pointer:coarse)').matches;
const VH=ZOOMED?180:225,CELL=4,VW_MIN=Math.round(VH*1.25),VW_MAX=Math.round(VH*2.4);let VW=Math.round(VH*16/9);
const C=document.getElementById('c');C.width=VW;C.height=VH;const ctx=C.getContext('2d',{willReadFrequently:true});
const LC=document.createElement('canvas');LC.width=VW;LC.height=VH;const lx=LC.getContext('2d');
// Upright phones and tablets get the whole frame turned 90 degrees (class "rot"), so the game is always landscape.
function fit(){const R=document.documentElement,rot=ZOOMED&&innerHeight>innerWidth;R.classList.toggle('rot',rot);
  R.style.setProperty('--vw',innerWidth+'px');R.style.setProperty('--vh',innerHeight+'px');
  const fw=rot?innerHeight:innerWidth,fh=rot?innerWidth:innerHeight,nw=Math.max(VW_MIN,Math.min(VW_MAX,Math.round(VH*fw/fh/2)*2));
  if(nw!==VW){VW=nw;C.width=VW;LC.width=VW}return rot}
fit();
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* ---------- palette + dither ---------- */
const PAL=['#02060a','#061620','#0b2633','#0f3a4a','#17566a','#2a7f8f','#3fb8b0','#6ff2d2','#c6fff0','#3a2a12','#8a5a22','#ffc76a','#fff0c8','#7a1f4a','#ff5c9a','#ff4a3a'].map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
const LUT=new Uint8Array(32768);
for(let k=0;k<32768;k++){const r=(k>>10)*8+4,g=((k>>5)&31)*8+4,b=(k&31)*8+4;let best=0,bd=1e9;for(let i=0;i<PAL.length;i++){const p=PAL[i],d=(r-p[0])**2*.3+(g-p[1])**2*.59+(b-p[2])**2*.11;if(d<bd){bd=d;best=i}}LUT[k]=best}
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v/16-.47)*22);
function quantize(){const im=ctx.getImageData(0,0,VW,VH),d=im.data;for(let y=0;y<VH;y++){const by=(y&3)*4;for(let x=0;x<VW;x++){const i=(y*VW+x)*4,o=BAYER[by+(x&3)];let r=d[i]+o,g=d[i+1]+o,b=d[i+2]+o;r=r<0?0:r>255?255:r;g=g<0?0:g>255?255:g;b=b<0?0:b>255?255:b;const p=PAL[LUT[(r>>3)<<10|(g>>3)<<5|(b>>3)]];d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=255}}ctx.putImageData(im,0,0)}

/* ---------- levels ----------
   ops: ['t', points, radius, wobble] carves a tunnel (the first one is the main route),
        ['c', x, y, r] carves a chamber, ['f', x, y, r] fills rock back in (low ceilings). */
const COMMON={lost:'Where did you go? Don’t leave me here.',found:'There you are. Okay. Okay.',air:'Air! Oh, thank God. Let me breathe a second.',low35:'I’m getting low on gas...',low15:'I can’t... I can’t breathe much longer.',
  silt:'Silt-out! I can’t see a thing. Where are you?',surge:'Here comes the pull. Get me into a pocket!',swept:'It’s dragging me back!',lured:'Is that you over there?',bite:'That’s not you! That is NOT you!',deco:'My computer says hold here. Stay with me.',decoDone:'Stop’s clear. Up we go.'};
const LEVELS=[
{name:'The Cut Line',who:'Ines',seed:7,W:1600,H:900,depth:[4,48],gas:64,drain:.85,start:[86,792],lum:[140,760],exit:1550,guide:true,
 ops:[['t',[[60,800],[220,790],[380,730],[450,610],[400,490],[520,395],[680,405],[800,455],[960,545],[1080,525],[1165,425],[1120,315],[1240,235],[1400,185],[1515,125],[1545,40],[1550,-40]],30,10],
      ['c',80,790,50],['t',[[800,455],[806,395],[800,350]],26,4],['c',800,336,40],['t',[[520,395],[495,300],[560,215],[630,185]],20,6],['c',640,185,30],
      ['t',[[960,545],[1040,650],[1180,740],[1260,760]],24,8],['c',1265,760,42],['t',[[1515,125],[1560,60],[1555,-40]],34,6]],
 airs:[[800,336]],
 text:'A cave diver is trapped 48 m down with a cut guideline. She can’t see the way out. You can. Lead her to the light above before her gas runs out.',
 tips:[['Move','Mouse or finger. Lumen drifts after it.'],['Click / Space','Pulse. A bright flare she can see from far away. Costs 2 glow.'],['Tip','Stay close and in sight. Lost, she panics and breathes fast. There’s an air pocket in the ceiling.']],
 lines:{hi:'Is that... light? Down here?',cut:'The line just ends. The way back is gone.',near:'I can see the surface!'},
 lose:'Stay closer, keep her in sight, and find the air pocket in the ceiling.'},

{name:'Silt Hall',who:'Ines',seed:31,W:2000,H:700,depth:[18,40],gas:70,drain:.8,start:[92,565],lum:[150,545],exit:1905,
 ops:[['t',[[60,560],[250,575],[450,585],[650,590],[850,585],[1050,590],[1250,580],[1450,585],[1600,560],[1700,480],[1760,360],[1830,250],[1880,140],[1900,40],[1905,-40]],34,5],
      ['c',92,560,50],['t',[[1000,588],[1004,520],[1000,470]],24,4],['c',1000,455,40],
      ['t',[[1450,585],[1430,480],[1380,400]],22,6],['c',1372,392,30],
      ['f',700,526,36],['f',1250,518,36]],
 airs:[[1000,455]],silt:[[170,1640,0,700]],
 text:'Ines came back to the caves, and so did you. Now she’s stuck in a long, low hall floored with silt as fine as flour. One hard kick near the floor and the water turns to soup, and she can’t see you through it.',
 tips:[['Lead high','Keep Lumen near the ceiling and move slowly. She swims hard when you’re far away.',''],['Silt','Brown clouds block her view. Wait for them to settle, or rise above them.','warn'],['Squeeze','Twice the ceiling drops and forces you low. Go gently there.']],
 lines:{hi:'You’re here too? Easy, easy. Don’t touch the floor.',cut:'This silt is like flour. One kick and it all goes dark.',near:'Is that daylight? Keep going.'},
 lose:'Lead slowly and stay high. Fast kicking near the floor raises silt that hides you from her.'},

{name:'The Siphon',who:'Ines',seed:57,W:1400,H:1100,depth:[6,60],gas:92,drain:.7,start:[100,995],lum:[160,975],exit:1300,
 ops:[['t',[[80,1000],[250,990],[400,940],[480,840],[440,740],[520,650],[680,620],[820,560],[880,460],[820,360],[900,260],[1060,220],[1200,160],[1280,80],[1300,-40]],30,8],
      ['c',100,995,50],
      ['t',[[485,845],[565,862]],22,3],['c',572,862,34],
      ['t',[[438,742],[362,722]],22,3],['c',355,720,34],
      ['t',[[682,625],[698,700]],22,3],['c',700,712,34],
      ['t',[[885,462],[965,476]],22,3],['c',972,478,34],['t',[[972,470],[975,410]],22,3],['c',975,392,40],
      ['t',[[815,355],[740,322]],22,3],['c',732,318,34],
      ['t',[[898,258],[875,198]],22,3],['c',870,188,34],
      ['t',[[1058,215],[1040,150]],22,3],['c',1036,140,34],
      ['t',[[1200,165],[1228,245]],22,3],['c',1232,255,34]],
 airs:[[975,392]],
 currents:[{pts:[[1300,-40],[1280,80],[1200,160],[1060,220],[900,260],[820,360],[880,460],[820,560],[680,620],[520,650],[440,740],[480,840],[400,940]],r:26,s:.9}],
 text:'This cave is breathing in. Water pours down the shaft toward Ines, and every few seconds the pull surges hard enough to drag her back down.',
 tips:[['Watch','When the streaks speed up and PULL turns amber, a surge is coming.','warn'],['Shelter','Tuck her into a side pocket until it passes, then push on.'],['Gas','Fighting the pull makes her breathe hard. Halfway up, a side pocket leads to an air bell.']],
 lines:{hi:'Hey, little light. Feel that pull? This cave is breathing in.',cut:'When it surges, I need to tuck in somewhere.',near:'Almost out. Don’t let it take me now.'},
 lose:'Shelter in side pockets during surges and move on the calm. Fighting the pull burns gas fast.'},

{name:'Lantern Eaters',who:'Ines',seed:83,W:1700,H:900,depth:[8,52],gas:66,drain:.85,start:[90,782],lum:[150,760],exit:1605,
 ops:[['t',[[70,780],[240,770],[380,700],[520,690],[660,740],[800,700],[900,600],[860,480],[960,400],[1120,420],[1260,360],[1320,250],[1450,200],[1560,120],[1600,40],[1605,-40]],28,8],
      ['c',90,780,50],
      ['t',[[400,700],[540,815]],20,4],['c',552,826,32],
      ['t',[[900,600],[1060,612]],20,4],['c',1075,614,32],
      ['t',[[1120,420],[1150,555]],20,4],['c',1152,572,30],
      ['t',[[1320,252],[1470,300]],18,4],['c',1482,304,30],
      ['t',[[700,730],[705,650]],22,4],['c',705,630,40]],
 airs:[[705,630]],
 lures:[[466,754,480,768],[976,606,992,609],[1135,486,1138,503],[1392,276,1408,282]],
 text:'Something down here hunts with light. Ines followed a glow into this cave, sure it was you. Now she can’t tell your light from the anglers’ lures.',
 tips:[['Stay close','If you drift too far ahead, she swims for a lure instead and won’t turn back until you come close.','warn'],['Pulse','A flare near a lure makes it snap back into the dark for a while.'],['Bite','Reaching a lure scares her badly and costs gas. Lead close past the side tunnels.']],
 lines:{hi:'Oh thank god. I followed a light in here. I thought it was you.',cut:'There are other lights down here. I can’t tell which one is you.',near:'Surface light. That one’s real, right?'},
 lose:'Stay closer than the lures, and pulse near them to make them snap back.'},

{name:'The Long Ascent',who:'Ines',seed:101,W:1500,H:1500,depth:[6,92],gas:95,drain:.75,start:[100,1400],lum:[160,1380],exit:1380,
 ops:[['t',[[80,1400],[260,1410],[440,1400],[620,1390],[760,1330],[820,1220],[760,1110],[800,1000],[900,920],[1000,840],[960,720],[880,640],[900,540],[1000,470],[1100,380],[1060,280],[1120,180],[1250,120],[1360,60],[1380,-40]],30,8],
      ['c',100,1400,50],['t',[[80,1398],[260,1404],[440,1398],[620,1388],[730,1345]],36,4],['f',440,1338,34],
      ['c',905,912,48],['c',895,545,48],
      ['t',[[760,1112],[668,1068]],22,4],['c',655,1050,40],
      ['t',[[962,722],[1120,738]],20,4],['c',1132,740,30],
      ['t',[[1058,282],[982,270]],22,3],['c',975,268,34],
      ['t',[[1250,124],[1275,200]],22,3],['c',1280,210,34]],
 airs:[[655,1050]],silt:[[170,730,1300,1500]],
 lures:[[1036,730,1052,733]],
 currents:[{pts:[[1380,-40],[1360,60],[1250,120],[1120,180],[1060,280],[1100,380]],r:26,s:.8}],
 stops:[[905,885,8],[895,518,10]],
 text:'Ines went deeper, 92 m down this time. Everything from the last four caves is on the way up, and coming up from this deep she has to make decompression stops.',
 tips:[['Deco','Amber lines mark a stop. She won’t rise past one until she’s hung below it, in sight, long enough.','warn'],['Ahead','A silt floor, an angler’s lure and the siphon’s pull.'],['Air','An air bell sits off to the left on the way up.']],
 lines:{hi:'It’s you. I knew you’d come.',cut:'We’re deep. I’ll need deco stops on the way up.',near:'Surface. Again. Thank you, little light.'},
 lose:'Budget her gas: use the air bell, wait out the deco stops calmly, and keep the lure away.'},
/* ---------- act II: Ines goes back deeper. No new mechanics, new combinations. ---------- */
{name:'Bell Chain',who:'Ines',seed:131,W:2400,H:700,depth:[30,55],gas:45,drain:1.9,start:[92,560],lum:[150,540],exit:2325,
 ops:[['t',[[60,560],[250,560],[400,480],[520,430],[640,500],[800,565],[960,500],[1080,420],[1200,480],[1360,565],[1520,500],[1640,410],[1760,470],[1900,540],[2040,470],[2150,360],[2240,240],[2300,120],[2320,40],[2325,-40]],30,8],
      ['c',92,560,50],
      ['t',[[520,432],[522,385]],22,3],['c',520,360,40],
      ['t',[[1080,422],[1082,375]],22,3],['c',1080,350,40],
      ['t',[[1640,412],[1642,365]],22,3],['c',1640,345,40]],
 airs:[[520,360],[1080,350],[1640,345]],silt:[[690,960,500,700],[1250,1480,500,700]],
 text:'Ines came back to map this cave and her tank is nearly empty. She’s breathing hard and her gas drains fast. A chain of air bells runs along the ceiling. Get her from one bell to the next.',
 tips:[['Bells','Lead her head up into each bell. Her gas refills while she breathes there.'],['Gas','It drains fast here. Don’t linger between bells.','warn'],['Valleys','The low stretches between bells have silt floors. Keep her high.']],
 lines:{hi:'There you are, little light. Good. I’m nearly out of gas.',cut:'There are air bells all along this ceiling. Get me from one to the next.',near:'Daylight. I’m never diving on a half tank again.'},
 lose:'Go straight from bell to bell and fill up in each one. Between bells there is no time to wander.'},

{name:'The Gallery',who:'Ines',seed:149,W:1800,H:1000,depth:[10,45],gas:72,drain:.85,start:[100,860],lum:[160,840],exit:1655,
 ops:[['t',[[60,860],[200,862],[355,800]],28,6],['c',100,860,50],
      ['c',470,760,120],['t',[[570,710],[750,617]],28,5],
      ['c',860,560,130],['t',[[965,510],[1165,412]],28,5],
      ['c',1270,360,130],['t',[[1370,300],[1500,220],[1600,120],[1650,40],[1655,-40]],28,6],
      ['t',[[860,440],[862,395]],22,3],['c',860,375,40]],
 airs:[[860,375]],
 lures:[[424,681,416,666],[462,851,461,868],[886,465,890,447],[774,609,759,618],[917,641,927,656],[1236,267,1230,250],[1340,430,1353,443],[1173,377,1155,380]],
 text:'Ines followed the lights into a chain of huge halls, and every wall has an angler on it. There are no tunnel walls to steer by: just you, Ines, and a lot of lights that aren’t you.',
 tips:[['Stay close','In open halls she can see every lure at once. Any lure closer than you wins.','warn'],['Pulse','Clear the way: a pulse near lures sends them back into the dark for a while.'],['Air','There’s an air bell in the roof of the middle hall.']],
 lines:{hi:'It’s you. It’s really you, right? Not another lure? Stay close.',cut:'This room is huge. And it’s full of lights.',near:'Okay. Okay. That one’s the real one.'},
 lose:'Stay within a body length of Ines in the halls, and pulse before passing a wall of lures.'},

{name:'Undertow',who:'Ines',seed:167,W:2200,H:800,depth:[25,50],gas:100,drain:.5,start:[92,460],lum:[150,440],exit:2090,
 ops:[['t',[[60,460],[300,452],[550,468],[800,442],[1050,460],[1300,442],[1550,460],[1800,432],[1950,330],[2040,200],[2080,80],[2090,-40]],30,6],
      ['c',92,460,50],
      ['t',[[480,465],[490,530]],22,3],['c',494,540,29],
      ['t',[[730,450],[740,515]],22,3],['c',744,524,29],
      ['t',[[980,458],[990,522]],22,3],['c',994,532,29],
      ['t',[[1230,446],[1240,512]],22,3],['c',1244,522,29],
      ['t',[[1480,458],[1490,522]],22,3],['c',1494,532,29],
      ['t',[[1730,440],[1740,505]],22,3],['c',1744,514,29],
      ['t',[[1952,332],[2025,352]],22,3],['c',2034,356,32],
      ['t',[[2038,202],[1968,175]],22,3],['c',1960,170,32],
      ['t',[[860,448],[862,398]],22,3],['c',860,378,40],
      ['t',[[1610,456],[1612,402]],22,3],['c',1610,382,40]],
 airs:[[860,378],[1610,382]],
 silt:[[455,540,505,620],[705,790,490,610],[955,1040,500,620],[1205,1290,490,610],[1455,1540,500,620],[1705,1790,480,600]],
 currents:[{pts:[[2090,-40],[2080,80],[2040,200],[1950,330],[1830,420]],r:26,s:.72},{pts:[[1830,420],[1800,432],[1550,460],[1300,442],[1050,460],[800,442],[550,468],[340,454]],r:26,s:.8}],
 text:'Ines is in a long tunnel that floods toward her: the whole cave drains past her, surging every few seconds. The only shelter is a row of pockets below the tunnel, and every one has a silt floor.',
 tips:[['Shelter','Duck into a pocket before each surge. They’re spaced about one calm apart.'],['Gently','Drop into a pocket slowly. A hard kick down there silts her out mid-surge.','warn'],['Air','Two air bells sit in the ceiling along the way.']],
 lines:{hi:'Back again, little light. The water’s moving this time.',cut:'Those pockets are full of silt, like the hall. Bring me in gently.',near:'Up there. Easy now.'},
 lose:'Move on the calm, shelter before the surge, and lower her into the pockets slowly.'},

{name:'The Labyrinth',who:'Ines',seed:181,W:1600,H:1200,depth:[20,70],gas:78,drain:.8,start:[92,600],lum:[150,585],exit:1495,
 ops:[['t',[[60,600],[220,610],[340,700],[400,850],[520,980],[700,1040],[900,1010],[1080,1060],[1250,980],[1340,840],[1300,700],[1380,560],[1330,420],[1400,280],[1460,160],[1490,60],[1495,-40]],28,8],
      ['c',92,600,50],
      ['t',[[340,700],[480,600],[600,480],[650,385]],24,6],['c',660,360,40],
      ['t',[[720,1035],[760,900],[820,780],[860,660],[900,560]],24,6],['c',905,550,30],
      ['t',[[1080,1060],[1060,920],[1100,800],[1060,680]],24,6],['c',1058,668,30],
      ['t',[[1300,700],[1180,620],[1120,520]],22,5],['c',1115,510,28],
      ['t',[[220,610],[260,480],[200,380]],22,5],['c',196,370,30],
      ['f',900,958,30]],
 airs:[[660,360]],silt:[[600,1160,960,1200]],
 lures:[[764,905,777,915],[1074,945,1088,950],[204,390,196,374]],
 text:'Ines is lost in a maze. Every passage that climbs toward the light near her is a dead end. The real way out goes down first, along the bottom, and only then up.',
 tips:[['Down first','Don’t trust the light: lead her down and along the bottom gallery.','warn'],['Dead ends','Lures wait in some of them. An air bell waits at the end of the first one, if you can spare the time.'],['Bottom','The bottom gallery has a silt floor and a low squeeze.']],
 lines:{hi:'I’ve been going in circles for twenty minutes, little light.',cut:'Every tunnel that goes up just stops. Maybe down is the way?',near:'There it is. Up and out.'},
 lose:'The way out goes down and along the bottom first. Every early climb toward the light is a dead end.'},

{name:'Last Light',who:'Ines',seed:199,W:1800,H:1900,depth:[6,120],gas:100,drain:.8,start:[100,1780],lum:[160,1760],exit:1625,
 ops:[['t',[[80,1780],[300,1785],[520,1770],[700,1720],[800,1600],[760,1460],[860,1340],[1000,1260],[1080,1140],[1000,1020],[900,920],[960,800],[1100,720],[1240,640],[1320,520],[1260,400],[1300,280],[1420,200],[1560,130],[1620,40],[1625,-40]],30,8],
      ['c',100,1780,50],['t',[[80,1778],[300,1784],[520,1770],[660,1735]],36,4],['f',400,1716,34],
      ['t',[[758,1462],[680,1420]],22,4],['c',668,1400,40],
      ['t',[[862,1340],[1000,1380]],20,4],['c',1012,1384,30],
      ['c',1005,1255,46],
      ['t',[[1002,1022],[1075,1005]],22,3],['c',1082,1002,32],
      ['t',[[898,922],[828,940]],22,3],['c',820,942,32],
      ['c',1105,725,46],
      ['c',1300,480,95],['t',[[1222,418],[1170,378]],22,3],['c',1160,360,40],
      ['c',1305,285,44]],
 airs:[[668,1400],[1160,360]],silt:[[180,680,1680,1900]],
 lures:[[935,1362,950,1368],[1372,480,1386,480],[1232,455,1220,451]],
 currents:[{pts:[[960,800],[900,920],[1000,1020],[1080,1140]],r:26,s:.85}],
 stops:[[1005,1225,8],[1105,695,10],[1300,255,12]],
 text:'One last dive. Ines went back to the deepest point in the system, 120 m down. Everything is between her and the surface, and coming up from this deep she needs three deco stops.',
 tips:[['Deco','Three amber lines. She waits below each one, in sight, before she can rise.','warn'],['Ahead','Silt, a lure, the pull, a hall of anglers, and two air bells to keep her going.'],['Pace','It’s a long climb. Use the air bells.']],
 lines:{hi:'One last time, little light. The deepest one. I wanted you with me.',cut:'Three stops on the way up. Stay with me the whole way.',near:'Surface. Thank you. For all of it.'},
 lose:'Use both air bells, keep clear of the lures, and wait out each deco stop calmly. Panic burns gas fast.'}
];

/* ---------- world (rebuilt per level) ---------- */
let LVI=0,LV,W,H,GW,GH,grid,dist,rockC,bgC,coral,guide,silt,AIRS,flowX,flowY,lures,stops;
const isSolid=(cx,cy)=>cx<0||cx>=GW||cy>=GH?1:cy<0?0:grid[cy*GW+cx];
const solid=(x,y)=>isSolid(Math.floor(x/CELL),Math.floor(y/CELL));
function carve(x,y,r,v=0){const x0=Math.max(0,(x-r)/CELL|0),x1=Math.min(GW-1,(x+r)/CELL|0),y0=Math.max(0,(y-r)/CELL|0),y1=Math.min(GH-1,(y+r)/CELL|0);for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const dx=cx*CELL+2-x,dy=cy*CELL+2-y;if(dx*dx+dy*dy<r*r)grid[cy*GW+cx]=v}}
const cr=(a,b,c,d,t)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
function spline(P){const o=[];for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)],n=Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/3);for(let k=0;k<n;k++){const t=k/n;o.push([cr(p0[0],p1[0],p2[0],p3[0],t),cr(p0[1],p1[1],p2[1],p3[1],t)])}}o.push(P[P.length-1]);return o}
function tunnel(P,base,amp){const s=spline(P),ph=rnd()*9;let len=0;s.forEach((p,i)=>{if(i)len+=Math.hypot(p[0]-s[i-1][0],p[1]-s[i-1][1]);const r=base+amp*(Math.sin(len*.013+ph)+.5*Math.sin(len*.037+ph*2)+.25*Math.sin(len*.09+ph*3))/1.75;carve(p[0],p[1],r)});return s}
const inSilt=(x,y)=>LV.silt&&LV.silt.some(z=>x>z[0]&&x<z[1]&&y>z[2]&&y<z[3]);
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];

function buildLevel(i){
  LVI=i;LV=LEVELS[i];seed=LV.seed;W=LV.W;H=LV.H;GW=W/CELL;GH=H/CELL;
  grid=new Uint8Array(GW*GH).fill(1);let MAIN=null;
  for(const op of LV.ops){if(op[0]==='t'){const s=tunnel(op[1],op[2],op[3]);if(!MAIN)MAIN=s}else if(op[0]==='c')carve(op[1],op[2],op[3]);else carve(op[1],op[2],op[3],1)}
  for(let i=0;i<GW*GH;i++){const cx=i%GW,cy=i/GW|0;let edge=false;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(isSolid(cx+dx,cy+dy)!==grid[i])edge=true;if(edge&&rnd()<.3)grid[i]^=1}
  for(let pass=0;pass<2;pass++){const g2=new Uint8Array(grid);for(let cy=0;cy<GH;cy++)for(let cx=0;cx<GW;cx++){let n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)n+=isSolid(cx+dx,cy+dy);g2[cy*GW+cx]=n>=5?1:0}grid.set(g2)}
  dist=new Uint8Array(GW*GH).fill(9);
  for(let i=0;i<GW*GH;i++)if(!grid[i])dist[i]=0;
  for(let it=1;it<=4;it++)for(let cy=0;cy<GH;cy++)for(let cx=0;cx<GW;cx++){const i=cy*GW+cx;if(dist[i]!==9)continue;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy;if(nx>=0&&ny>=0&&nx<GW&&ny<GH&&dist[ny*GW+nx]===it-1){dist[i]=it;break}}}
  rockC=document.createElement('canvas');rockC.width=W;rockC.height=H;{
    const r=rockC.getContext('2d'),im=r.createImageData(W,H),d=im.data;
    const T=hex('#6ff2d2'),E1=hex('#3fb8b0'),E2=hex('#2a7f8f'),E3=hex('#17566a'),E4=hex('#0f3a4a'),E5=hex('#0b2633'),SP=hex('#061620'),S1=hex('#ffc76a'),S2=hex('#8a5a22'),S3=hex('#3a2a12');
    for(let cy=0;cy<GH;cy++)for(let cx=0;cx<GW;cx++){const i=cy*GW+cx;if(!grid[i])continue;const dd=dist[i],topEdge=dd===1&&!isSolid(cx,cy-1),sandy=topEdge&&inSilt(cx*CELL,cy*CELL);
      for(let py=0;py<CELL;py++)for(let px=0;px<CELL;px++){let c=dd===1?E2:dd===2?E3:dd===3?E4:E5;if(topEdge)c=sandy?(py===0?(rnd()<.5?S1:S2):py<3?S2:S3):(py===0?T:py===1?E1:E2);if(rnd()<.06)c=dd<=2?E4:SP;const o=((cy*CELL+py)*W+cx*CELL+px)*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255}}
    r.putImageData(im,0,0);
  }
  const BW=Math.ceil(W*.5+VW_MAX+40),BH=Math.ceil(H*.5+VH+80);
  bgC=document.createElement('canvas');bgC.width=BW;bgC.height=BH;{
    const b=bgC.getContext('2d'),g=b.createLinearGradient(0,0,300,BH);g.addColorStop(0,'#17566a');g.addColorStop(1,'#0b2633');b.fillStyle=g;b.fillRect(0,0,BW,BH);
    const n=BW*BH/9600|0;
    for(let i=0;i<n;i++){b.fillStyle=rnd()<.5?'#0f3a4a':'#0b2633';b.beginPath();b.arc(rnd()*BW,rnd()*BH,14+rnd()*50,0,7);b.fill()}
    for(let i=0;i<n*.45;i++){b.fillStyle='#061620';b.beginPath();b.arc(rnd()*BW,rnd()*BH,10+rnd()*30,0,7);b.fill()}
  }
  coral=[];const nc=Math.round(46*W*H/1440000);for(let tries=0;coral.length<nc&&tries<9000;tries++){const cx=1+(rnd()*(GW-2)|0),cy=1+(rnd()*(GH-2)|0);if(!grid[cy*GW+cx]&&grid[(cy+1)*GW+cx]&&cy*CELL>200&&!inSilt(cx*CELL,cy*CELL))coral.push({x:cx*CELL+2,y:cy*CELL+3,h:2+(rnd()*4|0),c:rnd()<.7?'#ff5c9a':'#ffc76a',p:rnd()*6})}
  guide=[];if(LV.guide){let acc=0;for(let i=0;i<MAIN.length&&acc<700;i+=12){const p=MAIN[i];let y=p[1];while(!solid(p[0],y+3)&&y<p[1]+40)y+=2;guide.push([p[0],y-6]);acc+=36}}
  silt=Array.from({length:520},()=>({x:rnd()*W,y:rnd()*H,p:rnd()*6,v:.03+rnd()*.08}));
  AIRS=(LV.airs||[]).map(([x,y])=>({x,y,r:44,surf:y+16}));
  flowX=flowY=null;
  if(LV.currents){flowX=new Float32Array(GW*GH);flowY=new Float32Array(GW*GH);const best=new Float32Array(GW*GH).fill(1e9);
    for(const cu of LV.currents){const s=spline(cu.pts),R=cu.r;for(let k=0;k<s.length-1;k++){const [x,y]=s[k];let tx=s[k+1][0]-x,ty=s[k+1][1]-y;const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;
      const x0=Math.max(0,(x-R)/CELL|0),x1=Math.min(GW-1,(x+R)/CELL|0),y0=Math.max(0,(y-R)/CELL|0),y1=Math.min(GH-1,(y+R)/CELL|0);
      for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const j=cy*GW+cx;if(grid[j])continue;const dx=cx*CELL+2-x,dy=cy*CELL+2-y,dd=dx*dx+dy*dy;if(dd<R*R&&dd<best[j]){best[j]=dd;const w=cu.s*(1-.35*dd/(R*R));flowX[j]=tx*w;flowY[j]=ty*w}}}}}
  lures=(LV.lures||[]).map(([x,y,bx,by])=>({x,y,bx,by,off:0,bite:0,p:rnd()*6}));
  stops=(LV.stops||[]).map(([x,ceil,time])=>({x,ceil,time,band:56,prog:0,done:false}));
}

/* ---------- state ---------- */
let G;
function reset(){
  const [sx,sy]=LV.start,[lx0,ly0]=LV.lum;
  G={mode:G?G.mode:'title',t:0,o2:LV.gas,glow:8,glowT:0,surgeF:.12,surgeWarned:false,flash:0,
     L:{x:lx0,y:ly0,vx:0,vy:0,flare:0,squash:0,rad:58},
     D:{x:sx,y:sy,vx:0,vy:0,face:0,kick:0,seen:true,lost:0,calm:1,panicDir:0,panicT:0,inAir:false,lured:false,deco:false,swept:false},
     cam:{x:Math.max(0,Math.min(W-VW,sx-VW/2)),y:Math.max(-40,Math.min(H-VH,sy-VH/2))},ptr:null,bubbles:[],murk:[],rings:[],streaks:[],said:{},sayT:0,lastSay:-99,bubT:0};
  for(const l of lures){l.off=0;l.bite=0}for(const s of stops){s.prog=0;s.done=false}
  G.tent=Array.from({length:5},(_,i)=>Array.from({length:9},()=>({x:G.L.x,y:G.L.y,ox:G.L.x,oy:G.L.y})));
  setCells();
  $('who').textContent=LV.who+' gas';$('subWho').textContent=LV.who.toUpperCase();
  $('lvl').textContent=(LVI+1)+' · '+LV.name;$('pullRow').hidden=!flowX;
}

const $=id=>document.getElementById(id);
const sub=$('sub'),line=$('line');
const lineFor=k=>(LV.lines&&LV.lines[k])||COMMON[k];
function say(key,force){if(G.said[key]&&!force)return;if(G.t-G.lastSay<2.2&&!force)return;G.said[key]=1;G.lastSay=G.t;line.textContent=lineFor(key);sub.classList.remove('off');G.sayT=3.8;if(G.mode==='play')SND.say()}
const cellsEl=$('cells');function setCells(){cellsEl.innerHTML='';for(let i=0;i<8;i++){const c=document.createElement('i');if(i>=G.glow)c.className='off';cellsEl.appendChild(c)}}
const barEl=$('bar');for(let i=0;i<16;i++)barEl.appendChild(document.createElement('i'));

/* ---------- save data ----------
   One localStorage record: unlocks, best result per level, settings.
   Every access is wrapped: private windows and blocked storage just mean nothing persists. */
const SAVE_KEY='lumen.save.v2';
const NLV=LEVELS.length,LAST=NLV-1,MAXSTARS=NLV*3;
// iOS (Safari, and Chrome, which uses Safari's engine there) forgets the motion permission on every
// page load, so new iPhone/iPad players start on Drag steering; Tilt stays one tap away in Settings.
const IS_IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const DEFAULT_SET={music:.5,sfx:.7,water:.5,vib:true,steer:IS_IOS?'drag':'tilt',sens:2,bright:.5,dither:true,smooth:false,flash:true};
let save={u:1,b:0,best:{},set:{...DEFAULT_SET}};
try{const raw=localStorage.getItem(SAVE_KEY);
  if(raw){const s=JSON.parse(raw);save={u:Math.max(1,Math.min(NLV,s.u|0||1)),b:Math.max(0,Math.min(NLV,s.b|0)),best:s.best&&typeof s.best==='object'?s.best:{},set:{...DEFAULT_SET,...(s.set||{})}};const o=s.set||{};if(o.sfx==null&&typeof o.vol==='number')save.set.sfx=o.vol;if(o.water==null&&o.amb===false)save.set.water=0;delete save.set.vol;delete save.set.amb}
  else{const old=JSON.parse(localStorage.getItem('lumen.progress')||'{}');if(old.u)save.u=Math.max(1,Math.min(NLV,old.u|0));if(old.b)save.b=Math.max(0,Math.min(NLV,old.b|0))}}catch(e){}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}}
// gas left (%) needed for the 2nd and 3rd star
const STARS=[[15,35],[15,35],[20,45],[15,35],[10,30],[20,40],[15,35],[20,40],[15,35],[20,45]];
const TAGS=['Line of sight','Silt','Current','Lures','Deco stops','Air bells','Lure halls','Current + silt','Maze','Everything'];
const starsFor=(i,gas)=>1+(gas>=STARS[i][0])+(gas>=STARS[i][1]);
const totalStars=()=>LEVELS.reduce((n,_,i)=>n+((save.best[i]&&save.best[i].s)||0),0);
const fmtTime=t=>`${Math.floor(t/60)}:${String(Math.round(t)%60).padStart(2,'0')}`;

/* ---------- sound ----------
   Everything is synthesised with Web Audio: no files. The context starts on the
   first button press (browsers require a user gesture). */
const A={c:null,rumT:0};
function audioInit(){
  if(A.c){if(A.c.state==='suspended')A.c.resume().catch(()=>{});return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{const c=new AC();A.c=c;A.out=c.createGain();A.out.gain.value=0;A.out.connect(c.destination);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;A.noise=n;
    // channels: music, sound effects, water (ambience + surge rumble); each has its own volume
    A.mus=c.createGain();A.sfx=c.createGain();A.amb=c.createGain();for(const g of [A.mus,A.sfx,A.amb]){g.gain.value=0;g.connect(A.out)}
    // water: softly filtered noise breathing slowly, under two low hums
    const w=c.createBufferSource();w.buffer=n;w.loop=true;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=210;const wg=c.createGain();wg.gain.value=.1;w.connect(lp).connect(wg).connect(A.amb);w.start();
    const lfo=c.createOscillator();lfo.frequency.value=.06;const lg=c.createGain();lg.gain.value=70;lfo.connect(lg).connect(lp.frequency);lfo.start();
    for(const f of [55,82.4]){const o=c.createOscillator();o.frequency.value=f;const g=c.createGain();g.gain.value=.022;o.connect(g).connect(A.amb);o.start()}
    // surge rumble, driven by the current's strength near the diver
    const r=c.createBufferSource();r.buffer=n;r.loop=true;const rl=c.createBiquadFilter();rl.type='lowpass';rl.frequency.value=120;A.rum=c.createGain();A.rum.gain.value=0;r.connect(rl).connect(A.rum).connect(A.amb);r.start();
    // music: slow pad chords through a soft filter; sparse bell notes into an echo
    A.padLP=c.createBiquadFilter();A.padLP.type='lowpass';A.padLP.frequency.value=1000;A.padLP.connect(A.mus);
    A.dl=c.createDelay(1.5);A.dl.delayTime.value=.46;const fb=c.createGain();fb.gain.value=.38;const dlp=c.createBiquadFilter();dlp.type='lowpass';dlp.frequency.value=2200;
    A.dl.connect(dlp).connect(fb).connect(A.dl);dlp.connect(A.mus);
    A.out.gain.setTargetAtTime(1,c.currentTime,.3);A.nextChord=c.currentTime+.3;A.chordI=0;setInterval(musicTick,400);
    applyAudio();
  }catch(e){A.c=null}}
// D minor, slow: Dm9 - Bbmaj7 - Fmaj7/C - Cadd9. Each chord lasts 8 s and overlaps the next.
const CHORDS=[[146.8,174.6,220,261.6,329.6],[116.5,146.8,174.6,220,261.6],[130.8,174.6,220,261.6,329.6],[130.8,164.8,196,293.7,329.6]];
const BELLS=[587.3,698.5,784,880,1046.5,1174.7];
const CHORD_LEN=8;
function musicTick(){if(!A.c||A.c.state!=='running')return;
  while(A.nextChord<A.c.currentTime+1.5){const t=A.nextChord;if(save.set.music>0){padChord(CHORDS[A.chordI%CHORDS.length],t);const n=Math.random()<.35?0:1+(Math.random()*3|0);for(let k=0;k<n;k++)bell(BELLS[Math.random()*BELLS.length|0],t+1+Math.random()*(CHORD_LEN-2))}
    A.chordI++;A.nextChord+=CHORD_LEN}}
function padChord(fs,t){const c=A.c;for(const f of fs){for(const [type,mul,v] of [['sine',1,.03],['triangle',1.004,.012]]){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f*mul;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+2.6);g.gain.setValueAtTime(v,t+CHORD_LEN-.5);g.gain.linearRampToValueAtTime(0,t+CHORD_LEN+2.8);o.connect(g).connect(A.padLP);o.start(t);o.stop(t+CHORD_LEN+3)}}}
function bell(f,t){const c=A.c;for(const [mul,v] of [[1,.035],[2,.008]]){const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=f*mul;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+2.2);o.connect(g);g.connect(A.mus);g.connect(A.dl);o.start(t);o.stop(t+2.3)}}
function applyAudio(){if(!A.c)return;const t=A.c.currentTime,S=save.set;A.mus.gain.setTargetAtTime(S.music*.9,t,.2);A.sfx.gain.setTargetAtTime(S.sfx,t,.05);A.amb.gain.setTargetAtTime(S.water*1.2,t,.3)}
function tone(f,dur,{type='sine',vol=.2,to=0,delay=0,attack=.006}={}){if(!A.c||!save.set.sfx)return;try{const c=A.c,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(A.sfx);o.start(t);o.stop(t+dur+.05)}catch(e){}}
function hiss(dur,{freq=1200,q=1,vol=.15,type='bandpass',to=0,delay=0}={}){if(!A.c||!save.set.sfx)return;try{const c=A.c,t=c.currentTime+delay,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;fl.type=type;fl.frequency.setValueAtTime(freq,t);if(to)fl.frequency.exponentialRampToValueAtTime(to,t+dur);fl.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl).connect(g).connect(A.sfx);s.start(t,Math.random());s.stop(t+dur+.05)}catch(e){}}
const SND={
  pulse(){tone(520,.45,{to:1100,vol:.16});tone(1560,.35,{type:'triangle',to:2100,vol:.045,delay:.03})},
  empty(){tone(300,.12,{type:'triangle',to:240,vol:.05})},
  bubble(){tone(500+Math.random()*700,.07,{to:900+Math.random()*700,vol:.03})},
  bite(){tone(240,.5,{type:'sawtooth',to:60,vol:.14});hiss(.35,{freq:700,q:.8,vol:.22})},
  air(){hiss(.9,{freq:1800,q:.6,vol:.1,to:600});tone(660,.3,{vol:.04,delay:.1,to:880})},
  say(){tone(880,.09,{type:'triangle',vol:.035});tone(1320,.12,{type:'triangle',vol:.025,delay:.07})},
  lured(){tone(330,1.3,{vol:.05,to:300});tone(338,1.3,{vol:.04,to:306})},
  deco(){tone(784,.3,{type:'triangle',vol:.06});tone(1175,.5,{type:'triangle',vol:.06,delay:.15})},
  silt(){hiss(1.3,{freq:340,q:.5,vol:.16,type:'lowpass',to:160})},
  heart(){tone(72,.16,{to:40,vol:.32});tone(72,.16,{to:40,vol:.22,delay:.22})},
  win(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.5,{type:'triangle',vol:.07,delay:i*.11}))},
  lose(){[392,330,262,196].forEach((f,i)=>tone(f,.8,{vol:.08,delay:i*.28}))},
  click(){tone(1200,.035,{type:'square',vol:.02})},
  star(n){tone(660*Math.pow(1.26,n),.3,{type:'triangle',vol:.07})},
};
function rumble(level){if(!A.c)return;A.rum.gain.setTargetAtTime(level,A.c.currentTime,.25)}

function pulse(){if(G.mode!=='play'||G.paused)return;if(G.glow<2){G.L.flare=Math.max(G.L.flare,.25);SND.empty();return}G.glow-=2;G.L.flare=1;G.rings.push({x:G.L.x,y:G.L.y,r:4});setCells();buzz(12);SND.pulse();
  for(const l of lures)if(Math.hypot(l.x-G.L.x,l.y-G.L.y)<170&&l.off<=0)l.off=7}

/* ---------- screens ----------
   One overlay card, rebuilt per screen: main menu, level select, briefing, pause,
   results, settings, how to play, ending. The first button is the primary one
   (Space/Enter activates it); Esc runs the screen's back action. */
const card=$('card'),cardIn=$('cardIn');let backAction=null;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const STAR_PX=['....#....','...###...','#########','.#######.','..#####..','..##.##..','.##...##.','.#.....#.'];
const STAR_SVG=(()=>{let p='';STAR_PX.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch==='#')p+=`M${x} ${y}h1v1h-1z`}));return `<svg viewBox="0 0 9 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${p}"/></svg>`})();
function starsEl(n,big){const w=el('span','stars'+(big?' big':''));w.setAttribute('role','img');w.setAttribute('aria-label',`${n} of 3 stars`);for(let i=0;i<3;i++){const s=el('span','star'+(i<n?' on':''));s.innerHTML=STAR_SVG;w.appendChild(s)}return w}
function uiGesture(){audioInit()}
function showCard({kick='',title,small=false,text='',tips=null,body=null,buttons=[],menu=false,wide=false,back=null}){
  cardIn.innerHTML='';
  const head=el('div','menu-head');
  if(kick){const k=el('div','lbl kick',kick);cardIn.appendChild(k)}
  const h=el('h1',small?'small':'',title);h.id='cardTitle';cardIn.appendChild(h);
  if(text)cardIn.appendChild(el('p','',text));
  if(tips){const ul=el('ul');for(const [k0,v0,cls] of tips){const [k,v]=touchTip(k0,v0);const li=el('li'),kb=el('kbd',cls||'',k);li.append(kb,el('span','',v));ul.appendChild(li)}cardIn.appendChild(ul)}
  if(body)cardIn.appendChild(body);
  if(buttons.length){const bt=el('div','btns'+(menu?' menu':''));buttons.forEach((b,i)=>{if(!b)return;const btn=el('button','btn'+(i?' ghost':''),b.label);btn.type='button';if(b.sub)btn.appendChild(el('span','sm',b.sub));if(i===0)btn.id='startBtn';btn.addEventListener('click',e=>{e.stopPropagation();uiGesture();SND.click();b.fn()});bt.appendChild(btn)});cardIn.appendChild(bt)}
  backAction=back;card.classList.toggle('wide',wide);card.hidden=false;sub.classList.add('off');card.scrollTop=0;
  const first=$('startBtn');if(first)first.focus({preventScroll:true});
}
const hideCard=()=>{card.hidden=true;backAction=null};
function attract(i){if(G&&G.mode==='title'&&LVI===i)return;buildLevel(i);G=null;reset();G.mode='title'}

function mainMenu(){
  attract(Math.min(save.u,NLV)-1);rumble(0);
  const total=totalStars(),next=Math.min(save.u,NLV)-1,body=el('div');
  if(save.b>0){const t=el('div','total');t.append(starsEl(1),el('span','',`${total} / ${MAXSTARS}`));body.appendChild(t)}
  const b=[];
  if(save.b===0)b.push({label:'New dive',sub:`1 · ${LEVELS[0].name}`,fn:()=>intro(0)});
  else if(save.b<NLV)b.push({label:'Continue',sub:`${next+1} · ${LEVELS[next].name}`,fn:()=>intro(next)});
  else b.push({label:'Levels',sub:total<MAXSTARS?`${MAXSTARS-total} stars still out there`:'Every star found',fn:levelSelect});
  if(save.b<NLV)b.push({label:'Levels',fn:levelSelect});
  b.push({label:'How to play',fn:()=>howTo(mainMenu)},{label:'Settings',fn:()=>settings(mainMenu)});
  showCard({title:'LUMEN',text:'You are a small glowing jellyfish. Ines is a cave diver who keeps getting lost in these flooded caves. She can’t see the way out. You can.',body,buttons:b,menu:true});
}
function levelSelect(){
  rumble(0);const grid=el('div','lvgrid');
  LEVELS.forEach((L,i)=>{const open=i<save.u,best=save.best[i],c=el('button','lvcard');c.type='button';c.disabled=!open;
    const top=el('div','top');top.append(el('span','num',String(i+1).padStart(2,'0')),starsEl(best?best.s:0));c.appendChild(top);
    c.append(el('span','nm',L.name),el('span','meta',`${L.who} · ${L.depth[1]} m`),el('span','tag',TAGS[i]));
    c.appendChild(el('span','best',!open?`Clear level ${i} to unlock`:best?`Best ${fmtTime(best.t)} · ${best.g}% gas`:'Not cleared yet'));
    c.setAttribute('aria-label',`Level ${i+1}, ${L.name}. ${open?(best?`${best.s} of 3 stars, best time ${fmtTime(best.t)}`:'not cleared'):'locked'}`);
    if(open)c.addEventListener('click',e=>{e.stopPropagation();uiGesture();SND.click();intro(i)});grid.appendChild(c)});
  showCard({kick:`${totalStars()} / ${MAXSTARS} stars`,title:'Levels',small:true,body:grid,wide:true,buttons:[{label:'Back',fn:mainMenu}],back:mainMenu});
  const first=grid.querySelector('.lvcard:not(:disabled)');if(first)first.focus({preventScroll:true});
}
function intro(i){buildLevel(i);reset();G.mode='intro';rumble(0);
  const best=save.best[i],body=el('div','note');
  body.append(el('span','',`Stars: surface · ${STARS[i][0]}%+ gas · ${STARS[i][1]}%+ gas`));
  if(best){body.append(el('br'),el('span','',`Your best: ${best.s} star${best.s>1?'s':''}, ${fmtTime(best.t)}, ${best.g}% gas`))}
  showCard({kick:`Level ${i+1} of ${NLV} · ${LV.depth[1]} m`,title:LV.name,small:true,text:LV.text,tips:LV.tips,body,buttons:[{label:'Dive',fn:play},{label:'Levels',fn:levelSelect}],back:levelSelect});
}
function play(){if(useTilt())enableTilt();reset();G.mode='play';G.paused=false;G.t=0;hideCard();tilt.zero=null;setTimeout(recenter,350);setTimeout(()=>G.mode==='play'&&say('hi'),600)}
function pause(){if(G.mode!=='play'||G.paused)return;G.paused=true;rumble(0);
  const t=Math.round(G.t);
  showCard({kick:`${LVI+1} · ${LV.name}`,title:'Paused',small:true,text:`${LV.who} has ${Math.round(G.o2)}% gas left. ${fmtTime(t)} into the dive.`,
    buttons:[{label:'Resume',fn:resume},{label:'Restart',fn:play},{label:'Settings',fn:()=>settings(pauseMenuAgain)},{label:'Levels',fn:levelSelect},{label:'Main menu',fn:mainMenu}],back:resume});
}
function pauseMenuAgain(){G.paused=false;pause()}
function resume(){if(G.mode!=='play')return;hideCard();G.paused=false;if(tilt.on)recenter()}

let setTab='audio';
function settings(back,tab=setTab){
  setTab=tab;const box=el('div','set');
  const tabs=el('div','seg tabs');tabs.setAttribute('role','tablist');
  for(const [id,lab] of [['audio','Audio'],['video','Video'],['game','Game']]){const t=el('button','',lab);t.type='button';t.setAttribute('role','tab');t.setAttribute('aria-selected',String(id===tab));t.setAttribute('aria-pressed',String(id===tab));
    t.addEventListener('click',e=>{e.stopPropagation();SND.click();settings(back,id)});tabs.appendChild(t)}
  box.appendChild(tabs);
  const row=(label,ctrl)=>{const r=el('div','r');const l=el('span','',label);r.append(l,ctrl);box.appendChild(r);return r};
  const seg=(opts,get,setv)=>{const s=el('div','seg');const draw=()=>s.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(get()===opts[i][0])));
    opts.forEach(([v,lab])=>{const b=el('button','',lab);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();uiGesture();setv(v);persist();applySettings();draw();SND.click()});s.appendChild(b)});draw();return s};
  const slider=(label,key,onDone)=>{const v=el('input');v.type='range';v.min=0;v.max=100;v.step=5;v.value=Math.round(save.set[key]*100);v.setAttribute('aria-label',label);v.dataset.key=key;
    v.addEventListener('input',()=>{uiGesture();save.set[key]=v.value/100;applySettings();persist()});if(onDone)v.addEventListener('change',onDone);row(label,v);return v};
  if(tab==='audio'){
    slider('Music','music');
    slider('Sound effects','sfx',()=>SND.pulse());
    slider('Water ambience','water');
  }else if(tab==='video'){
    slider('Brightness','bright');
    row('Retro dithering',seg([[true,'On'],[false,'Off']],()=>save.set.dither,v=>save.set.dither=v));
    row('Pixels',seg([[false,'Sharp'],[true,'Smooth']],()=>save.set.smooth,v=>save.set.smooth=v));
    row('Damage flash',seg([[true,'On'],[false,'Off']],()=>save.set.flash,v=>save.set.flash=v));
    if(root.requestFullscreen||root.webkitRequestFullscreen){const fs=el('div','seg'),fb=el('button','',document.fullscreenElement?'Exit full screen':'Enter full screen');fb.type='button';
      fb.addEventListener('click',async e=>{e.stopPropagation();SND.click();try{if(document.fullscreenElement)await document.exitFullscreen();else{await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);if(TOUCH)await screen.orientation.lock('landscape').catch(()=>{})}}catch(_){}fb.textContent=document.fullscreenElement?'Exit full screen':'Enter full screen'});
      fs.appendChild(fb);row('Display',fs)}
  }else{
    if(TOUCH){
      row('Vibration',seg([[true,'On'],[false,'Off']],()=>save.set.vib,v=>save.set.vib=v));
      if(HAS_TILT)row('Steering',seg([['tilt','Tilt'],['drag','Drag']],()=>save.set.steer,v=>{save.set.steer=v;if(v==='tilt'){tilt.asked=false;enableTilt()}}));
      if(HAS_TILT)row('Tilt sensitivity',seg([[1,'Low'],[2,'Medium'],[3,'High']],()=>save.set.sens,v=>save.set.sens=v));
    }
    let armed=false;const rs=el('div','seg'),rb=el('button','danger','Reset progress');rb.type='button';rb.setAttribute('aria-pressed','false');
    rb.addEventListener('click',e=>{e.stopPropagation();SND.click();if(!armed){armed=true;rb.textContent='Tap again to erase stars and unlocks';rb.setAttribute('aria-pressed','true');return}
      save.u=1;save.b=0;save.best={};persist();rb.textContent='Progress reset';rb.disabled=true;rb.setAttribute('aria-pressed','false')});
    rs.appendChild(rb);row('Progress',rs);
  }
  showCard({title:'Settings',small:true,body:box,wide:true,buttons:[{label:'Done',fn:back}],back});
  const cur=tabs.querySelector('[aria-selected="true"]');if(cur&&tab!=='audio')cur.focus({preventScroll:true});
}
function howTo(back){
  const steer=TOUCH?(useTilt()?'Tilt the phone. However you hold it when you tap Dive is level. Recenter resets it.':'Drag anywhere, like a trackpad. Lumen swims to the marker.'):'Move the mouse. Lumen drifts after the pointer.';
  const items=[['Steer',null,steer],['Pulse',null,TOUCH?'Tap anywhere or press Pulse. A bright flare Ines sees from far away. Costs 2 of your 8 glow; glow recharges.':'Click or press Space. A bright flare Ines sees from far away. Costs 2 of your 8 glow; glow recharges.'],
    ['Gas',null,'Ines’s gas drains all dive long. Surface before it runs out. Gas left decides your stars.'],
    ['Stay in sight',null,'Ines follows your light only while she can see it. Out of sight she panics: she swims at random and breathes much faster.'],
    ['Air pockets',null,'Bright domes in the ceiling. Lead Ines’s head into one to refill her gas.'],
    ['Silt','Level 2','Kicking fast near a sandy floor stirs up clouds that hide you. Ines freezes until it settles. Lead high and slow.'],
    ['Current','Level 3','The pull surges every 12 s. Watch the streaks and the PULL meter, and shelter in side pockets.'],
    ['Lures','Level 4','Anglers dangle lights like yours. Ines goes to whichever light is closer. Pulse near a lure to make it retract.'],
    ['Deco stops','Level 5','Amber lines are decompression stops. Ines won’t rise past one until she has waited below it, in sight.'],
    ['Pause',null,TOUCH?'The button at the top. Switching apps pauses too.':'Esc or P, or the button at the top.']];
  const g=el('div','howto');for(const [k,lv,v] of items){const d=el('div');const b=el('b','',k);if(lv)b.appendChild(el('small','',lv));d.append(b,el('span','',v));g.appendChild(d)}
  showCard({title:'How to play',small:true,body:g,wide:true,buttons:[{label:'Back',fn:back}],back});
}

function end(won){
  const i=LVI,t=G.t,gas=Math.max(0,Math.round(G.o2));G.mode=won?'won':'lost';rumble(0);
  if(!won){SND.lose();buzz([80,60,120]);
    showCard({kick:`Level ${i+1} · ${LV.name}`,title:'Lost',small:true,text:`${LV.who} ran out of gas in the dark. ${LV.lose}`,buttons:[{label:'Try again',fn:play},{label:'Levels',fn:levelSelect},{label:'Main menu',fn:mainMenu}],back:levelSelect});return}
  SND.win();buzz([20,40,20]);
  const stars=starsFor(i,gas),prev=save.best[i];
  const best={s:Math.max(stars,prev?prev.s:0),t:Math.min(t,prev?prev.t:Infinity),g:Math.max(gas,prev?prev.g:0)};
  const newBest=!prev||stars>prev.s||t<prev.t-.5||gas>prev.g;
  save.best[i]=best;save.b=Math.max(save.b,i+1);save.u=Math.max(save.u,Math.min(NLV,i+2));persist();
  const body=el('div');body.style.display='grid';body.style.gap='1.2cqw';
  const st=starsEl(stars,true);body.appendChild(st);
  const tb=el('div','stats');
  tb.append(el('span','lbl','Time'),el('span','',fmtTime(t)),el('span','nb',prev&&t<prev.t-.5?'New best':''));
  tb.append(el('span','lbl','Gas left'),el('span','',gas+'%'),el('span','nb',prev&&gas>prev.g?'New best':''));
  body.appendChild(tb);
  if(stars<3)body.appendChild(el('div','note',`Next star: surface with ${STARS[i][stars-1]}%+ gas.`));
  [...st.children].forEach((s,k)=>setTimeout(()=>{s.classList.add('shown');if(k<stars)SND.star(k)},350+k*260));
  const last=i===LAST;
  showCard({kick:`Level ${i+1} cleared${newBest&&prev?' · new best':''}`,title:'Surfaced',small:true,text:`${LV.who} made it out.`,body,
    buttons:last?[{label:'Continue',fn:ending},{label:'Replay',fn:()=>intro(i)}]:[{label:'Next level',sub:`${i+2} · ${LEVELS[i+1].name}`,fn:()=>intro(i+1)},{label:'Replay',fn:()=>intro(i)},{label:'Levels',fn:levelSelect}],back:levelSelect});
}
function ending(){
  attract(LAST);const total=totalStars(),time=LEVELS.reduce((s,_,i)=>s+((save.best[i]&&save.best[i].t)||0),0);
  const body=el('div');body.style.display='grid';body.style.gap='1cqw';
  const t=el('div','total');t.append(starsEl(1),el('span','',`${total} / ${MAXSTARS} stars · best times total ${fmtTime(time)}`));body.appendChild(t);
  body.appendChild(el('div','note',total<MAXSTARS?'Every level has three stars. Replay with more gas to spare to find the rest.':'Every star found. The caves are quiet now.'));
  body.appendChild(el('div','note','Lumen · design and code made with Claude Code.'));
  showCard({kick:`All ${NLV} dives complete`,title:'Home',text:'Ines surfaced into the daylight one last time. Ten dives, one diver, one small light. Somewhere below, it drifts back down into the dark, in case she ever comes back.',body,
    buttons:[{label:'Main menu',fn:mainMenu},{label:'Levels',fn:levelSelect}],back:mainMenu});
}

/* ---------- input ----------
   Mouse/pen: Lumen chases the pointer. Touch: trackpad-style. Drag anywhere and the
   aim marker moves by your finger's motion, so your thumb never covers the action.
   A quick tap (any finger) or the Pulse button pulses. */
const frame=$('frame');
const TOUCH=matchMedia('(pointer:coarse)').matches;
const GAIN=1.7;
function buzz(p){try{TOUCH&&save.set.vib&&navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
const HAS_TILT=TOUCH&&'DeviceOrientationEvent' in window;
const useTilt=()=>HAS_TILT&&save.set.steer==='tilt';
function touchTip(k,v){if(!TOUCH)return[k,v];if(k==='Move')return useTilt()?['Tilt','Tilt the phone to steer Lumen. However you hold it when you tap Dive counts as level; Recenter resets it.']:['Drag','Drag anywhere, like a trackpad. Lumen swims to the marker.'];if(k==='Click / Space')return['Tap','Pulse: a quick tap anywhere, or the Pulse button. Costs 2 glow.'];return[k,v]}
const touches=new Map();let dragId=null;
// pointer -> game pixels, through the quarter turn (portrait) and any letterbox bars
function toScreen(e){const r=frame.getBoundingClientRect(),rot=root.classList.contains('rot'),fw=frame.clientWidth,fh=frame.clientHeight;
  const u=rot?e.clientY-r.top:e.clientX-r.left,v=rot?r.right-e.clientX:e.clientY-r.top,sc=Math.min(fw/VW,fh/VH);
  return{x:(u-(fw-VW*sc)/2)/sc,y:(v-(fh-VH*sc)/2)/sc}}
const ignore=e=>e.target.closest('.card,.pulse,.sbtn,.pz');
frame.addEventListener('pointermove',e=>{if(ignore(e))return;
  if(e.pointerType!=='touch'){G.ptr=toScreen(e);return}
  const t=touches.get(e.pointerId);if(!t)return;const p=toScreen(e);
  t.moved+=Math.hypot(e.clientX-t.cx,e.clientY-t.cy);t.cx=e.clientX;t.cy=e.clientY;
  if(e.pointerId===dragId&&G.ptr&&!(tilt.on&&useTilt())){G.ptr.x=Math.max(4,Math.min(VW-4,G.ptr.x+(p.x-t.last.x)*GAIN));G.ptr.y=Math.max(4,Math.min(VH-4,G.ptr.y+(p.y-t.last.y)*GAIN))}
  t.last=p});
frame.addEventListener('pointerdown',e=>{if(ignore(e))return;
  if(e.pointerType!=='touch'){G.ptr=toScreen(e);return}
  e.preventDefault();try{frame.setPointerCapture(e.pointerId)}catch(_){}
  touches.set(e.pointerId,{last:toScreen(e),cx:e.clientX,cy:e.clientY,moved:0,t:performance.now()});
  if(dragId===null){dragId=e.pointerId;if(!G.ptr&&!(tilt.on&&useTilt()))G.ptr={x:G.L.x-G.cam.x,y:G.L.y-G.cam.y}}});
function touchEnd(e,cancel){const t=touches.get(e.pointerId);if(!t)return;touches.delete(e.pointerId);
  if(!cancel&&t.moved<14&&performance.now()-t.t<260)pulse();
  if(e.pointerId===dragId){dragId=null;for(const id of touches.keys()){dragId=id;break}}}
frame.addEventListener('pointerup',e=>{if(e.pointerType!=='touch'){if(!ignore(e)&&e.button===0)pulse();return}touchEnd(e,false)});
frame.addEventListener('pointercancel',e=>touchEnd(e,true));
frame.addEventListener('contextmenu',e=>e.preventDefault());
$('pulseBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();pulse()});
$('pulseBtn').addEventListener('click',e=>{e.stopPropagation();if(e.detail===0)pulse()});

/* ---------- tilt steering (phones) ----------
   deviceorientation is the browser's fused gyroscope + accelerometer reading.
   The tilt away from "level" (the pose when the dive starts, or Recenter) sets
   where Lumen heads: a small tilt drifts, a big tilt swims at full speed, level stops.
   Falls back to drag steering when there's no sensor or permission is refused. */
const tilt={on:false,asked:false,raw:null,zero:null};let AMBIENT='rgb(14,20,26)';
const TILT_DEAD=2.5,TILT_REACH=56;let TILT_FULL=20;
const wrap180=a=>((a+540)%360)-180;
function screenAngle(){if(document.documentElement.classList.contains('rot'))return 90; // turned frame reads like landscape
  const a=screen.orientation&&typeof screen.orientation.angle==='number'?screen.orientation.angle:(window.orientation||0);return ((a%360)+360)%360}
function onOrient(e){if(e.beta==null||e.gamma==null)return;
  const b=e.beta,g=e.gamma,a=screenAngle();let x,y;
  if(a===90){x=b;y=-g}else if(a===270){x=-b;y=g}else if(a===180){x=-g;y=-b}else{x=g;y=b}
  if(!tilt.raw)tilt.raw={x,y};else{tilt.raw.x+=wrap180(x-tilt.raw.x)*.35;tilt.raw.y+=wrap180(y-tilt.raw.y)*.35}
  if(!tilt.zero)tilt.zero={...tilt.raw};
  if(!tilt.on){tilt.on=true;applySettings()}}
function applySettings(){const b=save.set.bright,k=b<.5?.45+b*1.1:1+(b-.5)*4.4;AMBIENT=`rgb(${Math.round(14*k)},${Math.round(20*k)},${Math.round(26*k)})`;C.style.imageRendering=save.set.smooth?'auto':'';TILT_FULL=[28,20,13][(save.set.sens|0)-1]||20;document.documentElement.classList.toggle('tilt-on',tilt.on&&useTilt());if(G&&tilt.on&&useTilt())G.ptr=null;applyAudio()}
// Asks at most once per page load, and only from a tap on Dive (with Tilt selected) or on Tilt in Settings.
// If the answer is no and no sensor data arrives, switch to Drag and remember it, so we stop asking.
let tiltListening=false;
function enableTilt(){if(!HAS_TILT||tilt.asked)return;tilt.asked=true;const DOE=window.DeviceOrientationEvent;
  if(!tiltListening){tiltListening=true;addEventListener('deviceorientation',onOrient)}   // no events arrive until permission is granted
  if(typeof DOE.requestPermission!=='function')return;
  const giveUp=()=>setTimeout(()=>{if(tilt.on)return;save.set.steer='drag';persist();applySettings()},1500);
  DOE.requestPermission().then(r=>{if(r!=='granted')giveUp()}).catch(giveUp)}
function recenter(){if(tilt.raw)tilt.zero={...tilt.raw}}
function tiltOffset(){if(!tilt.raw||!tilt.zero)return null;
  const dx=wrap180(tilt.raw.x-tilt.zero.x),dy=wrap180(tilt.raw.y-tilt.zero.y),m=Math.hypot(dx,dy);
  if(m<TILT_DEAD)return{x:0,y:0};const k=Math.pow(Math.min(1,(m-TILT_DEAD)/(TILT_FULL-TILT_DEAD)),1.4)*TILT_REACH/m;return{x:dx*k,y:dy*k}}
const rezero=()=>{tilt.raw=null;tilt.zero=null};
let wasRot=document.documentElement.classList.contains('rot');
function onResize(){const rot=fit();if(rot!==wasRot){wasRot=rot;rezero()}}
addEventListener('resize',onResize);if(window.visualViewport)visualViewport.addEventListener('resize',onResize);
addEventListener('orientationchange',rezero);if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',rezero);
$('rcBtn').addEventListener('click',e=>{e.stopPropagation();recenter();buzz(8)});
const root=document.documentElement;
if(TOUCH&&(root.requestFullscreen||root.webkitRequestFullscreen))root.classList.add('touch-fs');
$('fsBtn').addEventListener('click',async e=>{e.stopPropagation();try{await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);await screen.orientation.lock('landscape')}catch(_){}});
addEventListener('keydown',e=>{
  if(e.code==='Escape'||e.code==='KeyP'){if(G.mode==='play'&&!G.paused){e.preventDefault();pause()}else if(!card.hidden&&backAction){e.preventDefault();backAction()}return}
  if(e.code==='Space'||e.code==='Enter'){
    if(G.mode==='play'&&!G.paused){if(e.code==='Space'){e.preventDefault();pulse()}return}
    if(card.hidden||e.repeat){if(e.repeat)e.preventDefault();return}
    if(document.activeElement&&cardIn.contains(document.activeElement))return; // the focused button handles it
    e.preventDefault();const p=$('startBtn');if(p)p.click()}});
$('pauseBtn').addEventListener('click',e=>{e.stopPropagation();uiGesture();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(A.c&&A.c.state==='running')A.c.suspend().catch(()=>{})}else if(A.c)A.c.resume().catch(()=>{})});

/* ---------- helpers ---------- */
let thick=[];
function los(a,b,murk){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/3);let acc=0;for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;if(solid(x,y))return false;
  if(murk)for(const m of thick){const dx=x-m.x,dy=y-m.y;if(dx*dx+dy*dy<m.r*m.r){acc+=m.a;if(acc>2.4)return false}}}return true}
function collide(e,r){for(let k=0;k<2;k++){let nx=0,ny=0,hit=0;for(let a=0;a<16;a++){const ang=a/16*6.283,c=Math.cos(ang),s=Math.sin(ang);if(solid(e.x+c*r,e.y+s*r)){nx+=c;ny+=s;hit++}}if(!hit)break;const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;e.x-=nx*.7;e.y-=ny*.7;const vn=e.vx*nx+e.vy*ny;if(vn>0){e.vx-=nx*vn*1.2;e.vy-=ny*vn*1.2}}}
const angLerp=(a,b,t)=>{let d=((b-a+Math.PI*3)%(Math.PI*2))-Math.PI;return a+d*t};
const inAir=(x,y,slack=0)=>AIRS.some(A=>Math.hypot(x-A.x,y-A.y)<A.r+slack&&y<A.surf+slack);
function flowAt(x,y){if(!flowX)return[0,0];const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL);if(cx<0||cy<0||cx>=GW||cy>=GH)return[0,0];const j=cy*GW+cx;return[flowX[j]*G.surgeF,flowY[j]*G.surgeF]}
function nearFlow(x,y){for(let dy=-160;dy<=160;dy+=16)for(let dx=-160;dx<=160;dx+=16){const cx=Math.floor((x+dx)/CELL),cy=Math.floor((y+dy)/CELL);if(cx>=0&&cy>=0&&cx<GW&&cy<GH&&(flowX[cy*GW+cx]||flowY[cy*GW+cx]))return true}return false}
const PERIOD=12;
function surgePhase(t){return (t+3)%PERIOD}
function surgeF(p){if(p<7.4)return .12;if(p<8.4)return .12+(p-7.4)*.88;if(p<11.2)return 1;return 1-(p-11.2)/.8*.88}
const activeStop=()=>stops.find(s=>!s.done);
// Steering indicator: an arrowhead on a faint ring around Lumen, pointing where it's being steered.
// It turns smoothly, shows more the harder you steer, and fades once the direction has held steady.
const IND={ang:0,anchor:0,steady:0,alpha:0,shown:false};
function steerIndicator(dx,dy,dt){
  if(G.mode!=='play'){IND.alpha=0;IND.shown=false;return}
  const m=Math.hypot(dx,dy),strength=Math.min(1,Math.max(0,(m-6)/40));
  if(strength<=0){IND.steady=0;IND.shown=false;IND.alpha+=(0-IND.alpha)*.2;return}
  const a=Math.atan2(dy,dx);
  if(!IND.shown){IND.ang=a;IND.anchor=a;IND.steady=0;IND.shown=true}
  IND.ang=angLerp(IND.ang,a,.18);
  if(Math.abs(((a-IND.anchor+Math.PI*3)%(Math.PI*2))-Math.PI)>.26){IND.anchor=a;IND.steady=0}else IND.steady+=dt;
  const fade=IND.steady<.6?1:Math.max(0,1-(IND.steady-.6)/.6);
  const target=(.4+.6*strength)*fade;IND.alpha+=(target-IND.alpha)*(target>IND.alpha?.3:.12)}  // appear quickly, fade gently

/* ---------- update ---------- */
function update(dt){
  const L=G.L,D=G.D;G.t+=dt;
  if(flowX){const p=surgePhase(G.t);G.surgeF=G.mode==='play'?surgeF(p):.12;G.pullState=p<6.2?'calm':p<8.4?'rising':p<11.2?'surge':'easing'}
  let tx,ty;
  if(G.mode!=='play'){tx=D.x+40+Math.cos(G.t*.7)*26;ty=D.y-24+Math.sin(G.t*1.1)*14}
  else if(tilt.on&&useTilt()){const o=tiltOffset();if(o&&(o.x||o.y)){tx=L.x+o.x;ty=L.y+o.y;G.ptr={x:tx-G.cam.x,y:ty-G.cam.y}}else{tx=L.x;ty=L.y;G.ptr=null}}
  else if(G.ptr){tx=G.cam.x+G.ptr.x;ty=G.cam.y+G.ptr.y}else{tx=D.x+46;ty=D.y-20}
  L.vx+=(tx-L.x)*.010;L.vy+=(ty-L.y)*.010;
  steerIndicator(tx-L.x,ty-L.y,dt);
  const lf=flowAt(L.x,L.y);L.vx+=lf[0]*.07;L.vy+=lf[1]*.07;
  L.vx*=.88;L.vy*=.88;const sp=Math.hypot(L.vx,L.vy);if(sp>3.2){L.vx*=3.2/sp;L.vy*=3.2/sp}
  L.x+=L.vx;L.y+=L.vy;collide(L,4);L.flare*=.965;L.squash+=(Math.min(sp/3,1)-L.squash)*.1;
  const rad=58+L.flare*110;L.rad=rad;
  G.tent.forEach((ch,i)=>{ch[0].x=L.x+(i-2)*1.7;ch[0].y=L.y+2;for(let j=1;j<ch.length;j++){const p=ch[j],vx=(p.x-p.ox)*.86,vy=(p.y-p.oy)*.86;p.ox=p.x;p.oy=p.y;p.x+=vx+Math.sin(G.t*3+i+j*.7)*.05+lf[0]*.15;p.y+=vy+.06+lf[1]*.15}
    for(let it=0;it<3;it++)for(let j=1;j<ch.length;j++){const a=ch[j-1],b=ch[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,f=(d-2.3)/d;b.x-=dx*f;b.y-=dy*f}});
  thick=G.murk.filter(m=>m.thick&&m.a>.08);

  for(const l of lures){if(l.off>0)l.off-=dt;if(l.bite>0)l.bite-=dt}

  if(G.mode==='play'){
    if(G.glow<8){G.glowT+=dt;if(G.glowT>2.6){G.glowT=0;G.glow++;setCells()}}else G.glowT=0;
    const head={x:D.x+Math.cos(D.face)*6,y:D.y+Math.sin(D.face)*6-1};
    const d=Math.hypot(L.x-D.x,L.y-D.y),sees=d<rad*1.15+40&&los(head,L,true);
    const silted=!sees&&thick.length>0&&d<rad*1.15+40&&los(head,L,false);D.silted=false;
    if(sees){if(D.lostSaid)say('found',true);D.lostSaid=false;D.lost=0;D.calm=Math.min(1,D.calm+dt*.35)}
    else{D.lost+=dt;if(silted&&D.lost>.6)say('silt');if(D.lost>2.2){D.calm=Math.max(0,D.calm-dt*(silted?.1:.3));if(!D.lostSaid){D.lostSaid=true;if(!silted)say('lost',true)}}}
    D.seen=sees;

    // lures: a visible lure that is closer than Lumen wins her attention
    let lure=null,dl=1e9;
    if(D.lock&&(D.lock.off>0||(sees&&d<38)))D.lock=null;
    if(D.lock){lure=D.lock;dl=Math.hypot(lure.x-D.x,lure.y-D.y)}
    else for(const l of lures){if(l.off>0)continue;const dd=Math.hypot(l.x-D.x,l.y-D.y);if(dd<150&&dd<dl&&los(head,l,true)){lure=l;dl=dd}}
    D.lured=!!lure&&(D.lock===lure||!sees||dl<d);
    if(D.lured&&D.lock!==lure){SND.lured();buzz(30)}
    if(D.lured)D.lock=lure;
    if(D.lured){say('lured');if(dl<14){lure.off=8;lure.bite=.5;D.calm=.1;D.vx-=(lure.x-D.x)/dl*1.1;D.vy-=(lure.y-D.y)/dl*1.1;G.o2-=6;G.flash=.5;buzz([40,30,70]);SND.bite();D.lost=0;say('bite',true);D.lured=false;D.lock=null}}

    let dvx=0,dvy=0;
    if(D.lured&&dl>1){const want=Math.min(.55,(dl-4)*.03);dvx=(lure.x-D.x)/dl*want;dvy=(lure.y-D.y)/dl*want}
    else if(sees&&d>20){const want=Math.min(.62,(d-20)*.025);dvx=(L.x-D.x)/d*want;dvy=(L.y-D.y)/d*want}
    else if(silted){D.silted=true}
    else if(D.lost>2.2){D.panicT-=dt;if(D.panicT<=0){D.panicT=.8+rnd();D.panicDir=rnd()*6.283}dvx=Math.cos(D.panicDir)*.28;dvy=Math.sin(D.panicDir)*.28}

    // deco ceiling
    const st=activeStop();D.deco=false;
    if(st){
      if(D.y<st.ceil+10&&dvy<0)dvy=0;
      if(D.y<st.ceil)D.vy+=.012;
      const near=Math.abs(D.x-st.x)<95;
      if(near&&D.y<st.ceil+70)say('deco');
      if(near&&D.y>st.ceil-8&&D.y<st.ceil+st.band){D.deco=true;if(sees&&D.calm>=.35)st.prog+=dt;if(st.prog>=st.time){st.done=true;say('decoDone',true);SND.deco();buzz(25)}}
    }

    const f=flowAt(D.x,D.y),fm=Math.hypot(f[0],f[1]);D.swept=fm>.4;
    D.vx+=(dvx+f[0]-D.vx)*.045;D.vy+=(dvy+f[1]-D.vy)*.045;
    for(let a=0;a<12;a++){const ang=a/12*6.283,c=Math.cos(ang),s=Math.sin(ang);if(solid(D.x+c*11,D.y+s*11)){D.vx-=c*.018;D.vy-=s*.018}}
    D.vy+=.002;D.x+=D.vx;D.y+=D.vy;collide(D,6);
    const dsp=Math.hypot(D.vx,D.vy);
    if(dsp>.06)D.face=angLerp(D.face,Math.atan2(D.vy,D.vx),.06);else if(sees)D.face=angLerp(D.face,Math.atan2(L.y-D.y,L.x-D.x),.02);
    D.kick+=.05+(dsp+(D.swept?.35:0))*.55;

    // silt
    if(inSilt(D.x,D.y)){let fd=99;for(let k=6;k<=30;k+=3)if(solid(D.x,D.y+k)){fd=k;break}
      const p=Math.min(.4,Math.max(0,(28-fd)/16)*Math.max(0,dsp-.2)*2.4);
      if(rnd()<p)G.murk.push({x:D.x+(rnd()-.6)*18,y:D.y+fd-4,r:6+rnd()*5,a:.62,vx:D.vx*.5+(rnd()-.5)*.25,vy:-.16-rnd()*.2,thick:1})}
    else if(solid(D.x,D.y+12)&&dsp>.25&&rnd()<.25)G.murk.push({x:D.x-Math.cos(D.face)*12+(rnd()-.5)*8,y:D.y+8,r:3+rnd()*4,a:.55,vx:(rnd()-.5)*.2,vy:-.05-rnd()*.08});
    if(inSilt(L.x,L.y)&&solid(L.x,L.y+9)&&sp>1.1&&rnd()<.35)G.murk.push({x:L.x,y:L.y+5,r:4+rnd()*3,a:.55,vx:L.vx*.2,vy:-.05,thick:1});

    const wasAir=D.inAir;D.inAir=inAir(head.x,head.y-2,D.inAir?8:5);if(D.inAir&&!wasAir)SND.air();
    if(silted&&!G.siltSnd){SND.silt()}G.siltSnd=silted;
    if(G.o2<15&&!D.inAir){G.hbT=(G.hbT||0)-dt;if(G.hbT<=0){G.hbT=1.05;SND.heart();buzz(15)}}
    if(flowX&&((G.rumN=(G.rumN||0)+1)%10===0))rumble(nearFlow(D.x,D.y)?G.surgeF*.3:0);
    const panic=D.calm<.35;
    if(D.inAir){G.o2=Math.min(100,G.o2+dt*12);say('air')}
    else G.o2-=dt*LV.drain*(panic?2.7:1)*(D.swept?1.7:1);
    if(flowX&&G.pullState==='rising'&&!G.surgeWarned&&nearFlow(D.x,D.y)){G.surgeWarned=true;say('surge')}
    if(flowX&&G.pullState==='calm')G.surgeWarned=false;
    if(D.swept&&G.pullState==='surge'&&D.vy>.15)say('swept');
    if(G.o2<35)say('low35');
    if(G.o2<15)say('low15');
    if(G.t>5)say('cut');
    if(Math.abs(D.x-LV.exit)<230&&D.y<260)say('near');
    G.bubT-=dt;if(G.bubT<=0&&!D.inAir){G.bubT=panic||D.swept?.12:.4;if(Math.random()<.35)SND.bubble();for(let k=0;k<(rnd()<.3?3:1);k++)G.bubbles.push({x:head.x+(rnd()-.5)*2,y:head.y-2,v:.25+rnd()*.3,p:rnd()*6,big:rnd()<.3})}
    if(D.y<70&&Math.abs(D.x-LV.exit)<70&&!activeStop())end(true);
    else if(G.o2<=0){G.o2=0;end(false)}
  }else{D.kick+=.05;D.face=angLerp(D.face,Math.atan2(L.y-D.y,L.x-D.x),.03)}

  G.bubbles=G.bubbles.filter(b=>{const f=flowAt(b.x,b.y);b.y-=b.v-f[1]*1.5;b.x+=Math.sin(G.t*4+b.p)*.15+f[0]*1.5;return !solid(b.x,b.y-2)&&!inAir(b.x,b.y-1)&&b.y>-10});
  G.murk=G.murk.filter(m=>{m.x+=m.vx;m.y+=m.vy;if(m.thick){m.vx*=.985;m.vy*=.993;m.r+=m.r<20?.05:.01;m.a-=.0014}else{m.r+=.02;m.a-=.0016}return m.a>0}).slice(-240);
  G.rings=G.rings.filter(r=>(r.r+=3.2)<180);
  if(flowX){for(let k=0;k<4;k++){const x=G.cam.x+rnd()*VW,y=G.cam.y+rnd()*VH,f=flowAt(x,y);if(f[0]||f[1])G.streaks.push({x,y,life:.8+rnd()*1.2})}
    G.streaks=G.streaks.filter(s=>{const f=flowAt(s.x,s.y);s.f=f;s.x+=f[0]*3.4;s.y+=f[1]*3.4;s.life-=dt;return s.life>0&&(f[0]||f[1])}).slice(-260)}
  if(G.flash>0)G.flash-=dt;
  if(G.sayT>0){G.sayT-=dt;if(G.sayT<=0)sub.classList.add('off')}

  const fx=D.x*.65+L.x*.35-VW/2,fy=D.y*.65+L.y*.35-VH/2;
  G.cam.x+=(fx-G.cam.x)*.07;G.cam.y+=(fy-G.cam.y)*.07;
  G.cam.x=Math.max(0,Math.min(W-VW,G.cam.x));G.cam.y=Math.max(-40,Math.min(H-VH,G.cam.y));
}

/* ---------- render ---------- */
function glow(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(.45,`rgba(${col},${a*.45})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function pline(x0,y0,x1,y1,c){ctx.fillStyle=c;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))|0;for(let i=0;i<=n;i++){const t=n?i/n:0;ctx.fillRect(Math.round(x0+(x1-x0)*t),Math.round(y0+(y1-y0)*t),1,1)}}
const onScreen=(x,y,m=30)=>x>-m&&x<VW+m&&y>-m&&y<VH+m;

function drawDiver(D,cx,cy){
  ctx.save();ctx.translate(Math.round(D.x-cx),Math.round(D.y-cy));ctx.rotate(D.face);if(Math.cos(D.face)<0)ctx.scale(1,-1);
  const k=Math.sin(D.kick),k2=Math.sin(D.kick+Math.PI);
  for(const [kk,o,col] of [[k2,1.2,'#0b2633'],[k,-1.2,'#0f3a4a']]){ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-4,o);ctx.lineTo(-10,o+kk*1.6);ctx.stroke();
    ctx.fillStyle='#17566a';ctx.beginPath();ctx.moveTo(-10,o+kk*1.6-1.2);ctx.lineTo(-16,o+kk*3.4-1.5);ctx.lineTo(-16,o+kk*3.4+1.6);ctx.lineTo(-10,o+kk*1.6+1.2);ctx.fill()}
  ctx.fillStyle='#0f3a4a';ctx.beginPath();ctx.ellipse(0,0,6.5,2.6,0,0,7);ctx.fill();
  ctx.fillStyle='#2a7f8f';ctx.fillRect(-5,-2.6,10,1);
  ctx.fillStyle='#8a5a22';ctx.fillRect(-5,-4.6,8,2.2);ctx.fillStyle='#ffc76a';ctx.fillRect(-4,-4.6,6,1);
  ctx.fillStyle='#0f3a4a';ctx.beginPath();ctx.arc(7,-.6,2.3,0,7);ctx.fill();
  ctx.fillStyle='#6ff2d2';ctx.fillRect(8,-1.6,1.6,1.2);
  ctx.fillStyle='#fff0c8';ctx.fillRect(8.4,-3.2,1.4,1.4);
  const reach=D.seen||D.lured?1.6:-.6+Math.sin(G.t*6)*.8;
  ctx.strokeStyle='#17566a';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(3,1.2);ctx.lineTo(7,2.6);ctx.lineTo(11,1.6-reach);ctx.stroke();
  ctx.restore();
}
const lurePos=l=>({x:l.x+Math.sin(G.t*1.3+l.p)*2,y:l.y+Math.sin(G.t*.9+l.p*2)*1.5});

function render(){
  const cam=G.cam,cx=Math.round(cam.x),cy=Math.round(cam.y),L=G.L,D=G.D,t=G.t;
  ctx.globalCompositeOperation='source-over';
  ctx.drawImage(bgC,Math.round(cx*.5),Math.max(0,Math.round(cy*.5+20)),VW,VH,0,0,VW,VH);
  for(const A of AIRS){ctx.fillStyle='#2a7f8f';ctx.beginPath();ctx.arc(A.x-cx,A.y-cy,A.r,Math.PI,0);ctx.fill();ctx.fillRect(A.x-A.r-cx,A.y-cy,A.r*2,A.surf-A.y)}
  ctx.drawImage(rockC,cx,Math.max(0,cy),VW,VH-Math.max(0,-cy),0,Math.max(0,-cy),VW,VH-Math.max(0,-cy));
  if(cy<0){ctx.fillStyle='#6fb8c8';ctx.fillRect(0,0,VW,-cy)}
  for(const A of AIRS)for(let x=-A.r+6;x<A.r-6;x++){const yy=A.surf+Math.round(Math.sin(x*.4+t*3)*.7);if(!solid(A.x+x,yy)){ctx.fillStyle=(x+Math.floor(t*8))%5?'#6ff2d2':'#c6fff0';ctx.fillRect(A.x+x-cx,yy-cy,1,1)}}
  for(const s of silt){const x=((s.x-cx*.9+Math.sin(t*.3+s.p)*4)%VW+VW)%VW,y=((s.y-cy*.9+t*s.v*-20)%VH+VH)%VH;ctx.fillStyle='#c6fff0';ctx.fillRect(x|0,y|0,1,1)}
  for(let i=1;i<guide.length;i++){const a=guide[i-1],b=guide[i];pline(a[0]-cx,a[1]-cy,b[0]-cx,b[1]-cy,'#ffc76a');if(i%3===0){ctx.fillStyle='#fff0c8';ctx.fillRect(b[0]-cx-1,b[1]-cy-2,3,1);ctx.fillRect(b[0]-cx,b[1]-cy-1,2,1)}}
  if(guide.length){const e=guide[guide.length-1];for(const [dx,dy] of [[2,-2],[3,1],[1,3]])ctx.fillRect(e[0]-cx+dx,e[1]-cy+dy,1,1)}
  for(const m of G.murk)if(!m.thick){ctx.fillStyle=`rgba(138,90,34,${m.a})`;ctx.beginPath();ctx.arc(m.x-cx,m.y-cy,m.r,0,7);ctx.fill()}
  // anglers: dark bodies, only seen when lit
  for(const l of lures){const bx=l.bx-cx,by=l.by-cy;if(!onScreen(bx,by))continue;const lp=lurePos(l),rx=l.off>0?l.bx+(l.x-l.bx)*.2:lp.x,ry=l.off>0?l.by+(l.y-l.by)*.2:lp.y;
    ctx.fillStyle='#0b2633';ctx.beginPath();ctx.ellipse(bx,by,9,6,Math.atan2(l.by-l.y,l.bx-l.x),0,7);ctx.fill();
    pline(bx+(l.x-l.bx)*.45,by+(l.y-l.by)*.45-3,rx-cx,ry-cy,'#17566a')}
  drawDiver(D,cx,cy);
  for(const b of G.bubbles){const x=Math.round(b.x-cx),y=Math.round(b.y-cy);ctx.fillStyle='#c6fff0';if(b.big){ctx.fillRect(x-1,y,1,1);ctx.fillRect(x+1,y,1,1);ctx.fillRect(x,y-1,1,1);ctx.fillRect(x,y+1,1,1)}else ctx.fillRect(x,y,1,1)}

  lx.globalCompositeOperation='source-over';lx.fillStyle=AMBIENT;lx.fillRect(0,0,VW,VH);
  lx.globalCompositeOperation='lighter';
  const ex=LV.exit-cx,ey=-30-cy;glow(lx,ex,ey,300,'150,225,255',.95);
  for(let i=0;i<6;i++){const a=1.9+i*.13+Math.sin(t*.3+i)*.04;lx.fillStyle=`rgba(160,230,255,${.08+.04*Math.sin(t*.7+i*2)})`;lx.beginPath();lx.moveTo(ex,ey);lx.lineTo(ex+Math.cos(a-.035)*500,ey+Math.sin(a-.035)*500);lx.lineTo(ex+Math.cos(a+.035)*500,ey+Math.sin(a+.035)*500);lx.fill()}
  for(const A of AIRS)glow(lx,A.x-cx,A.y-cy,70,'120,220,255',.55);
  for(const c of coral){const x=c.x-cx,y=c.y-cy;if(onScreen(x,y,20))glow(lx,x,y-2,16,c.c==='#ff5c9a'?'255,90,160':'255,190,110',.5)}
  for(const l of lures){if(l.off>0)continue;const p=lurePos(l),x=p.x-cx,y=p.y-cy;if(onScreen(x,y,60)){const fl=.85+.15*Math.sin(t*5+l.p);glow(lx,x,y,46,'170,255,215',.9*fl);glow(lx,x,y,12,'230,255,240',.9)}}
  glow(lx,L.x-cx,L.y-cy,L.rad*1.5,'170,255,232',1);glow(lx,L.x-cx,L.y-cy,26,'230,255,250',1);
  const hx=D.x-cx+Math.cos(D.face)*8,hy=D.y-cy+Math.sin(D.face)*8-2;
  lx.save();lx.translate(hx,hy);lx.rotate(D.face);for(const [ang,al] of [[.16,.55],[.28,.25]]){const g=lx.createLinearGradient(0,0,95,0);g.addColorStop(0,`rgba(255,222,160,${al})`);g.addColorStop(1,'rgba(255,200,120,0)');lx.fillStyle=g;lx.beginPath();lx.moveTo(0,-1);lx.lineTo(95,-95*Math.tan(ang));lx.lineTo(95,95*Math.tan(ang));lx.lineTo(0,1);lx.fill()}lx.restore();
  glow(lx,hx,hy,16,'255,235,190',.8);glow(lx,D.x-cx,D.y-cy,28,'120,200,190',.35);
  for(const r of G.rings)glow(lx,r.x-cx,r.y-cy,r.r,'150,255,225',.25*(1-r.r/180));
  ctx.globalCompositeOperation='multiply';ctx.drawImage(LC,0,0);

  ctx.globalCompositeOperation='source-over';
  // thick silt clouds sit over the light: they hide things
  for(const m of G.murk)if(m.thick){const x=m.x-cx,y=m.y-cy;if(!onScreen(x,y,m.r))continue;const a=Math.min(.9,m.a*1.3),g=ctx.createRadialGradient(x-m.r*.2,y-m.r*.25,0,x,y,m.r*1.15);g.addColorStop(0,`rgba(96,66,28,${a})`);g.addColorStop(.6,`rgba(58,42,18,${a*.85})`);g.addColorStop(1,'rgba(40,30,14,0)');ctx.fillStyle=g;ctx.fillRect(x-m.r*1.2,y-m.r*1.2,m.r*2.4,m.r*2.4)}
  // current streaks
  if(flowX){const a=.12+.45*G.surgeF;for(const s of G.streaks){if(!s.f)continue;const x=s.x-cx,y=s.y-cy,len=4+G.surgeF*9;ctx.globalAlpha=a*Math.min(1,s.life*2);pline(x,y,x-s.f[0]/(G.surgeF||1)*len,y-s.f[1]/(G.surgeF||1)*len,G.surgeF>.5?'#c6fff0':'#3fb8b0')}ctx.globalAlpha=1}
  // deco stops: amber line + flag, progress bar over the diver
  for(const s of stops){const x=s.x-cx,y=s.ceil-cy;if(!onScreen(x,y,120))continue;const col=s.done?'#2a7f8f':'#ffc76a';ctx.globalAlpha=s.done?.45:.75;
    for(let k=-80;k<80;k+=6)if(!solid(s.x+k,s.ceil))ctx.fillStyle=col,ctx.fillRect(x+k,y,3,1);
    ctx.fillStyle=col;ctx.fillRect(x,y-10,1,10);ctx.fillRect(x+1,y-10,5,3);ctx.globalAlpha=1}
  const st=activeStop();
  if(st&&D.deco&&G.mode==='play'){const x=Math.round(D.x-cx)-9,y=Math.round(D.y-cy)-14;ctx.fillStyle='#02060a';ctx.fillRect(x-1,y-1,20,4);ctx.fillStyle='#0f3a4a';ctx.fillRect(x,y,18,2);ctx.fillStyle='#ffc76a';ctx.fillRect(x,y,Math.round(18*st.prog/st.time),2)}
  // lure bulbs and bites
  for(const l of lures){if(l.off<=0){const p=lurePos(l),x=Math.round(p.x-cx),y=Math.round(p.y-cy);if(onScreen(x,y)){ctx.fillStyle='#c6fff0';ctx.fillRect(x-1,y-1,3,3);ctx.fillStyle='#6ff2d2';ctx.fillRect(x-1,y+2,3,1)}}
    const dd=Math.hypot(D.x-l.bx,D.y-l.by);if(l.bite>0||dd<45){const bx=Math.round(l.bx-cx),by=Math.round(l.by-cy);ctx.fillStyle='#ff4a3a';ctx.fillRect(bx-3,by-3,1,1);if(l.bite>0){ctx.fillStyle='#fff0c8';for(let k=-6;k<=6;k+=3){ctx.fillRect(bx+k,by-1,1,2);ctx.fillRect(bx+k+1,by+2,1,2)}}}}
  for(const c of coral){const x=c.x-cx,y=c.y-cy;if(x<-4||x>VW+4||y<-8||y>VH+4)continue;for(let h=0;h<c.h;h++){ctx.fillStyle=(h===c.h-1&&Math.sin(t*2+c.p)>0)?'#fff0c8':c.c;ctx.fillRect(x+(h%2?1:0)-1,y-h,1,1)}}
  const lxp=Math.round(L.x-cx),lyp=Math.round(L.y-cy);
  for(const r of G.rings){ctx.strokeStyle=`rgba(111,242,210,${.8*(1-r.r/180)})`;ctx.lineWidth=1;ctx.beginPath();ctx.arc(r.x-cx,r.y-cy,r.r,0,7);ctx.stroke()}
  G.tent.forEach((ch,i)=>{for(let j=1;j<ch.length;j++)pline(ch[j-1].x-cx,ch[j-1].y-cy,ch[j].x-cx,ch[j].y-cy,j>ch.length-3?'#c6fff0':(i%2?'#3fb8b0':'#6ff2d2'))});
  const pulseSq=Math.sin(t*4)*.12,sqx=1+L.squash*-.18+pulseSq,sqy=1+L.squash*.12-pulseSq;
  ctx.save();ctx.translate(lxp,lyp);ctx.scale(sqx,sqy);
  ctx.fillStyle='#3fb8b0';ctx.beginPath();ctx.ellipse(0,0,5.5,4.8,0,Math.PI,0);ctx.lineTo(5.5,1.5);ctx.lineTo(-5.5,1.5);ctx.fill();
  ctx.fillStyle='#6ff2d2';ctx.beginPath();ctx.ellipse(0,-.5,4.4,3.8,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='#ffffff';ctx.fillRect(-3,-4,2,1.4);
  ctx.fillStyle='#02060a';ctx.fillRect(-2.4,-1.2,1.2,1.6);ctx.fillRect(1.2,-1.2,1.2,1.6);
  ctx.restore();
  const vg=ctx.createRadialGradient(VW/2,VH/2,VH*.45,VW/2,VH/2,VW*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,4,8,.7)');ctx.fillStyle=vg;ctx.fillRect(0,0,VW,VH);
  if(G.flash>0&&save.set.flash){ctx.fillStyle=`rgba(255,74,58,${G.flash*.45})`;ctx.fillRect(0,0,VW,VH)}
  if(G.mode==='play'){
    // drag mode: a faint dot where Lumen is heading (your finger is elsewhere on the screen)
    if(TOUCH&&G.ptr&&!(tilt.on&&useTilt())){ctx.fillStyle=`rgba(198,255,240,${dragId!==null?.55:.3})`;ctx.fillRect(Math.round(G.ptr.x)-1,Math.round(G.ptr.y)-1,2,2)}
    // ring around Lumen, with the arrowhead on it
    const ox=lxp+.5,oy=lyp+1.5,R=9;
    ctx.strokeStyle=`rgba(198,255,240,${.12+.2*IND.alpha})`;ctx.lineWidth=1;ctx.beginPath();ctx.arc(ox,oy,R,0,7);ctx.stroke();
    if(IND.alpha>.02){const c=Math.cos(IND.ang),s2=Math.sin(IND.ang);ctx.fillStyle=`rgba(198,255,240,${Math.min(1,IND.alpha)})`;ctx.beginPath();
      ctx.moveTo(ox+c*(R+3.5),oy+s2*(R+3.5));ctx.lineTo(ox+c*(R-.5)-s2*2.8,oy+s2*(R-.5)+c*2.8);ctx.lineTo(ox+c*(R-.5)+s2*2.8,oy+s2*(R-.5)-c*2.8);ctx.closePath();ctx.fill()}
  }
  if(save.set.dither)quantize();
}

/* ---------- HUD ---------- */
let hudN=0;const o2El=$('o2'),depthEl=$('depth'),stateEl=$('state'),pullEl=$('pull');
function hud(){frame.classList.toggle('playing',G.mode==='play'&&!G.paused);frame.classList.toggle('inmenu',G.mode==='title');if(++hudN%6)return;const o=Math.max(0,G.o2);o2El.textContent=Math.round(o)+'%';const on=Math.round(o/100*16);[...barEl.children].forEach((c,i)=>c.className=i<on?'on':'');barEl.classList.toggle('low',o<30);
  depthEl.textContent=Math.max(0,Math.round(LV.depth[0]+G.D.y/H*(LV.depth[1]-LV.depth[0])))+'m';
  const D=G.D;let s='Waiting',col='var(--dim)';
  if(G.mode==='play'){const st=activeStop();
    if(D.inAir){s='Breathing';col='var(--teal)'}
    else if(D.calm<.35){s='Panicking';col='var(--alarm)'}
    else if(D.lured){s='Lured';col='var(--alarm)'}
    else if(D.deco&&st){s='Deco '+Math.ceil(st.time-st.prog)+'s';col='var(--amber)'}
    else if(D.swept){s='Swept';col='var(--amber)'}
    else if(D.silted){s='Silted out';col='var(--amber)'}
    else if(!D.seen){s='Lost';col='var(--amber)'}
    else{s='Following';col='var(--teal)'}}
  stateEl.textContent=s;stateEl.style.color=col;
  if(flowX){const p=G.pullState||'calm';pullEl.textContent=p==='calm'?'Calm':p==='rising'?'Rising':p==='surge'?'SURGE':'Easing';pullEl.style.color=p==='calm'?'var(--teal)':p==='surge'?'var(--alarm)':'var(--amber)'}}

/* ---------- boot ---------- */
mainMenu();applySettings();
let last=performance.now(),acc=0;
const api={freeze:false};
function loop(n){requestAnimationFrame(loop);acc+=Math.min(.1,(n-last)/1000);last=n;let steps=0;try{if(!api.freeze&&!G.paused)while(acc>=1/60&&steps<4){update(1/60);acc-=1/60;steps++}else acc=0;render();hud()}catch(e){console.error(e)}}
for(let i=0;i<60;i++)update(1/60);render();hud();requestAnimationFrame(loop);
Object.defineProperties(api,Object.getOwnPropertyDescriptors({get G(){return G},get LV(){return LV},get W(){return W},get H(){return H},update,render,intro,play,pause,resume,mainMenu,levelSelect,get save(){return save},get audio(){return A.c?A.c.state:'none'},get ind(){return IND},get audioDbg(){if(!A.c)return null;return{chords:A.chordI,t:+A.c.currentTime.toFixed(1)}},probe(){if(!A.c)return null;const an=A.c.createAnalyser();an.fftSize=2048;A.out.connect(an);return()=>{const d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);let pk=0,ss=0;for(const v of d){pk=Math.max(pk,Math.abs(v));ss+=v*v}return{peak:+pk.toFixed(3),rms:+Math.sqrt(ss/d.length).toFixed(4)}}},solid,isSolid,get grid(){return grid},get GW(){return GW},get GH(){return GH},get stops(){return stops},get flowX(){return flowX},get flowY(){return flowY},get lures(){return lures},pulse}));
window.__lumen=api;
})();
