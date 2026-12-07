/* ─────────────────────────────────────────────
   CONTENT — edit chapter copy here.
   Each chapter: number, title (use \n for a line break),
   label for the dashed rule, a short description (shown under the
   chapter label on the home page), and a list of blocks.
   ───────────────────────────────────────────── */
const CHAPTERS = {
  strategy: {
    n:"01", name:"STRATEGY", color:"var(--orange)",
    desc:"Decide what the brand stands for and who it’s for.",
    short:"Decide what the brand stands for.",   // (the shorter version shown on a clicked piece in the alternate look, small screens)
    title:"IDENTIFY THE\nPURPOSE", line:"CH.01: START",
    blocks:[
      {h:"THE PROBLEM", p:[
        "Every brand starts with a problem: something people put up with, can’t find, or wish worked better. Before you decide what to make or how it should look, you need to be able to name that problem plainly. If you can’t, you have no reason for anyone to choose you over what they already use.",
        "The clearest problems are usually the ones you’ve had yourself. Look for the moments that frustrate you, the workarounds you’ve gotten used to, and the gaps in what’s out there."
      ]},
      {h:"THE AUDIENCE", p:[
        "Before deciding how your brand should look or sound, you need to know who it’s talking to. If you design for everyone, you end up designing for no one, because nobody will feel like it was made for them. Identify the people who would benefit from the problem you are solving.",
        "Describe a group of people by their situation and mindset, not just their age or income. Two 25-year-olds can want completely different things. What they have in common is usually a habit, a frustration, or a goal."
      ]},
      {h:"THE STAKES", p:[
        "Not every problem is worth building a brand around. What matters is how much it costs the people who have it, whether that cost is money, time, stress, safety, or missed opportunities. A problem people barely notice won’t make them change their habits. One they feel often, or feel strongly, will. How often the problem comes up and how many people share it also shape how big the brand can become."
      ]}
    ]
  },
  language: {
    n:"02", name:"LANGUAGE", color:"var(--green)",
    desc:"Give it a voice, message, name, and a line people remember.",
    short:"Give the brand a voice and a name.",   // (the shorter version shown on a clicked piece in the alternate look, small screens)
    title:"FIND THE\nVOICE", line:"CH.02: SPEAK",
    blocks:[
      {h:"THE NAME",    p:[], ph:true},
      {h:"THE VOICE",   p:[], ph:true},
      {h:"THE MESSAGE", p:[], ph:true}
    ]
  },
  visuals: {
    n:"03", name:"VISUALS", color:"var(--yellow)",
    desc:"Give the brand a look that is recognizable at a glance.",
    short:"Give the brand a recognizable look.",   // (the shorter version shown on a clicked piece in the alternate look, small screens)
    title:"BUILD THE\nLOOK", line:"CH.03: SEE",
    blocks:[
      {h:"THE MARK",  p:[], ph:true},
      {h:"THE COLOR", p:[], ph:true},
      {h:"THE TYPE",  p:[], ph:true}
    ]
  },
  application: {
    n:"04", name:"APPLICATION", color:"var(--purple)",
    desc:"Put the system to work everywhere people meet the brand.",
    short:"Apply the system in the real world.",   // (the shorter version shown on a clicked piece in the alternate look, small screens)
    title:"PUT IT TO\nWORK", line:"CH.04: USE",
    blocks:[
      {h:"THE TOUCHPOINTS", p:[], ph:true},
      {h:"THE SYSTEM",      p:[], ph:true},
      {h:"THE GUIDELINES",  p:[], ph:true}
    ]
    
  }
};
const ORDER = ["strategy","language","visuals","application"];

/* ─────────────── the background grid ───────────────
   Squares of about 24 px, sized so a whole number of them fits across the screen (set by fitSidebar() on resize).
   Lines are snapped to whole screen pixels; the canvas grid and the sidebar outline both use gridLine(). */
const NARROW_W = 1024;   // below this window width: chapter names go onto the pieces, the side menu is replaced by a
                         // framed logo button at the top left that drops the menu down, REPLAY hides while the menu is open
const GRID = 24, OVERLAY = `(max-width:${NARROW_W - .02}px)`, PHONE = "(max-width:600px)";   // grid square target; breakpoints
const isNarrow = () => matchMedia(OVERLAY).matches;   // the ONE test for all of the below-1000 changes, so they switch together
const GRIDINFO = { g: 24, n: 1, oy: 0, ox: 0 };   // square size, columns across, vertical offset of the rows, horizontal offset of the columns (the home grid: a line down the middle of the screen)
let gridTarget = GRID;   // the square size aimed for: GRID, except in the alternate look (smaller screens), where it shrinks with the window's width (set in frame(), GRID_ALT)
const GRID_ALT_MIN = 12;   // px: the smallest grid square in the alternate look
const ALT_W = 800;   // px: below this window width the home page uses the alternate look (names on the pieces, no lines or boxes)
const ANT_D = 5;   // px: the dash length of every marching dashed line ("running ants": the About page boxes and lines, the end page outline and divider; was 8), the gaps about 4.5 px
const GRID_DPR = () => Math.min(2, window.devicePixelRatio || 1);          // same resolution cap as the canvas
const gridLine = i => Math.round(((GRIDINFO.ox || 0) + i * GRIDINFO.g) * GRID_DPR()) / GRID_DPR(); // x (css px) of vertical grid line i
const gridRow  = j => Math.round((GRIDINFO.oy + j * GRIDINFO.g) * GRID_DPR()) / GRID_DPR(); // y of horizontal line j

/* ─────────────── the mini logo ─────────────── */
const NS = "http://www.w3.org/2000/svg";
const R = 440;   // radius in the mini logo's viewBox
// one plain quarter of the circle (upper-right); the other three are this, rotated
const PATH = `M0 0 L0 ${-R} A${R} ${R} 0 0 1 ${R} 0 Z`;

function el(tag, attrs, parent){
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

// mini circle in the chapter top bar
function buildMini(){
  document.querySelectorAll("svg.mini").forEach(mini=>
  // flat: a plain circle in four solid quarters, no outlines or notches. Colors are halfway between each chapter's pastel fill and its main color
  [["#c0acce",270],["#e0a688",0],["#bdcbb6",90],["#ebd898",180]]
    .forEach(([f,r])=>el("path",{d:PATH, transform:`rotate(${r})`, fill:f}, mini)));
}

/* ─────────────────────────────────────────────
   HOME HERO — the animated title that turns into
   the 3D chapter tower. Drawn on a <canvas>.
   Sequence: pieces float in → tagline types →
   "Assembled by" in the gap → circle locks →
   tilts into 3D → stacks into a tower → labels.
   Once settled, pieces and labels are clickable.
   ───────────────────────────────────────────── */
// set by the home page when a piece is flown through: the chapter page starts covered in that color and fades it away
let pendingFlash = null;
// clicking the logo in a chapter page's top bar: where that small circle was on screen, so the home page's circle can
// start from exactly there and grow into place (it's the same circle, simplified)
let logoFrom = null;
const Hero = (()=>{
  const REC=window.__REC||null;   // (v725: index.html?record: recording the intro to MP4, record.js; no game, labels or grid, the tower centered)
  const cv = document.getElementById("hero"); let ctx = cv.getContext("2d");
  // a piece that's fading (flying in, or fading out on a click) is drawn solid on its own layer and the layer is faded
  // as a whole: drawn straight onto the canvas at partial opacity, its stacked thickness layers showed through each
  // other and the piece looked filled with color
  let MAIN = ctx; const BASE = ctx, ocv = document.createElement("canvas"), octx = ocv.getContext("2d");
  // the game's own replay: while the pieces fly off, they're drawn on a second canvas above the page's text (cvTop, over
  // the end page's title, button and nav, which show from the middle out behind them); everything else stays on #hero
  const cvTop = document.createElement("canvas"); cvTop.className = "hero-top"; cvTop.setAttribute("aria-hidden", "true"); cv.parentNode.appendChild(cvTop);
  const tctx = cvTop.getContext("2d"); let topDirty = false;
  const layerOn = ()=>{if(ocv.width!==cv.width||ocv.height!==cv.height){ocv.width=cv.width;ocv.height=cv.height}
    octx.setTransform(1,0,0,1,0,0);octx.clearRect(0,0,ocv.width,ocv.height);ctx=octx};
  const layerOff = a=>{ctx=MAIN;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=a;ctx.drawImage(ocv,0,0);ctx.restore()};
  const FONT = '"Share Tech Mono", ui-monospace, monospace';
  const GREY = "#b3b0aa";
  // the words printed on the pieces: BRAND, [DIS], ASSEMBLY and the tagline, all in Proto Mono Regular (w:400).
  // Tracking -50 (InDesign units) = letter spacing of -0.05 × font size, set as `ls` on each line.
  const TITLE = '"Proto Mono", ' + FONT;
  // canvas text doesn't trigger font downloads on its own: ask for it up front
  try { document.fonts.load('400 40px "Proto Mono"'); } catch(e){}   // (only Proto Mono Regular is used now)
  const SANS = '"Jost", "Futura", "Century Gothic", sans-serif';
  const BODY = "#66645f";   // same as --body in style.css
  // break text into lines no wider than maxW (uses the current ctx.font)
  const wrap=(txt,maxW)=>{const out=[];let ln="";for(const wd of txt.split(" ")){const tr=ln?ln+" "+wd:wd;if(ln&&ctx.measureText(tr).width>maxW){out.push(ln);ln=wd}else ln=tr}if(ln)out.push(ln);return out};

  // easing
  const bez=(x1,y1,x2,y2)=>t=>{
    if(t<=0)return 0;if(t>=1)return 1;
    const B=(u,p1,p2)=>3*p1*u*(1-u)**2+3*p2*u*u*(1-u)+u**3;
    let lo=0,hi=1,u=t;for(let i=0;i<24;i++){u=(lo+hi)/2;if(B(u,x1,x2)<t)lo=u;else hi=u}
    return B(u,y1,y2);
  };
  const eOut=bez(.2,.8,.2,1), eSnap=bez(.55,0,.35,1), eIO=bez(.65,0,.35,1), eSoft=bez(.45,0,.2,1), eOpen=bez(.7,0,.3,1), eMeet=bez(.4,.3,.25,1);   // eMeet: replay's meet-and-part (eases in a little, not to a stop)   // eSoft: gentle start, long soft landing (tower build)
  const clamp=v=>v<0?0:v>1?1:v, lerp=(a,b,t)=>a+(b-a)*t;
  const prog=(t,s,d)=>clamp((t-s)/d);
  const kf=(p,fr)=>{for(let i=1;i<fr.length;i++)if(p<=fr[i][0]){const [o0,v0]=fr[i-1],[o1,v1]=fr[i];return lerp(v0,v1,(p-o0)/(o1-o0))}return fr[fr.length-1][1]};
  const mix=(h1,h2,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(h1),B=p(h2);
    return "#"+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,"0")).join("")};

  // geometry: one quarter piece (top-left); the others are it turned 90° at a time
  const R=458,a=152,b=306,d=38,tr=19,H=24;   // radius, tab span, tab depth, fillet, thickness
  const ro=20,rc=36;                         // corner radii: where the straight edges meet the curve, and at the center
  const ga=Math.PI+ro/R,gb=1.5*Math.PI-ro/R;  // the curved edge stops short of each outer corner
  const ops=[
   ["M",0,-R+ro],
   ["L",0,-b-tr],["Q",0,-b,tr,-b],["L",d-tr,-b],["Q",d,-b,d,-b+tr],
   ["L",d,-a-tr],["Q",d,-a,d-tr,-a],["L",tr,-a],["Q",0,-a,0,-a+tr],
   ["L",0,-rc],["Q",0,0,-rc,0],
   ["L",-a+tr,0],["Q",-a,0,-a,-tr],["L",-a,-d+tr],["Q",-a,-d,-a-tr,-d],
   ["L",-b+tr,-d],["Q",-b,-d,-b,-d+tr],["L",-b,-tr],["Q",-b,0,-b-tr,0],
   ["L",-R+ro,0],["Q",-R,0,R*Math.cos(ga),R*Math.sin(ga)],
   ["A",ga,gb],["Q",0,-R,0,-R+ro]
  ];
  const trace=()=>{ctx.beginPath();for(const o of ops){
    if(o[0]==="M")ctx.moveTo(o[1],o[2]);else if(o[0]==="L")ctx.lineTo(o[1],o[2]);
    else if(o[0]==="Q")ctx.quadraticCurveTo(o[1],o[2],o[3],o[4]);else ctx.arc(0,0,R,o[1],o[2])}
    ctx.closePath()};
  const traceOn=c=>{c.beginPath();for(const o of ops){   // (the same outline on another canvas: the About fly-in)
    if(o[0]==="M")c.moveTo(o[1],o[2]);else if(o[0]==="L")c.lineTo(o[1],o[2]);
    else if(o[0]==="Q")c.quadraticCurveTo(o[1],o[2],o[3],o[4]);else c.arc(0,0,R,o[1],o[2])}
    c.closePath()};

  // id = chapter key in CHAPTERS; order = position in the tower (0 = top)
  const pieces=[
   {id:"application",k:0,fill:"#f6eaf3",stroke:"#8b6fa8",ink:"#8b6fa8",dir:[-1,-1],rot:-14,order:3,right:true,
    lines:[{t:"BRAND",x:-228,y:-218,s:44,ls:-2.2,w:400,al:"c"}]},
   {id:"strategy",k:1,fill:"#f8e3d5",stroke:"#c8693a",ink:"#c8693a",dir:[1,-1],rot:12,order:0,right:true,
    lines:[{t:"[DIS]",x:236,y:-218,s:44,ls:-2.2,w:400,al:"c"}]},
   {id:"language",k:2,fill:"#f4f7ec",stroke:"#869f81",ink:"#7b9476",dir:[1,1],rot:-10,order:1,right:true,
    lines:[{t:"ASSEMBLY",x:196,y:238,s:44,ls:-2.2,w:400,al:"c"}]},
   {id:"visuals",k:3,fill:"#fdf6e2",stroke:"#d9bb4f",ink:"#c2a434",dir:[-1,1],rot:14,order:2,right:true,
    lines:[]}   // no tagline on this piece (it arrives blank); to bring one back (it types in):
    // lines:[{t:"FOUR PARTS.",x:-32,y:48,s:20,ls:-1,al:"r"},{t:"ONE BRAND.",x:-32,y:74,s:20,ls:-1,al:"r"}]
  ];
  pieces.forEach(p=>{p.side=mix(p.fill,p.stroke,.38);p.lineC=mix(p.fill,p.stroke,.5);p.h=0;p.focus=false;
    const c=CHAPTERS[p.id];p.ch=`CH.${c.n} — ${c.name}`;p.desc=c.desc});
  const credit=[{t:"Assembled by",x:0,y:-4,s:14,ls:-.7,al:"c"},{t:"Oleg Yershov",x:0,y:12,s:14,ls:-.7,al:"c"}];   // tracking -50 (-0.05 x 14)

  // timeline (ms)
  // falling into place in the tower, as if gravity were low: a soft spring step (gentle start, a long floaty glide,
  // dips a touch past its spot and settles back up) instead of a plain ease
  // (a smooth ease with a gentle start and a long, soft landing, never going past its spot: a piece's fall is several
  // overlapping stages added together, and any dip past the spot made the sum wobble into jerky stops)
  // floating down into the tower: gentle start, then a long, gradual slow-down into the spot (was bez(.42,0,.12,1),
  // which covered most of the way early and then stopped more abruptly)
  const floatDown=bez(.42,0,.3,1);
  // the pieces coming apart (every split after the first, all-together float-down): an even gentler start, so they ease
  // away from each other instead of letting go at once; same soft landing
  const splitDown=bez(.62,0,.3,1);
  const bgDown=bez(.55,0,.26,1);   // (v683: a slightly softer landing, was .55,0,.32,1; v651: speeds up sooner and slows down later; was .72,0,.18,1)   // the end page's falling circles: each drop eases in a little more than the tower's splits and lands more softly (were splitDown, bez(.62,0,.3,1))
  const T={firstSplit:.35,sideIn:1100,lift:70,hover:24,snap:480,cStep:18,hold:150,turnD:700,riseD:700,dropD:1200,dropStag:250,gap:14,topDrop:40,circleHold:0,rewindSpeed:1.5,openD:1500,openHold:120,leaveDrop:520,leaveZoom:750,leaveHold:250,leaveFly:1200,labelD:450,labStag:110,chStep:14,descStep:7};
  T.split=Math.round(T.riseD*.4);   // (was .6; earlier, since the gentler start of the splits, splitDown, made them seem to start late)          // floating down starts near the top of the rise (late enough that the raised height reads)
  // when each stage of the break-down starts (ms after T.split): stage 0 = all four float down to the top level,
  // stage k = the pieces below level k-1 split off. The first split comes soon after stage 0 (FIRST_SPLIT of a stagger),
  // so the pieces don't stay joined long at the top
  T.stage=k=>k?(k-1+T.firstSplit)*T.dropStag:0;
  T.explD=T.split+T.stage(3)+T.dropD;   // whole tower build
  // turnD: tilt into 3D · riseD: assembled circle rises to the top piece's place · dropD / dropStag: each split, and the delay between splits
  // labelD: label line draws · labStag: delay between labels
  // chStep / descStep: ms per letter of the chapter names / descriptions
  T.cred=1950;T.credOut=T.cred+23*T.cStep+T.hold;T.lock=T.credOut+60;
  T.credIn=1350;   // (was 1650, then 1400; 1100 was too soon) the credit starts fading in earlier than T.cred, about halfway through the tagline typing on the 4th piece (it types 1380-1940 ms), so it can be read longer; when it fades out and the circle closes is unchanged   // the pieces snap together right as the credit fades
  // the credit's entrance: the same shuffle as the wordmark's hover: in each line the characters slide sideways and swap
  // places (only that line's own characters; spaces stay put), first mixing it up (CRED_SHUF swaps), then working it back
  // into "Assembled by" / "Oleg Yershov" from left to right, one swap every CRED_STEP ms, each slide CRED_SLIDE ms (eased).
  // The swaps are picked at random once per page load.
  const CRED_SHUF=5,CRED_STEP=40,CRED_SLIDE=180;   // (quick, so it has formed by ~2.1 s and can be read before it fades at T.credOut; the intro isn't made longer)
  const credPlan=credit.map(L=>{const chs=[...L.t],slots=chs.map((c,i)=>i).filter(i=>chs[i]!==" "),n=slots.length,
      occ=slots.map((s,k)=>k),moves=slots.map(()=>[]);let ts=0;
    const sw=(a,b)=>{moves[occ[a]].push([ts,a,b]);moves[occ[b]].push([ts,b,a]);[occ[a],occ[b]]=[occ[b],occ[a]];ts+=CRED_STEP};
    for(let i=0;i<CRED_SHUF;i++){const a=Math.random()*n|0;let b=Math.random()*(n-1)|0;if(b>=a)b++;sw(a,b)}
    for(let k=0;k<n;k++)if(occ[k]!==k)sw(k,occ.indexOf(k));
    return {slots,moves}});
  // where character i of line li is at time u (ms after T.credIn), given the x of every character's own spot (xs)
  const credMove=u=>(li,i,xs)=>{const P=credPlan[li],k=P.slots.indexOf(i);if(k<0)return xs[i];
    let x=xs[i];for(const [ts,a,b] of P.moves[k])x+=(xs[P.slots[b]]-xs[P.slots[a]])*eIO(clamp((u-ts)/CRED_SLIDE));return x};
  // ...and it reveals itself from start to finish while it shuffles: a soft front sweeps along each line, left to right,
  // over CRED_REVEAL ms; a character shows once the front has passed where it is right now (so the moving letters show up
  // as the sweep reaches them), fading in over CRED_EDGE character widths
  const CRED_REVEAL=650,CRED_EDGE=2.5;
  const credReveal=u=>(idx,x,xs,i)=>{x=Math.min(x,xs[i]);   // (a letter counts as passed once the front reaches its own spot or where it is, so one that slides right doesn't vanish again)
    const a=xs[0],w=(xs[xs.length-1]-a)||1,cw=w/Math.max(1,xs.length-1),e=CRED_EDGE*cw;
    const front=a-e+(w+2*e)*clamp(u/CRED_REVEAL);return clamp((front-x)/e)};   // (steady sweep)
  // the credit's entrance now (credSub, credFade): it scrambles in like the end page's title: it fades up as a whole
  // (CRED_FADE ms) with every letter cycling through random capitals (a new one every CRED_CYC ms), and the letters settle
  // one by one from the start of the phrase to its end ("Assembled by", then "Oleg Yershov"), the first after CRED_FIRST
  // ms and the last at CRED_DUR ms, about as long as the shuffle took, so it has formed by ~2.1 s as before.
  // (Before: the shuffle above, credPlan / credMove, revealed by a sweep, credReveal: no longer used.)
  const CRED_DUR=750,CRED_FIRST=150,CRED_CYC=50,CRED_FADE=150,CRED_CAPS="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const credK=credit.map((L,li)=>{let k=credit.slice(0,li).reduce((n,M)=>n+[...M.t].filter(c=>c!==" ").length,0);return [...L.t].map(c=>c===" "?-1:k++)}),
    credN=credK.flat().filter(k=>k>=0).length;   // each letter's place in the whole phrase (spaces: -1)
  const credSub=u=>(li,i,ch)=>{const k=credK[li][i];if(k<0||u>=CRED_FIRST+k*(CRED_DUR-CRED_FIRST)/Math.max(1,credN-1))return ch;
    const b=Math.floor(Math.max(0,u)/CRED_CYC),h=Math.imul(k*7919+b*104729+credSeed,2654435761)>>>0;return CRED_CAPS[h%26]};
  const credSeed=Math.random()*1e6|0;
  const LEAVE_SCR={desc:220};   // the clicked piece's description unscrambles as it types in (ms; see the leave text in frame()); the name just fades in
  const credFade=u=>()=>eIO(clamp(u/CRED_FADE));
  T.textOut=T.lock;   /* the words fade as soon as the circle starts turning */T.turn=T.lock;   // the pieces close and the tilt/rise start at the same moment
  T.expl=T.turn;   // the circle rises while it tilts: same start, length and easing, so it reads as one move
  // each chapter's label (line, name, description) starts as its piece lands in its spot (a touch before it stops)
  pieces.forEach(p=>{p.labAt=T.expl+T.split+T.stage(p.order)+T.dropD-120});
  const ALT_NAMES_AT=Math.max(...pieces.map(p=>p.labAt)),ALT_NAMES_IN=600;   // alternate look: the names on the pieces all fade in together as the last piece lands
  if(REC)REC.end=Math.max(...pieces.map(p=>p.labAt))+120;   // (the moment the last piece has landed; record.js keeps going REC.tail ms past it)
  T.labels=Math.min(...pieces.map(p=>p.labAt));T.settled=T.expl+T.explD+300;
  // when the last description has finished typing (labels start 160 ms apart, letters 22 ms apart)
  T.done=Math.max(...pieces.map(p=>p.labAt+T.labelD*.8+[...p.ch].length*T.chStep+90));   // last chapter name typed
  T.end=T.done+600;
  T.logo=T.expl+T.split+Math.round(T.dropD*.6);   // the sidebar slides in while the pieces are still floating down (about when the top one settles)
  T.end=Math.max(T.end,T.logo+T.sideIn+200);
  // the dotted lines' swell (and the boxes lighting up) only starts once the sidebar's sequence is over: chapter laps,
  // MORE bullets, GET THE BOOK glow (the sequence starts at T.logo + 0.8 x sideIn and lasts MENU_SEQ ms; see tower-ready)
  // clicking a piece: once it has zoomed in, its chapter name fades in on it, holds, fades out; then the chapter's
  // description (desc in CHAPTERS) fades in, holds, fades out; then the camera flies through (ms; the name starts
  // 55% into the zoom). T.leaveHold (from the end of the zoom to the fly-through) is worked out from these
  T.capAfter=-350;   // when the fly-through starts, from the end of the description's fade-out (negative: it starts while the description is still fading out, as it begins to fade)
  T.capIn=350;T.capOut=350;T.nameHold=300;T.descHold=1200;T.capGap=80;   // nameHold: was 700; the 400 ms saved went to the description (ZOOM_STAY)
  T.nameAt=Math.round(T.leaveZoom*.55);   // after the zoom starts
  T.descAt=T.nameAt+T.capIn+T.nameHold+T.capOut+T.capGap;
  T.descStep=12;T.descFade=80;   // the description types in like the tagline: each letter fades in over 80 ms, 12 ms after the one before
  T.descType=Math.max(...Object.values(CHAPTERS).map(c=>c.desc.length))*T.descStep+T.descFade;   // (the longest one; the hold counts from there)
  // the fly-through (its usual T.leaveFly = 1200 ms) starts when half of the description has typed in
  T.leaveHold=Math.round(T.descAt+(T.descType-T.descFade)/2-T.leaveZoom);
  T.menuSeq=2750;   // (right as the GET THE BOOK glow starts)
  T.blinkAt=T.logo+T.sideIn*.8;   // the swell along the dotted lines starts as the nav has come in (it used to wait T.menuSeq longer, for the hidden sidebar's sequence)
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  // fly-in spring: damping ratio z (lower = more overshoot), natural frequency wn (rad/s), damped frequency w
  const SPRING=(()=>{const z=.55,wn=3.8;return {z,wn,w:wn*Math.sqrt(1-z*z)}})();
  const springK=ms=>{const s=Math.max(0,ms)/1000;return Math.exp(-SPRING.z*SPRING.wn*s)*Math.cos(SPRING.w*s)};
  const flyO=(i,t)=>{const t0=150+i*300;return t<t0?170:T.hover+(170-T.hover)*springK(t-t0)};   // a piece's offset on the way in (before bounces)
  // idle float: once the tower has formed, each piece (with its lines and caption) drifts gently up/down and left/right,
  // each on its own slow rhythm; it eases in over ~1 s
  // v677: on the end transition's rise, the drift and swing are gone by the time the pieces join (their usual RW_FLOAT calm-down
  // outlasts the rise, so the joined pieces were still drifting a few px apart)
  const ezCalm=()=>ez&&ez.top!=null&&rewind?1-eIO(clamp((ez.top-rewind.tau)/Math.max(1,ez.top-ezStop()))):1;
  const FLOAT={x:3,y:4.5,px:5.3,py:4.1};   // amplitude (px) and period (s) of the drift
  // seed: a number that gives each floating thing its own rhythm; k scales the amplitude
  const qP=P=>REC&&REC.loop?REC.loop/Math.max(1,Math.round(REC.loop/P)):P;   // (v728, record.js's tower loop: each drift period rounded so it divides the loop's length, REC.loop s, so the video loops seamlessly)
  const floatAt=(seed,t,k=1,t0=T.expl+T.explD,dur=1000,ease=eIO)=>{if(reduce)return [0,0];
    // during a rewind the drift isn't wound back along the timeline (it snapped back): it just calms down gently in
    // real time (RW_FLOAT ms) from wherever it was, so the pieces float back into the circle naturally
    const a=k*(rewind?ease(prog(rewind.clk0,t0,dur))*(1-eIO(clamp((performance.now()-rewind.at)/RW_FLOAT)))*ezCalm():ease(prog(t,t0,dur))),s=performance.now()/1000;
    return [a*FLOAT.x*Math.sin(2*Math.PI*s/qP(FLOAT.px*(1+.13*Math.sin(seed*7.1)))+seed),a*FLOAT.y*Math.sin(2*Math.PI*s/qP(FLOAT.py*(1+.11*Math.cos(seed*5.3)))+seed*1.37)]};
  const SWING=20,SWING_T=.9,SWING_BACK=1.1;   // px: how far the pieces swing on to the right as the sidebar comes to rest; s: the push out; s: the glide back
  const BOX_SWING=1.15,BOX_SWING_LAG=180;
  const SWAY_TAIL=700;   // ms the fall's sway carries on past the landing, dying away while the idle drift swells in (was 250)
  const SWAY_LEAD=300;   // ms before its landing that a falling piece starts to sway: it floats down straight and only swings once it's nearly in its spot (it used to sway through the whole fall)
  const SWAY_PER=2600,SWAY_AMP=.45;   // the landing sway's rhythm (ms per cycle) and its strength (share of DROP_SWAY)
  const DROP_SWAY={x:9,y:1.5,r:2.2};   // (side to side was 16 px: too much; up and down was 5 px: the bob reversing against the fall looked like the piece hitting something)   // how far pieces sway while floating down into the tower: px across, px up/down, degrees
  const ALT_FLOAT=.4;   // alternate look (names on the pieces): the pieces' idle drift is 40% of the usual
  const PIECE_FLOAT_X=2.5;   // the pieces drift further left/right than the boxes: 2.5x FLOAT.x (about ±7.5 px)
  // each piece's idle drift starts as it lands (overlapping the end of its fall's sway, picking up quickly), so the
  // pieces never stand still between floating down and drifting
  // the hand-over from the fall to the idle drift: the drift starts LAND_LEAD ms before the fall ends and swells in over
  // LAND_IN ms on a soft in-out curve (it was 350 ms before / 700 ms with a quick start, which made a visible jolt as
  // the falling piece switched to drifting); meanwhile the fall's own sway dies away, so one blends into the other
  const LAND_LEAD=1400,LAND_IN=3500;
  const landAt=p=>T.expl+T.split+T.stage(p.order)+T.dropD-LAND_LEAD;
  // when the sidebar finishes sliding in, the pieces carry on to the right a little (momentum), then swing back:
  // each a touch later than the one above it (SWING px; wide screens only, where the tower moves with the sidebar)
  const swingOf=(p,t,lag=0)=>{if(reduce||isNarrow()||!document.getElementById("sidebar").offsetWidth)return 0;   // (no swing while the sidebar is hidden: nothing pushes the tower)
    const t0=T.logo+T.sideIn*.55+p.order*70+lag;
    // during a rewind the swing isn't played backwards: one already under way just finishes in real time
    // (and it calms down within RW_FLOAT ms, like the drift, so nothing is left of it when the circle opens)
    let tt=t,rk=1;if(rewind){if(rewind.clk0<t0)return 0;tt=swayClk;rk=1-eIO(clamp((performance.now()-rewind.at)/RW_FLOAT))*ezCalm()}
    const u=(tt-t0)/1000;
    // one smooth bump: eases out to the right over SWING_T s (soft start, soft stop), then glides back slowly
    // (a long soft return, no swing past its spot)
    if(u<=0||u>SWING_T+4)return 0;
    const k=u<SWING_T?Math.sin(Math.PI/2*u/SWING_T)**2:Math.exp(-(((u-SWING_T)/SWING_BACK)**2));
    return SWING*openAmt()*k*rk};
  const floatOf=(p0,t)=>{const p=p0,f=floatAt(p.order*1.9,t,1,landAt(p),LAND_IN,eIO),d=t>=T.expl&&!reduce&&!freeLay&&!ezRun?dropSway(p,t):{x:0,y:0},dk=1;
    // (+ the tug from its box through the line, ROPE)
    const ak=altLook?ALT_FLOAT:1;f[0]*=ak;f[1]*=ak;   // alternate look: a calmer drift
    const own=1;
    return [f[0]*PIECE_FLOAT_X+own*((p0.qx||0)+(p0.lpx||0))+d.x*dk+swingOf(p0,t),f[1]+own*((p0.qy||0)+(p0.lpy||0))+d.y*dk]};   // (+ the sticky pull, + the sway while floating down)   // (+ the sticky pull)          // a piece
  // (+ the same swing as its piece, a moment later and a touch further, like inertia: BOX_SWING_LAG ms, BOX_SWING x)
  const floatBox=(p,t)=>{const f=floatAt(p.order*1.9+3.3,t,1+BOX_FLOAT*clamp(p.bh||0),landAt(p),LAND_IN,eIO);return [f[0]+BOX_SWING*swingOf(p,t,BOX_SWING_LAG),f[1]]};     // its caption box: its own, independent drift (wider while hovered)
  // a dotted line between two floating ends: dots ~9 px apart, each placed along the line plus its own tiny drift
  // n = number of gaps: fixed per line (from its resting length), so dots never get added/removed while it floats
  const dotLine=(x1,y1,x2,y2,frac,seed,t,n)=>{n=Math.max(1,n);
    // blink: like a "loading" indicator, a swell runs along the line from its start (by the piece) to its end, one dot
    // after another, then starts again (each line slightly out of step with the others)
    const on=blinkOn(t),w=blinkPos(seed);
    for(let i=0;i<=n*frac;i++){const u=i/n,[jx,jy]=floatAt(seed+i*.83,t,.3),b=on*dotBK*Math.max(0,1-Math.abs(u-w)/BLINK.width);
      ctx.beginPath();ctx.arc(lerp(x1,x2,u)+jx,lerp(y1,y2,u)+jy,DOT_R*dotK*(1+BLINK.grow*eIO(b)),0,7);ctx.fill()}};
  const eGlow=bez(.5,0,.6,1);   // the glows' soft ease in
  const BLINK={period:2.4,width:.14,grow:.9,glow:.28,glowIn:.15,glowUp:.4};   // glowUp: how long the piece's glow eases in (share of the run); glowIn: how long the box's eases in after the swell reaches its last dot   // glow: how long the piece's and the box's glows last, as a share of the run (a gradual fade in and out; was the swell's width, .14)
  let dotBK=1;   // how much the swell shows on the line being drawn (0 for a locked chapter: its dots stay still)
  let dotK=1;   // dot size factor (the clicked piece's line zooms with the camera)
  const BOX_GROW=.12;
  const TURN_EASE=8;   // how quickly a hovered piece turns flat and back (lower = slower, softer)
  const LEAVE_DRIFT=0;   // (was 48: removed; the clicked piece keeps only its normal idle drift)   // px: how far the clicked piece floats around while it zooms in (grows from 0)
  // the fly-through into the chapter page is switched off for now (all its code is still there: set this to true to bring it
  // back). Instead the zoomed-in piece holds with its name, description and a GET THE BOOK button under them, until it's
  // clicked again (or Esc), or ZOOM_STAY ms after everything has appeared (counted again after the button is hovered);
  // then the text and button fade (BACK_TXT ms) and the camera zooms back out to the tower while everything else fades
  // back in (BACK_D ms)
  const OPEN_EASE=bez(.25,0,.3,1);   // the zoom in on a clicked piece: a quicker start than the soft in-out (eIO), and a soft finish
  const CLICK_AFTER=0;   // a click's zoom starts once the hover's turn + shrink is this far along: right away (within a frame), the turn happening during the zoom (was .75; .25, .5 and .97 were tried)
  const FLY_THROUGH=false,ZOOM_STAY=400,BACK_TXT=300,BACK_D=1100;
  const backP=now=>leaving&&leaving.back?eIO(prog(now,leaving.back.at+BACK_TXT*.5,BACK_D)):0;   // 0..1: zooming back out
  const backTxt=now=>leaving&&leaving.back?1-eIO(prog(now,leaving.back.at,BACK_TXT)):1;   // the text and button fading
  const NAV_OUT=400;   // a click: how long the top-left nav + tagline take to fade out (from the click)
  const zoomBack=()=>{if(leaving&&!FLY_THROUGH&&!leaving.back&&!leaving.pend&&zoomedIn()){leaving.back={at:performance.now()};
    // the next chapter's line stays still while it brightens, and its sequence starts from the beginning right as it unlocks
    // (when the zoom back out ends); shifting it only at that moment made its dot jump back to the start
    if(GAME&&!gameFree&&gameAt<ORDER.length-1){const np=pieces.find(q=>q.id===ORDER[gameAt+1]);
      if(np){shiftSeed=np.order*5+1;blinkShift=swayClk+BACK_TXT*.5+BACK_D-T.blinkAt-np.order*.1*BLINK.period*1000}}}};
  // a click (or Esc) only sends the piece back once it has turned flat and the zoom in has finished (reversing mid-move made it glitch)
  const zoomedIn=()=>{const p=pieces.find(q=>q.id===leaving.id);return performance.now()>=leaving.at+BACK_D&&(!p||p.h>.97)};
  const LEAVE_FADE=450;   // ms: how long everything but the clicked piece takes to fade out
  const FLY_Z=16,FLY_EASE=7.5;   // FLY_EASE: the fly-through's speed grows exponentially at this rate (higher = slower start, harder rush at the end)   // how much further the camera zooms while flying through a clicked piece
  const BOX_EASE=5.5;
  // sticky boxes: how far the box follows the cursor (share of the cursor's distance, eased off toward max px),
  // the distance at which it lets go, and how it moves (follow: quick, no overshoot; back: a soft spring, slight sway)
  const STICK={pull:.6,max:46,pullY:.9,maxY:70,detach:110,wFollow:8,wBack:7,zBack:.6};   // pullY/maxY: up and down (stronger: the box is short, so the cursor would leave it almost at once)
  // the line between a piece and its box: px of slack before it tugs, how hard it tugs, how weakly the tugged one is
  // pulled home (low gravity), and how quickly its drift dies down
  const ROPE={slack:14,pull:.3,home:2.5,damp:2.2,boxSlack:4,boxPull:18};   // boxSlack/boxPull: a dragged piece tugs its box along sooner and harder
  // (pull: how hard a box tugs its piece; weak, because the piece is the heavy one: even a box pulled all the way only
  //  moves its piece about 6-8 px, less than dragging the piece itself, ~16 px. It was 8, which moved it ~60 px)
  // dragging (press and hold on a piece or a box, then move): exactly the stickiness (PSTICK for pieces, STICK for boxes:
  // same pull, same rubber band), only it doesn't let go while the button is held and reaches a bit further (its max
  // x DRAG_MORE); on release it springs back like a sticky one that lets go (same spring, same sway, same rope)
  const DRAG_MORE=1.3;
  const PSTICK={pull:.15,max:12,detach:80,wFollow:12,wBack:6,zBack:.6};   // the same for the pieces (measured from where the cursor first touched)   // how quickly a caption box grows / shrinks on hover (lower = slower, longer ease-out)
  const BOX_FLOAT=1.2;   // a hovered caption box drifts 2.2x as far as usual (eases in and out with the hover)   // hovering a caption box grows it by 12% (on its own; the piece doesn't react, the box isn't a link)
  const LIT=.6;   // how much lighter the box outline gets when the swell arrives (0 = chapter color, 1 = white)
  const LIT_FILL=.65;   // how far the box's fill moves toward its glow color at the peak (1 = fully that color)
  const GLOW_L=90;   // the glow inside a lit box: the chapter color's own hue and saturation at this lightness (HSL L, %)
  // the chapter color with its HSL lightness set to L (same hue and saturation), as hex
  const withL=(hex,L)=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l0=(mx+mn)/2;
    const S=d?d/(1-Math.abs(2*l0-1)):0,H=d?(mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4)*60:0,l=L/100,c=(1-Math.abs(2*l-1))*S,x=c*(1-Math.abs((H/60)%2-1)),m=l-c/2;
    const [R1,G1,B1]=H<60?[c,x,0]:H<120?[x,c,0]:H<180?[0,c,x]:H<240?[0,x,c]:H<300?[x,0,c]:[c,0,x];
    return "#"+[R1,G1,B1].map(v=>Math.round((v+m)*255).toString(16).padStart(2,"0")).join("")};
  // (during a rewind it isn't wound back along the timeline: it fades out in real time, like the drift)
  const blinkOn=t=>reduce?0:rewind?eIO(prog(rewind.clk0,T.blinkAt,250))*(1-eIO(clamp((performance.now()-rewind.at)/RW_FLOAT))):eIO(prog(t,T.blinkAt,250));
  // (clocked from T.blinkAt, so the first swell leaves each piece right away, top line first, each a touch after the one above)
  let blinkShift=0,shiftSeed=-1;   // ms: moves the blink's clock for one line (shiftSeed) so the next chapter's sequence starts from its beginning just as it unlocks
  const bShift=seed=>seed===shiftSeed?blinkShift:0;
  const blinkPos=seed=>{const x=(swayClk-T.blinkAt-bShift(seed))/1000/BLINK.period-(seed-1)/5*.1;if(x<0)return -1;
    const m=Math.max(BLINK.width,BLINK.glowUp,BLINK.glowIn+BLINK.glow);return (x%1)*(1+2*m)-m};   // (the run starts and ends far enough past the line's ends for the glows to fade in and out fully)   // (-1: this line's first swell hasn't left yet)   // where the swell is (0 = start, 1 = end)
  // how much the swell is "arriving" at the end of the line right now (0–1): lights up the caption box's outline
  const blinkEnd=(seed,t)=>{const d=blinkPos(seed)-1;return blinkOn(t)*(d<0?0:d<BLINK.glowIn?eGlow(d/BLINK.glowIn):eIO(Math.max(0,1-(d-BLINK.glowIn)/BLINK.glow)))};   // (the box: it starts lighting up as the swell reaches the line's last dot and eases in softly over BLINK.glowIn, then fades out gradually, BLINK.glow)   // seconds per pass, how many of the dots swell at once (share of the line), how much they grow
  const blinkStart=(seed,t)=>{const d=blinkPos(seed);return blinkOn(t)*(d<0?eGlow(Math.max(0,1+d/BLINK.glowUp)):eIO(Math.max(0,1-d/BLINK.glow)))};   // (eases in softly over BLINK.glowUp before the swell leaves, then fades out over BLINK.glow)   // the swell at the start of the line (by the piece): the piece's glow
  const DOT_R=1.8;   // dot radius (px)
  const LAB_W=1440,LAB_MIN=.6,LAB_DOT=.5;   // the labels beside the pieces (dotted lines + caption boxes) shrink in proportion to the window's width below LAB_W px, down to LAB_MIN of their size (labK in frame()); the pieces don't   // LAB_DOT: the dots shrink at this share of the labels' rate (at 60% labels, 80% dots)

  // final tower layout (computed once)
  const TH=Math.acos(1/Math.sqrt(3)),cTf=Math.cos(TH),sTf=Math.sin(TH),cPf=Math.SQRT1_2,sPf=Math.SQRT1_2;
  const outline=(()=>{const pts=[];let cx=0,cy=0;for(const o of ops){
    if(o[0]==="M"||o[0]==="L"){cx=o[1];cy=o[2];pts.push([cx,cy])}
    else if(o[0]==="Q"){for(let i=1;i<=6;i++){const u=i/6;pts.push([(1-u)**2*cx+2*u*(1-u)*o[1]+u*u*o[3],(1-u)**2*cy+2*u*(1-u)*o[2]+u*u*o[4]])}cx=o[3];cy=o[4]}
    else{for(let i=0;i<=30;i++){const g=lerp(o[1],o[2],i/30);pts.push([R*Math.cos(g),R*Math.sin(g)])}cx=R*Math.cos(o[2]);cy=R*Math.sin(o[2])}}
    return pts})();
  const cen=outline.reduce((a,q)=>[a[0]+q[0]/outline.length,a[1]+q[1]/outline.length],[0,0]);   // middle of a piece (pivot for hover)
  // true center of the piece's area (the point average above leans toward the densely sampled curve): narrow-screen labels sit here
  const areaCen=(()=>{let A=0,x=0,y=0;for(let i=0;i<outline.length;i++){const [x0,y0]=outline[i],[x1,y1]=outline[(i+1)%outline.length],c=x0*y1-x1*y0;A+=c;x+=(x0+x1)*c;y+=(y0+y1)*c}
    return [x/(3*A),y/(3*A)]})();
  const TOWER_FB=.93;     // scale of the back piece (purple) in the tower
  const TOWER_FRONT=.89;  // scale of the front piece (green): a bit smaller, its curved front wall makes it look bigger
  const HOVER_GROW=-.34;   // (was -.28)   // hovered piece: turns flat to face the viewer and scales by this much (negative = shrinks, so the taller flat view stays on screen)
  const LABEL_GROW=0;     // hovered piece's label line extension (0 = the caption box stays put on hover)
  const scr=(x,y)=>[cPf*x-sPf*y,cTf*(sPf*x+cPf*y)];
  pieces.forEach(p=>{
    const al=p.k*Math.PI/2,c=Math.cos(al),n=Math.sin(al);
    p.poly=outline.map(([x,y])=>scr(x*c-y*n,x*n+y*c));
    p.cpoly=p.poly.slice();   // the piece as part of the closed circle (no tower slide or shrink): the game-done layout (freeLay)
    // side-on pieces (orange, yellow) only reach the axis with their rounded center corner, which stops short of it:
    // slide them sideways in the tower so that corner's tip sits exactly on the axis
    p.ox=0;const [dx,dy]=p.dir;
    if(dx!==dy){let q=p.poly[0];for(const A of p.poly)if(Math.abs(A[0])<Math.abs(q[0]))q=A;
      const sh=-q[0];p.ox=sh/(cPf*(dx-dy));p.poly=p.poly.map(([x,y])=>[x+sh,y])}
    // front and back pieces (green, purple) look bigger than the side-on ones in the 3D view: draw them a bit smaller in the tower
    p.ts=dx===dy?(p.id==="language"?TOWER_FRONT:TOWER_FB):1;
    if(p.ts!==1){const [qx,qy]=scr(cen[0]*c-cen[1]*n,cen[0]*n+cen[1]*c);p.poly=p.poly.map(([x,y])=>[qx+(x-qx)*p.ts,qy+(y-qy)*p.ts])}
    const ys=p.poly.map(q=>q[1]);p.lo=Math.min(...ys);p.hiTop=Math.max(...ys);p.hi=p.hiTop+H*sTf;
  });
  { // stack the pieces so no two share any horizontal strip of the screen
    let cur=0;const ord=[...pieces].sort((A,B)=>A.order-B.order);
    for(const p of ord){p.zf=(p.lo-cur)/sTf;cur=p.hi-sTf*p.zf+T.gap}
    const mean=pieces.reduce((s,p)=>s+p.zf,0)/4;pieces.forEach(p=>p.zf-=mean);
    ord[0].zf-=T.topDrop/sTf;   // the top piece sits a little closer to the rest of the stack (visual balance)
    T.Z=ord.map(p=>p.zf);   // final height of each tower level, top first
    T.Zlift=T.Z[0]+T.lift/sTf;   // the circle rises a little above the top level, so the top piece floats down too
    T.top=Math.min(...pieces.map(p=>p.lo-sTf*p.zf));T.bot=Math.max(...pieces.map(p=>p.hi-sTf*p.zf));
    T.Zc=H/2-(T.top+T.bot)/2/sTf;   // the game done (freeLay): the height at which the whole closed circle sits in the middle of the screen
    // its captions: each line starts at its piece'"'"'s rightmost point on the circle; the boxes stand in one column to the right
    pieces.forEach(p=>{const ys=[],P=p.poly;
      for(let j=0;j<P.length;j++){const A=P[j],B=P[(j+1)%P.length];
        if(Math.abs(A[0])<1e-6)ys.push(A[1]);
        if(A[0]*B[0]<0)ys.push(A[1]+(B[1]-A[1])*(-A[0])/(B[0]-A[0]))}
      // pieces that only reach the axis at their (now rounded) center corner don't cross it: use the corner's tip
      if(!ys.length){let q=P[0];for(const A of P)if(Math.abs(A[0])<Math.abs(q[0]))q=A;ys.push(q[1])}
      p.axLo=Math.min(...ys);p.axHi=Math.max(...ys)+H*sTf});
    let mx=0;pieces.forEach(p=>p.poly.forEach(q=>mx=Math.max(mx,Math.abs(q[0]))));T.colX=mx+170;T.halfW=mx;
    T.minX=Math.min(...pieces.map(p=>Math.min(...p.poly.map(q=>q[0]))));   // left edge of the tower (for centering it with its labels)
    // centre of each piece's top face, for labels on small screens
    pieces.forEach(p=>{let sx=0,sy=0;p.poly.forEach(q=>{sx+=q[0];sy+=q[1]});p.mid=[sx/p.poly.length,sy/p.poly.length-sTf*p.zf]});
    ord.forEach((p,i)=>{
      let e=p.poly[0];for(const q of p.poly)if(p.right?q[0]>e[0]:q[0]<e[0])e=q;
      p.lab={x:e[0],y:e[1]+H*sTf/2-sTf*p.zf};p.li=i;
      // the opposite side: a matching line runs from the piece's other extreme to the edge of the screen
      let f=p.poly[0];for(const q of p.poly)if(p.right?q[0]<f[0]:q[0]>f[0])f=q;
      p.lab2={x:f[0],y:f[1]+H*sTf/2-sTf*p.zf};
    });
  }

  // fly-in with momentum: each piece comes in already moving, carries on a little past its spot, and if it reaches a
  // neighbour it bounces back off it (pieces never overlap: the gap between two neighbours is about the sum of their
  // offsets); then it springs back, settles, and bobs gently until the lock. Its tilt wobbles out the same way.
  // the four pieces flying in are simulated together once (springs pulling each to its hovering spot, gentle collisions
  // between neighbours: the gap between two neighbours is about the sum of their offsets, so they touch when it reaches
  // 0, exchange a soft push and drift apart — each pair touches at most once, nothing overlaps), then replayed by time
  let traj=null;const TDT=4;
  // how close two neighbors can get without the tab of one cutting into the notch of the other: the seam between
  // two neighbors is the profile h(y) of the top-left piece's right edge (0 along the straight part, out to d at the tab);
  // when the two pieces sit at different offsets they're also shifted along the seam by the difference, so the tab needs
  // more room. SEAM[D] = the extra gap needed when the offsets differ by D (0 when level, up to the full tab depth d)
  const SEAM=(()=>{const h=new Float32Array(R+1),pts=[[0,-R+ro]];let [x,y]=pts[0];
    for(const o of ops.slice(1,10)){if(o[0]==="L"){x=o[1];y=o[2];pts.push([x,y])}
      else for(let s=1;s<=40;s++){const u=s/40,v=1-u;pts.push([v*v*x+2*u*v*o[1]+u*u*o[3],v*v*y+2*u*v*o[2]+u*u*o[4]])}
      if(o[0]==="Q"){x=o[3];y=o[4]}}
    for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i];
      for(let Y=Math.floor(-y0);Y>=Math.ceil(-y1);Y--)if(y1>y0&&Y>=0&&Y<=R)h[Y]=Math.max(h[Y],lerp(x0,x1,clamp((-Y-y0)/(y1-y0))))}
    const G=new Float32Array(R+1);
    for(let D=0;D<=R;D++){let m=0;for(let u=0;u+D<=R;u++)m=Math.max(m,h[u+D]-h[u],h[u]-h[u+D]);G[D]=m}
    return G})();
  const seamGap=(oi,oj)=>oi+oj-SEAM[Math.min(R,Math.round(Math.abs(oi-oj)))];   // the real gap between two neighbors
  // after its one touch (or, if it never meets a neighbor, after its first swing past its spot) a piece switches to CALM:
  // a slow, heavily damped glide into its hovering spot, with no further swinging, so it never comes back for a second touch
  const CALM={z:1.3,wn:3.6};
  // the touch itself: within CUSHION units of each other two neighbors brake (the gap can close at most at
  // gap / CUSH_T units per second), so they ease in and stop KEEP units short of each other (they never touch), then glide to their spots
  const CUSHION=60,CUSH_T=.13;
  const KEEP=12;   // the pieces never touch: two neighbors always stay at least this far apart (in piece units)
  const simulateFly=()=>{const N=pieces.length,o=Array(N).fill(170),v=Array(N).fill(0),on=Array(N).fill(false),calm=Array(N).fill(false),out=pieces.map(()=>[]);
    const dt=TDT/1000,pairs=[];
    pieces.forEach((p,i)=>{const j=pieces.findIndex(q=>q.k===(p.k+1)%4);pairs.push({i,j})});
    for(let t=0;t<=T.lock+TDT;t+=TDT){
      for(let i=0;i<N;i++)if(!on[i]&&t>=150+i*300){on[i]=true;v[i]=-SPRING.z*SPRING.wn*(170-T.hover)}   // arrives already moving in
      for(let i=0;i<N;i++)if(on[i]){const {z,wn}=calm[i]?CALM:SPRING;
        v[i]+=(-wn*wn*(o[i]-T.hover)-2*z*wn*v[i])*dt;o[i]+=v[i]*dt;
        if(!calm[i]&&o[i]<T.hover&&v[i]>=0)calm[i]=true}   // reached the bottom of its swing
      for(const P of pairs){const {i,j}=P;if(!on[i]||!on[j])continue;
        const g=seamGap(o[i],o[j])-KEEP;   // measured from KEEP units out
        if(g<CUSHION){const close=-(v[i]+v[j]),lim=Math.max(0,g)/CUSH_T;   // closing faster than the cushion allows: brake both
          if(close>lim){const b=(close-lim)/2;v[i]+=b;v[j]+=b}
          if(g<0){const f=Math.min(-g,2)/2;o[i]+=f;o[j]+=f}   // never actually overlap (tiny nudge apart, no kick)
          calm[i]=calm[j]=true}}
      for(let i=0;i<N;i++)out[i].push(o[i])}
    return out};
  function fly(p,i,t){const t0=150+i*300,e=eOut(prog(t,t0,650));
    if(!traj)traj=simulateFly();
    const tr=traj[i],x=Math.max(0,t)/TDT,n=Math.min(tr.length-2,Math.floor(x));
    let o=lerp(tr[n],tr[n+1],Math.min(1,x-n));
    // the tilt straightens out as the piece comes in and is fully gone by the time it reaches its hovering spot,
    // (30 units before that), so a piece is always straight when it meets a neighbor (a tilted piece would cut into it)
    let rot=p.rot*clamp((o-T.hover-30)/(170-T.hover-30));
    if(!reduce){const d=1-prog(t,T.lock-350,350),a=d*prog(t,t0+1400,800),q=t/1000+p.order*1.3;   // idle bob while hovering apart
      o+=a*2*Math.sin(q*1.7);rot+=a*.5*Math.sin(q*1.3+1)}
    return {o,rot,sc:lerp(.9,1,e),al:eOut(prog(t,t0,600))}}
  // while a piece floats down into the tower it sways: a sideways drift (px) and a slight tilt (deg), each piece with
  // its own rhythm and direction, swelling in the middle of its fall and gone by the time it settles (DROP_SWAY);
  // it only starts once that piece has come apart from the others (the stage after its own, when the pieces below it
  // let go of it; the last two at the last stage), not while it's still floating down joined to them (it used to start for all at once)
  function dropSway(p,t){const b=T.expl+T.split+T.stage(p.order)+T.dropD,a=Math.max(T.expl+T.split+T.stage(Math.min(p.order+1,3)),b-SWAY_LEAD),f=clamp((t-a)/(b-a+(rewind&&!rewind.v0?0:SWAY_TAIL)));   // (the sway runs from SWAY_LEAD before the landing to SWAY_TAIL after it)   // (rewinding from rest: no tail past the landing, so a piece doesn't sway before it lifts; the sway swells as it rises)
    if(f<=0||f>=1)return {x:0,y:0,r:0};
    if(rewind&&flyOut)return {x:0,y:0,r:0};   // the game's own replay (after the 4th chapter, or SKIP TO END): the pieces rise straight up, no sway
    // (how strong it is follows the piece's place in its fall; its side-to-side rhythm runs on real time (swayClk), so it
    // keeps going forward instead of playing backwards during a rewind)
    const fs=Math.min(p.order+1,3),sep=Math.abs(T.Z[fs]-T.Z[fs-1])*splitDown(prog(t,T.expl+T.split+T.stage(fs),T.dropD)),   // how far it has come apart from the piece it split from
      env=SWAY_AMP*Math.sin(Math.PI*f)**1.5*eIO(clamp((sep-H)/H)),sd=p.order*2.37+1.1,   // (no sway until it has dropped one piece thickness clear of that piece, then it swells in over the next thickness, so it never sways into it)
      q=(swayClk-a)/SWAY_PER*Math.PI*2;   // (a fixed, slow rhythm: squeezed into the short window near the landing, it wobbled too fast)
    return {x:DROP_SWAY.x*env*Math.sin(q*(1.1+.25*Math.sin(sd))+sd),y:DROP_SWAY.y*env*Math.sin(q*(1.6+.3*Math.cos(sd))+sd*1.7),
      r:DROP_SWAY.r*env*Math.sin(q*(.9+.2*Math.cos(sd*1.3))+sd*.6)}}
  function pieceState(p,i,t){
    const [dx,dy]=p.dir,t0=150+i*300;let o,rot=0,sc=1,al=1,z=0,ts=1;
    if(fromCircle&&t<T.lock)o=0;   // coming back from another page: the circle is already closed
    else if(openMode&&t<T.lock)o=oOpen();   // (the same soft ease as when the pieces close up; started while still tilting back)   // replay: the closed circle opens up (then closes from T.lock)
    else if(t<T.lock){const f=fly(p,i,t);o=f.o;rot=f.rot;sc=f.sc;al=f.al}
    else{
      // closing: the gap between the pieces eases shut (no overshoot), while the circle already tilts and rises
      // (it starts from wherever the fly-in left it, so a piece still settling doesn't jump)
      const f0=fromCircle?null:openMode?{o:flyOut?oOpen():T.hover,rot:0}:fly(p,i,T.lock),c=1-eSoft(prog(t,T.lock,T.snap))*1,kr=rewind?0:1;
      o=f0?f0.o*c*kr:0;rot=f0?f0.rot*c*kr:0;   // (closes up while rewinding)
      if(FO()&&openMode)o=oOpen();   // (the game's own replay: the pieces don't close again, they've flown off)
      if(rewind&&openAt)o=oOpen();   // replay: already coming apart before it's flat
      if(t>=T.expl&&!freeLay&&!ezRun){   // (the game done: no rise or break-down, the circle stays flat and comes apart)
      // tower build, top to bottom: the assembled circle rises to where the top piece ends up,
      // then splits one level at a time; the pieces below each split move down together, the last piece lands last
      // stage 0: all four float down from the raised height to the top level (the top piece stays there);
      // stage k: the pieces below level k-1 float on down to level k
      const EB=eSoft,Z=T.Z,drop=k=>(k?splitDown:floatDown)(prog(t,T.expl+T.split+T.stage(k),T.dropD));   // (k = 0: all four float down together)
      z=T.Zlift*(ez&&ez.top!=null?1:EB(prog(t,T.expl,T.riseD)))+(Z[0]-T.Zlift)*drop(0);   // (v676: the end transition's rise keeps the lift complete, so the pieces only move up; unwinding it made the joined circle sink as it closed)
      {
      for(let k=1;k<=p.order;k++)z+=(Z[k]-Z[k-1])*drop(k);
      if(p.order<3)o+=p.ox*drop(p.order+1);   // side-on pieces slide onto the axis once they've split off
      ts=lerp(1,p.ts,drop(Math.min(3,p.order+1)));   // green / purple shrink to their tower size once fully split off
      }
      }
    }
    if(t>=T.expl&&!reduce&&!freeLay&&!ezRun){const d=dropSway(p,t);rot+=d.r}
    let fx=0,fy=0;if(FO()&&openAt&&(openMode||rewind)){const f=fallApart(p);o=f.o;rot=f.rot;sc*=f.sc;al*=f.al}   // the game's own replay: the circle falls apart (FALL)
    return {o,rot,sc,al,z,dx,dy,t0,ts,fx,fy};
  }

  // state
  let ezOff=null;   // END_ZOOM: the real pieces' offsets from the joined circle, copied by the pattern's other circles
  // END_OUT: after the end transition the pattern keeps zooming out slowly (to END_Z) while everything fades to the plain page
  // over END_OUT_D ms (more and more, fainter and fainter circles); the title fades in END_TITLE_AT ms in, over END_TITLE_IN
  // v669: ONE zoom out: from the rise's start (ezZ.t0) the camera zooms out on a log scale, Lz = Dt * (time / EZ_ZT)^EZ_P (a gradual
  // start that keeps speeding up), from the tower's circle (Z0 = S / gP) through the pattern's size (Z = 1, where the real circle
  // lines up, ezZ.tLine) on to END_Z; from Z = 1 on, everything fades to the page (endK); the title fades in once the fade is
  // END_TITLE_K of the way (ezTitleAt), over END_TITLE_IN
  let ezShownAt=0,ezZ=null,ezTitleAt=0,ezSettleAt=0;const END_Z=.2,EZ_ZT=10000,EZ_ZIN=300,EZ_P=1.6,EZ_A=1,EZ_Q=7,END_TITLE_K=.45,END_TITLE_IN=1200,END_CREDIT_IN=400,END_CREDIT_GAP=.4;   /* v702: was 700 / .6 */let endShift=0;   // (END_CREDIT_GAP: from the title's last baseline to the credit's capitals, x the title's size)
  const EZ_SLOW=.65,EZ_SLOW_IN=1500;   // v709: from the line-up (ezZ.tLine) the zoom eases down to EZ_SLOW of its speed over EZ_SLOW_IN ms (so the title, which waits for the line-up, isn't later)
  const ezWarp=n=>{const L=ezZ.tLine;if(!L||n<=L)return n;const d=n-L,R=EZ_SLOW_IN,c=1-EZ_SLOW;return L+(d<R?d-c*d*d/(2*R):d-c*(d-R/2))};
  const ezLz=n=>{if(!(ezZ&&ezZ.D1))return 0;n=ezWarp(n);const u=clamp((n-ezZ.t0)/EZ_ZT);return ezZ.Dt*(EZ_A*Math.pow(u,EZ_P)+(1-EZ_A)*Math.pow(u,EZ_Q))};   // (v685: EZ_A of it on the gentle EZ_P curve, the rest on a steep EZ_Q one, so it ramps up harder toward the end)
  const END_FADE=8000,endF=()=>{const k=endK();return .55*k+.45*eIO(k)};   /* v707: the fade, gentler: half even, half eased (was eIO(endK()), steeper in the middle); 12 s, was 9 */ const endK=()=>!reduce&&ezZ&&ezZ.D1&&(ezShown||ez)?clamp((performance.now()-ezZ.t0)/END_FADE):0;   // (v703: by time from the zoom's start, over END_FADE ms (eased in and out where it's used), not by the zoom (which sped up, so the fade rushed at the end); was clamp(ezLz/ezZ.Dt), done with the 10 s zoom)   // (the fade runs over the whole zoom, gradually, not only from Z = 1)
  let drag=null,dragClick=false;   // drag: {p, k:"p" (piece) or "b" (its box), x0, y0, moved}
  let downReq=null;   // touch: a finger just went down, the drag starts next frame if it's on a piece
  let W=0,Hh=0,dpr=1,mouse=null,lastNow=performance.now(),start=0,raf=0,running=false;
  let leaving=null;   // {id, at, back: {at} while zooming back out, stay: last time the button was hovered}
  // the game: only one chapter can be opened at a time, in order (ORDER): the top piece first, and each one that has been
  // opened (and has zoomed back into place) unlocks the next. After the last one the replay runs on its own and it starts
  // over from the first. Locked chapters (piece, dotted line, caption box, name) are dimmed to LOCK_A and don't react to
  // hover, clicks or drags; the one to open pulses with a soft glow (GLOW_*).
  // Progress isn't kept: a reload starts from the first chapter again. GAME = false turns it all off.
  const SEAM_MID=0;   // the hole in the middle of the closed 3D circle (units): no walls are drawn showing through it (see the piece drawing in frame()); 0 = off: the middle shows its walls as they are (17 cleared it to the page background; undone)
  const ARROW={gap:2,len:19.5,head:8.25,w:3.15,round:.5,h:10,per:1100,alt:.75};   // the arrow above the chapter to open (px; per in ms)   // (sizes at the tower's size on a 1440 x 900 window; all of it, line width and bounce included, scales with the tower, k = S1 / sRef in frame(); alt is no longer used)
  const ABFLY={stag:70,inD:1000,turn:45,hold:150,outD:900,size:1.06,hole:20,lw:1.8};   // the About transition: ms between the pieces, each one's turn in, how far it turns (degrees, an eighth of a turn), the pause once closed, each one's turn back out, the closed circle's radius (share of half the screen's diagonal: past the corners, so it covers the screen), the filled gap in the middle (units), outline px
  const GAME=!REC,LOCK_A=.35,GLOW_PER=2200,GLOW_BLUR=8,GLOW_SPREAD=1.5,GLOW_A=1,GLOW_PASSES=2,GLOW_UP=.3,GLOW_TOP=.5,GAME_REPLAY=0;   // GLOW_*: the glow on the chapter to open (ms per pulse, blur at the peak in px, solid spread in px, strength at the peak)
  let gameAt=0;   // which chapter (index in ORDER) can be opened now
  let gameFree=false,freeNext=false;   // gameFree: the game is done (all four opened): every chapter can be opened, none dimmed, no glow, until the wordmark resets it
  let gameEnding=false;   // the 4th has zoomed back: the tagline scrambles and flashes (tagFinale, end of file) before the replay; nothing can be opened meanwhile
  let freeLay=false;let tagInDone=false;   // the game done: from the replay's turn-around on (until a reset's rewind is back at the circle): no labels, the faint falling circles pattern in the background (BG_*), the title BRAND / [DIS]ASSEMBLY + GET THE BOOK top left
  let tagResetDue=false;   // a reset from the game-done screen: the title goes back to "Four parts. / One brand." only once it's hidden (at the rewind's turn-around), not while it's still in the middle
  // the game's own replay (after the 4th chapter, flyOut): back at the flat circle, instead of opening a little and closing
  // again, the view flies through and the circle falls apart (below) (flyDist / FLY_D: from when the pieces flew straight out;
  // unused now); the end page then shows from the middle out (FREE_REVEAL)
  let flyOut=false,flyDist=2000;const FLY_D=600;   // (FLY_D was 1400 when the pieces flew off right away)
  // ... and the view flies in through the middle of the circle as it does (flyThru(), multiplying S): FT_Z x in all over FT_D
  // ms from when it starts coming apart, creeping in slowly and speeding up exponentially (like the chapter fly-through,  // FLY_EASE); the pieces start leaving FT_PIECES (50%; was 40%) of the way through, so they
  // leave as the fly-through rushes to its end
  const FT_Z=10,FT_D=2000,FT_PIECES=.5,FT_EASE=5;   // FT_EASE: like FLY_EASE, a little gentler, so the slow start still visibly moves
  const FO=()=>flyOut&&!END_ZOOM;   // the old end (fly-through, pieces flying off): only with END_ZOOM off
  const flyThru=()=>FO()&&openAt&&(openMode||rewind)?Math.pow(FT_Z,(u=>(Math.exp(FT_EASE*u)-1)/(Math.exp(FT_EASE)-1))(prog(performance.now(),openAt,FT_D))):1;
  const oOpen=()=>FO()?0:T.hover*eOpen(prog(performance.now(),openAt,T.openD));
  // ... and, FT_PIECES of the way through the fly-through, the circle comes apart like the title's fly-in played backwards
  // (fallApart(), FALL):   // last, FALL.stag apart; the fly-in's are 300 ms), each starting slowly and speeding away along its diagonal out to where
  // it flew in from (FALL.out = 170 units, the fly-in's start; easing eAway = the fly-in's eOut reversed in time), tilting
  // back to its fly-in tilt once it's 30 units out, shrinking to 90% and fading out over its last 600 ms, like the fly-in's
  // fade up. FALL.D: each piece's move, ms. (Before: each floated down off the bottom of the screen like the tower's
  // break-down; before that, each hinged off its outer corner and dropped; before that, all four flew out together.)
  const FALL={D:1000,stag:50,out:170,clear:1050,turn:1.75,turnAt:.3};let fallDist=3000;   // clear: ms after the first piece leaves until they've left the middle (the title waits for it)
  const eAway=bez(.6,0,.7,.65);   // (was bez(.8,0,.8,.2): it shot off at the end)   // FALL: D 1000 ms (was 700); stag 0: all four leave together (was 90, 180, 300); turn: each turns FALL.turn x its fly-in tilt as it goes, starting FALL.turnAt of the way through its move, once it has separated a little (was 1x, only from 30 units out)
  const fallApart=p=>{const i=pieces.indexOf(p),e=performance.now()-openAt-FT_D*FT_PIECES-(pieces.length-1-i)*FALL.stag;
    if(e<=0)return {o:0,rot:0,sc:1,al:1};
    const u=clamp(e/FALL.D),o=FALL.out*eAway(u);
    return {o,rot:p.rot*FALL.turn*eIO(clamp((u-FALL.turnAt)/(1-FALL.turnAt))),sc:lerp(1,.9,eAway(u)),al:eOut(clamp((FALL.D-e)/600))}};
  const pageWait=()=>flyOut&&openAt&&(openMode||rewind)&&performance.now()<openAt+FT_D*FT_PIECES+FALL.clear;   // (no longer used: the title and GET THE BOOK now show with the rest of the page, from the middle out)   // the end page's title and button only show once the pieces have left the middle (they're page text, on top of the canvas)
  // the end page: the background pattern, the grid, the title and GET THE BOOK show from the middle of the screen out, the
  // way the grid does on the first page (GRID_IN ms), starting FREE_REVEAL ms after the circle is flat (the pieces mid-flight)
  const eReveal=bez(.6,0,.9,.55);   // the end page's reveal from the middle out (pattern, grid, nav): a slow start, speeding up toward the corners (was eSoft: quick start, soft finish)
  const REV_EDGE=.5;   // the reveal's soft edge, as a fraction of the way from the middle to the corners: wide, so the middle and the edges come in more at the same time (was .2)
  const FREE_REVEAL=800,   // (was 1250; was 200, before the fly-through; now it starts about as the pieces fly off)
  freeT0=()=>T.lock-T.openD-T.openHold+FREE_REVEAL;
  // the end of the game (END_ZOOM; replaces the fly-through above, which is kept): the pieces rewind all the way to the flat
  // circle as in any replay (the words come back on it), part and close again in 2D, and only then does the circle tilt back
  // into 3D (EZ_TILT ms, no rise) while the view zooms out until it is the middle circle of the end page's falling pattern
  // (BG_*), the other circles coming into view around it; then the drops start and the title shows in the middle.
  // EZ_D: the zoom (ms, eIO, starting with the tilt); EZ_LEAD: ms after the switch until the rightmost column on screen
  // drops (the wave then runs right to left as usual, reaching the middle about 0.6 s later)
  const eZoom=bez(.42,0,.45,1);   // (now of the rise's progress itself, no square root: with the short ease-in the rise is steady)   // (applied to the square root of the rise's progress: the rise speeds up as it goes, so this spreads the zoom more evenly in time; was bez(.8,0,.35,1) of the progress itself, then .6, which left most of the zoom for the last moment)   // EZ_RISE: the zoom's curve along the rise: a long, slow start, then quick, then a soft landing (was eIO, which started too soon)
  const EZ_ZSTART=.38;   // (was .3; .08, .15, .25 before that)   // EZ_RISE: the zoom starts this far through the rise (the pieces start rising first)
  const EZ_PRE=-120;   // (v674: the main circle lets go 120 ms after it has fully assembled; was 80 before the rise's 93% point)   // (200 in v661, 280 in v658 and 350 were too early: it dropped ahead of the others)   // EZ_RISE: the wave starts this many ms earlier than it would to reach the middle column (the zooming circle's) exactly as the zoom ends (the time left is simulated ahead, so it's exact), so it drops straight through as it comes together (the whole wave starts that much earlier)
  const EZ_ZEND=1;   // (v674: the wave is timed to the rise's very end, the circle fully assembled and at rest; was .93)   // (was .6; now a longer, slower zoom that starts visibly sooner)   // EZ_RISE: the zoom out is done this far through the rise (the pieces finish assembling, small, in their spot in the pattern)
  const EZ_AFTER=100;   // EZ_RISE: the middle column (the zooming circle's) lets go this many ms after the circle has lined up with the rest (the zoom ends where the rise's last slow-down starts); EZ_EARLY (ms before the slow-down's end: 250, then 500, which dropped it before the rest) replaced it
  const EZ_FALL_W=.7;   // (now: the falling wave starts, from the rightmost column on screen, once the zoom is this far out; was .12 of a zoom that ran the whole rise)   // (was .25, .5 before that)   // EZ_RISE: the falling circles start once the zoom (following the rise) is this far along
  const EZ_RISE=true,EZ_DEC=300;   // (EZ_DEC was 350, 500 before that)   // EZ_RISE: the pieces rise straight into the closed 3D circle at the top (the rewind eases to a stop there, all four joined, over EZ_DEC ms of the timeline, ezStop) and the zoom out starts from there, as the rise slows; false: they rewind to the flat 2D circle, part and close, then tilt back into 3D while zooming out (EZ_TILT)
  const ezStop=()=>T.expl+T.split+T.stage(1);   // EZ_RISE: where the rise stops: the circle joined at the top
  const END_ZOOM=true,EZ_D=800,EZ_TILT=550,EZ_LEAD=0,EZ_FALL=.05,   // (were 1200 / 150 / .2)
  EZ_ROW=0,BG_SHIFT=1;   // BG_SHIFT: the whole falling pattern sits this many rows higher (whole grid squares), so the circle above the middle is one row up (EZ_ROW = -2 with no shift, two rows up, was too high)   // EZ_FALL: the falling circles start this far into the zoom (the rightmost column first, EZ_LEAD later), while the real circle is still on its way (if the wave reaches its column first, the real circle drops with it). EZ_ROW: the real circle ends up as the pattern circle this many rows from the middle (-2: the one above the middle, in the same column, so it rises into it and later falls from there; 0 = the middle)   // (were 1700 / 800, 2600 / 1400 before that)
  let ez=null,ezShown=false,ezW=0,ezRun=false;   // ezRun: from the flat circle's turn-around until the switch   // ez: {at} while the zoom runs; ezShown: the end page reached this way; ezW: the zoom's eased progress (0..1)
  // the loop each circle of the game-done background pattern runs (BG_*, loopAt()): the four pieces fall in one after
  // another, bottom piece first, each floating down into its place in the circle (the tower's own fall, floatDown); once the
  // last one is in, the circle holds, then comes apart the same way, bottom piece first, each falling on out (the same fall
  // mirrored: a slow start, quick at the end), while the next round is already falling in. LOOP_IN / LOOP_OUT: each fall in /
  // out; LOOP_STAG: between pieces; LOOP_HOLD: the closed circle; LOOP_GAP: a piece's wait between falling out and in. All ms.
  const LOOP_IN=1050,LOOP_OUT=1050,LOOP_STAG=200,LOOP_HOLD=600,   // (was 1600 / 1600 / 300 / 900)
  LOOP_GAP=0,LOOP_BACK=700;   // LOOP_BACK: on a reset, the pieces gather back into the circle over this long
  const LOOP_P=3*LOOP_STAG+LOOP_HOLD+LOOP_OUT+LOOP_IN+LOOP_GAP;   // one round
  let loopClk=0,labClk0=-Infinity;   // (labClk0, v700: loopClk when the end transition's wave started; the labels between the circles, see LAB_*)   // ms of the background loop played (paused while a piece is open, during a reset and with reduced motion)
  let bgColMin=-3;   // the leftmost column of circles on screen (half cells from the middle; set while the pattern draws)
  const BG_LAND=.75;   // the title's rescramble ends this far into the leftmost column's last drop (its soft landing looks settled before the drop's actual end)
  window.bgLoop=()=>({clk:loopClk,P:BG_HOLD+3*BG_STAG+BG_DROP,hold:BG_HOLD,dur:-bgColMin*BG_WAVE_X+3*BG_STAG+BG_DROP*BG_LAND});   // dur: from the middle column's drop starting to the leftmost column's last piece landing (the wave reaches the left side last)   // (the end page's title rescrambles in step with it: tagIn, end of file)
  const fallOut=u=>1-floatDown(1-u);
  // where a piece is in the loop: order (0 = top piece), clk (ms of the loop), dzIn / dzOut (how far above / below it starts
  // and ends, units), sd (a seed, so each circle sways on its own rhythm)
  const loopAt=(order,clk,dzIn,dzOut,sd0=0,still=false)=>{const b=3-order,P=LOOP_P,tau=((clk+3*LOOP_STAG)%P+P)%P,A=b*LOOP_STAG,keep=3*LOOP_STAG+LOOP_HOLD;   // b: 0 = the bottom piece, falls in and out first
    const s=((tau-(A-LOOP_IN))%P+P)%P;let z,f=-1;   // s: ms since this piece started falling in
    if(s<LOOP_IN){f=s/LOOP_IN;z=dzIn*(1-floatDown(f))}
    else if(s<LOOP_IN+keep)z=0;
    else if(s<LOOP_IN+keep+LOOP_OUT){f=(s-LOOP_IN-keep)/LOOP_OUT;z=-dzOut*fallOut(f)}
    else z=-dzOut;
    // the sway while falling: as the tower's (DROP_SWAY), swelling mid-fall and gone at both ends
    let x=0,r=0;if(f>0&&f<1&&!reduce&&!still){const env=Math.sin(Math.PI*f)**1.5,sd=order*2.37+1.1+sd0,q=performance.now()/(LOOP_IN+SWAY_TAIL)*Math.PI*2;
      x=DROP_SWAY.x*env*Math.sin(q*(1.1+.25*Math.sin(sd))+sd);r=DROP_SWAY.r*env*Math.sin(q*(.9+.2*Math.cos(sd*1.3))+sd*.6)}
    return {z,x,r}};
  const loopK=()=>rewind?1-eIO(prog(performance.now(),rewind.at,LOOP_BACK)):1;   // (a reset: everything gathers back into the circle)
  // the game done: the faint background pattern. Small circles in rows across the whole screen (every other row shifted half
  // a cell, like bricks), running as a conveyor: each circle comes apart, bottom piece first, and its pieces drop straight
  // down into the circle two rows below (through the gap in the row in between), no sway or drift (see frame()).
  // BG_CELL: about how wide a cell is (px; a whole number of cells fit across); BG_SIZE: circle width / cell width;
  // BG_ROW: row height / cell width; BG_A: strength (the colors mixed toward the page); BG_HOLD: a closed circle's hold;
  // BG_STAG: between the pieces letting go; BG_DROP: each drop (ms); BG_WAVE_X: the timing shifts this much (ms) per half
  // cell across, a slow wave. Shows from the middle out with the end page (freeT0, GRID_IN), fades out on a reset. (BG_IN: unused now)
  const BG_CELL=360,BG_SIZE=.3,BG_ROW=.5,   // (v684: .3 with BG_CELL_SQ 22, circles the same size, closer together) (v672: .25 with BG_CELL_SQ 26: the same circle size, further apart; v671 .33 with 20; was .41 with 16)   // (was 240 / .62 / .56: about half as many circles now, same size)
  BG_A=1,BG_HOLD=500,BG_STAG=150,BG_DROP=1000,BG_WAVE_X=160,BG_IN=1500;   // (BG_WAVE_X was 160: a slower sweep, so on the end transition the circles to the right of the zooming one visibly drop before it)
  // BG_HOVER: a circle sinks this much (of a row) as its pieces land in it, as if from the impact, and springs back up in time
  // for its next drop (bgDip: kicked down at the first landing, deepest BG_DIP_T ms later, then rising, settled before the drop;
  // a piece still falling joins the dip as it lands)
  const SKIP_LAG=1000;   // v714: SKIP TO END comes in this long after the rest of the nav (ms)
  const PL_ON=true,PL_W=.34,PL_IN=150,PL_SHOW=850,PL_SET0=900,PL_FL=450,PL_HOLD=100,PL_OUT=300,PL_CYC=50,CAPS="ABCDEFGHIJKLMNOPQRSTUVWXYZ";   // v700: the BRAND / [DIS]ASSEMBLED labels between the columns (PL_W: the [DIS]ASSEMBLED line's width, in cells; ms: fade in, first letter settling, the flash, fade out, scramble cycle)
  const BG_HOVER=.07,BG_DIP_T=140;   // (was 220)
  function bgDip(raw,tau,b){if(raw<BG_HOLD+BG_DROP)return 0;const P=BG_HOLD+3*BG_STAG+BG_DROP,win=P-BG_DROP,s=(((tau-BG_HOLD-BG_DROP)%P)+P)%P;
    if(s>=win)return 0;const u=clamp((tau-BG_HOLD-b*BG_STAG)/BG_DROP),w=u>0&&u<1?bgDown(u):1,x=s/BG_DIP_T;   /* (v682, the dip from the last landing, undone) */
    return BG_HOVER*w*x*x*Math.exp(2*(1-x))   /* v681: starts from rest (x squared), so there's no jolt as the landing piece, which arrives at a stop, connects; was x e^(1-x), an instant kick */*(1-eIO(clamp((s-Math.min(3*BG_DIP_T,.55*win))/Math.min(3*BG_DIP_T,.45*win))))}
  const BG_CELL_SQ=22;   // (v684; was 26)   // a cell is always this many grid squares wide (even, so half cells and rows are whole squares), so the circles scale with the grid's squares, which follow the top-left title: about 378 px on a 1440 px screen (what BG_CELL = 360 rounded to before), smaller on smaller screens; BG_CELL itself is no longer used
  const BG_CELL_MIN=16;   // (v684; was 20)   // smaller screens: fewer grid squares per cell, so more circles fit: BG_CELL_SQ at 1440 px wide and up, down evenly to BG_CELL_MIN at 400 px and under (always even)
  const bgCellSq=()=>2*Math.round((BG_CELL_MIN+(BG_CELL_SQ-BG_CELL_MIN)*clamp((W-400)/1040))/2);
  const BG_PERMS=[[2,0,3,1],[1,3,0,2],[3,2,1,0],[0,2,1,3]];   // which piece colors go where, cell by cell (a different order from the real circle, so each reads as another brand)
  const bgOn=t=>freeLay&&t>=freeT0();
  const bgUp=()=>Math.round(BG_SHIFT*BG_ROW*bgCellSq())*(GRIDINFO.g||24);   // the pattern's shift up (px, whole grid squares)   // the game done: the background pattern runs from the end page's reveal on
  const blocked=p=>locked(p)||gameEnding;
  const PGLOW=GAME||!!(REC&&REC.loop);   // (v729, record.js's tower loop: every piece glows as its dot leaves it, not only the chapter to open)
  const locked=p=>GAME&&(freeLay||!gameFree&&ORDER.indexOf(p.id)!==gameAt);   // (the game done, freeLay: all four are shown locked: dimmed, no glow, can't be opened)
  const zoomCta=document.getElementById("zoomCta");   // GET THE BOOK, bottom right: always there once the nav is (stays while a piece is zoomed in)
  document.addEventListener("keydown",e=>{if(e.key==="Escape")zoomBack()});
  const GRID_IN=1400;   // ms: how long the grid takes to spread out from the center
  const GRID_COLOR="rgba(179,176,170,.09)";   // faint grid lines
  // caption boxes beside the tower: styled exactly like the menu sections (fixed px sizes, like the menu)
  const CAP={bg:"#fdfcf7",line:"#e3e1dc",text:"#85837e",sep:"#b3b0aa",padX:14,padY:12,titleH:13,gap:9,nameH:17,
    titleFont:'400 12px "Proto Mono", "Share Tech Mono", monospace',titleLS:"-0.6px",nameFont:'400 14px "Proto Mono", "Share Tech Mono", monospace',nameLS:"-0.7px",barW:.75,barH:12,sw:1.35};   // barW/barH: the divider line between CH.01 and the name (px)
  // one line: "CH.01 | STRATEGY" (the bar in light grey); the box outline is the chapter's color
  const capLayout=p=>{if(p._cap)return p._cap;const c=CHAPTERS[p.id],parts=[`CH.${c.n}`," | ",c.name];
    const sw=CAP.sw;   // outline width: 1.35 px, the same as the top-left nav (was the sidebar boxes' 1.5 px)
    ctx.font=CAP.nameFont;ctx.letterSpacing=CAP.nameLS;const tw=ctx.measureText(parts.join("")).width;ctx.letterSpacing="0px";
    ctx.letterSpacing=CAP.nameLS;const sepW=ctx.measureText(parts[1]).width;ctx.letterSpacing="0px";
    // vertical centering on the capitals: where the middle of a capital sits below the top of the text's 17 px line box
    // (the line box centers the font's ascent + descent, which sits lower than the capitals' visual middle)
    const mH=ctx.measureText("H"),asc=mH.fontBoundingBoxAscent,des=mH.fontBoundingBoxDescent,capH=mH.actualBoundingBoxAscent;
    const capMid=asc&&capH?(CAP.nameH-(asc+des))/2+asc-capH/2:CAP.nameH/2;
    return p._cap={parts,text:parts.join(""),w:Math.ceil(tw+2*CAP.padX),h:Math.round(2*CAP.padY+CAP.nameH),sw,sepW,capMid}};
  // the box as an image (1 px margin), redrawn only when its typed text changes
  const capImage=(p,L,n,k0=1)=>{const key=L.w+"/"+dpr,f=k0===1?"_capImg":"_capImgB",fk=f+"K";if(p[f]&&p[fk]===key)return p[f];
    const c=p[f]||document.createElement("canvas"),g=c.getContext("2d");
    c.width=Math.ceil((L.w+2)*dpr*k0);c.height=Math.ceil((L.h+2)*dpr*k0);g.setTransform(dpr*k0,0,0,dpr*k0,0,0);g.translate(1,1);
    if(!g.roundRect)g.roundRect=ctx.roundRect;
    g.beginPath();g.roundRect(L.sw/2,L.sw/2,L.w-L.sw,L.h-L.sw,8);g.strokeStyle=p.stroke;g.lineWidth=L.sw;g.stroke();   // (fill drawn live, below)
    // (k0: drawn at that size, for the hover grow; the text isn't in the image: it's real page text on top, see capText())
    p[f]=c;p[fk]=key;return c};
  // the box text is real page text laid over the canvas (a canvas can't use the page's thin font smoothing, and the
  // resampling of a moving image thickens it, so canvas text always looked bold): one element per box, moved with a transform
  const capLayer=document.getElementById("capLayer");
  const capText=(p,L,n,x,y,k,a,col)=>{let e=p.capEl;
    if(!e){e=p.capEl=document.createElement("div");e.className="cap";e.style.color=p.stroke;
      e.innerHTML='<span></span><i class="bar"></i><span></span>';capLayer&&capLayer.appendChild(e)}
    if(e._w!==L.sepW){e.children[1].style.width=L.sepW+"px";e._w=L.sepW}
    const [p0,p1,p2]=L.parts,a0=Math.min(n,p0.length),a1=n-p0.length,a2=Math.max(0,n-p0.length-p1.length);
    const key=n+"";if(e._n!==key){e.children[0].textContent=p0.slice(0,a0);e.children[1].style.visibility=a1>=2?"visible":"hidden";
      e.children[2].textContent=p2.slice(0,a2);e._n=key}
    e.style.transform=`translate(${x}px,${y-L.capMid*k}px) scale(${k})`;   // y = the box's middle: the capitals' middle lands on it
    if(col&&e._c!==col){e.style.color=col;e._c=col}   // (a locked chapter: its color mixed toward the page)
    e.style.opacity=a;e.style.display="";p._capF=frameNo};
  let frameNo=0;
  addEventListener("resize",()=>pieces.forEach(p=>{p._cap=null;p._capImgK=null;p._capImgBK=null}));   // re-measure (border width can change with zoom)
  try{document.fonts.ready.then(()=>pieces.forEach(p=>{p._cap=null;p._capImgK=null;p._capImgBK=null}))}catch(e){}
  // the box sizes are measured with Proto Mono Regular: make sure it's loaded, then re-measure
  try{document.fonts.load(CAP.nameFont).then(()=>pieces.forEach(p=>{p._cap=null;p._capImgK=null;p._capImgBK=null}))}catch(e){}   // and once Proto Mono has loaded
  if(!ctx.roundRect)ctx.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);
    this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};   // older browsers
  const SIDE_GAP=3,OPTICAL=.5;   // OPTICAL: 0 = the group centered in the window, 1 = centered in the space beside the menu   // wide screens: grid squares between the menu panel and the tower
  const GRID_FADE=.55;   // the grid is full strength out to this fraction of the way to the corners, then fades to nothing
  const GRID_FADE_FREE=[.25,.8];   // the end page: a stronger, wider fade: full strength only out to 25% of the way to the corners, gone at 80%
  const FADE_X_FREE=.75;   // the end page: the fade is an ellipse, reaching 1/0.75 = 1.33x as far left and right as up and down (grid and falling circles)
  const FADE_Y_MOB=1.6;   // the end page on phones (narrower than ALT_W): the fade reaches 1.6x as far up and down, so it's gentler vertically (grid and falling circles; the home page unchanged)
  const fadeY=()=>W<ALT_W?(freeLay?FADE_Y_MOB:ez?lerp(1,FADE_Y_MOB,ezW):1):1;   // (END_ZOOM: eases from the home page's fade to the end page's during the zoom)   // (END_ZOOM: eases from the home page's fade to the end page's during the zoom)
  const GRID_FADE_WIDE=[.3,1.1];   // the end page on wider screens (ALT_W and up): less fading toward the corners: full strength out to 30% of the way, gone only past the corners (110%; the corners keep about a quarter strength at 1440 x 900)
  const fadeAB=()=>W>=ALT_W&&(freeLay||ez)?(freeLay?GRID_FADE_WIDE:[lerp(GRID_FADE_FREE[0],GRID_FADE_WIDE[0],ezW),lerp(GRID_FADE_FREE[1],GRID_FADE_WIDE[1],ezW)]):GRID_FADE_FREE;
  // (FADE_SIDE / FADE_TALL, the home page's upright ellipse on smaller screens, were removed: the home page fades exactly like the end page)
  let fromCircle=false;   // true when the home page was reached from another page (no fly-in, circle already closed)
  let hov=null;
  const inPoly=([x,y],P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
  function resize(){dpr=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;Hh=cv.clientHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);cvTop.width=cv.width;cvTop.height=cv.height;
    // ≤ 875 px wide: the sidebar floats over the tower (nearly full width) and starts closed; wider: it sits beside the tower
    const ov=isNarrow();if(ov!==overlay){const first=overlay===null;overlay=ov;setOpen(!ov,!first)}
    sideW=overlay?0:sideEl.offsetWidth}
  // sidebar: hidden during the intro; once everything has finished it slides in from the left and the tower eases right to make room
  const sideEl=document.getElementById("sidebar");let sideCol=true,sideW=0,overlay=null,sideX=0,altLook=false;   // altLook: names on the pieces (the tower's narrow)   // sideX: the panel's left edge (wide screens)
  // the tab on its right edge collapses / reopens it (450 ms); the tower re-centers as it moves
  let sideOpen=true,sideFrom=1,sideAt=-1e9;
  const openAmt=()=>lerp(sideFrom,sideOpen?1:0,eIO(prog(performance.now(),sideAt,450)));
  const sideProg=t=>eIO(prog(t,T.logo,T.sideIn))*openAmt();
  const menuBtn=document.getElementById("menuBtn");
  function setOpen(v,animate=true){
    if(animate){sideFrom=openAmt();sideAt=performance.now()}else{sideFrom=v?1:0;sideAt=-1e9}
    sideOpen=v;sideEl.classList.toggle("collapsed",!v);
    menuBtn.setAttribute("aria-expanded",v);menuBtn.setAttribute("aria-label",v?"Close menu":"Open menu");
  }
  menuBtn.addEventListener("click",()=>setOpen(!sideOpen));   // narrow screens: the logo button drops the menu down
  new ResizeObserver(resize).observe(cv);

  const BRACKET_KERN=.15;   // em: how much closer a letter sits to the square bracket before / after it ([DIS])
  const WORD_GAP=.25;   // spaces in canvas text (the credit) are this much (em) narrower, like the page's word spacing
  function drawText(lines,alphaFor,color,font=FONT,move=null,sub=null){   // move(line, i, xs): where character i goes (default: its own spot, xs[i]); sub(line, i, ch): the character drawn there (default: its own)
    let idx=0,li=0,ln=0;ctx.fillStyle=color;ctx.textBaseline="alphabetic";
    for(const L of lines){
      ctx.font=`${L.w||400} ${L.s}px ${font}`;const adv=ctx.measureText("M").width+L.ls;
      // tighter kerning inside square brackets: after "[" and before "]" (BRACKET_KERN em closer)
      const chs=[...L.t],step=i=>adv-((chs[i]==="["||chs[i+1]==="]")?BRACKET_KERN*L.s:0)-(chs[i]===" "?WORD_GAP*L.s:0);   // (spaces 0.25 em narrower, WORD_GAP, like the page text)
      let total=-L.ls;for(let i=0;i<chs.length;i++)total+=i<chs.length-1?step(i):adv;
      let x=L.al==="c"?L.x-total/2:L.al==="r"?L.x-total:L.x;
      const xs=[];chs.forEach((ch,i)=>{xs.push(x);x+=step(i)});const M=move?move.bind(null,li++):null,lnow=ln++;
      chs.forEach((ch,i)=>{const px=M?M(i,xs):xs[i],A=alphaFor(idx++,px,xs,i);if(A>0){ctx.globalAlpha*=A;glyph(sub?sub(lnow,i,ch):ch,px,L.y,L,color,font);ctx.globalAlpha/=A}})   // (alphaFor also gets where the character is now, and every spot)
    }
  }
  // each letter is drawn once into its own small image, and that image is then only moved
  // and scaled with the piece: live canvas text is re-fitted to the pixel grid every frame, so moving small text
  // jittered. (Until the font has loaded, plain text is drawn and nothing is cached.)
  // The image is drawn at (about) the size it will appear on screen (its resolution follows the current drawing scale,
  // in steps of ~9%), so it's never shrunk much: shrinking a much larger image (phones, where the circle is small and
  // the screen dense) skipped pixels and made the letters shimmer as they moved
  const glyphs=new Map();
  // (at twice the on-screen size: halving is a clean, even shrink on every browser, and keeps the font's own Regular
  //  weight; at exactly on-screen size the shifting between pixels blurred the letters, so they looked Medium)
  const drawScale=()=>{const m=ctx.getTransform(),s=Math.hypot(m.a,m.b)||1;return 2*Math.pow(2,Math.round(Math.log2(s)*8)/8)};
  // Proto Mono letters are drawn as vector shapes from the font's own outlines (PROTO_PATHS, fonts/proto-mono-regular-
  // paths.js): exactly the Regular weight at any size, nothing re-fitted to the pixel grid and no image to blur, so no
  // jitter and no heavier look on phones. (Other fonts, like the credit's, still use the images below.)
  const PP=window.PROTO_PATHS,pathCache=new Map();
  let PP_MID=.35;   // baseline below the text's middle, in sizes (measured from the loaded font below, as canvas "middle" text had it)
  if(document.fonts)document.fonts.load(`400 40px "Proto Mono"`).then(()=>{const k=document.createElement("canvas").getContext("2d");k.font=`400 40px ${TITLE}`;
    k.textBaseline="alphabetic";const a1=k.measureText("H").actualBoundingBoxAscent;k.textBaseline="middle";const a2=k.measureText("H").actualBoundingBoxAscent;
    if(a1&&isFinite(a1-a2))PP_MID=(a1-a2)/40});
  const glyphPath=ch=>{if(!PP||!PP.g[ch])return null;let p=pathCache.get(ch);if(!p){p=new Path2D(PP.g[ch][1]);pathCache.set(ch,p)}return p};
  function vecGlyph(ch,x,y,size,color){const p=glyphPath(ch);if(!p)return false;if(ch===" ")return true;
    const k=size/PP.upm;ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.fillStyle=color;ctx.fill(p);ctx.restore();return true}
  function glyph(ch,x,y,L,color,font){
    if(font===TITLE&&(L.w||400)===400&&vecGlyph(ch,x,y,L.s,color))return;
    const f=`${L.w||400} ${L.s}px ${font}`,R=drawScale(),key=f+"|"+color+"|"+ch+"|"+R;let g=glyphs.get(key);
    if(!g){
      if(document.fonts&&!document.fonts.check(f)){ctx.fillText(ch,x,y);return}
      if(glyphs.size>3000)glyphs.clear();
      const pad=Math.ceil(L.s*.5),c=document.createElement("canvas"),k=c.getContext("2d");
      c.width=Math.max(1,Math.ceil((L.s*1.2+2*pad)*R));c.height=Math.max(1,Math.ceil((L.s*1.6+2*pad)*R));
      k.scale(R,R);k.font=f;k.fillStyle=color;k.textBaseline="alphabetic";k.fillText(ch,pad,pad+L.s*1.1);
      g={c,ox:pad,oy:pad+L.s*1.1};glyphs.set(key,g)}
    const q=ctx.imageSmoothingQuality;ctx.imageSmoothingQuality="high";
    ctx.drawImage(g.c,x-g.ox,y-g.oy,g.c.width/R,g.c.height/R);ctx.imageSmoothingQuality=q
  }
  // a whole line of text drawn the same way (the chapter names on the pieces in the alternate look), centered on x, y
  function textImg(txt,x,y,size,color,font){
    if(font===TITLE&&PP&&[...txt].every(c=>PP.g[c])){   // vector letters (see vecGlyph), centered like the old "middle" baseline text
      const k=size/PP.upm,ls=-.05*size,chs=[...txt],w=chs.reduce((a,c)=>a+PP.g[c][0]*k+ls,0);
      const by=y+PP_MID*size;let cx=x-w/2;for(const c of chs){vecGlyph(c,cx,by,size,color);cx+=PP.g[c][0]*k+ls}return}
    const f=`400 ${size}px ${font}`,R=drawScale(),key="T|"+f+"|"+color+"|"+txt+"|"+R;let g=glyphs.get(key);
    if(!g){
      if(document.fonts&&!document.fonts.check(f)){ctx.font=f;ctx.letterSpacing=`${-.05*size}px`;ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(txt,x,y);ctx.letterSpacing="0px";ctx.textAlign="start";ctx.textBaseline="alphabetic";return}
      if(glyphs.size>3000)glyphs.clear();
      const c=document.createElement("canvas"),k0=c.getContext("2d");k0.font=f;k0.letterSpacing=`${-.05*size}px`;
      const w=k0.measureText(txt).width,pad=Math.ceil(size*.5);
      c.width=Math.max(1,Math.ceil((w+2*pad)*R));c.height=Math.max(1,Math.ceil((size*1.4+2*pad)*R));
      const k=c.getContext("2d");k.scale(R,R);k.font=f;k.letterSpacing=`${-.05*size}px`;k.fillStyle=color;k.textBaseline="middle";k.textAlign="center";
      k.fillText(txt,pad+w/2,pad+size*.7);g={c,ox:pad+w/2,oy:pad+size*.7};glyphs.set(key,g)}
    const q=ctx.imageSmoothingQuality;ctx.imageSmoothingQuality="high";
    ctx.drawImage(g.c,x-g.ox,y-g.oy,g.c.width/R,g.c.height/R);ctx.imageSmoothingQuality=q
  }

  function frame(t){
    if(REC){REC.t=t;REC.busy=!!leaving}
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    if(!W||!Hh)return;
    // (while rewinding, the moves use eMeet: played backwards they ease into the closed circle without coming to a
    //  full stop, and the replay's opening eases straight back out with the same curve)
    const EB=eSoft;
    ezW=ez?(ez.w!=null?ez.w:eIO(clamp((performance.now()-ez.at)/EZ_D))):0;
    const tu0=freeLay?0:EB(prog(t,T.turn,T.turnD)),tu=ezRun?EB(prog(t,T.turn,EZ_TILT)):ez&&ez.top!=null?1:ez?1-(1-tu0)*(1-ezW):tu0;   // (v670: the rise keeps the full isometric view: finishing the last bit of tilt with the zoom turned the joined circle)   // (END_ZOOM: the joined circle finishes its tilt during the zoom, to the pattern's isometric view)   // (the game done: it stays the flat circle)   // same easing as the rise, so tilt and rise read as one move
    const th=tu*TH,ph=tu*Math.PI/4;
    const cT=Math.cos(th),sT=Math.sin(th),cP=Math.cos(ph),sP=Math.sin(ph);
    const ex=freeLay||ezRun?0:EB(prog(t,T.expl,T.riseD));   // (END_ZOOM: no rise either)   // zoom and framing move with the rise
    const S0=Math.min((W-2*ABGRID.g)/1060,Hh/1080);   // (the intro's circle keeps one grid square clear of the window's sides)
    // the intro's small text is left out when the circle is so small it would come out under ~9 px: the credit (14 units)
    // below scale CRED_MIN (about 730 px wide), the tagline on the 4th piece (20 units) below TAG_MIN (about 525 px wide)
    const CRED_MIN=.64,TAG_MIN=.45;
    // wide screens: as the sidebar slides in, the tower + labels slide right to stay centered in the space beside it
    // (their size doesn't change); narrow screens: the menu drops down on top and nothing moves
    const sOff=(overlay?0:sideEl.getBoundingClientRect().width)*sideProg(t),Wa=W-sOff;   // space left of the animation once the sidebar is in
    // tower size. Wide: as big as fits beside the sidebar with room for the labels (and the window height).
    // Narrow: KEEPS the size it had right at the switch, all the way down to phone widths (the side margin just gets
    // smaller); it only shrinks if the screen is too short, or so narrow the pieces would touch its edges (8 px)
    const ALT_PAD=40;   // alternate look: extra tower units of headroom in the height cap (the wide look's 170 left the tower well short of the height)
    const BTN_ROOM=56;   // alternate look: px kept clear above and below the tower (the logo up top, the three buttons at the bottom)
    const sWide=wa=>Math.min(wa/(2*(T.colX+520)+40),Hh/(T.bot-T.top+170));
    const sRef=Math.min(1440/(2*(T.colX+520)+40),900/(T.bot-T.top+170));   // the tower's scale on a 1440 x 900 window (the arrow's reference size)
    // wide: the panel and the tower + labels sit side by side as ONE group, centered in the window: one grid square of margin
    // on the left at least, then the panel, a gap of SIDE_GAP squares, then the tower and its labels (shrunk if they wouldn't fit)
    const labK=Math.max(LAB_MIN,Math.min(1,W/LAB_W));   // the labels' scale (lines and boxes; the pieces keep their size)
    const g=ABGRID.g,Pw=overlay?0:sideEl.offsetWidth,gap=SIDE_GAP*g,capR=p=>26+labK*capLayout(p).w;   // (capR: line gap + box beyond the line)
    const gc=Pw?W/2+OPTICAL*(g+Pw)/2:W/2;   // the group's center: optically centered, OPTICAL of the way from the window's center to the center of the space beside the menu
    const fitS=Math.min(...pieces.map(p=>(2*Math.min(gc-(Pw?g+Pw+gap:g),W-g-gc)-capR(p))/(p.lab.x+130*labK-T.minX)));   // (it must still clear the menu on the left and the window edge on the right)
    // the tower keeps its full size (sFull) as the window narrows; as soon as the labels beside it would no longer fit at that
    // size (the pieces would have to shrink), it switches to the alternate look: chapter names on the pieces, no lines or boxes
    const sFull=sWide(Math.max(W,1440)),narrow=W<ALT_W;altLook=narrow;   // (the alternate look below ALT_W px wide; it used to switch as soon as the labels no longer fit, fitS<sFull)
    // (alternate look: the tower grows to fill the window's width, one grid square clear of each side with room for the
    //  drift, as the tower + labels did in the wide look; it's capped only by the window's height, same rule as sWide)
    // (the height cap keeps BTN_ROOM px clear at the top and bottom, for the logo and the bottom-left buttons)
    const S1=narrow?Math.min((Wa-2*ABGRID.g)/(2*T.halfW+60),(Hh-2*BTN_ROOM)/(T.bot-T.top+ALT_PAD)):Math.min(sFull,fitS);   // (alternate look: one grid square clear of each side, with room for the drift)   // (alternate look: same size, shrinking only if the pieces would touch the window's sides)
    // alternate look: the grid's squares shrink in proportion to the window's width, against ALT_W, the width where the alternate look
    // starts (full GRID size there, never under GRID_ALT_MIN px); re-fit when the aim moves more than a quarter pixel
    {const gt=narrow?Math.max(GRID_ALT_MIN,GRID*Math.min(1,W/ALT_W)):GRID;if(Math.abs(gt-gridTarget)>.25){gridTarget=gt;fitSidebar()}}
    const S=lerp(S0,S1,ex)*flyThru();fallDist=2*Hh/S0+2*R;   // (fallDist: the game's own replay, how far the pieces fall: well past the bottom of the screen)
    // wide screens: the labels all sit on the right, so center the whole group (tower + labels) rather than the tower alone;
    // the shift eases in with the rise, so the closed circle in the intro is still centered
    let shift=0;
    if(!narrow&&!freeLay&&!(REC&&!REC.labels)){   // (the game done: no labels, so the tower is centered on its own)
      const right=Math.max(...pieces.map(p=>S*p.lab.x+16+S*130*labK+10+labK*capLayout(p).w)),left=S*T.minX;
      shift=-(left+right)/2*ex}
    let base=sOff+Wa/2;
    if(!narrow&&!overlay){
      sideX=gridLine(1);   // the menu: one grid square in from the left edge
      base=lerp(W/2,gc,sideProg(t))}   // the tower + labels: centered in the window until the menu slides in from the left and
                                       // pushes them right, to their optical center (OPTICAL)
    const cx=base+shift,cy=Hh/2-S*lerp(0,(T.top+T.bot)/2,ex);
    const plane=z=>[S*cP*dpr,S*cT*sP*dpr,-S*sP*dpr,S*cT*cP*dpr,cx*dpr,(cy-S*sT*z)*dpr];
    const proj=(x,y,z)=>[cx+S*(cP*x-sP*y),cy+S*(cT*(sP*x+cP*y)-sT*z)];
    const screen=()=>ctx.setTransform(dpr,0,0,dpr,0,0);
    // piece outlines scale with the screen: 1.8 px on a 1440×900 window, thinner on smaller screens, thicker on bigger ones
    const lw=Math.max(1,1.8*S0/Math.min(1440/1060,900/1080));ctx.lineCap="round";ctx.lineJoin="round";
    const now=performance.now(),dt=Math.min(.1,(now-lastNow)/1000);lastNow=now;
    // the game done: the background pattern's clock runs in real time (paused while a piece is open, during a reset
    // and with reduced motion)
    if(bgOn(t)&&!leaving&&!rewind&&!reduce)loopClk+=dt*1000;
    // END_ZOOM: the falling circles start during the zoom (EZ_FALL), the rightmost column EZ_LEAD ms later
    if(ez&&!reduce){const e=now-ez.at,L0=BG_HOLD-EZ_LEAD+bgColMin*BG_WAVE_X;
      if(!ez.clk&&ez.top==null&&e>=EZ_FALL*EZ_D){ez.clk=true;loopClk=L0}else if(ez.clk)loopClk+=dt*1000}
    // clicking a piece: the other three drop off the bottom of the screen (falling, slightly staggered), then the clicked
    // piece turns flat, then its chapter opens (see leave())
    const dropP=p=>leaving&&leaving.id!==p.id?clamp(prog(now,leaving.at+p.order*60,T.leaveDrop))**2:0;
    // clicking a piece: everything but that piece (the other pieces as they drop, all labels and boxes, the menu, REPLAY)
    // fades out together, on one curve (LEAVE_FADE ms from the click)
    const bP=backP(now),bT=backTxt(now);   // zooming back out (no fly-through): everything runs back to the tower
    // (no fly-through: opening is the zoom-back-out played forward: everything else fades out WHILE the camera zooms in,
    //  one BACK_D ms move on the same eIO curve; with the fly-through, the fade came first and the zoom after it)
    const openP=leaving?(FLY_THROUGH?eIO(prog(now,leaving.at,LEAVE_FADE)):OPEN_EASE(prog(now,leaving.at,BACK_D))):0;   // (the clicked piece'"'"'s turn and shrink follow this same curve, so they finish exactly as the zoom does)
    const outP=openP*(1-bP);
    // (no fly-through: nothing on the canvas fades on a click: the other pieces, their lines and boxes, the names on them
    //  all just zoom with the camera like the grid; only the nav and the wordmark fade, see navOut)
    const fadeOther=p=>leaving&&leaving.id!==p.id&&FLY_THROUGH?1-outP:1;
    // then the clicked piece turns flat and zooms in to the middle of the screen, and its chapter name appears on it
    // (starts with the drop, so falling and zooming are one move; turning flat uses the same easing as the tower build)
    // the zoom waits until everything else has faded out (LEAVE_FADE ms after the click)
    // zoomAt: the moment the name / description timings count from (the zoom's "start" T.leaveZoom before it ends)
    const zoomAt=leaving?(FLY_THROUGH?leaving.at+LEAVE_FADE:leaving.at+BACK_D-T.leaveZoom):0,zoomP=leaving?(FLY_THROUGH?eSoft(prog(now,zoomAt,T.leaveZoom)):openP)*(1-bP):0;
    // every label and box fades, except the clicked piece's own (wide screens): that one stays, zooming with the camera
    // the game: locked chapters ease down to LOCK_A while they float down (over the second half of their fall, up to their own landing; a replay winds it back as they rise), and the
    // chapter to open eases its glow in (not while it's open) (while the opened one zooms back out, it dims to its locked look and the next chapter brightens, on the same curve)
    pieces.forEach(p=>{const ix=ORDER.indexOf(p.id),dt=!GAME?0:rewind?(p.dk0||0)*(1-eIO(flyOut?(rewind.top!=null?Math.pow(clamp((rewind.top-t)/RW_END_SOLID),.75):0):clamp((now-rewind.at)/RW_BRIGHT))):leaving&&leaving.back&&!gameFree&&ix===gameAt&&gameAt<ORDER.length-1?bP:locked(p)?(leaving&&leaving.back&&ix===gameAt+1?1-bP:clamp(2*(t-T.expl-T.split)/(T.stage(p.order)+T.dropD)-1)):0,gt=PGLOW&&!gameEnding&&t>T.blinkAt-600&&!rewind&&!ezRun&&!leaving&&!locked(p)?1:0;
      p.dk=rewind?dt:(p.dk||0)+(dt-(p.dk||0))*.08;p.gk=(p.gk||0)+(gt-(p.gk||0))*.06});
    // the glow'"'"'s pulse: the chapter to open pulses on its own rhythm; once the game is done (gameFree) every piece glows
    // together with its caption box, as the swell along its dotted line reaches the box (blinkEnd)
    const glowPl=p=>gameFree?blinkEnd(p.order*5+1,t):reduce?.6:blinkStart(p.order*5+1,t);   // the chapter to open glows as the swell leaves it along its dotted line (its box glows as the swell arrives there), nothing in between (it pulsed on its own, every GLOW_PER ms)
    const dimF=p=>1-(1-LOCK_A)*eIO(clamp(p.dk||0));
    // locked chapters are dimmed by lightness, not opacity: their colors (piece, dotted line, caption box and text) are mixed
    // toward the page as far as LOCK_A opacity would fade them, so they stay solid (the grid and other pieces don't show
    // through them). dimK: how far toward the page (0 = full color). (The names on the pieces, narrow screens, still fade.)
    const dimK=p=>1-dimF(p),PAGE_C="#fdfcf7";
    const labFade=p=>(leaving&&leaving.id===p.id&&!narrow?1-eIO(clamp((flyP-.7)/.28)):FLY_THROUGH?1-outP:1)*(rewind&&!rewind.v0?1-eIO(clamp((now-rewind.at)/RW_OUT)):1);   // (replay from the settled tower: the labels fade out right away, RW_OUT ms, instead of un-typing one by one on the way up)   // (game: dimmed while locked)   // (it goes under the color at the very end)
    const flyP=leaving&&FLY_THROUGH?prog(now,leaving.at+leaveAt(),T.leaveFly):0;   // flying through the piece: 0..1
    // camera zoom: the whole scene (pieces and grid) scales up around the clicked piece, which glides to the middle;
    // zoom = Zend^progress, so it feels like a steady push in. screen point P -> Cam + Z·(P − F)
    let cam=null;
    if(leaving&&zoomP>0){const i=pieces.findIndex(q=>q.id===leaving.id),lp=pieces[i],ls=pieceState(lp,i,t);
      const a=lp.k*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a),F=proj(cen[0]*ca-cen[1]*sa+ls.dx*ls.o,cen[0]*sa+cen[1]*ca+ls.dy*ls.o,ls.z);
      // then, after the hold, the camera flies on through the piece (accelerating, like moving toward it) until its
      // color fills the whole screen (FLY_Z = how much further it zooms by the end)
      const lk=1+HOVER_GROW*eIO(clamp(lp.s2||0)),Zend=.7*Math.min(W,Hh)/(R*S*lk*ls.ts),Z=Math.pow(Zend,zoomP)*Math.pow(FLY_Z,(Math.exp(FLY_EASE*flyP)-1)/(Math.exp(FLY_EASE)-1));   // (creeps in, then speeds up exponentially)
      // as it zooms in it floats around more and more (a slow drift that grows from nothing at the click to LEAVE_DRIFT px)
      const el=(now-zoomAt)/1000,da=LEAVE_DRIFT*Math.min(1,Math.min(W,Hh)/900)*eIO(clamp((now-zoomAt)/(T.leaveZoom+T.leaveHold)))*(1-bP);   // (smaller on small screens, so the piece stays inside the margins)
      // (two slow waves per axis, so the path is broad and smooth and doesn't repeat; each starts at 0)
      const w=(T1,T2,ph)=>.7*Math.sin(2*Math.PI*el/T1+ph)-.7*Math.sin(ph)+.3*Math.sin(2*Math.PI*el/T2);
      const ddx=da*w(4.6,2.9,0),ddy=da*.8*w(3.7,2.3,.8);
      // the flat piece's visual middle (the middle of its bounding box) goes to the middle of the screen; the turn pivot
      // (cen, a point average) leans toward the curved side, so aiming at it left the piece off center (badly on phones)
      const ro=outline.map(([x,y])=>[x*ca-y*sa,x*sa+y*ca]),xs=ro.map(q=>q[0]),ys=ro.map(q=>q[1]);
      const bx=(Math.min(...xs)+Math.max(...xs))/2-(cen[0]*ca-cen[1]*sa),by=(Math.min(...ys)+Math.max(...ys))/2-(cen[0]*sa+cen[1]*ca);
      const kz=S*lk*ls.ts*Z;   // (the clicked piece keeps its hover size)
      cam={F,Z,C:[lerp(F[0],W/2-kz*bx,zoomP),lerp(F[1],Hh/2-kz*by,zoomP)],d:[ddx,ddy]}}   // (zooms to the middle of the screen)   // (the drift moves only the piece, not the camera: the grid just zooms)
    const camPt=([x,y])=>cam?[cam.C[0]+cam.Z*(x-cam.F[0]),cam.C[1]+cam.Z*(y-cam.F[1])]:[x,y];
    // END_ZOOM: the zoom out. A: where the joined circle's top sits in the tower view; Pc: the pattern's middle circle. The pattern
    // starts zoomed in so its middle circle is the tower's circle (S / gP) and zooms out to its normal size (log scale, even);
    // the pieces are mapped into the pattern (gP / S around A) and zoom with it, so at the end they ARE the middle circle
    // v678: the end page's feather (the pattern's fade toward the corners), also for the real pieces on the end transition
    const fadeAtF=(x,y)=>{const d=Math.hypot((x-W/2)*FADE_X_FREE,(y-Hh/2)/fadeY())/(Math.hypot(W,Hh)/2);const F=fadeAB();return eIO(clamp((F[1]-d)/(F[1]-F[0])))};
    let ezCam=null;
    if(ez){const A=proj(0,0,ez.zJ=ezRun?0:T.Zlift*(ez.top!=null?1:eSoft(prog(ezStop(),T.expl,T.riseD)))+(T.Z[0]-T.Zlift)*floatDown(prog(ezStop(),T.expl+T.split,T.dropD))),Pc=[W/2,Hh/2+EZ_ROW*BG_ROW*bgCellSq()*(GRIDINFO.g||24)-bgUp()];
      const gP=BG_SIZE*bgCellSq()*(GRIDINFO.g||24)/(2*R);
      if(ezZ&&!ezZ.D1){ezZ.Z0=Math.max(1.05,S/gP);ezZ.D1=Math.log(ezZ.Z0);ezZ.Dt=ezZ.D1+Math.log(1/END_Z);ezZ.tLine=ezZ.t0+EZ_ZT*Math.pow(ezZ.D1/ezZ.Dt,1/EZ_P)}
      const sW=1-(1-ezW)*(1-ezW),Zc=ezZ&&ezZ.D1&&ez.top!=null?ezZ.Z0*Math.exp(-ezLz(performance.now())):Math.pow(S/gP,1-ezW),A0=ez.A0||(ez.A0=A),Ao=ez.Ao||(ez.Ao=proj(0,0,T.Zlift*eSoft(prog(ezStop(),T.expl,T.riseD))+(T.Z[0]-T.Zlift)*floatDown(prog(ezStop(),T.expl+T.split,T.dropD)))),kR=ez.top!=null&&rewind?eIO(clamp((ez.top-rewind.tau)/Math.max(1,ez.top-ezStop()))):1,Ab=[lerp(A0[0],Ao[0],kR),lerp(A0[1],Ao[1],kR)],C=[lerp(Ab[0],Pc[0],sW),lerp(Ab[1],Pc[1],sW)];   /* v676: pinned where the joined circle was when the rise started (A0), easing over the rise to where it used to join (Ao, the old, lower height), so the completed lift doesn't take it off the top of the screen; the tower's centering easing back during the rewind made it drift about 25 px as the pieces came together */   /* v676: pinned where the joined circle was when the rise started (A0): the tower's centering easing back during the rewind made it drift about 25 px as the pieces came together */   // (sW: it eases into the circle's spot)
      ezCam={bg:{F:Pc,Z:Zc,C},pc:{F:A,Z:Zc*gP/S,C}}}
    // background grid (zooms with the camera): 1 px lines, snapped to whole canvas pixels
    if(Math.abs(GRIDINFO.n*GRIDINFO.g-W)>.5)fitSidebar();   // grid was sized for a different width: re-fit before drawing
    // it isn't there during the title: it appears when the stack starts breaking down, spreading out from the center (GRID_IN ms)
    const gRev=reduce||ezShown?1:ezRun?ezW:ez?1:gRevN();   // (v720: the end transition keeps the grid as it is; it used to draw back toward the middle as the pieces rose, then spread out again with the zoom, Math.max(ezW,gRevN()))
    function gRevN(){return freeLay&&!rewind?eReveal(prog(t,freeT0(),GRID_IN)):eSoft(prog(t,T.expl+T.split+(rewind&&!rewind.v0?T.explD-T.split-GRID_IN:0),GRID_IN))}   // (the game done: from the middle out with the rest of the end page, freeT0)   // (replay from the settled tower: the grid draws back in as soon as the pieces start rising, not near the end)
    if(gRev>0&&!(REC&&!REC.grid)&&GRIDINFO.g>=4&&(!cam||GRIDINFO.g*cam.Z>=4)){   // (guard: a bad square size would never finish drawing)
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=endK()>0?`rgba(179,176,170,${(.09*(1-endF())).toFixed(4)})`:GRID_COLOR;ctx.globalAlpha=1;const lw=Math.max(1,Math.round(dpr)),g=GRIDINFO.g;
      // (the last line falls exactly on the right edge of the screen: pull it 1 px in so it's visible and closes the last square)
      if(!cam){for(let i=-Math.ceil((GRIDINFO.ox||0)/g);gridLine(i)<=W;i++)if(gridLine(i)>=0)ctx.fillRect(Math.min(Math.round(gridLine(i)*dpr),cv.width-lw),0,lw,cv.height);
               for(let j=-Math.ceil(GRIDINFO.oy/g);gridRow(j)<=Hh;j++)ctx.fillRect(0,Math.round(gridRow(j)*dpr),cv.width,lw)}
      else{const gz=g*cam.Z,ox=cam.C[0]+cam.Z*((GRIDINFO.ox||0)-cam.F[0]),oy=cam.C[1]+cam.Z*(GRIDINFO.oy-cam.F[1]);
        for(let i=Math.floor(-ox/gz);ox+i*gz<=W;i++)ctx.fillRect(Math.round((ox+i*gz)*dpr),0,lw,cv.height);
        for(let j=Math.floor(-oy/gz);oy+j*gz<=Hh;j++)ctx.fillRect(0,Math.round((oy+j*gz)*dpr),cv.width,lw)}
      // fade the grid out gradually toward the corners (only the grid is on the canvas at this point, so only it fades)
      const fK=Math.max(1,fadeAB()[1]*gRev),R0=Math.hypot(cv.width,cv.height)/2*fK,fade=ctx.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,R0);   // (radius grown when the fade reaches past the corners: color stops can't go past 1)
      const fA=fadeAB()[0]/fK,fB=fadeAB()[1]/fK;   // (the home page now fades exactly like the end page, GRID_FADE_FREE; it used GRID_FADE, full strength to 55%, gone at the corners)
      fade.addColorStop(0,"#000");fade.addColorStop(Math.min(.998,fA*gRev),"#000");fade.addColorStop(Math.min(1,Math.max(fA*gRev+.001,fB*gRev)),"rgba(0,0,0,0)");   // (clamped: rounding could land a hair past 1)
      {const sx=1/FADE_X_FREE,sy=fadeY();ctx.setTransform(sx,0,0,sy,cv.width/2*(1-sx),cv.height/2*(1-sy))}   // (stretched sideways into an ellipse, FADE_X_FREE; the home page and the end page alike, at every screen size: the home page's smaller-screen upright ellipse, FADE_SIDE / FADE_TALL, was removed so the two match)
      ctx.globalCompositeOperation="destination-in";ctx.fillStyle=fade;ctx.fillRect(-cv.width,-cv.height,3*cv.width,3*cv.height);ctx.globalCompositeOperation="source-over";ctx.setTransform(1,0,0,1,0,0)}


    // the game done: the faint background pattern (BG_*), behind the tower: a conveyor. Each column of circles (every other
    // row, since the rows are shifted half a cell like bricks) moves down as one: a circle holds (BG_HOLD), comes apart
    // bottom piece first (BG_STAG apart) and each piece drops straight down (BG_DROP, a gentle start and a soft landing)
    // into the circle two rows below, through the gap between the circles of the row in between; meanwhile that circle has
    // dropped its own pieces further on, so it's endless. Colors are mixed toward the page rather than faded (cheap to
    // draw); all the layers of all the pieces are drawn together from the lowest up, so pieces passing behind a circle
    // go behind it and the tabs fit
    if(freeLay&&(bgOn(t)||rewind)||ezCam){const cT=cTf,sT=sTf,cP=cPf,sP=sPf;   // (its own fixed isometric view: the main circle stays flat on this screen)
      const gA=ezCam?1:(rewind?1-eIO(clamp((now-rewind.at)/RW_OUT)):1),eA=1-endF(),BG="#fdfcf7",k=ezCam?1:loopK();   // (END_ZOOM: the rise is a rewind too, but the pattern must keep falling, or it froze while the real circle dropped)
      // (on the grid: a cell is a whole even number of grid squares wide, so half cells and rows (half a cell) are whole squares; a
      //  circle sits in the middle of the screen, where the grid's center lines cross, and every circle is centered on a grid crossing)
      const gq=GRIDINFO.g||24,cw=bgCellSq()*gq,ch=cw*BG_ROW,RN=Math.ceil(Hh/2/ch)+3,CN=Math.ceil(W/2/cw)+2,bc=ezCam?ezCam.bg:ezShown&&ezZ&&ezZ.D1?{F:[W/2,Hh/2+EZ_ROW*ch-bgUp()],C:[W/2,Hh/2+EZ_ROW*ch-bgUp()],Z:ezZ.Z0*Math.exp(-ezLz(performance.now()))}:cam,Z=bc?bc.Z:1,bPt=([x,y])=>bc?[bc.C[0]+bc.Z*(x-bc.F[0]),bc.C[1]+bc.Z*(y-bc.F[1])]:[x,y];   // (END_ZOOM: its own camera, bc)
      const g=BG_SIZE*cw/(2*R)*Z,dz=2*ch*Z/(g*sT),N=Math.max(1,Math.min(5,Math.ceil(g*H*sT*dpr))),P=BG_HOLD+3*BG_STAG+BG_DROP;
      const bR=Math.hypot(W,Hh)/2,bgFade=(x,y)=>{const d=Math.hypot((x-W/2)*FADE_X_FREE,(y-Hh/2)/fadeY())/bR;const F=fadeAB();return eIO(clamp((F[1]-d)/(F[1]-F[0])))};   // full strength near the middle, gone toward the corners
      {const rr=BG_SIZE*cw/2;let c=0;while(c>-40){const x=W/2+(c-1)*cw/2+rr;if(x<=0||bgFade(x,Hh/2)<=.02)break;c--}bgColMin=c}   // (the leftmost column that still shows: on screen and not faded out, counting the circle's width; the title's rescramble ends as its drop ends)
      if(gA>0&&eA>0){ctx.lineWidth=(ezCam?lerp(lw,Math.max(.6,lw*.6),ezW):Math.max(.6,lw*.6))*dpr;ctx.lineJoin="round";ctx.globalAlpha=1;const L=[];
        const RNz=Math.ceil(RN/Math.min(1,Z)),CNz=Math.ceil(CN/Math.min(1,Z)),LB=[];
        for(let row=-RNz;row<=RNz;row++)for(let c=-CNz;c<=CNz;c++){
          const col=2*c+(((row%2)+2)%2),[X,Y]=bPt([W/2+col/2*cw,Hh/2+row*ch-bgUp()]);   // col: the column in half cells (its conveyor)
          if(PL_ON&&!reduce)LB.push([col,row]);   // (v700: the label to the left of this circle)
          if(X<-cw*Z||X>W+cw*Z||Y<-3*ch*Z||Y>Hh+ch*Z)continue;
          if(ezCam&&row===EZ_ROW&&col===0)continue;   // (END_ZOOM: that circle is the real pieces until the switch)
          const tau=(((loopClk+col*BG_WAVE_X)%P)+P)%P,perm=BG_PERMS[((col%4)+4)%4];
          pieces.forEach(p=>{const b=3-p.order,u=reduce||ezCam&&!ez.clk||(ezShown||ezCam)&&loopClk+col*BG_WAVE_X<0?0:clamp((tau-BG_HOLD-b*BG_STAG)/BG_DROP),z=(ezOff&&ezOff[p.k]?ezOff[p.k].z:0)-dz*bgDown(u)*k-(reduce||ezCam&&!ez.clk||(ezShown||ezCam)&&loopClk+col*BG_WAVE_X<0?0:bgDip(loopClk+col*BG_WAVE_X,tau,b)*dz/2*k);   // (sinks as its pieces land in it and springs back, bgDip)   // b: 0 = the bottom piece, lets go first
            const cc=col===0?p:pieces[perm[p.k]],a=eA*(ezCam?lerp(1,BG_A,eIO(clamp((ezW-.35)/.65))):BG_A)*gA*bgFade(X,Y-g*sT*z),   /* v678: feathered by where it is on screen throughout (v664 used where it would end up) */dep=sP*p.dir[0]+cP*p.dir[1];if(a<=.001)return;   // (fading toward the corners like the grid, GRID_FADE_FREE, by where the piece is)
            const oo=ezOff&&ezOff[p.k]?ezOff[p.k].o:0,ox=oo*p.dir[0],oy=oo*p.dir[1],Xp=X+g*(cP*ox-sP*oy),Yp=Y+g*cT*(sP*ox+cP*oy);   // (END_ZOOM: copies the real tower piece's offset from its joined spot, ezOff)
            const pl=h=>[g*cP*dpr,g*cT*sP*dpr,-g*sP*dpr,g*cT*cP*dpr,Xp*dpr,(Yp-g*sT*h)*dpr];
            const shape=h=>{ctx.setTransform(...pl(h));ctx.rotate(p.k*Math.PI/2);trace()};
            const fill=mix(cc.fill,BG,1-a),side=mix(cc.side,BG,1-a),line=mix(cc.stroke,BG,1-a);
            L.push({h:z-H,d:dep,f:()=>{shape(z-H);ctx.fillStyle=side;ctx.fill();ctx.setTransform(1,0,0,1,0,0);ctx.strokeStyle=line;ctx.stroke()}});
            for(let q=N-1;q>=1;q--)L.push({h:z-H*q/N,d:dep,f:()=>{shape(z-H*q/N);ctx.fillStyle=side;ctx.fill()}});
            L.push({h:z,d:dep,f:()=>{shape(z);ctx.fillStyle=fill;ctx.fill();ctx.setTransform(1,0,0,1,0,0);ctx.strokeStyle=line;ctx.stroke()}})})}
        // v700: BRAND / [DIS]ASSEMBLED between the columns: one to the left of every circle, halfway to its neighbor in the same
        // row, centered on the circle's height. Each cycle of that circle: as the next batch starts falling into it (tau = BG_HOLD)
        // it fades in (PL_IN) and scrambles, its letters settling from the start of the phrase to its end, the last one as the
        // circle's last piece lands; then it flashes orange once (PL_FL) and fades out (PL_OUT) before the next batch. Before
        // a column starts moving (the end transition's rise) it scrambles in with the rise and holds, and flashes as the column
        // starts (for the real circle: as it has joined). Drawn under the pieces (the next column's pieces fall through it).
        if(LB.length&&PP){const Pf=P-BG_HOLD,PL_END=Pf+PL_FL+PL_HOLD+PL_OUT,PL_GATE=labClk0===-Infinity?-Infinity:labClk0+(((BG_HOLD-labClk0)%P)+P)%P,   /* v705: from the first drop on (the pieces falling into the real circle's spot as it drops get theirs; was: after it, + Pf) */u=x=>PP.g[x]?PP.g[x][0]/PP.upm-.05:.55,L1=[..."BRAND"],L2=[..."[DIS]ASSEMBLED"],C2="lllllddddddddd";
          const w2=L2.reduce((a,x)=>a+u(x),0)-2*.15,sz=PL_W*cw*Z/w2,aB=eA*(ezCam?lerp(1,BG_A,eIO(clamp((ezW-.35)/.65))):BG_A)*gA;
          if(sz*dpr>=4&&aB>.001){ctx.setTransform(dpr,0,0,dpr,0,0);const nA=L1.length+L2.length,ORG="#c8693a",INK="#5f5e5b",LN="#9d9b97",cyc=Math.floor(now/PL_CYC);
            for(const [col,row] of LB){const [lx,ly0]=bPt([W/2+(col+1)/2*cw,Hh/2+row*ch-bgUp()]),ly=ly0+g*sT*H/2;
              if(lx<-sz*6||lx>W+sz*6||ly<-sz*2||ly>Hh+sz*2)continue;
              const raw=loopClk+col*BG_WAVE_X,still=ezCam&&!ez.clk||(ezShown||ezCam)&&raw<0;let s;
              if(still)continue;   // (v701: nothing before a column starts moving)
              {const r0=Math.max(0,labClk0+col*BG_WAVE_X),fs1=r0+(((BG_HOLD-r0)%P)+P)%P;
                s=(((raw-BG_HOLD)%P)+P)%P;
                if(s<PL_SHOW){s+=P;if(s>=PL_END)continue}   // (v711: before this cycle's label shows, the last one may still be up: it runs into the next cycle)
                if(raw-s<fs1-.5)continue;   // (v701: no flash as a column starts; only whole cycles)
                if(loopClk-s<PL_GATE)continue}   // (v701: only cycles that start once the real circle's first drop has landed)
              const life=s<PL_SHOW+PL_IN?eIO((s-PL_SHOW)/PL_IN):s>PL_END-PL_OUT?1-eIO(clamp((s-(PL_END-PL_OUT))/PL_OUT)):1,a=aB*life*bgFade(lx,ly);if(a<=.003)continue;
              const f=s>=Pf&&s<Pf+PL_FL?Math.sin(Math.PI*(s-Pf)/PL_FL):0;ctx.globalAlpha=a;
              const line=(chs,cs,k0,cy)=>{let w=0;chs.forEach((x,i)=>{w+=u(x);if(x==="["||chs[i+1]==="]")w-=.15});let x=lx-w*sz/2;
                chs.forEach((x0,i)=>{const k=k0+i,set=s>=PL_SET0+k*(Pf-PL_SET0)/(nA-1),br=x0==="["||x0==="]";
                  const chr=set||br?x0:CAPS[(Math.imul(Math.imul(col+977,73856093)^Math.imul(row+331,19349663)^Math.imul(k+17,83492791)^Math.imul(cyc,2654435761|0),2246822519|0)>>>8)%26];
                  vecGlyph(chr,x,cy+PP_MID*sz,sz,f?mix(cs[i]==="l"?LN:INK,ORG,f):cs[i]==="l"?LN:INK);x+=(u(x0)-(x0==="["||chs[i+1]==="]"?.15:0))*sz})};
              line(L1,"ddddd",0,ly-.525*sz);line(L2,C2,L1.length,ly+.525*sz)}
            ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0)}}
        L.sort((A,B)=>A.h-B.h||A.d-B.d);L.forEach(e=>e.f());
        // it shows from the middle of the screen out, like the grid on the first page (a soft-edged circle growing over GRID_IN ms)
        const rp=reduce||rewind||ezShown?1:eReveal(prog(t,freeT0(),GRID_IN));
        if(rp<1){ctx.setTransform(1,0,0,1,0,0);const R0=Math.hypot(cv.width,cv.height)/2,m=ctx.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,R0);
          const r=rp*(1+REV_EDGE),aA=x=>`rgba(0,0,0,${clamp((r-x)/REV_EDGE)})`;m.addColorStop(0,aA(0));if(r-REV_EDGE>0)m.addColorStop(Math.min(1,r-REV_EDGE),"#000");m.addColorStop(Math.min(1,Math.max(.001,r)),aA(Math.min(1,Math.max(.001,r))));   // (a soft edge REV_EDGE wide, its circle reaching 1 + REV_EDGE so the corners are fully in by the end)
          ctx.globalCompositeOperation="destination-in";ctx.fillStyle=m;ctx.fillRect(0,0,cv.width,cv.height);ctx.globalCompositeOperation="source-over"}
        ctx.setTransform(1,0,0,1,0,0)}}

    const pulse=1;   // (the lock pulse was removed: the circle is already moving when it closes)



    // credit, in the gap between the floating pieces
    const cOut=1-prog(t,T.credOut,180);
    // the "Assembled by / Oleg Yershov" credit: only on the first load (not when coming back, not on replay)
    if(!fromCircle&&!rewind&&!openMode&&t>T.credIn&&cOut>0&&S0>=CRED_MIN){ctx.setTransform(...plane(0));ctx.globalAlpha=cOut;   // (left out when it would be too small to read)
      // (fades in as a whole, no typing, from T.credIn over the time the typing used to take, 22 x T.cStep + 70 ms)
      drawText(credit,credFade(t-T.credIn),GREY,TITLE,null,credSub(t-T.credIn));ctx.globalAlpha=1}
    // smaller screens (where it would be too small in the gap): the credit sits below the circle instead, at a fixed
    // 11 px (the size of the BRAND [DIS]ASSEMBLY wordmark), centered, CRED_BELOW px under the circle's bottom edge; same timing
    else if(!fromCircle&&!rewind&&!openMode&&t>T.credIn&&cOut>0){const k=11/14,CRED_BELOW=36;
      ctx.setTransform(k*dpr,0,0,k*dpr,cx*dpr,(cy+(R+24)*S+CRED_BELOW+8*k)*dpr);ctx.globalAlpha=cOut;
      drawText(credit,credFade(t-T.credIn),GREY,TITLE,null,credSub(t-T.credIn));ctx.globalAlpha=1}

    // hover / focus: only once the tower has settled
    hov=null;
    const live=t>T.settled&&!leaving&&!ezRun;
    if(live&&mouse){
      // a piece that is (partly) turned flat is tested against its current, larger outline first
      for(const p of [...pieces].sort((A,B)=>B.h-A.h))if(!blocked(p)&&p.hitPoly&&inPoly(mouse,p.hitPoly)){hov=p;break}   // (game: locked pieces don't react)
      if(!hov)for(const p of pieces){if(blocked(p))continue;const poly=p.poly.map(q=>[cx+S*q[0],cy+S*(q[1]-sT*p.zf)]),sh=S*H*sT;
        if(inPoly(mouse,poly)||inPoly(mouse,poly.map(q=>[q[0],q[1]+sh]))){hov=p;break}}
    }
    // dragging: the dragged piece stays the hovered one wherever the cursor goes; while a box is dragged no piece reacts
    if(downReq){if(hov&&!drag&&live&&!reduce)drag={p:hov,k:"p",x0:downReq.x0,y0:downReq.y0,moved:false};downReq=null}   // touch: start the drag now
    if(drag&&(!live||reduce||!mouse||(narrow&&drag.k!=="p")))drag=null;   // (pieces can be dragged in the alternate look too, e.g. on phones)
    if(drag)hov=drag.k==="p"?drag.p:null;
    // sticky pieces: from the point where the cursor first touches a piece, the piece is pulled after the cursor
    // (rubber band, eased off toward PSTICK.max px) and stays hovered while held; once the cursor is more than
    // PSTICK.detach px from that point it lets go, turns back and springs to its spot
    for(const p of pieces){let tx=0,ty=0;p.qx=p.qx||0;p.qy=p.qy||0;p.qvx=p.qvx||0;p.qvy=p.qvy||0;
      const ok=live&&!narrow&&!reduce&&!!mouse;
      if(!p.pst&&ok&&hov===p){p.pst=true;p.gx=mouse[0]-p.qx;p.gy=mouse[1]-p.qy}
      if(drag&&drag.k==="p"&&drag.p===p){if(!p.pst){p.gx=mouse[0]-p.qx;p.gy=mouse[1]-p.qy}p.pst=true;const dx=mouse[0]-p.gx,dy=mouse[1]-p.gy,d=Math.hypot(dx,dy),M=PSTICK.max*DRAG_MORE,m=M*Math.tanh(d*PSTICK.pull/M);tx=d?dx/d*m:0;ty=d?dy/d*m:0}
      else if(p.pst){if(!ok||(hov&&hov!==p))p.pst=false;
        else{const dx=mouse[0]-p.gx,dy=mouse[1]-p.gy,d=Math.hypot(dx,dy);
          if(d>PSTICK.detach)p.pst=false;
          else{const m=PSTICK.max*Math.tanh(d*PSTICK.pull/PSTICK.max);tx=d?dx/d*m:0;ty=d?dy/d*m:0;if(!hov)hov=p}}}
      const w=p.pst?PSTICK.wFollow:PSTICK.wBack,z=p.pst?1:PSTICK.zBack,H=Math.min(dt,.05),N=Math.max(1,Math.ceil(H/.004)),h=H/N;   // (small fixed slices: no twitching)
      for(let i=0;i<N;i++){p.qvx+=(w*w*(tx-p.qx)-2*z*w*p.qvx)*h;p.qvy+=(w*w*(ty-p.qy)-2*z*w*p.qvy)*h;p.qx+=p.qvx*h;p.qy+=p.qvy*h}}
    // caption boxes have their own hover (they just grow a little; only the pieces open a chapter)
    for(const p of pieces){const bx=p.box,m=10*(p.bh||0),inBox=live&&!narrow&&!!mouse&&!hov&&!!bx&&!locked(p)&&mouse[0]>=bx[0]-m&&mouse[0]<=bx[2]+m&&mouse[1]>=bx[1]-m&&mouse[1]<=bx[3]+m;   // (a hovered box keeps its hover a little outside its edge, as it drifts)
      // sticky: once the cursor touches a box, the box (and the end of its line) is pulled after the cursor, stretching
      // like a rubber band; past STICK.detach px from its spot it lets go and springs back smoothly
      p.sx=p.sx||0;p.sy=p.sy||0;p.svx=p.svx||0;p.svy=p.svy||0;
      let tx=0,ty=0;
      if(bx&&!reduce&&!locked(p)){const ax=(bx[0]+bx[2])/2-p.sx,ay=(bx[1]+bx[3])/2-p.sy;   // the box's own spot (without the pull)
        if(!p.stuck&&inBox)p.stuck=true;
        if(drag&&drag.k==="b"&&drag.p===p){p.stuck=true;const dx=mouse[0]-ax,dy=mouse[1]-ay,MX=STICK.max*DRAG_MORE,MY=STICK.maxY*DRAG_MORE;tx=MX*Math.tanh(dx*STICK.pull/MX);ty=MY*Math.tanh(dy*STICK.pullY/MY)}
        else if(p.stuck){const dx=live&&!narrow&&mouse&&!hov?mouse[0]-ax:1e9,dy=mouse?mouse[1]-ay:0,d=Math.hypot(dx,dy);
          if(d>STICK.detach)p.stuck=false;
          else{tx=STICK.max*Math.tanh(dx*STICK.pull/STICK.max);ty=STICK.maxY*Math.tanh(dy*STICK.pullY/STICK.maxY)}}}
      else p.stuck=false;
      // (stepped in small fixed slices, so uneven frame times and mouse events don't make it twitch)
      {const w=p.stuck?STICK.wFollow:STICK.wBack,z=p.stuck?1:STICK.zBack,H=Math.min(dt,.05),N=Math.max(1,Math.ceil(H/.004)),h=H/N;
        for(let i=0;i<N;i++){p.svx+=(w*w*(tx-p.sx)-2*z*w*p.svx)*h;p.svy+=(w*w*(ty-p.sy)-2*z*w*p.svy)*h;p.sx+=p.svx*h;p.sy+=p.svy*h}}
      const on=inBox||!!p.stuck;
      {const w=BOX_EASE,H=Math.min(dt,.05),N=Math.max(1,Math.ceil(H/.004)),h=H/N;
        for(let i=0;i<N;i++){p.bv=(p.bv||0)+(w*w*((on?1:0)-(p.bh||0))-2*w*(p.bv||0))*h;p.bh=(p.bh||0)+p.bv*h}}}
    // (a critically damped spring: starts gently and slows right down for a long, soft finish, without overshooting)
    // a piece and its box are tied together by their line, with some slack (ROPE): when the cursor pulls one of them far
    // enough out, the line goes taut and tugs the other along, which then drifts on with low-gravity momentum (still
    // rising for a moment after the pulled one comes back down) and floats gently home
    {const h=Math.min(dt,.05),step=(p,k,lx,ly)=>{const sl=k==="b"?ROPE.boxSlack:ROPE.slack,pl=k==="b"?ROPE.boxPull:ROPE.pull;const X="l"+k+"x",Y="l"+k+"y",VX="l"+k+"vx",VY="l"+k+"vy";
        let x=p[X]||0,y=p[Y]||0,vx=p[VX]||0,vy=p[VY]||0;const dx=lx-x,dy=ly-y,d=Math.hypot(dx,dy);let ax=-ROPE.home*x-ROPE.damp*vx,ay=-ROPE.home*y-ROPE.damp*vy;
        if(d>sl){const f=pl*(d-sl)/d;ax+=f*dx;ay+=f*dy}
        vx+=ax*h;vy+=ay*h;x+=vx*h;y+=vy*h;p[X]=x;p[Y]=y;p[VX]=vx;p[VY]=vy};
      for(const p of pieces){step(p,"b",p.qx||0,p.qy||0);step(p,"p",p.sx||0,p.sy||0)}}   // lb: the box tugged by its piece; lp: the piece tugged by its box
    cv.style.cursor=drag&&drag.moved?"grabbing":hov?"pointer":"default";
    // narrow screens: no hover effect; a piece only turns flat once it's clicked (then its chapter opens)
    // the clicked piece carries on turning flat at the hover's own speed (so a quick click still finishes the turn first,
    // instead of waiting for the slow zoom)
    for(const p of pieces){const clicked=!!leaving&&leaving.id===p.id&&!leaving.back;   // (zooming back out: it turns back into the 3D view)
      const on=clicked||(live&&!narrow&&(hov===p||p.focus||p.menuHov)),   // (menuHov: its chapter is hovered in the sidebar)
      w=TURN_EASE,h=Math.min(dt,.05);
      p.hv=(p.hv||0)+(w*w*((on?1:0)-p.h)-2*w*(p.hv||0))*h;p.h+=p.hv*h;
      // the hover shrink (HOVER_GROW) has its own spring: a hovered piece shrinks as it turns flat; a clicked one keeps
      // whatever size it had at the click (shrunk if it was hovered, full size from a tap or the keyboard) and the camera
      // zooms in on it as it is
      // zooming back out: its size eases back to normal on the zoom's own curve (its own spring was much quicker than the
      // zoom, so the piece visibly jumped in size before it started turning back)
      // (a click that comes before the hover has finished, e.g. a tap or the keyboard, waits: leaving.pend, below)
      // (the zoom starts once the hover is mostly there, CLICK_AFTER; the last bit of the turn and shrink carries on into it)
      if(clicked&&!FLY_THROUGH&&!leaving.pend){p.sv=0;p.s2=leaving.s20+(1-leaving.s20)*openP;leaving.s2=p.s2}   // (the shrink finishes exactly as the zoom does, on its curve)
      else if(clicked&&(leaving.pend||leaving.grow)){p.sv=(p.sv||0)+(w*w*(1-(p.s2||0))-2*w*(p.sv||0))*h;p.s2=(p.s2||0)+p.sv*h;leaving.s2=p.s2;
        if(leaving.pend&&p.s2>CLICK_AFTER&&p.h>CLICK_AFTER){leaving.pend=false;leaving.grow=true;leaving.at=now;leaving.h0=p.h;leaving.s20=p.s2}}   // the click's move starts now
      else if(clicked){p.sv=0;leaving.s2=p.s2||0}
      else if(leaving&&leaving.id===p.id&&leaving.back){p.sv=0;p.s2=(leaving.s2||0)*(1-bP)}
      else{p.sv=(p.sv||0)+(w*w*((on?1:0)-(p.s2||0))-2*w*(p.sv||0))*h;p.s2=(p.s2||0)+p.sv*h}}   // critically damped: soft start, long soft finish, both ways

    // pieces, lowest and furthest back first
    // (replay: hidden while rewinding; they fade in once the circle has turned flat, flatAt)
    const txtA=fromCircle||rewind?0:(1-prog(t,T.textOut,300))*(openMode?eIO(prog(performance.now(),flatAt,500)):1);   // words on the pieces only on the first load, not when coming back
    // growing out of the logo: the pieces (not the grid) are scaled down to the logo's size at its spot, in its flat
    // colors, and grow into place (zoom on a log scale so the growth looks even, soft ease)
    let lz=null;
    if(lf){const k=eSoft(prog(now,lf.at,LOGO_IN));if(k>=1)lf=null;else{const cr=cv.getBoundingClientRect(),F=proj(0,0,0);
      const Z0=(440*lf.r.width/1000)/(R*S),C0=[lf.r.left+lf.r.width/2-cr.left,lf.r.top+lf.r.height/2-cr.top];
      lz={k,Z:Math.pow(Z0,1-k),F,C:[lerp(C0[0],F[0],k),lerp(C0[1],F[1],k)]}}}
    const st=pieces.map((p,i)=>({p,s:pieceState(p,i,t)}));
    // END_ZOOM: each real piece's offset from its spot in the joined circle (height and spread), so the pattern's other circles
    // assemble upward the same way (used by the pattern next frame)
    if(ezCam&&ez&&ez.zJ!=null){ezOff={};st.forEach(q=>{ezOff[q.p.k]={z:q.s.z-ez.zJ,o:q.s.o||0}})}else ezOff=null;
    // END_ZOOM: once the falling circles have started, the real circle is part of the middle column: it drops with it (the
    // pattern's own drop, in the circle's units)
    if(ezCam&&ez.clk&&!reduce&&loopClk>=0){const P=BG_HOLD+3*BG_STAG+BG_DROP,tau=((loopClk%P)+P)%P,dzU=4*BG_ROW*R/(BG_SIZE*sTf);
      st.forEach(q=>{const b=3-q.p.order;q.s.z-=dzU*bgDown(clamp((tau-BG_HOLD-b*BG_STAG)/BG_DROP))+bgDip(loopClk,tau,b)*dzU/2})}
    st.forEach(q=>{const c=q.s;q.key=c.z+.05*cT*(sP*c.dx+cP*c.dy)*200+1e4*clamp(q.p.h)-(dropP(q.p)>0?1e5:0)});   // a hovered piece is drawn on top; falling pieces pass behind the rest
    st.sort((A,B)=>A.key-B.key);
    // the pieces are worked out first (pr), then drawn. Pieces whose heights overlap (closer than their thickness: the closed
    // circle, a piece settling into it or letting go of it) are drawn together, layer by layer from the lowest up (bottom,
    // wall slices, top: all flat, and seen from above a higher layer is always in front of a lower one), so a neighbor's top
    // covers exactly the parts of a wall it really hides, gradually as a piece settles in: the tabs fit with nothing showing
    // and nothing is erased. The one real hole, in the middle where the four rounded center corners meet, gets no walls inside
    // it (wherever they'd show through its opening on screen: a circle of radius SEAM_MID at the top surface; looking in at an angle, a straight-down column wasn't enough), growing in as all four come together (height and gap), so it shows the page like the
    // flat circle. Any other piece (fading, hovered or turning flat, or with no thickness on screen) is drawn whole, as before.
    const pcm=ezCam?ezCam.pc:cam,pcPt=([x,y])=>pcm?[pcm.C[0]+pcm.Z*(x-pcm.F[0]),pcm.C[1]+pcm.Z*(y-pcm.F[1])]:[x,y];   // the pieces' camera (END_ZOOM: mapped into the pattern)
    const pr=[];
    for(const {p,s} of st){
      let alpha=s.al*fadeOther(p)*(freeLay?(rewind?eIO(prog(now,rewind.at+200,600)):ezShown?0:1):1);if(alpha<=0)continue;   // (dimF: game, dimmed while locked; the game done: the pieces are off the screen; on a reset they fade back in, as the closed circle in the middle)
      const fadeA=alpha<.999?alpha:1;if(fadeA<1)alpha=1;   // fading: drawn solid on its own layer (see layerOn)
      // (the other pieces don't fall away any more: they just fade out where they are, with everything else)
      const hv=leaving&&leaving.id===p.id&&!leaving.back&&!leaving.pend&&!FLY_THROUGH?(h0=>h0+(1-h0)*openP)(eIO(clamp(leaving.h0))):leaving&&leaving.id===p.id?Math.max(eIO(clamp(p.h)),zoomP):eIO(clamp(p.h)),HOVER_FILL=0,fillC=hv>0&&HOVER_FILL?mix(p.fill,p.stroke,HOVER_FILL*hv):p.fill,sideC=hv>0&&HOVER_FILL?mix(p.side,p.stroke,HOVER_FILL*hv):p.side;   // (HOVER_FILL: how much deeper a hovered / clicked piece fills; was .3, now 0: it keeps its own colors)
      const local=()=>{ctx.scale(pulse,pulse);ctx.translate((s.fx||0)+s.dx*s.o,(s.fy||0)+s.dy*s.o);
        const c0=s.dx*200,c1=s.dy*200;ctx.translate(c0,c1);ctx.rotate(s.rot*Math.PI/180);ctx.scale(s.sc,s.sc);ctx.translate(-c0,-c1)};
      // hover: the piece turns back to flat (facing the viewer) and grows, pivoting around its own middle so it stays in place
      const ca=Math.cos(p.k*Math.PI/2),sa=Math.sin(p.k*Math.PI/2);
      const Cx=cen[0]*ca-cen[1]*sa+s.dx*s.o,Cy=cen[0]*sa+cen[1]*ca+s.dy*s.o;let [Ax,Ay]=pcPt(proj(Cx,Cy,s.z));{const [fx,fy]=floatOf(p,t),fz=ezRun?0:(pcm?pcm.Z:1)*(1-ezW);Ax+=fx*fz;Ay+=fy*fz}   // (the drift zooms with the camera too)if(cam&&leaving&&leaving.id===p.id){Ax+=cam.d[0];Ay+=cam.d[1]}
      if(lz){Ax=lz.C[0]+lz.Z*(Ax-lz.F[0]);Ay=lz.C[1]+lz.Z*(Ay-lz.F[1])}
      const shr=eIO(clamp(p.s2||0));   // the hover shrink (not on a clicked piece)
      let g=(1+HOVER_GROW*shr)*s.ts*(pcm?pcm.Z:1)*(lz?lz.Z:1);   // every piece scales with the camera zoom (and the logo grow)
      const gh=1+HOVER_GROW*shr,thh=th*(1-hv),phh=ph*(1-hv),sTh=Math.sin(thh),cTh=Math.cos(thh),sPh=Math.sin(phh),cPh=Math.cos(phh);
      const ma=S*g*cPh,mc=-S*g*sPh,mb=S*g*cTh*sPh,md=S*g*cTh*cPh,me=Ax-(ma*Cx+mc*Cy),mf0=Ay-(mb*Cx+md*Cy);
      const planeP=z=>[ma*dpr,mb*dpr,mc*dpr,md*dpr,me*dpr,(mf0-S*gh*(pcm?pcm.Z:1)*sTh*(z-s.z))*dpr];   // thickness isn't affected by the tower scale
      p.face=planeP(s.z);p.faceS=S*g*Math.hypot(cPh,cTh*sPh);   // top face (and how much it scales text along its length), for the narrow-screen label
      if(narrow)p.faceC=[areaCen[0]*ca-areaCen[1]*sa+s.dx*s.o,areaCen[0]*sa+areaCen[1]*ca+s.dy*s.o];   // label: middle of the piece's area
      const shape=z=>{ctx.setTransform(...planeP(z));local();ctx.rotate(p.k*Math.PI/2);trace()};
      p.hitPoly=hv>.01?outline.map(([x,y])=>{const X=x*ca-y*sa+s.dx*s.o,Y=x*sa+y*ca+s.dy*s.o;return [ma*X+mc*Y+me,mb*X+md*Y+mf0]}):null;
      if(GAME&&ORDER.indexOf(p.id)===gameAt){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;   // the chapter to open: where it is on screen (its top face, plus its thickness below), for the arrow pointing at it
        for(const [x,y] of outline){const X=x*ca-y*sa+s.dx*s.o,Y=x*sa+y*ca+s.dy*s.o,sx=ma*X+mc*Y+me,sy=mb*X+md*Y+mf0;if(sx<x0)x0=sx;if(sx>x1)x1=sx;if(sy<y0)y0=sy;if(sy>y1)y1=sy}
        const cX=areaCen[0]*ca-areaCen[1]*sa+s.dx*s.o,cY=areaCen[0]*sa+areaCen[1]*ca+s.dy*s.o;p.bb={cx:ma*cX+mc*cY+me,cy:mb*cX+md*cY+mf0,x0,x1,y0,ym:(y0+y1+S*gh*(cam?cam.Z:1)*sTh*H)/2}}
      // current left/right edge of the piece on screen (while it's turning flat), so its lines can keep their distance
      p.ext=p.hitPoly?[Math.min(...p.hitPoly.map(q=>q[0])),Math.max(...p.hitPoly.map(q=>q[0]))]:null;
      const strokeC=lz?mix(MINI_C[p.id],p.stroke,lz.k):p.stroke;   // (the logo has no outlines: they come in as it grows)
      // the game-done screen (freeLay): the locked pieces are dimmed by lightness, not opacity: their colors mixed toward the page
      // as far as the opacity would have faded them, so they stay solid and the background pattern doesn't show through
      const dimL=ezCam?(()=>{const cX=s.dx*s.o,cY=s.dy*s.o;return 1-(1-lerp(dimK(p),1-BG_A,eIO(clamp((ezW-.35)/.65))))*(1-endF())*lerp(1,fadeAtF(ma*cX+mc*cY+me,mb*cX+md*cY+mf0),1-ezCalm())})()   /* (the feather eases in over the rise, so the tower doesn't lighten at once) */:dimK(p),PAGE="#fdfcf7",fillD=dimL?mix(fillC,PAGE,dimL):fillC,sideD=dimL?mix(sideC,PAGE,dimL):sideC,strokeD=dimL?mix(strokeC,PAGE,dimL):strokeC;
      // outline thickness: as in the intro, but once a piece is shown bigger on screen than the intro circle (zoomed in on a
      // click) it thickens with it, so the zoomed piece looks the same weight as the flat pieces in the opening
      const lwP=ezCam?lerp(lw,Math.max(.6,lw*.6),ezW):lw*Math.max(1,Math.hypot(ma,mb)/S0);   // (END_ZOOM: thins to the pattern's line)   // (hypot(ma, mb): the piece's actual on-screen scale; S0: the intro circle's)
      const N=Math.min(48,Math.ceil(S*gh*H*sTh*dpr));
      // the game: the chapter to open pulses with a soft glow around it, in its light glow color (the chapter color 60%
      // toward white, like the caption boxes' glow), swelling in and out every GLOW_PER ms. The glow comes from the piece's
      // bottom outline (that has the right perspective for what's around the piece) and its top one, filled with a blurred
      // shadow; the piece drawn over them covers the inside. (Ripples were tried before.) With reduced motion: a steady glow.
      const glow=()=>{if(PGLOW&&(p.gk||0)>.01&&fadeA>=1){const pl=glowPl(p),a=Math.round(255*GLOW_A*p.gk*pl);
        if(a>0){ctx.save();const gc=mix(p.stroke,"#ffffff",LIT),ga=k=>gc+Math.round(a*k).toString(16).padStart(2,"0");
          const gz=Math.max(1,Math.hypot(ma,mb)/S0),FAR=2e4;ctx.shadowBlur=GLOW_BLUR*(.6+.4*pl)*dpr*gz;ctx.shadowOffsetX=FAR;
          ctx.fillStyle=ctx.strokeStyle="#000";ctx.lineJoin="round";ctx.lineWidth=2*GLOW_SPREAD*dpr*gz;   // the shape itself is drawn far off screen, so only its shadow shows; the thick stroke gives the glow a solid spread before the blur
          for(let i=0;i<GLOW_PASSES;i++)[s.z-H,s.z].forEach(z=>{ctx.shadowColor=ga(z===s.z?GLOW_UP:1);ctx.setTransform(1,0,0,1,-FAR,0);ctx.transform(...planeP(z));local();ctx.rotate(p.k*Math.PI/2);trace();ctx.setTransform(1,0,0,1,-FAR,0);ctx.fill();ctx.stroke()});ctx.restore()}}};   // (drawn GLOW_PASSES times over, so the glow builds up stronger)
      const fillT=lz?mix(MINI_C[p.id],fillC,lz.k):PGLOW&&(p.gk||0)>.01?mix(fillD,mix(p.stroke,"#ffffff",LIT),GLOW_TOP*p.gk*glowPl(p)):fillD;   // (the chapter to open: its top face tints toward the glow color with the pulse, GLOW_TOP of the way at the peak)
      const bottom=()=>{shape(s.z-H);ctx.fillStyle=sideD;ctx.fill();screen();ctx.strokeStyle=strokeD;ctx.lineWidth=lwP;ctx.stroke()};
      const slice=k=>{shape(s.z-H*k/N);ctx.fillStyle=sideD;ctx.fill()};
      const top=()=>{shape(s.z);ctx.fillStyle=fillT;ctx.fill();screen();ctx.strokeStyle=strokeD;ctx.lineWidth=lwP;ctx.stroke();
        if(txtA>0&&!(p.k===3&&S0<TAG_MIN)){ctx.setTransform(...planeP(s.z));local();ctx.globalAlpha=alpha*txtA;   // (the tagline is left out when it would be too small to read)
          drawText(p.lines,p.k===3?j=>prog(t,s.t0+330+j*12,80):()=>1,p.ink,TITLE);ctx.globalAlpha=alpha}};
      pr.push({p,s,alpha,fadeA,N,planeP,glow,bottom,slice,top,solo:fadeA<1||hv>.01||N<1});
    }
    // which pieces are drawn together: chains of pieces whose heights overlap
    const gid=pr.map((_,i)=>i),root=i=>{while(gid[i]!==i)i=gid[i]=gid[gid[i]];return i};
    for(let i=0;i<pr.length;i++)for(let j=0;j<i;j++)if(!pr[i].solo&&!pr[j].solo&&Math.abs(pr[i].s.z-pr[j].s.z)<H)gid[root(i)]=root(j);
    const drawWhole=q=>{if(q.fadeA<1)layerOn();ctx.globalAlpha=q.alpha;q.glow();
      if(q.N>=1){q.bottom();for(let k=q.N-1;k>=1;k--)q.slice(k)}
      q.top();ctx.globalAlpha=1;if(q.fadeA<1)layerOff(q.fadeA)};
    const onTop=FO()&&openMode&&freeLay;   // pieces flying off at the end of the game: above the page text (cvTop)
    if(topDirty){tctx.setTransform(1,0,0,1,0,0);tctx.clearRect(0,0,cvTop.width,cvTop.height);topDirty=false}
    if(onTop){ctx=MAIN=tctx;ctx.lineCap="round";ctx.lineJoin="round";topDirty=true}
    const drawn=new Set();
    for(let i=0;i<pr.length;i++){const q=pr[i];
      if(q.solo){drawWhole(q);continue}
      const r=root(i);if(drawn.has(r))continue;drawn.add(r);
      const m=pr.filter((u,j)=>!u.solo&&root(j)===r);
      if(m.length===1){drawWhole(q);continue}
      // the middle hole: no walls in a column there, growing in as all four come together
      const zs=m.map(u=>u.s.z),cl=m.length===4?clamp(1-(Math.max(...zs)-Math.min(...zs))/H)*clamp(1-Math.max(...m.map(u=>Math.abs(u.s.o)))/T.hover):0,rM=SEAM_MID*cl;
      m.forEach(u=>{ctx.globalAlpha=u.alpha;u.glow()});
      const L=[];m.forEach(u=>{const o=pr.indexOf(u);L.push({h:u.s.z-H,o,u,w:1,f:u.bottom});
        for(let k=u.N-1;k>=1;k--)L.push({h:u.s.z-H*k/u.N,o,u,w:1,f:()=>u.slice(k)});
        L.push({h:u.s.z,o,u,w:0,f:u.top})});
      L.sort((A,B)=>A.h-B.h||A.o-B.o);   // lowest first (same height: back to front)
      for(const e of L){ctx.globalAlpha=e.u.alpha;
        if(e.w&&rM>.5){ctx.save();ctx.setTransform(...e.u.planeP(e.u.s.z));ctx.beginPath();ctx.rect(-1e4,-1e4,2e4,2e4);ctx.arc(0,0,rM,0,2*Math.PI);ctx.clip("evenodd");e.f();ctx.restore()}
        else e.f()}
      ctx.globalAlpha=1}
      if(onTop){ctx.globalAlpha=1;ctx=MAIN=BASE}
      // the game: a small arrow on the chapter to open, pointing down at the middle of its top face and bouncing gently, in its outline
      // color; it comes and goes with its glow (p.gk). ARROW: gap between its tip and the piece's middle, its length, head
      // size, line width, the bounce's height and period (ms); alt: its size on smaller screens. (Three carets beside the
      // piece, flashing toward it, came before.)
      {const ap=GAME&&!gameFree&&!freeLay?pieces.find(q=>ORDER.indexOf(q.id)===gameAt):null;
        if(ap&&ap.bb&&(ap.gk||0)>.01){const A=ARROW,k=S1/sRef,bm=Math.max(BLINK.width,BLINK.glowUp,BLINK.glowIn+BLINK.glow),
            bv=(swayClk-T.blinkAt-bShift(ap.order*5+1))/1000/BLINK.period-(ap.order*5)/5*.1-bm/(1+2*bm),   // (the blink's clock, 0 at each of the piece's glow peaks)
            u=reduce?0:(((bv*2)%1)+1)%1,   // two bounces per glow: one landing as the piece glows brightest, one halfway to the next (it bounced every ARROW.per ms on its own)
           bo=Math.abs(Math.sin(Math.PI*u))**1.4;   // the bounce: up and back down, softly at the top
          const x=ap.bb.cx,tip=ap.bb.cy-(A.gap+A.h*bo)*k,top=tip-A.len*k,hs=A.head*k;
          ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=ap.gk*(1-eOut(clamp((ap.h||0)*5)));ctx.strokeStyle=ap.stroke;   // (fades out right as the piece is hovered: gone by a fifth of its turn to flat)
          ctx.lineWidth=A.w*k;ctx.lineCap="round";ctx.lineJoin="round";
          const q=hs/5.5;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,tip-q);   // the head: a V, its tip only slightly rounded (ARROW.round; it was rounded like the menu caret)
          const c=ARROW.round*q,T0=tip+c/2;ctx.lineJoin=ARROW.round?"round":"miter";   // (a V with straight 45' arms, its corner rounded over c; the curve's visual tip lands on tip)
          ctx.moveTo(x-5.5*q,T0-5.5*q);if(c>0){ctx.lineTo(x-c,T0-c);ctx.quadraticCurveTo(x,T0,x+c,T0-c)}else ctx.lineTo(x,T0);ctx.lineTo(x+5.5*q,T0-5.5*q);ctx.stroke();ctx.restore()}}   // (round 0: a plain sharp corner, no zero-length curve)


    // chapter labels with leader lines
    if(t>T.labels){
      for(const p of pieces){
        const [lfx,lfy]=floatOf(p,t),[bfx0,bfy0]=floatBox(p,t),bfx=bfx0+(p.sx||0)+(p.lbx||0),bfy=bfy0+(p.sy||0)+(p.lby||0),lcx=cx+lfx,lcy=cy+lfy;   // the piece's drift, and its box's own drift
        // (alternate look: all four names fade in together, once the last piece has landed: ALT_NAMES_IN ms, soft in-out)
        const t0=narrow?ALT_NAMES_AT:p.labAt,lp=narrow?eIO(prog(t,t0,ALT_NAMES_IN)):eOut(prog(t,t0,T.labelD));if(lp<=0||freeLay||ezRun||REC&&!REC.labels){p.box=null;continue}   // (the game done: no labels, on any screen size)
        const ALT_NUMS=false;   // the CH.01 ... CH.04 numbers on the pieces in the alternate look (smaller screens): off (set true to bring them back)
        if(narrow&&!ALT_NUMS){p.box=null;continue}
        if(narrow){   // small screens: chapter name printed on the piece's top face
          // (no leader line in the alternate look: just the name on the piece)
          // drawn in the piece's own (tilted) top-face plane, so the text lies on the face at the same angle as the shape
          if(!p.face){p.box=null;continue}
          // constant on-screen size: it doesn't grow when the piece turns flat on hover (or shrink with the piece)
          const fs=Math.max(12,24*S)*Math.hypot(cP,cT*sP)/p.faceS*(cam?cam.Z:1);   // (zooms with the camera when a piece is clicked)
          ctx.setTransform(...p.face);   // Proto Mono Regular
          const nm="CH."+String(ORDER.indexOf(p.id)+1).padStart(2,"0");   // just the chapter number (CH.01-CH.04), not the name
          // the other pieces' names fade out on a click (the same ALT_NAMES_IN fade they came in with) and fade back in as
          // the zoom back out ends
          let oN=1;if(leaving&&leaving.id!==p.id){const o=eIO(prog(now,leaving.at,ALT_NAMES_IN)),
            b=leaving.back?eIO(prog(now,leaving.back.at+BACK_TXT*.5+BACK_D-ALT_NAMES_IN,ALT_NAMES_IN)):0;oN=1-o*(1-b)}
          // the clicked piece's own name: gone while it's turned (it fades as it turns flat), and on the way back it fades
          // in together with the others, at the end of the zoom back out (not as soon as the piece starts turning back)
          let hN=1-eIO(clamp(p.h));if(leaving&&leaving.id===p.id)hN=leaving.back?eIO(prog(now,leaving.back.at+BACK_TXT*.5+BACK_D-ALT_NAMES_IN,ALT_NAMES_IN)):Math.min(hN,1-eIO(clamp(p.h)));
          ctx.globalAlpha=lp*labFade(p)*dimF(p)*oN*hN;   // the name fades away as the clicked piece turns flat
          // number only (CH.01-CH.04); drawn into an image and moved with the piece (live text shimmered while moving)
          textImg(nm,p.faceC[0],p.faceC[1],fs,p.ink,TITLE);
          ctx.globalAlpha=1;p.box=null;continue;
        }
        // hover: the label line gets longer (f) and the text moves outward with it, at its normal size
        const f=1+LABEL_GROW*eIO(clamp(p.h));
        // lines always start 16 px from the piece's current edge, so they follow it in and out while it turns flat on hover;
        // the text end (col) stays put apart from the hover extension
        // the line starts at the floating piece and ends at the box, which floats on its own; the line is a row of dots
        // that each drift a little, so it stays roughly straight between its two moving ends
        const sg=p.right?1:-1,ax0=lcx+S*p.lab.x+sg*16;let ay=lcy+S*p.lab.y,col=cx+bfx+S*p.lab.x+sg*16+sg*S*130*labK*f,cay=cy+bfy+S*p.lab.y;
        let ax=p.ext?(p.right?p.ext[1]:p.ext[0])+sg*16:ax0;
        // the clicked piece's label stays while the camera zooms in: its box zooms with the scene (like the grid), its line
        // runs from the (drifting) piece's edge to it, and its dots keep blinking
        let zk=1;
        // (zooming: the camera scales everything, the drift included, so it's magnified like the rest of the scene)
        if(cam&&leaving&&leaving.id===p.id){zk=cam.Z;
          let [,y]=camPt([ax0,ay]);y+=cam.d[1];
          if(p.hitPoly){let y0=1e9,y1=-1e9;for(const q of p.hitPoly){if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1]}const m=(y1-y0)*.25;y=Math.min(y1-m,Math.max(y0+m,y))}
          ay=y;ax=p.ext?p.ext[1]+16*zk:ax;[col,cay]=camPt([col,cay])}
        else if(cam){zk=cam.Z;   // the other pieces' labels zoom with the camera too (their line still starts 16 px, zoomed, from the piece)
          const q=camPt([ax0,ay]);ay=q[1];ax=p.ext?(p.right?p.ext[1]:p.ext[0])+sg*16*zk:q[0];[col,cay]=camPt([col,cay])}
        screen();ctx.globalAlpha=labFade(p);ctx.fillStyle=dimK(p)?mix(p.lineC,PAGE_C,dimK(p)):p.lineC;   // dots: halfway between the piece's fill and stroke
        dotK=zk*(1-(1-labK)*LAB_DOT);dotBK=1-eIO(clamp(p.dk||0));dotLine(ax,ay,col,cay,lp,p.order*5+1,t,Math.round(S*130*labK/9));dotK=1;dotBK=1;   // (a locked chapter: no swell along its line, dotBK)   // dot count from the resting length (hover just spreads them)
        
        // caption: a box like the menu sections (same fill, outline and corner radius), with "CHAPTER 01" in the small
        // section-title style, a divider under it, then the dot + chapter name in the menu-link style; it fades in as the
        // line arrives and its text types in
        // (drawn once into a small image and moved as a whole, so its text doesn't wobble while it floats)
        {const bA=clamp((lp-.8)/.2)*labFade(p);
          if(bA>0){const L=capLayout(p),bs=1+BOX_GROW*clamp(p.bh||0),k0=bs*zk*labK,bw=L.w*k0,bh=L.h*k0,lw0=L.sw*k0;   // (labK: smaller on narrower windows, its outline thinning with it)   // (zk: zooming with the camera)
            // hovering the box grows it (around the end of its line, so the line still meets it)
            const x0=p.right?col+10*zk:col-10*zk-bw,y0=cay-bh/2;
            const n=Math.floor(clamp((t-(t0+T.labelD*.8))/T.chStep/L.text.length)*L.text.length);   // letters typed so far
            // at rest: the crisp image at its own size; while growing: one image drawn at the full hover size, scaled smoothly
            // (re-drawing the text at every in-between size made it jitter)
            const fl=blinkEnd(p.order*5+1,t)*(1-eIO(clamp(p.dk||0))),lit=mix(p.stroke,"#ffffff",LIT),glow=p.glowC||(p.glowC=withL(p.stroke,GLOW_L));
            const box=()=>{ctx.beginPath();ctx.roundRect(x0+lw0/2,y0+lw0/2,bw-lw0,bh-lw0,8*k0)};
            // the swell reaches the box: it glows in the same style as the chapter piece to open (GLOW_BLUR, GLOW_SPREAD,
            // GLOW_A, GLOW_PASSES, in the light glow color, the chapter color 60% toward white) and its fill tints toward that
            // color like the piece's top face (GLOW_TOP); only the glow is drawn (its shape far off screen, only its shadow lands here)
            if(fl>.01){const sp=GLOW_SPREAD*k0,far=1e4;ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=bA*fl*GLOW_A;
              ctx.shadowColor=lit;ctx.shadowBlur=GLOW_BLUR*k0*dpr;ctx.shadowOffsetX=far*dpr;ctx.fillStyle="#000";
              ctx.beginPath();ctx.roundRect(x0-sp-far,y0-sp,bw+2*sp,bh+2*sp,8*k0+sp);for(let i=0;i<GLOW_PASSES;i++)ctx.fill();ctx.restore()}
            // fill: off-white, lighting up toward the glow color (a lighter version of the chapter color) when the swell arrives
            screen();ctx.globalAlpha=bA;ctx.fillStyle=mix(CAP.bg,lit,GLOW_TOP*fl);box();ctx.fill();
            // its outline: stroked live every frame at its true width (CAP.sw); a pre-drawn image moved between pixels got
            // resampled, which smeared it thicker, and snapping that image to whole pixels made it jump around
            ctx.strokeStyle=dimK(p)?mix(p.stroke,PAGE_C,dimK(p)):p.stroke;ctx.lineWidth=lw0;box();ctx.stroke();ctx.globalAlpha=1;
            capText(p,L,n,x0+CAP.padX*k0,y0+bh/2,k0,bA,dimK(p)?mix(p.stroke,PAGE_C,dimK(p)):p.stroke);   // its text, on top
            p.box=[x0,y0,x0+bw,y0+bh];   // the box only (hover target for its grow; not a link)
          }else p.box=null;
        }
      }
    }
    for(const p of pieces)if(p.capEl&&p._capF!==frameNo&&p.capEl.style.display!=="none")p.capEl.style.display="none";   // boxes not drawn this frame: hide their text
    frameNo++;
    // the clicked, zoomed-in piece: its chapter name fades in in the middle of it, holds and fades out, then the
    // chapter's description does the same (T.nameAt / T.descAt ...), then the camera flies through
    if(leaving){const p=pieces.find(q=>q.id===leaving.id),inOut=(at,hold)=>eOut(prog(now,zoomAt+at,T.capIn))*(1-eIO(prog(now,zoomAt+at+T.capIn+hold,T.capOut)));
      const nA=inOut(T.nameAt,T.nameHold)*bT,dT=now-(zoomAt+T.descAt),dA=(dT>0?(FLY_THROUGH?1-eIO(prog(now,zoomAt+T.descAt+T.descType+T.descHold,T.capOut)):1):0)*bT;   // (no fly-through: the description stays until zooming back out)   // dA: the description's fade-out (it types in letter by letter, below)
      if(p&&p.hitPoly&&nA+dA>0){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [x,y] of p.hitPoly){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
        // the text is drawn once into images (sized from the piece's width the first time) and then only moved and scaled
        // with the piece: drawing it fresh each frame at a slightly different size and spot made the letters snap and jitter
        if(!leaving.txt)leaving.txt=leaveText(p,x1-x0);
        const L=leaving.txt,k=(x1-x0)/L.w0,cx0=(x0+x1)/2,cy0=(y0+y1)/2;
        ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
        // drawn as vector letters from the font's outlines (vecGlyph) when it has them all: the images below were shrunk a
        // lot while zooming back out, which made the letters jitter
        const vecOK=ln=>PP&&[...ln.txt].every(c=>PP.g[c]);
        const WORD_TIGHT=.25,PERIOD_KERN=.15;   // WORD_TIGHT: also taken off after each comma   // PERIOD_KERN: a period sits 0.15 em closer to the letter before it (like the header)
          // spaces between words 0.25 em narrower (like the "Four parts. / One brand." header)
        const vecLine=(ln,cy,alphaAt,subAt)=>{const sz=ln.size*k,ls=-.05*sz,chs=[...ln.txt],by=cy+ln.capH*k/2;
          const adv=chs.map((c,i)=>PP.g[c][0]*sz/PP.upm+ls-(c===" "?WORD_TIGHT*sz:0)-(chs[i+1]==="."?PERIOD_KERN*sz:0)-(c===","?WORD_TIGHT*sz:0));   // (after a comma the gap is 0.25 em narrower again, the same as the spaces: the comma's own cell leaves extra room)
          // centered on the text without a trailing period (the period hangs outside the centering): the width up to where
          // the period starts; otherwise the whole line
          const last=chs.length-1,hang=chs[last]==="."&&last>0,e=hang?last:chs.length;
          // (the width of the letters themselves: without the period's kerning, which pulls the period in, not the letters, and
          // without the last letter's trailing letter spacing; before, the kerning made the line measure short, so it sat too far right)
          const cw=adv.slice(0,e).reduce((a,b)=>a+b,0)+(hang?PERIOD_KERN*sz:0)-ls;let x=cx0-cw/2;
          screen();chs.forEach((c,i)=>{const a=alphaAt(i);if(a>0){ctx.globalAlpha=a;vecGlyph(subAt?subAt(i,c):c,x,by,sz,p.ink)}x+=adv[i]});ctx.setTransform(1,0,0,1,0,0)};
        // the description unscrambles as it comes in (like the credit and the end page's title): each letter
        // cycles through random capitals (a new one every CRED_CYC ms) and settles on its own letter;
        // each description letter cycles for LEAVE_SCR.desc ms after it types in (Proto Mono is monospaced, so the
        // random letters take the same room)
        const scrCh=(k,u,c)=>{if(c===" "||c==="."||c===",")return c;const b=Math.floor(Math.max(0,u)/CRED_CYC),h=Math.imul(k*7919+b*104729+credSeed,2654435761)>>>0;const r=CRED_CAPS[h%26];return PP.g[r]?r:c};
        if(nA>0&&vecOK(L.name))vecLine(L.name,cy0,()=>nA);   // (the chapter name just fades in, no scramble)
        else if(nA>0){const img=L.name.img,w=img.width/L.res*k,h=img.height/L.res*k;ctx.globalAlpha=nA;ctx.drawImage(img,(cx0-w/2)*dpr,(cy0-L.name.mid*k)*dpr,w*dpr,h*dpr)}   // (centered on the middle of its capitals)
        // the description types in letter by letter (like the tagline on the title): each letter is its own slice of
        // its line's image, fading in over T.descFade ms, T.descStep ms after the one before
        if(dA>0&&L.desc.every(vecOK)){let j=0;L.desc.forEach((ln,r)=>{const j0=j;
            vecLine(ln,cy0+(r-(L.desc.length-1)/2)*L.lh*k,i=>dA*clamp((dT-(j0+i)*T.descStep)/T.descFade),(i,c)=>{const u=dT-(j0+i)*T.descStep;return u>=LEAVE_SCR.desc?c:scrCh(100+j0+i,u,c)});j+=[...ln.txt].length+1})}
        else if(dA>0){let j=0;L.desc.forEach((ln,r)=>{const img=ln.img,R=L.res,w=img.width/R*k,h=img.height/R*k,
            lx=cx0-w/2,ly=cy0+(r-(L.desc.length-1)/2)*L.lh*k-ln.mid*k;
          for(let i=0;i<ln.xs.length-1;i++,j++){const a=dA*clamp((dT-j*T.descStep)/T.descFade);if(a<=0)continue;
            const sx=ln.xs[i],sw=ln.xs[i+1]-sx;ctx.globalAlpha=a;
            ctx.drawImage(img,sx*R,0,sw*R,img.height,(lx+sx*k)*dpr,ly*dpr,sw*k*dpr,h*dpr)}
          j++});}   // (+1 for the space the line break took)
        ctx.globalAlpha=1;
        // no fly-through: the hold lasts ZOOM_STAY ms after the description has typed in (counted again after the
        // bottom-right GET THE BOOK button was last hovered), then it zooms back out
        if(!FLY_THROUGH){const revAt=zoomAt+T.descAt+L.n*T.descStep+Math.max(T.descFade,LEAVE_SCR.desc);   // (when this description has finished typing)
          if(zoomCta&&zoomCta.matches(":hover"))leaving.stay=now;
          if(!leaving.back&&now>Math.max(revAt+T.capIn,leaving.stay||0)+ZOOM_STAY)zoomBack()}}
      // the last stretch of the fly-through: the piece's color covers the whole screen (no edges left showing)
      if(p&&flyP>.7){screen();ctx.globalAlpha=eIO(clamp((flyP-.7)/.28));ctx.fillStyle=flyColor(p);ctx.fillRect(0,0,W,Hh);ctx.globalAlpha=1}
      // zoomed all the way back out: back to the normal tower
      // (the game: this chapter is done, so the next one unlocks; after the last one the replay runs and it starts over)
      if(leaving.back&&bP>=1){leaving=null;if(GAME&&!gameFree){if(gameAt===ORDER.length-1){gameEnding=true;window.tagFinale(()=>{gameEnding=false;gameAt=0;freeNext=true;replayBtn.click()})}else gameAt++}}}   // (after the last one: once it has fitted back in, the same replay as clicking the wordmark)
  }

  const skipEl=document.getElementById("skipGame");
  const tagCta=document.getElementById("tagCta"),tagHeadEl=document.getElementById("tagHead");
  const tagAbout=document.getElementById("tagAbout");   // the game-done page: ABOUT, left of that GET THE BOOK
  const tagHome=document.getElementById("tagHome");   // and HOME, first of the three
  const tagPortfolio=document.getElementById("tagPortfolio");   // and PORTFOLIO, after ABOUT
  const tagRule=document.getElementById("tagRule");   // and the divider between the title and the buttons
  const tagBox=document.getElementById("tagBox");   // and the outline around the title and buttons
  const tagCountEl=document.getElementById("tagCount");const COUNT_GAP=1,COUNT_DOWN=1;let inkL=null;   // (COUNT_DOWN: grid lines further down than the first one that clears the tagline)   // the game's counter under the tagline (01/04 ... 04/04)   // GET THE BOOK under the tagline, once the game is done
  const RESTART_OUT=450;   // ms: the home page fades out before the title sequence starts again (restart())
  const replayBtn=document.getElementById("replay"),cornerEl=document.getElementById("corner"),topLogoEl=document.getElementById("topLogo"),burgerEl=document.getElementById("burger"),homeEl=document.getElementById("home");
  function show(intro){
    leaving=null;rewind=null;openMode=false;openAt=0;lapDone=false;blinkShift=0;shiftSeed=-1;pieces.forEach(p=>{p.h=0;p.hv=0;p.focus=false;p.menuHov=false;p.gk=0;p.dk=0});   // (gk, dk: the active chapter's glow + arrow and the locked ones' dimming start from nothing, as on the first load; left at full from before, the arrow showed during the circle)
    fromCircle=!intro;
    // the tagline and counter hide at once (no fade): coming from the About page, where they were switched off, they'd otherwise
    // show for a moment before the first frame hides them again
    for(const id of ["tagHead","tagCount"]){const el=document.getElementById(id);if(el){el.style.transition="none";el.classList.add("gone");void el.offsetWidth;el.style.transition=""}}
    start=performance.now()-(intro?0:T.lock-T.circleHold);lastNow=performance.now();
    // back from a chapter via its logo: first the circle grows out of the logo's spot (LOGO_IN ms), then carries on
    lf=null;if(!intro&&logoFrom&&!reduce){lf={r:logoFrom,at:performance.now()};start+=LOGO_IN}
    logoFrom=null;
    // coming back from a chapter: start clean. Re-measure the canvas now and again once the page has settled (the chapter
    // page's scroll bar going away changes the width a moment later), and drop anything left over from before: cursor
    // position, sticky / rope / hover states, cached caption sizes
    mouse=null;hov=null;
    pieces.forEach(p=>{p._cap=null;p._capImgK=null;p._capImgBK=null;p.box=null;p.ext=null;
      for(const k of ["qx","qy","qvx","qvy","sx","sy","svx","svy","lbx","lby","lbvx","lbvy","lpx","lpy","lpvx","lpvy","bh","bv"])p[k]=0;
      p.pst=false;p.stuck=false});
    if(!running){running=true;resize();raf=requestAnimationFrame(loop)}
    requestAnimationFrame(()=>requestAnimationFrame(resize));setTimeout(resize,300);
  }
  // replay: rewind (2× speed) back to the closed flat circle, open it up, close it again and play on as normal (no credit)
  let rewind=null,openMode=false;
  const LOGO_IN=750;let lf=null;
  let lapDone=false;   // the sidebar outlines' lap has run for this play-through   // the circle growing out of the clicked logo (see show)
  const MINI_C={application:"#c0acce",strategy:"#e0a688",language:"#bdcbb6",visuals:"#ebd898"};   // the logo's flat colors
  // the rewind plays the same moves backwards on the same curves (so pressing REPLAY mid-animation never makes
  // anything jump or stall: time drags on, slows, turns around and runs back, RW_DRAG / RW_RAMP ms); the tilt and rise
  // ease softly into the flat circle, which then opens with the same soft ease the pieces close up with (eSoft)
  const RW_DRAG=1000,RW_RAMP=700,RW_FLOAT=2400,RW_FALL=1.6,RW_SLOW=.45;
  const RW_OUT=500;   // ms: a replay from the settled tower fades the labels out this fast
  const RW_END=.95,RW_END_IN=450,RW_END_SOLID=1600;   /* v720: was 900 with a cube root (full strength within a few hundred ms of the start); now ^.75, more even */   // (were 1.5 / 1200: barely started rising, then everything jumped with the zoom)   // (were 1.1 / 1600: the zoom follows the rise, so a quicker rise makes a quicker zoom)   // (were .9 / 2000, sped up a bit; RW_END_IN was 1300, now a longer ease-in since it starts earlier; 1.3 / 800 rose too quickly; .7 / 2000 before that)   // RW_END_SOLID: there the dimmed pieces fade back to full strength by how far they've risen (not by time, so it's the same wherever SKIP TO END was pressed): solid once they've risen this much of the timeline (ms; about 1.2 s into the slow start; the cube root keeps its pace like the earlier time-based fade, 100 ms hold + 1075 ms)
  // the game's own replay (after the 4th / SKIP TO END): it starts right away, so the pieces ease into rising over RW_END_IN ms (a much slower start than the usual RW_RISE_IN) and then rise at RW_END x the usual speed (was .4 with the usual start), leaving time for the title's scramble and flashes (tagFinale) before the circle turns flat
  const RW_BRIGHT=700,RW_RISE_IN=400,RW_SKIP=12,RW_KICK=120,RW_FAST=3,RW_FAST_FROM=0,RW_FAST_TO=1100;   // rewinding from rest: one smooth speed-up over RW_RISE_IN ms; RW_FAST x speed until RW_FAST_FROM ms before the last landing, easing to normal by RW_FAST_TO ms before it; RW_KICK ms to get going
  // the replay's opening starts while the circle is still tilting back (OPEN_LEAD ms of the timeline before it's flat);
  // openAt = when it started (real time; 0 = not yet)
  const OPEN_LEAD=650;let openAt=0,flatAt=0;
  let swayClk=0;   // the clock the side-to-side sways and the swing run on: the timeline, but always forward (real time during a rewind)
  // SKIP TO END: jumps to the end of the game, exactly as if the 4th chapter had just been opened and closed (the tagline
  // finale, then the replay into the BRAND / ASSEMBLED circle)
  skipEl&&skipEl.addEventListener("click",()=>{if(!GAME||gameFree||gameEnding||leaving||rewind)return;skipEl.blur();
    gameEnding=true;window.tagFinale(()=>{gameEnding=false;gameAt=0;freeNext=true;replayBtn.click()})});
  if(REC){REC.open=id=>leave(id);REC.finale=()=>{if(gameEnding||leaving||rewind)return;gameEnding=true;window.tagFinale(()=>{gameEnding=false;gameAt=0;freeNext=true;replayBtn.click()})}}   // (v727, record.js: the chapter reveal clicks a piece, the finale plays SKIP TO END)
  replayBtn.addEventListener("click",()=>{
    if(reduce){show(true);return}
    const now=performance.now();
    ez=null;ezShown=false;ezZ=null;ezTitleAt=0;ezSettleAt=0;ezRun=false;gameEnding=false;if(!freeNext){if(freeLay)tagResetDue=true;else window.tagReset()}   // (the wordmark: the tagline goes back to "Four parts. / One brand.")
    gameAt=0;flyOut=freeNext;gameFree=freeNext;freeNext=false;   // the wordmark starts the game over (after the replay only STRATEGY can be opened); after the 4th, the replay leaves every chapter open instead (gameFree)
    leaving=null;pieces.forEach(p=>{p.focus=false});   // (a hovered or just-clicked piece isn't snapped back to 3D: its turn eases back on its own spring, since nothing can be hovered during the rewind; snapping it made the bottom piece jolt)
    pieces.forEach(p=>{p.dk0=p.dk||0});   // dimmed pieces (the game) fade back to full strength (RW_BRIGHT ms) while the pieces start rising
    // rewind from the last moment anything changes (not from T.end, which has idle time on the end), so something
    // starts moving the instant REPLAY is pressed
    const last=Math.max(T.done,T.logo+T.sideIn,T.expl+T.explD);
    // whatever is moving eases out into the rewind: time slows from playing forward (if mid-animation; from rest if
    // everything had finished) and smoothly turns into the backward run, and the moves blend onto the rewind's curves
    openAt=0;lapDone=false;const cur=now-start;rewind={tau:Math.min(cur,last),t0:Math.min(cur,last),clk0:cur,v0:cur<last&&!openMode?1:0,at:now,prev:now};openMode=false;
    fromCircle=false;   // words come back on the pieces during the rewind; the replay then shows the credit as usual
  });
  const loop=now=>{
    let t;
    if(rewind){   // replay, part 1: runs backwards (faster) until the pieces are a closed, flat circle again
      // two phases: what's playing carries on and slowly drags to a stop (RW_DRAG ms, only if it was mid-animation),
      // then it gathers speed backwards (RW_RAMP ms)
      // pressed while the pieces are still floating down: the fall carries on to (nearly) its end, in slow motion: time
      // eases down from normal speed and comes to rest as the pieces settle (average RW_SLOW x speed), then turns back
      const e=now-rewind.at,end=T.expl+T.explD-150,falling=rewind.v0&&rewind.t0>T.expl&&rewind.t0<end;
      let v;
      if(falling){const dist=end-rewind.t0,dur=dist/RW_SLOW,s0=1/RW_SLOW,x=clamp(e/dur);
        if(e<dur){rewind.tau=rewind.t0+dist*(s0*x+(3-2*s0)*x*x+(s0-2)*x*x*x);rewind.prev=now;v=0}   // eases from 1x to a stop
        else v=flyOut?-T.rewindSpeed*RW_END*eIO(clamp((e-dur)/RW_END_IN)):-T.rewindSpeed*eIO(clamp((e-dur)/(RW_RAMP*RW_FALL)))}
      else if(!rewind.v0||flyOut){const fe=T.expl+T.explD,k=eIO(clamp((rewind.tau-(fe-RW_FAST_TO))/(RW_FAST_TO-RW_FAST_FROM)));
        if(rewind.tau>fe)v=Math.max(-RW_SKIP*eIO(clamp(e/RW_KICK)),(fe-rewind.tau)/Math.max(1,now-rewind.prev));   // (stops exactly at the last landing: overshooting it in one fast frame jumped the bottom piece up)   // the labels un-type quickly: nothing else moves after the last landing (the drift runs on real time and a rest rewind has no sway tail)
        else{if(!rewind.feAt)rewind.feAt=now;v=-(T.rewindSpeed+(RW_FAST-T.rewindSpeed)*k)*(flyOut?RW_END:1)*eIO(clamp((now-rewind.feAt)/(flyOut?RW_END_IN:RW_RISE_IN)))}}   // then the pieces start rising slowly and gather speed (RW_RISE_IN ms), while the dimmed ones fade back in (RW_BRIGHT ms)
      else{const D=RW_DRAG;v=e<D?rewind.v0*(1-eIO(e/D)):-T.rewindSpeed*eIO(clamp((e-D)/RW_RAMP))}
      if(v<0&&rewind.top==null&&rewind.tau<=T.expl+T.explD)rewind.top=rewind.tau;   // where the rise began (the game's own replay fades the dimmed pieces back by how far they've risen from here)
      const ezm=END_ZOOM&&flyOut&&!EZ_RISE,ezr=END_ZOOM&&flyOut&&EZ_RISE;   // END_ZOOM: the game's own replay. ezm: rewinds to the flat circle, opens and closes, then tilts and zooms out; ezr (EZ_RISE): the rise eases to a stop at the top, all four joined, and the zoom starts as it slows
      if(ezr&&!rewind.dec&&v<0&&rewind.tau<=ezStop()+EZ_DEC){const D=Math.max(0,rewind.tau-ezStop());rewind.dec={at:now,t0:rewind.tau,D,Td:Math.max(1,2*D/Math.max(.2,-v))}}
      if(ezr&&rewind.dec){const x=clamp((now-rewind.dec.at)/rewind.dec.Td);rewind.tau=rewind.dec.t0-rewind.dec.D*(1-(1-x)*(1-x))}
      else rewind.tau+=v*Math.max(0,now-rewind.prev);
      // EZ_RISE: the zoom out runs while the tower assembles: from the moment the pieces start rising, its progress follows
      // the rise (eZoom of how far it has come), done EZ_ZEND of the way through it
      if(ezr&&!ez&&rewind.top!=null){ez={at:now,top:rewind.top,w:0};ezZ={t0:now};labClk0=-Infinity   /* v694: the zoom starts with the rise (v676-693: held still until the first drop) */}
      if(ezr&&ez&&ez.top!=null)ez.w=ezZ&&ezZ.D1?clamp(ezLz(now)/ezZ.D1):0;   /* v669: the one zoom (ezLz); was eZoom of the rise's progress from EZ_ZSTART to EZ_ZEND */   // (the pieces start rising first: the zoom starts EZ_ZSTART of the way through the rise)   // (it ends EZ_ZEND of the way through the rise, so the whole pattern is in view while the wave sweeps in; it ended where the last slow-down starts, but then the wave began while still zoomed in, off screen)
      // ... and the falling wave starts (right to left, the rightmost column on screen first) once the zoom is EZ_FALL_W out
      // (timed so the wave reaches the middle column exactly as the zoom ends: the circle lines up and drops at once. remTo:
      //  ms until the rewind reaches a point of the timeline, from the current speed and the final slow-down, EZ_DEC)
      if(ezr&&ez&&!ez.clk&&!reduce){const L0=BG_HOLD-EZ_LEAD+bgColMin*BG_WAVE_X,need=BG_HOLD-L0+EZ_PRE,tz=ez.top-EZ_ZEND*(ez.top-ezStop()),d0=ezStop()+EZ_DEC;
        const inDec=(T0,D,Td,tg)=>Td*(1-Math.sqrt(clamp(1-(T0-tg)/Math.max(1,D))));   // the slow-down: tau = T0 - D(1 - (1 - x)^2) over Td ms
        let rem=1e9;
        if(rewind.dec)rem=inDec(rewind.dec.t0,rewind.dec.D,rewind.dec.Td,tz)-(now-rewind.dec.at);
        else if(v<0&&rewind.feAt){   // the rest of the rise simulated ahead (its speed-up, RW_END_IN, and the RW_FAST boost easing off), then the slow-down: the current speed alone ran long while it was still speeding up
          const fe=T.expl+T.explD,spd=(tau,tr)=>(T.rewindSpeed+(RW_FAST-T.rewindSpeed)*eIO(clamp((tau-(fe-RW_FAST_TO))/(RW_FAST_TO-RW_FAST_FROM))))*RW_END*eIO(clamp(tr/RW_END_IN));
          let tau=rewind.tau,tr=now-rewind.feAt,ms=0;while(tau>tz&&tau>d0&&ms<8000){tau-=Math.max(.01,spd(tau,tr))*8;tr+=8;ms+=8}
          rem=tau<=tz?ms:ms+inDec(d0,EZ_DEC,2*EZ_DEC/Math.max(.05,spd(tau,tr)),tz)}
        if(rewind.dec&&now-rewind.dec.at>=rewind.dec.Td){ez.clk=true;loopClk=BG_HOLD+EZ_PRE;labClk0=loopClk;   /* v675: started the moment the circle is fully joined and at rest (no prediction, which could run early so it came apart before it had closed); the columns to its right start mid-cycle, off screen */}}   // (the zoom mostly done, so the rightmost columns are in view as they drop; the middle column follows in its turn, about 0.64 s later on a 1440 px screen. Timing it from the landing, EZ_EARLY / EZ_AFTER, started the wave while still zoomed in, off screen)
      rewind.prev=now;t=rewind.tau;swayClk=rewind.clk0+(now-rewind.at);   // (from the real moment REPLAY was pressed, not the rewind's start point)
      if(!ezr&&!openAt&&t<=T.lock+OPEN_LEAD)openAt=now;   // the circle starts coming apart while it's still tilting back to flat
      if(t<=T.lock){rewind=null;freeLay=ezm?false:gameFree;ezRun=ezm;if(tagResetDue){tagResetDue=false;window.tagReset()}if(freeLay&&window.tagEnd)window.tagEnd();loopClk=0;openMode=true;flatAt=now;start=openAt+T.openD+T.openHold-T.lock;t=now-start;   // (closes again once opened + held)   // part 2: open up, close again, on as normal
        setOpen(!isNarrow(),false)}   // the menu is back to its launch state (open on wide screens), so it slides in again at the end
      // EZ_RISE: once the zoom has finished and the circle is at rest, the end page takes over (as below)
      if(ezr&&rewind&&ez&&rewind.dec&&now-rewind.dec.at>=rewind.dec.Td&&ez.w>=1){const ck=ez.clk;rewind=null;ez=null;ezW=0;ezShown=true;ezShownAt=now;freeLay=true;if(window.tagEnd)window.tagEnd();
        if(!ck)loopClk=BG_HOLD-EZ_LEAD+bgColMin*BG_WAVE_X;openMode=true;openAt=0;flatAt=now;start=now-freeT0();t=freeT0();setOpen(!isNarrow(),false)}
    }else{t=reduce?T.end+(now-start):now-start;swayClk=t}
    // END_ZOOM: once the circle has closed again it tilts into 3D (EZ_TILT) as the view zooms out (EZ_D); when the zoom has
    // finished the end page takes over (the pattern's middle circle replaces the pieces): the drops start (EZ_LEAD, from the
    // rightmost column on screen) and the title, nav and buttons show from the middle out (freeT0)
    if(ezRun&&!rewind){if(!ez&&t>=T.turn)ez={at:now};
      if(ez&&now-ez.at>=EZ_D){const ck=ez.clk;ezRun=false;ez=null;ezW=0;ezShown=true;ezShownAt=now;freeLay=true;if(window.tagEnd)window.tagEnd();
        if(!ck)loopClk=BG_HOLD-EZ_LEAD+bgColMin*BG_WAVE_X;openMode=true;openAt=0;flatAt=now;start=now-freeT0();t=freeT0()}}
    // once the tower is built and the sidebar is in: the chapters' outlines in the sidebar each run one lap, in turn
    if(!lapDone&&!rewind&&!leaving&&t>T.logo+T.sideIn*.8){lapDone=true;if(!reduce)document.dispatchEvent(new Event("tower-ready"))}
    frame(t);
    const navAt=ezRun?Infinity:rewind&&!rewind.v0?T.expl+T.explD:freeLay?freeT0():T.logo;   // replay from the settled tower: the nav and tagline fade out as soon as the pieces start rising (not when the timeline gets back to T.logo)
    replayBtn.classList.toggle("gone",t<navAt||(isNarrow()&&sideOpen));   // appears with the sidebar; hidden while the menu is open below 1000 px
    sideEl.classList.toggle("on",t>T.logo);
    // clicking a piece: the menu goes away (slides out / rolls up and fades, with its tab and the narrow-screen logo button);
    // only how it looks: the tower doesn't move, and the menu's open/closed setting is kept for when you come back
    const navOut=leaving?eIO(prog(performance.now(),FLY_THROUGH?leaving.at:leaving.clk,FLY_THROUGH?LEAVE_FADE:NAV_OUT))*(1-backP(performance.now())):0;   // (no fly-through: the nav fades quickly, NAV_OUT, from the click itself, not after the hover and over the whole zoom)
    sideEl.style.opacity=navOut?1-navOut:"";menuBtn.style.opacity=navOut?1-navOut:"";replayBtn.style.opacity=navOut?1-navOut:"";
    if(topLogoEl){topLogoEl.classList.toggle("gone",t<navAt);topLogoEl.style.opacity=navOut?1-navOut:""}   // the logo: with the buttons
    if(cornerEl){cornerEl.classList.toggle("gone",t<navAt);cornerEl.style.opacity=navOut?1-navOut:""}   // ABOUT / GET THE BOOK: with REPLAY
    if(homeEl.classList.contains("alt")!==altLook){homeEl.classList.toggle("alt",altLook);if(!altLook)document.dispatchEvent(new Event("burger-close"));document.dispatchEvent(new Event("alt-change"))}   // alternate look: the buttons go into the hamburger menu
    if(zoomCta)zoomCta.classList.toggle("gone",t<navAt||freeLay);   // GET THE BOOK, bottom right: appears with the nav and doesn't fade on a click (not on the game-done screen: it's under the title there)
    if(tagHeadEl)tagHeadEl.classList.toggle("mid",freeLay);   // the game done: the title BRAND / [DIS]ASSEMBLY sits in the middle (it's hidden whenever this changes)
    if(!freeLay||rewind)tagInDone=false;else if(t>=navAt&&!tagInDone&&!(ezShown&&!reduce&&!ezTitleAt)){tagInDone=true;window.tagIn&&window.tagIn(ezShown&&!reduce?{once:true,onSettle:()=>{ezSettleAt=performance.now()},onDone:()=>{if(ezShown&&freeLay)Hero.restart()}}:undefined)}   // (v693: after the end transition: scrambles in once, then the title sequence plays again)   // the end page's title scrambles in as the page starts showing (tagIn, end of file)
    if(tagCountEl){const off=!GAME||gameFree||freeLay||t<navAt;tagCountEl.classList.toggle("gone",off);   // the game's counter, under the tagline: which chapter is up (01/04 ... 04/04); fades with the nav on a click
      const nD=gameEnding||rewind&&flyOut?ORDER.length:gameAt,txt=String(nD).padStart(2,"0")+"/"+String(ORDER.length).padStart(2,"0");if(tagCountEl.textContent!==txt)tagCountEl.textContent=txt;   // chapters done: 00/04 ... 04/04 (04/04 through the finale, until it fades with the nav)
      const cc=nD?pieces.find(q=>q.id===ORDER[nD-1]).ink:"";if(tagCountEl._c!==cc){tagCountEl.style.color=cc;tagCountEl._c=cc}   // in the color of the chapter just completed (grey at 00)
      tagCountEl.style.opacity=navOut?1-navOut:"";tagCountEl.style.transition=navOut?"none":"";
      if(!off&&tagHeadEl){   // its baseline (the bottom of the digits) on the first grid line where the digits clear the tagline (the grid follows the tagline, fitSidebar)
        const cfs=parseFloat(getComputedStyle(tagCountEl).fontSize),m=inkL||(inkL=document.createElement("canvas").getContext("2d"));m.font=`400 ${cfs}px "Proto Mono"`;
        const mt=m.measureText("0"),A=mt.fontBoundingBoxAscent||cfs*.8,D=mt.fontBoundingBoxDescent||cfs*.2,bOff=(cfs-(A+D))/2+A,capH=mt.actualBoundingBoxAscent||cfs*.7;   // (line height 1: the baseline sits bOff below its top)
        const g=GRIDINFO.g,j=Math.ceil((tagHeadEl.offsetTop+tagHeadEl.offsetHeight+COUNT_GAP*capH-GRIDINFO.oy)/g);
        tagCountEl.style.top=(gridRow(j+COUNT_DOWN)-bOff).toFixed(2)+"px"}
        // line its first digit's ink up with the tagline's first letter (the same left edge, but the big letters' side bearing is wider)
        const hs=parseFloat(getComputedStyle(tagHeadEl).fontSize),cs=parseFloat(getComputedStyle(tagCountEl).fontSize),c0=(tagHeadEl.textContent.trim()[0]||"F"),key=hs+"|"+cs+"|"+c0+"|"+(document.fonts?document.fonts.status:"");
        if(tagCountEl._k!==key){tagCountEl._k=key;const m=inkL||(inkL=document.createElement("canvas").getContext("2d")),bear=(ch,s)=>{m.font=`400 ${s}px "Proto Mono"`;return -m.measureText(ch).actualBoundingBoxLeft};
          tagCountEl.style.marginLeft=(bear(c0,hs)-bear("0",cs)).toFixed(2)+"px"}}   // (COUNT_GAP x its own size under the tagline, so the gap scales with it)
    if(tagCta){const off=!freeLay||t<navAt;tagCta.classList.toggle("gone",off);tagCta.style.opacity=navOut?1-navOut:"";tagCta.style.transition=navOut?"none":"";
      if(!off&&freeLay&&!rewind&&!reduce&&t<freeT0()+GRID_IN){const b=tagCta.getBoundingClientRect(),d=Math.hypot(b.left+b.width/2-innerWidth/2,b.top+b.height/2-innerHeight/2)/(Math.hypot(innerWidth,innerHeight)/2);tagCta.style.opacity=clamp((eReveal(prog(t,freeT0(),GRID_IN))*(1+REV_EDGE)-d)/REV_EDGE);tagCta.style.transition="none"}   // (shows with the rest of the page, from the middle out)   // (fades with the tagline on a click)
      }   // (its place is set in style.css: 16 px under the title, centered)
    if(homeEl.classList.contains("free")!==!!freeLay){homeEl.classList.toggle("free",!!freeLay);fitSidebar()}   // (re-fit: the end page's title snaps to the grid)
    //     homeEl.classList.toggle("free",!!freeLay);   // (the end page: wide screens hide the top-left nav, style.css)
    if(freeLay&&window.tagBtnPlace)window.tagBtnPlace();
    for(const b of [tagAbout,tagHome,tagPortfolio,tagRule,tagBox])if(b){b.classList.toggle("gone",tagCta.classList.contains("gone"));b.style.opacity=tagCta.style.opacity;b.style.transition=tagCta.style.transition}   // HOME and ABOUT, left of it: come, go and fade in with it
    if(skipEl){const off=!GAME||gameFree||gameEnding||t<navAt+SKIP_LAG||!!rewind;skipEl.classList.toggle("gone",off);skipEl.style.opacity=navOut?1-navOut:"";   // SKIP TO END: only while the game is being played; fades with the nav on a click
      if(!off&&zoomCta)skipEl.style.right=(homeEl.clientWidth-zoomCta.offsetLeft+14)+"px"}   // (14 px left of GET THE BOOK)
    // the game-done page shows from the middle out (like its pattern and the grid): the nav's corner pieces fade in as the
    // growing circle reaches them (each by how far its middle is from the screen's middle; the same soft edge as the pattern's mask, its circle reaching 1.2x as far so the corners are fully in by the end)
    const rvl=freeLay&&!rewind&&!reduce&&t>=navAt?eReveal(prog(t,freeT0(),GRID_IN)):1,hd=Math.hypot(innerWidth,innerHeight)/2;
    for(const id of ["altBar","altMark","tagHead","bottomFade","copyLine"]){const el=document.getElementById(id),keep=id==="altMark"||id==="bottomFade"||id==="copyLine";
      el.classList.toggle("gone",t<navAt&&!(id==="tagHead"&&el.classList.contains("tbusy")));   // (the title stays until its finale scramble and flashes have played out, though the replay starts with them, .tbusy)
      if(rvl<1){const b=el.getBoundingClientRect(),d=Math.hypot(b.left+b.width/2-innerWidth/2,b.top+b.height/2-innerHeight/2)/hd;el.style.opacity=clamp((rvl*(1+REV_EDGE)-d)/REV_EDGE);el.style.transition="none";continue}
      el.style.opacity=navOut&&!keep?1-navOut:"";   // (the wordmark bottom left and the bottom feather don't fade on a click)
      el.style.transition=navOut&&!keep?(id==="altBar"?"width .7s cubic-bezier(.3,0,.2,1)":"none"):""}   // (their CSS opacity transition would make the fade lag behind)   // alternate look's circle + menu (top left) and wordmark (bottom left): with the buttons
    // END_OUT: the title (and the buttons and divider under it) fade in only once the pattern has mostly faded away
    if(ezShown&&!reduce&&!ezTitleAt&&endK()>=END_TITLE_K)ezTitleAt=performance.now();
    if(ezShown&&!reduce){const ta=ezTitleAt?eIO(clamp((performance.now()-ezTitleAt)/END_TITLE_IN)):0;if(tagHeadEl){const o=tagHeadEl.style.opacity===""?1:+tagHeadEl.style.opacity;tagHeadEl.style.opacity=String(Math.min(o,ta));tagHeadEl.style.transition="none"}
      for(const el of [tagCta,tagAbout,tagHome,tagPortfolio,tagRule])if(el){el.classList.add("gone");el.style.opacity="0"}}   // (v693: just the title, no divider or buttons)
    homeEl.classList.toggle("endsolo",!!(ezShown&&!reduce));
    // v695: the credit under the title: the two centered together on the screen; it fades in a little after the title
    {const ec=document.getElementById("endCredit");if(ec&&!(ezShown&&!reduce))ec._k=null;if(ec&&ezShown&&!reduce&&tagHeadEl){const cs=getComputedStyle(tagHeadEl),fs=parseFloat(cs.fontSize)||40,lh=parseFloat(cs.lineHeight)||fs*1.05,cfs=parseFloat(getComputedStyle(ec).fontSize)||12,cLH=ec.offsetHeight||cfs*1.2;
      // placed by the letters themselves: each line's baseline measured with an invisible zero-size marker sitting on it
      // (computing it from font metrics came out about 45 px off); cap heights from the H
      const capH=(s)=>{const m=inkL||(inkL=document.createElement("canvas").getContext("2d"));m.font=`400 ${s}px "Proto Mono"`;const q=m.measureText("H");return q.actualBoundingBoxAscent||s*.69};
      const blAt=(el,first)=>{const k=document.createElement("i");k.style.cssText="display:inline-block;width:0;height:0;vertical-align:baseline;margin:0;padding:0";
        first?el.insertBefore(k,el.firstChild):el.appendChild(k);const y=k.getBoundingClientRect().top;k.remove();return y};
      // (v724: worked out only when the screen or font size changes, a few passes until it holds still, and on whole pixels;
      //  redoing it every frame nudged the credit back and forth by fractions of a pixel, so it stuttered)
      const key=innerWidth+"|"+innerHeight+"|"+fs+"|"+cfs+"|"+(document.fonts?document.fonts.status:"");
      if(ec._k!==key){ec._k=key;for(let pass=0;pass<4;pass++){const hb=homeEl.getBoundingClientRect(),ecT=ec.getBoundingClientRect().top;
        const capTop=blAt(tagHeadEl,true)-capH(fs),baseL=blAt(tagHeadEl,false),cBase=blAt(ec,false)-ecT,cC=capH(cfs),cTop=baseL+fs*END_CREDIT_GAP-(cBase-cC);
        const mid=hb.top+hb.height/2,cen=(capTop+cTop+cBase)/2,ns=Math.round(endShift+cen-mid);   // (the title's capitals to the credit's baseline, centered on the screen)
        ec.style.top=Math.round(cTop-(ns-endShift)-hb.top)+"px";if(ns===endShift&&pass)break;endShift=ns;homeEl.style.setProperty("--endShift",endShift+"px")}}
      ec.style.opacity=String(ezSettleAt?eIO(clamp((performance.now()-ezSettleAt)/END_CREDIT_IN)):0)}}   // (the credit fades in once the title has unscrambled)
    if(burgerEl){burgerEl.classList.toggle("gone",t<navAt);burgerEl.style.opacity=navOut?1-navOut:"";
      if(navOut||t<navAt)document.dispatchEvent(new Event("burger-close"))}
    {const q=sideProg(t)*(1-navOut);
      if(isNarrow()){sideEl.style.transform="none";sideEl.style.clipPath=`inset(0 0 ${(1-q)*100}% 0 round 0 0 8px 8px)`}   // unrolls downward from the button
      else{sideEl.style.left=sideX+"px";sideEl.style.transform=`translateX(calc(${q-1} * (100% + ${sideX+2}px)))`;sideEl.style.clipPath=""}}                                          // slides in from the left
    menuBtn.classList.toggle("on",t>T.logo);menuBtn.classList.toggle("open",sideOpen);
    {const joined=isNarrow()&&sideProg(t)>.001;menuBtn.classList.toggle("joined",joined);sideEl.classList.toggle("joined",joined)}   // one frame while open
    raf=running?requestAnimationFrame(loop):0;
  };

  // input
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener("pointermove",e=>{mouse=pos(e)});
  cv.addEventListener("pointerleave",()=>{mouse=null});
  // drag: press on a piece (or a box that's stuck to the cursor) and move; the canvas keeps the pointer until release,
  // so the drag carries on outside it. A drag that moved doesn't count as a click (doesn't open the chapter)
  cv.addEventListener("pointerdown",e=>{dragClick=false;if(e.button!==0||drag)return;mouse=pos(e);
    const p=hov||pieces.find(q=>q.stuck);
    // touch (phones): there's no hover before the finger lands, so which piece is under it is only known next frame
    if(!p){if(e.pointerType!=="mouse"){downReq={x0:e.clientX,y0:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(_){}}return}
    drag={p,k:hov?"p":"b",x0:e.clientX,y0:e.clientY,moved:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener("pointermove",e=>{if(drag&&!drag.moved&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>5)drag.moved=true});
  const endDrag=e=>{if(e.pointerType!=="mouse"){downReq=null;mouse=null}   // (a finger that lifts leaves no hover behind)
    if(!drag)return;dragClick=drag.moved;drag=null;try{cv.releasePointerCapture(e.pointerId)}catch(_){}
    const r=cv.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)mouse=null};
  cv.addEventListener("pointerup",endDrag);cv.addEventListener("pointercancel",endDrag);
  cv.addEventListener("click",e=>{
    if(dragClick){dragClick=false;return}   // the end of a drag, not a click
    if(leaving){zoomBack();return}   // a zoomed-in piece (no fly-through): clicking again zooms back out
    if(isNarrow()&&sideOpen){setOpen(false);return}   // narrow: a click outside the open menu just closes it
    if(document.getElementById("burgerMenu").classList.contains("open")){document.dispatchEvent(new Event("burger-close"));return}   // same for the hamburger menu
    mouse=pos(e);requestAnimationFrame(()=>{if(hov)leave(hov.id)})});
  document.querySelectorAll(".hero-nav a").forEach(a=>{
    const p=pieces.find(q=>q.id===a.dataset.id);
    a.addEventListener("focus",()=>{p.focus=true});
    a.addEventListener("blur",()=>{p.focus=false});
    a.addEventListener("click",e=>{e.preventDefault();leave(p.id)});
  });

  // the chosen piece stays (highlighted), everything else fades, then open the chapter
  const leaveAt=()=>LEAVE_FADE+T.leaveZoom+T.leaveHold;
  // the clicked piece's name and description, each drawn once into its own image, centered on its own middle, at
  // L.res x the screen size (so it stays sharp as the piece keeps growing). Name: Proto Mono Regular at 10% of the
  // piece's width; description: Proto Mono Regular at 40% of that, wrapped to 62% of the piece's width
  // the clicked piece's name and description, drawn once into images at L.res x the screen size (so they stay sharp
  // as the piece keeps growing). Name: Proto Mono Regular at 10% of the piece's width, one image.
  // Description: Proto Mono Regular at 40% of that, wrapped to 62% of the piece's width, one image per line, with the
  // x of each letter's edge (xs, so it can type in letter by letter) and the height of the middle of its capitals (mid)
  const ALT_DESC=.65;   // alternate look: the description at 65% of the name's size (40% on wide screens)
  const leaveText=(p,w0)=>{const res=dpr*2,fs=w0*.1,ds=fs*(altLook?ALT_DESC:.4),lh=ds*1.2,c=CHAPTERS[p.id];   // (small screens: the short description, bigger)
    const line=(txt,font,size)=>{ctx.save();ctx.font=font;ctx.letterSpacing=`${-.05*size}px`;
      const tw=ctx.measureText(txt).width,capH=ctx.measureText("H").actualBoundingBoxAscent,pad=size*.4;
      const xs=[0];for(let i=1;i<txt.length;i++)xs.push(pad+ctx.measureText(txt.slice(0,i)).width);ctx.restore();
      const W0=tw+2*pad,H0=capH+2*pad+size*.3;xs.push(W0);
      const cv2=document.createElement("canvas");cv2.width=Math.ceil(W0*res);cv2.height=Math.ceil(H0*res);
      const c2=cv2.getContext("2d");c2.scale(res,res);c2.font=font;c2.letterSpacing=`${-.05*size}px`;c2.fillStyle=p.ink;c2.textBaseline="alphabetic";
      c2.fillText(txt,pad,pad+capH);return {img:cv2,xs,mid:pad+capH/2,txt,size,capH,tw}};
    // a long name (APPLICATION) is scaled down so it spans at most NAME_MAX of the piece's width; shorter ones keep the size
    const NAME_MAX=.55;let nfs=fs;{ctx.save();ctx.font=`400 ${fs}px ${TITLE}`;ctx.letterSpacing=`${-.05*fs}px`;const w=ctx.measureText(c.name).width;ctx.restore();if(w>NAME_MAX*w0)nfs=fs*NAME_MAX*w0/w}
    const nm=line(c.name,`400 ${nfs}px ${TITLE}`,nfs);
    ctx.save();ctx.font=`400 ${ds}px ${TITLE}`;ctx.letterSpacing=`${-.05*ds}px`;const txt=altLook&&c.short?c.short:c.desc,lines=wrap(txt,w0*(altLook?.5:.62));ctx.restore();   // (small screens: the short version)
    return {w0,res,lh,n:txt.length,name:nm,desc:lines.map(l=>line(l,`400 ${ds}px ${TITLE}`,ds))}};
  const flyColor=p=>mix(p.fill,p.stroke,.3);   // the clicked piece's face color (its hovered fill)
  function leave(id){
    if(GAME&&pieces.some(q=>q.id===id&&blocked(q)))return;   // the game: a locked chapter can't be opened (keyboard, menu)
    if(leaving)return;
    // the click's move only starts once the piece is fully in its hover state (turned flat and shrunk): if it isn't yet
    // (a tap, the keyboard, a quick click), it finishes the hover first (pend; the frame starts the move when it's done)
    const q=pieces.find(r=>r.id===id),ready=FLY_THROUGH||(q&&(q.s2||0)>CLICK_AFTER&&q.h>CLICK_AFTER);
    leaving=ready?{id,at:performance.now(),h0:q?q.h:1,s20:q?q.s2||0:1}:{id,at:Infinity,pend:true};leaving.clk=performance.now();   // clk: the click itself (the nav fades from here)
    const p=pieces.find(q=>q.id===id);
    // drop + turn/zoom together, name, fly through it, then go (the chapter page starts in the piece's color and fades in)
    if(FLY_THROUGH)setTimeout(()=>{pendingFlash=p?flyColor(p):null;location.hash=id},leaveAt()+T.leaveFly);
  }

  return {
    // intro: true = play the full title sequence (page load),
    //        false = coming back from another page: start from the closed circle (words on it) and play turn → lift → break-down
    show,
    // the bottom-left wordmark: play the whole title sequence again, as on page load (pieces fly in, the credit, the lock,
    // the tower). Everything on the home page fades out first (RESTART_OUT ms, #home.restarting in style.css), then the
    // game starts over from STRATEGY and the intro plays from the start. (Before: it replayed like the old REPLAY button.)
    restart(){if(reduce){replayBtn.click();return}
      if(homeEl.classList.contains("restarting"))return;homeEl.classList.add("restarting");
      setTimeout(()=>{gameAt=0;gameFree=false;freeNext=false;gameEnding=false;flyOut=false;freeLay=false;ez=null;ezShown=false;ezZ=null;ezTitleAt=0;ezSettleAt=0;ezRun=false;tagResetDue=false;tagInDone=false;loopClk=0;
        pieces.forEach(p=>{p.dk=0;p.dk0=0;p.gk=0});if(window.tagReset)window.tagReset();
        show(true);setOpen(!isNarrow(),false);
        // (the nav and the end page's pieces start hidden, as on a fresh load; the intro shows them again at its own moment, it
        // sets them every frame; and the fade lifts only after two frames, once the intro has drawn: lifting it after one,
        // they could show for a moment, which looked jumpy, like the About page's HOME did)
        for(const id of ["altBar","altMark","copyLine","zoomCta","tagHead","tagCount","bottomFade","skipGame","tagCta","tagHome","tagAbout","tagPortfolio","tagRule","tagBox"]){const el=document.getElementById(id);if(el)el.classList.add("gone")}
        requestAnimationFrame(()=>requestAnimationFrame(()=>homeEl.classList.remove("restarting")))},RESTART_OUT)},
    hide(){running=false;cancelAnimationFrame(raf)},
    done(){return gameFree||freeLay||gameEnding},   // the game is finished (its end page is showing, or on its way)
    // opening the About page from the home page: the four pieces spin in from the four sides of the screen and close in the
    // middle, then the view flies in until the closed circle covers the whole screen; there the About page takes over
    // underneath (onCover) and the pieces fade away to show it (ABFLY: ms and sizes; drawn on a canvas over everything)
    aboutFly(onCover){if(reduce||document.querySelector(".ab-fly")){onCover();return}
      const A=ABFLY,c=document.createElement("canvas");c.className="ab-fly";c.setAttribute("aria-hidden","true");document.body.appendChild(c);
      const x=c.getContext("2d"),r=Math.min(2,devicePixelRatio||1),Wv=innerWidth,Hv=innerHeight;c.width=Math.round(Wv*r);c.height=Math.round(Hv*r);
      const S=Math.hypot(Wv,Hv)/2/R*A.size,t0=performance.now(),far=Math.hypot(Wv,Hv)/2+R*S*.15,
        order=["application","strategy","language","visuals"],ps=order.map(id=>pieces.find(p=>p.id===id)),
        closeAt=A.stag*3+A.inD,outAt=closeAt+A.hold,endAt=outAt+A.stag*3+A.outD,
        eAwayO=bez(.6,0,.7,.65),lw=A.lw*Math.max(1,S/(Math.min(Wv,Hv)*.3/R));
      let covered=false;
      const step=now=>{const t=now-t0;x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,Wv,Hv);
        if(t>=closeAt&&!covered){covered=true;onCover()}   // closed, covering the screen: the About page opens underneath
        let allIn=true;
        ps.forEach((p,i)=>{const ui=clamp((t-i*A.stag)/A.inD),uo=clamp((t-outAt-i*A.stag)/A.outD);if(ui<=0)return;
          // in: from just past the screen's edge on its diagonal, turning an eighth of a turn as it comes; out: the same way back out,
          // turning on the other way, speeding up as it goes
          const din=1-eOut(ui),dout=eAwayO(uo),k=din+dout;if(k>.002)allIn=false;
          const sg=p.dir[0]*p.dir[1]>0?-1:1,rot=(eSoft(ui)<1?(1-eSoft(ui)):0)*A.turn*sg-dout*A.turn*sg,
            ux=p.dir[0]/Math.SQRT2,uy=p.dir[1]/Math.SQRT2,off=k*far,cx=p.dir[0]*R*.42*S,cy=p.dir[1]*R*.42*S;   // (it turns around its own middle)
          x.setTransform(r,0,0,r,0,0);x.translate(Wv/2+ux*off+cx,Hv/2+uy*off+cy);x.rotate(rot*Math.PI/180);x.translate(-cx,-cy);x.scale(S,S);x.rotate(p.k*Math.PI/2);
          traceOn(x);x.fillStyle=p.fill;x.fill();x.lineWidth=lw/S;x.strokeStyle=p.stroke;x.lineJoin="round";x.stroke()});
        if(allIn){x.setTransform(r,0,0,r,0,0);x.beginPath();x.arc(Wv/2,Hv/2,A.hole*S,0,Math.PI*2);x.fillStyle=ps[0].fill;x.fill()}   // (fills the tiny gap where the four rounded inner corners meet, so nothing shows through while closed)
        if(t>=endAt){c.remove();return}
        requestAnimationFrame(step)};
      requestAnimationFrame(step)},
    reset(){gameAt=0;gameFree=false;freeNext=false;gameEnding=false;flyOut=false;freeLay=false;ez=null;ezShown=false;ezZ=null;ezTitleAt=0;ezSettleAt=0;ezRun=false;tagResetDue=false;tagInDone=false;loopClk=0;
      pieces.forEach(p=>{p.dk=0;p.dk0=0;p.gk=0});if(window.tagReset)window.tagReset()},   // the game back to its start (STRATEGY), without showing anything
    // a chapter is hovered in the sidebar: its piece shows its hover state too
    menuHover(id,on){const p=pieces.find(q=>q.id===id);if(p)p.menuHov=on},
    // a chapter clicked in the sidebar: the same move as clicking its piece (everything else fades, zoom, fly through)
    open(id){if(!running||leaving)return false;leave(id);return true},
    // the tower is built and nothing else is going on (no replay, no click transition): the sidebar's sequence may repeat
    settled(){return running&&lapDone&&!rewind&&!leaving}
  };
})();

/* ─────────────── chapter pages ─────────────── */
const CHEV = `<svg viewBox="0 0 30 34"><path d="M4 4 L15 13 L26 4"/><path d="M4 18 L15 27 L26 18"/></svg>`;
const esc = s=>s.replace(/[&<>]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));

function renderChapter(id){
  const c = CHAPTERS[id];
  document.title = `${c.n} ${c.name.toUpperCase()} — BRAND [DIS]ASSEMBLY`;
  document.getElementById("cNum").textContent = c.n;
  document.getElementById("cTitle").innerHTML = esc(c.title).replace(/\n/g,"<br>");
  document.getElementById("cLine").textContent = c.line;

  document.getElementById("chapNav").innerHTML = ORDER.map(k=>{
    const o = CHAPTERS[k];
    return `<a href="#${k}" class="${k===id?"cur":""}"><i class="swatch" style="background:${o.color}"></i>${o.n}<span> ${o.name}</span></a>`;
  }).join("");

  const n = c.blocks.length;
  document.getElementById("stack").innerHTML = c.blocks.map((b,i)=>{
    const body = b.ph
      ? `<p class="ph">Copy for this section goes here.</p>`
      : b.p.map(t=>`<p>${esc(t)}</p>`).join("");
    const cls = ["block", i>0?"has-top":"", i===n-1?"last":""].join(" ");
    return `<article class="${cls}" id="${id}-${i+1}">
        <div class="num"><span>${i+1}</span></div>
        <h2>${esc(b.h)}</h2>${body}
      </article>` + (i<n-1 ? `<div class="gap"><div class="chev">${CHEV}${CHEV}</div></div>` : "");
  }).join("");

  document.getElementById("side").innerHTML = c.blocks.map((b,i)=>
    `<a href="#${id}" data-to="${id}-${i+1}" title="${esc(b.h)}" aria-label="${esc(b.h)}"></a>`).join("");
  document.querySelectorAll("#side a").forEach(a=>a.addEventListener("click",e=>{
    e.preventDefault();
    document.getElementById(a.dataset.to).scrollIntoView({behavior:"smooth"});
  }));

  const i = ORDER.indexOf(id);
  const prev = ORDER[i-1], next = ORDER[i+1];
  document.getElementById("pager").innerHTML =
    (prev ? `<a href="#${prev}">← PREVIOUS<b>${CHAPTERS[prev].n} ${CHAPTERS[prev].name}</b></a>` : `<a href="#">← BACK<b>THE CIRCLE</b></a>`) +
    (next ? `<a class="nx" href="#${next}">NEXT →<b>${CHAPTERS[next].n} ${CHAPTERS[next].name}</b></a>` : `<a class="nx" href="#">BACK TO →<b>THE CIRCLE</b></a>`);

  window.scrollTo(0,0);
  watchBlocks();
}

let io;
function watchBlocks(){
  if (io) io.disconnect();
  const marks = [...document.querySelectorAll("#side a")];
  io = new IntersectionObserver(entries=>{
    entries.forEach(en=>{
      if (en.isIntersecting){
        marks.forEach(m=>m.classList.toggle("active", m.dataset.to===en.target.id));
      }
    });
  },{rootMargin:"-40% 0px -50% 0px"});
  document.querySelectorAll(".block").forEach(b=>io.observe(b));
}

/* ─────────────── routing ─────────────── */
// pages linked from the sidebar that aren't built yet: their links change the address but nothing else
const PLACEHOLDER_PAGES = ["book","examples","poster","get"];   // (about is a real page now: #about)

let current = null;   // "home" or a chapter id
function route(){
  let id = location.hash.slice(1);
  if (PLACEHOLDER_PAGES.includes(id)){ if (current) return; id = ""; }   // opened directly: show home
  const isAb = id === "about";   // the About page: shown inside the home view (#home.about-on), so the nav stays the same
  const homeV = document.getElementById("home");
  // the nav pieces fade in together with the page's text every time the About page opens, even if they were already showing
  // (opened from the menu), so nothing shows before the content (.ab-fadein, style.css)
  const abNav = isAb && current !== "about" ? ["altBar","altMark","copyLine","zoomCta"].map(i => document.getElementById(i)).filter(Boolean) : [];
  homeV.classList.toggle("about-on", isAb);
  if (isAb){ if (current === "about") return; current = "about"; Hero.hide();
    homeV.classList.add("on"); document.getElementById("chapter").classList.remove("on"); document.documentElement.classList.add("home-on");
    document.title = "ABOUT — BRAND [DIS]ASSEMBLY"; window.scrollTo(0, 0);
    const ab = document.getElementById("about"), gr = document.getElementById("abGrid");
    ab.scrollTop = 0; gr.style.setProperty("--g", ABGRID.g + "px"); gr.style.setProperty("--gy", (ABGRID.oy || 0) + "px");   // (the home page's grid: same squares, same rows)
    if (abLayout) abLayout();   // line the box, its tabs, the lines, squares and button up with the grid (end of this file)
    for (const e of [ab, gr]){ e.classList.remove("rev"); void e.offsetWidth; if (!matchMedia("(prefers-reduced-motion: reduce)").matches) e.classList.add("rev"); }   // the grid spreads out from the middle, the text fades in
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) for (const e of abNav){ e.classList.remove("ab-fadein"); void e.offsetWidth; e.classList.add("ab-fadein"); e.addEventListener("animationend", function f(ev){ if (ev.animationName === "abNavIn"){ e.classList.remove("ab-fadein"); e.removeEventListener("animationend", f); } }); }
    document.dispatchEvent(new Event("burger-close"));
    return; }
  const isCh = !!CHAPTERS[id];
  if (!isCh && current === "home" && !playIntro) return;   // already home: don't restart the tower
  current = isCh ? id : "home";
  document.getElementById("home").classList.toggle("on", !isCh);
  document.documentElement.classList.toggle("home-on", !isCh);   // the home page doesn't scroll (style.css)
  document.getElementById("chapter").classList.toggle("on", isCh);
  if (isCh){ Hero.hide(); renderChapter(id);
    if (pendingFlash){   // arrived by flying through a piece: the screen starts in its color, which fades away
      const f = document.createElement("div"); f.className = "fly-flash"; f.style.background = pendingFlash;
      document.body.appendChild(f); pendingFlash = null;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{ f.classList.add("out"); }));
      f.addEventListener("transitionend", ()=>f.remove());
      setTimeout(()=>f.remove(), 1500);
    }
  }
  else {
    document.title = "BRAND [DIS]ASSEMBLY";
    window.scrollTo(0, 0);   // (coming back from a scrolled chapter page: the home page must start at the top, exactly like a fresh load)
    buildEdge();   // the home page is visible now: size the grid and fit the sidebar to it
    // full intro on page load; coming back from a chapter starts from the closed circle
    Hero.show(playIntro);
    playIntro = false;
  }
}
let playIntro = true;

buildMini();
document.querySelectorAll(".home-link").forEach(a=>a.addEventListener("click",()=>{
  const m = a.querySelector("svg.mini"); logoFrom = m ? m.getBoundingClientRect() : null;
}));
// the logo in the home page's own sidebar does the same: the tower is replaced by the circle growing out of that logo,
// and the sidebar eases out of the way (it slides back in at the end, as usual)
// the home page's top-left logo replays the animation, exactly like the old REPLAY button (which is hidden now)
document.querySelectorAll(".top-logo").forEach(a=>a.addEventListener("click",e=>{
  if (current !== "home") return;
  e.preventDefault(); document.getElementById("replay").click();
}));
// the bottom-left wordmark plays the whole title sequence again, as on page load (Hero.restart())
document.querySelectorAll(".alt-mark").forEach(a=>a.addEventListener("click",e=>{
  if (current !== "home") return;
  e.preventDefault(); Hero.restart();
}));
// the menu's HOME: back to the original home page with the game starting over from STRATEGY and the title sequence playing
// again, like the wordmark: on the game's end page (Hero.restart()) and from the About page (reset, then the link home plays
// the full intro); mid-game on the home page it does nothing
document.querySelectorAll('.burger-menu a[href="#"], #tagHome').forEach(a=>a.addEventListener("click",e=>{
  if (current === "about"){ e.preventDefault(); pageFade("", ()=>{ Hero.reset(); playIntro = true; }); return; }   // (fading out first, like the end page's HOME: pageFade)
  if (current !== "home" || !Hero.done()) return;
  e.preventDefault(); Hero.restart();
}));
document.querySelectorAll(".side-logo").forEach(a=>a.addEventListener("click",e=>{
  if (current !== "home") return;
  e.preventDefault();
  const m = a.querySelector("svg.mini"); logoFrom = m ? m.getBoundingClientRect() : null;
  const side = document.getElementById("sidebar");
  side.classList.add("easing"); setTimeout(()=>side.classList.remove("easing"), 800);
  Hero.show(false);
}));

// sidebar: each chapter's short description sits under its link
document.querySelectorAll('.side-nav a').forEach(a=>{
  const c = CHAPTERS[a.getAttribute("href").slice(1)];
  if (!c || !c.desc) return;
  a.classList.add("side-ch");
  const d = document.createElement("span"); d.className = "side-desc"; d.textContent = c.desc; a.appendChild(d);
  // hover outline: a frame in the chapter's color that draws itself around the chapter (name + description)
  const dot = a.querySelector("i"); if (dot) a.style.setProperty("--c", dot.style.background);
  a.insertAdjacentHTML("beforeend", '<svg class="ch-line" aria-hidden="true"><rect pathLength="100"/></svg>');
  // hovering (or focusing) it also turns its piece in the tower flat, like hovering the piece itself
  const id = a.getAttribute("href").slice(1);
  a.addEventListener("mouseenter", ()=>Hero.menuHover(id, true)); a.addEventListener("mouseleave", ()=>Hero.menuHover(id, false));
  a.addEventListener("focus", ()=>Hero.menuHover(id, true)); a.addEventListener("blur", ()=>Hero.menuHover(id, false));
  // clicking it plays the same transition as clicking its piece in the tower
  a.addEventListener("click", e=>{ if (current === "home" && Hero.open(id)) e.preventDefault(); });
});
// the tower has just been built: each chapter's outline runs one lap around it, one after the other (top to bottom),
// then the MORE bullets and GET THE BOOK; the whole sequence repeats every MENU_REPEAT ms while the tower is up
const MENU_REPEAT = 10000;
let menuTimer = 0;
document.addEventListener("tower-ready", ()=>{
  clearInterval(menuTimer); menuSeq();
  menuTimer = setInterval(()=>{ if (current === "home" && Hero.settled() && !document.hidden && !document.getElementById("corner").classList.contains("hold")) menuSeq(); }, MENU_REPEAT);   // (skipped while a bottom-left button is hovered)
});
function menuSeq(){
  document.querySelectorAll(".side-nav a.side-ch").forEach((a, i)=>{
    setTimeout(()=>{ a.classList.remove("lap"); void a.offsetWidth; a.classList.add("lap");
      setTimeout(()=>a.classList.remove("lap"), 1700); }, i * 380);
  });
  // then the MORE bullets fill in and empty again one after another, as if the lap were handed down the menu,
  // and finally GET THE BOOK glows once
  const chaps = document.querySelectorAll(".side-nav a.side-ch").length, after = (chaps - 1) * 380 + 800;   // halfway through the last (purple) lap
  const rings = document.querySelectorAll(".side-nav i.ring");
  rings.forEach((r, i)=>setTimeout(()=>{ r.classList.remove("pulse"); void r.offsetWidth; r.classList.add("pulse");
    setTimeout(()=>r.classList.remove("pulse"), 800); }, after + i * 220));
  const glowAt = after + (rings.length - 1) * 220 + 150;   // as the last bullet fills
  // before it, ABOUT's outline undraws and draws itself back, then POSTER's (380 ms apart, like the chapters), and
  // GET THE BOOK glows halfway through POSTER's
  // (none of them starts while any of the three bottom-left buttons is hovered (#corner.hold): that one is simply
  //  skipped; one already running plays to its end. .glow is removed when its animation finishes, see below)
  const held = ()=>document.getElementById("corner").classList.contains("hold");
  const laps = document.querySelectorAll("#corner .cta-orange, #corner .cta-green");
  laps.forEach((b, i)=>setTimeout(()=>{ if (!held()) strokeLap(b); }, glowAt - 800 - (laps.length - 1 - i) * 380));
  const cta = document.querySelector("#corner .side-cta:not(.cta-orange):not(.cta-green)");
  if (cta) setTimeout(()=>{ if (held()) return; cta.classList.remove("glow"); void cta.offsetWidth; cta.classList.add("glow"); }, glowAt);
}

// the sidebar's outline: one path along its top, right and bottom edges, bulging out around the collapse tab (24 × 72, centered)
// The grid's columns start at the left edge and a whole number fit across the screen; its rows are shifted to the panel.
// The panel is 11 squares wide (phones: all but one), starts just below a grid line and ends on one, so its outline
// touches a grid line on the top, right and bottom at every screen size.
function fitSidebar0(){
  const side = document.getElementById("sidebar"), home = document.getElementById("home");
  const W = home.clientWidth, Hh = home.clientHeight;
  if (W < GRID || Hh < GRID) return;   // home page hidden (on a chapter page) or not laid out yet: keep the last grid
  GRIDINFO.n = Math.max(1, Math.round(W / gridTarget)); GRIDINFO.g = W / GRIDINFO.n;
  const g = GRIDINFO.g, L = gridLine;
  side.style.height = side.style.top = side.style.bottom = side.style.margin = "";
  home.classList.toggle("narrow", isNarrow());
  if (isNarrow()){
    // logo button: one square in from the top-left corner, two squares tall, a whole number of squares wide;
    // the menu drops down one square below it (phones: as wide as the screen allows, else 11 squares)
    GRIDINFO.oy = 0;
    // the button and the menu share one frame: same width, the menu hangs straight off the button's bottom edge
    const btn = document.getElementById("menuBtn"), wpx = L(matchMedia(PHONE).matches ? GRIDINFO.n - 1 : 12) - L(1) - 1;
    Object.assign(btn.style, { left: (L(1) + 1) + "px", top: (gridRow(1) + 1) + "px",
      width: wpx + "px", height: (gridRow(3) - gridRow(1) - 1) + "px" });
    side.style.width = wpx + "px";
    const rows = Math.max(1, Math.min(Math.ceil(side.offsetHeight / g), Math.floor(Hh / g) - 4));
    Object.assign(side.style, { left: (L(1) + 1) + "px", top: gridRow(3) + "px", bottom: "auto", margin: "0",
      height: (gridRow(3 + rows) - gridRow(3) - 1) + "px" });
    return;
  }
  side.style.left = "";
  side.style.width = L(10) + "px";   // 10 squares: the outline sits close around the content (12 px padding, see style.css)
  const logo = side.querySelector(".side-logo"); if (logo) logo.style.marginBottom = "";
  const h0 = side.offsetHeight;
  const rows = Math.max(1, Math.min(Math.ceil(h0 / g), Math.floor((Hh - 32) / g)));   // squares tall
  // rounding up to whole squares adds a little room, shared above the logo and below the button (auto margins);
  // a third of it goes under the logo too, so the gap from the logo down to the CHAPTERS box always equals the gap from
  // the panel's top edge down to the logo
  if (logo){ const extra = Math.max(0, (gridRow(rows) - gridRow(0) - 1) - h0);
    logo.style.marginBottom = (parseFloat(getComputedStyle(logo).marginBottom) + extra / 3) + "px"; }
  // the panel is centered vertically; the grid's rows are shifted so a line runs along its top (and so its bottom)
  GRIDINFO.oy = Math.round((Hh - rows * g) / 2 * GRID_DPR()) / GRID_DPR();
  const top = gridRow(0) + 1;                                                                          // just below that line
  Object.assign(side.style, { top: top + "px", bottom: "auto", margin: "0", height: (gridRow(rows) - top) + "px" });
}
// the home page's grid follows the top-left title (Four parts. / One brand.): one square per line of the title (its line
// height, so it scales with the title), the rows shifted so the bottom of each line's capitals (its baseline) sits on a
// grid line; the columns still start at the screen's left edge. Measured on an invisible copy of the title (#tagProbe),
// since the real one moves to the middle of the screen on the end page and is hidden on the About page. The About page
// keeps the old grid (ABGRID: about 24 px squares, a whole number across), which its layout is built on.
const ABGRID = { g: 24, n: 1, oy: 0 };
// squares per line of the title: GRID_SUB on wider screens, GRID_SUB_ALT on smaller ones (below ALT_W, the alternate look);
// the title still sits on the grid (every GRID_SUB-th line). Both 2 now: about 21 px squares on a 1440 px screen, at most
// about 25 px (the title stops growing at 48 px), 11.5 px at 800 px, 10.5 px on phones (GRID_SUB was 1: 42 px at 1440)
const GRID_SUB = 2, GRID_SUB_ALT = 2;
const gridSub = W => W < ALT_W ? GRID_SUB_ALT : GRID_SUB;
let tagProbe = null, midProbe = null, midCv = null, tagLH = 0;   // (tagLH: the title's last measured line height)
function fitSidebar(){
  GRIDINFO.ox = 0; fitSidebar0(); Object.assign(ABGRID, GRIDINFO);
  const home = document.getElementById("home"), W = home.clientWidth, Hh = home.clientHeight;
  if (!tagProbe){ tagProbe = document.createElement("p"); tagProbe.className = "tag-head"; tagProbe.id = "tagProbe"; tagProbe.setAttribute("aria-hidden", "true"); tagProbe.style.visibility = "hidden"; tagProbe.style.pointerEvents = "none";
    tagProbe.innerHTML = 'F<span style="display:inline-block;width:0;height:0"></span>'; home.appendChild(tagProbe); }
  const r = tagProbe.getBoundingClientRect(), hr = home.getBoundingClientRect(), cs = getComputedStyle(tagProbe);
  if (r.height > 0){ const lh = cs.lineHeight.endsWith("px") ? parseFloat(cs.lineHeight) : parseFloat(cs.fontSize) * 1.05; if (lh >= 4) tagLH = lh; }
  if (!tagLH || W <= 0 || Hh <= 0) return;
  // the grid: square size from the title's line height, centered on the screen both ways (a line down the middle and a
  // line across the middle, the same leftover at opposite edges)
  const g = tagLH / gridSub(W);
  GRIDINFO.g = g; GRIDINFO.n = W / g; GRIDINFO.ox = ((W / 2) % g + g) % g;
  GRIDINFO.oy = Math.round((((Hh / 2) % g + g) % g) * GRID_DPR()) / GRID_DPR();
  const px = n => parseFloat(home.style.getPropertyValue(n)) || 0, rnd = v => Math.round(v * GRID_DPR()) / GRID_DPR(),
    near = y => GRIDINFO.oy + Math.round((y - GRIDINFO.oy) / g) * g;   // the nearest grid row to y
  // the elements snap to the nearest grid line (each measured where it would be without its snap):
  // the top-left nav: its top outline on the nearest grid line, at least 6 px from the screen's top edge (--navSnap); GET THE
  // BOOK's bottom outline then goes the same distance from the bottom edge (below), which is a grid line too, since the grid is
  // centered (so the nav and the bottom row always have the same padding from their edges; the nav's bottom outline used to snap)
  let navT = null;
  const bar = document.getElementById("altBar"), br = bar && bar.offsetParent ? bar.getBoundingClientRect() : null; let navB = null;
  if (br && br.height > 0){ const s0 = px("--navSnap"), k = br.height / (bar.offsetHeight || br.height),
      t0 = br.top - hr.top + .675 * k - s0, b0 = br.bottom - hr.top - .675 * k - s0;
    let y = near(t0); while (y - .675 * k < 6) y += g;
    home.style.setProperty("--navSnap", (rnd(y) - t0).toFixed(2) + "px"); navT = rnd(y); navB = b0 + rnd(y) - t0; }
  // the title: the bottom of each line's capitals (its baseline; its capitals at least the --tagGap distance under the nav) (--tagSnap; the counter follows it)
  if (r.height > 0){ const s0 = px("--tagSnap"), b0 = tagProbe.firstElementChild.getBoundingClientRect().bottom - hr.top - s0,   // (an empty inline-block sits on the baseline)
      capH = parseFloat(cs.fontSize) * .7;
    let y = near(b0); const minGap = Math.min(32, Math.max(16, 8 + .017 * innerWidth));   // (never closer to the nav than the --tagGap it was given, style.css)
    if (navB != null) while (y - capH - navB < minGap) y += g;
    home.style.setProperty("--tagSnap", (rnd(y) - b0).toFixed(2) + "px"); }
  // GET THE BOOK (bottom right): its bottom outline (never closer than 10 px to the bottom edge); the wordmark, copyright,
  // SKIP TO END and the bottom feather move with it (--botSnap). Worked out from its CSS spot (the corner distance), not
  // measured, so it still works on the end page, where it's hidden
  { const ak = home.classList.contains("alt") ? (px("--ak") || 1) : 1, sw = 1.35 * ak,
      b0 = Hh - Math.round(Math.min(28, Math.max(14, .03 * innerWidth))) - sw / 2;
    let y = navT != null ? Hh - navT : near(b0); if (navT == null) while (y > 0 && Hh - (y + sw / 2) < 10) y -= g;   // (the nav's top padding, mirrored)
    home.style.setProperty("--botSnap", (rnd(y) - b0).toFixed(2) + "px"); }
  // the end page (#home.free): the title in the middle, BRAND / [DIS]ASSEMBLY: its line spacing a whole number of squares
  // (--midLH) and the middle of its capitals on the nearest grid line, centered in 2 squares (--midSnap); the buttons under it move with it, and
  // then a little more so their middle is on the nearest grid line (--btnSnap; they're filled with the page color, style.css)
  if (home.classList.contains("free")){
    if (!midProbe){ midProbe = document.createElement("p"); midProbe.className = "tag-head mid"; midProbe.setAttribute("aria-hidden", "true");
      midProbe.style.visibility = "hidden"; midProbe.style.pointerEvents = "none";
      midProbe.innerHTML = 'B<span style="display:inline-block;width:0;height:0"></span><br>B'; home.appendChild(midProbe); }
    const fs = parseFloat(getComputedStyle(midProbe).fontSize);
    if (fs > 0){ home.style.setProperty("--midLH", (Math.max(1, Math.round(fs * 1.05 / g)) * g).toFixed(3) + "px");
      const m0 = px("--midSnap"), bsh = px("--boxShift"), b0 = midProbe.firstElementChild.getBoundingClientRect().bottom - hr.top - m0 - bsh,   // (bsh: measured as if not shifted inside the outline, --boxShift; otherwise every re-fit, e.g. opening the nav, moved them again)
        mc = (midCv || (midCv = document.createElement("canvas").getContext("2d")));
      mc.font = `400 ${fs}px "Proto Mono"`; const capH = mc.measureText("B").actualBoundingBoxAscent || fs * .7,
        c = b0 - capH / 2, ms = rnd(near(c)) - c;   // (the capitals' middle on a grid line: each line centered in a block of 2 squares; its line spacing is whole squares, so both lines are)
      home.style.setProperty("--midSnap", ms.toFixed(2) + "px");
      const bt = document.getElementById("tagCta");
      if (bt && bt.offsetParent){ const r2 = bt.getBoundingClientRect(), k = r2.height / (bt.offsetHeight || r2.height),
          c0 = (r2.top + r2.bottom) / 2 - hr.top - m0 - bsh - px("--btnSnap") + ms;   // (the buttons' middle on a grid line)
        home.style.setProperty("--btnSnap", (rnd(near(c0)) - c0).toFixed(2) + "px"); } } }
}
if (document.fonts){ document.fonts.ready.then(fitSidebar); document.fonts.addEventListener("loadingdone", fitSidebar); }
// the panel's outline: one path along its top, right and bottom edges, drawn just inside the panel (so it touches the grid
// lines outside it), bulging out around the collapse tab (24 × 72, centered)
function buildEdge(){ fitSidebar(); }   // (the panel's outline is plain CSS now; the collapse tab was removed)
buildEdge();
new ResizeObserver(buildEdge).observe(document.getElementById("sidebar"));
window.addEventListener("resize", buildEdge);   // also catches moving to a screen with a different pixel density
new ResizeObserver(buildEdge).observe(document.getElementById("home"));   // any change in the page's size (e.g. a scroll bar coming or going) re-fits the grid
// wide screens: the sidebar panel is sticky as a whole: once the cursor is on it, pulling the cursor out past its edge drags
// the panel after it (rubber band, eased off toward MSTICK.max px); past MSTICK.detach px outside the edge it lets go and
// springs back with a slight sway. Moving around inside it doesn't move it, so its links stay easy to click.
const MSTICK = {pull:.5, max:36, detach:80, wFollow:8, wBack:7, zBack:.6};
(()=>{
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const side = document.getElementById("sidebar"), home = document.getElementById("home");
  const p = {x:0, y:0, vx:0, vy:0, stuck:false};
  let mouse = null, last = performance.now();
  addEventListener("pointermove", e=>{ mouse = e.pointerType === "touch" ? null : [e.clientX, e.clientY]; }, {passive:true});
  document.documentElement.addEventListener("pointerleave", ()=>{ mouse = null; });
  const tick = now=>{
    const H = Math.min((now - last)/1000, .05); last = now;
    const live = current === "home" && !home.classList.contains("narrow") && side.classList.contains("on") && !side.classList.contains("easing");
    let tx = 0, ty = 0;
    if (live && mouse){
      const r = side.getBoundingClientRect(), l = r.left - p.x, t = r.top - p.y;   // the panel's own spot (without the pull)
      const dx = mouse[0] < l ? mouse[0] - l : mouse[0] > l + r.width ? mouse[0] - l - r.width : 0;
      const dy = mouse[1] < t ? mouse[1] - t : mouse[1] > t + r.height ? mouse[1] - t - r.height : 0;
      const d = Math.hypot(dx, dy);
      if (!p.stuck && d === 0) p.stuck = true;
      if (p.stuck && d > MSTICK.detach) p.stuck = false;
      if (p.stuck && d){ const m = MSTICK.max * Math.tanh(d * MSTICK.pull / MSTICK.max); tx = dx/d*m; ty = dy/d*m; }
    } else p.stuck = false;
    const w = p.stuck ? MSTICK.wFollow : MSTICK.wBack, z = p.stuck ? 1 : MSTICK.zBack, N = Math.max(1, Math.ceil(H/.004)), h = H/N;
    for (let i = 0; i < N; i++){ p.vx += (w*w*(tx - p.x) - 2*z*w*p.vx)*h; p.vy += (w*w*(ty - p.y) - 2*z*w*p.vy)*h; p.x += p.vx*h; p.y += p.vy*h; }
    const still = Math.abs(p.x) < .02 && Math.abs(p.y) < .02 && Math.abs(p.vx) < .02 && Math.abs(p.vy) < .02;
    if (still){ p.x = p.y = p.vx = p.vy = 0; }
    side.style.translate = still ? "" : `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

// the hamburger menu (alternate look): opens / closes the drop-down with ABOUT, POSTER, GET THE BOOK and REPLAY
(()=>{
  const btn = document.getElementById("burger"), menu = document.getElementById("burgerMenu");
  if (!btn || !menu) return;
  const logo = document.getElementById("altLogo");   // alternate look: the top-left circle (with its caret) opens the menu
  const set = v=>{ if (menu.classList.contains("open") === v) return; menu.classList.toggle("open", v); btn.classList.toggle("open", v);
    btn.setAttribute("aria-expanded", v); btn.setAttribute("aria-label", v ? "Close menu" : "Open menu");
    logo.classList.toggle("open", v); logo.setAttribute("aria-expanded", v);
    // the outline around the circle + caret widens to take in the buttons (closed width is in style.css)
    const bar = document.getElementById("altBar"); bar.classList.toggle("open", v); clearTimeout(gapT); if (!v){ bar.style.width = ""; gapT = setTimeout(()=>{ if (menu.classList.contains("open")) return; navExtra = 0; menu.style.gap = ""; const cl = bar.querySelector(".bar-clip"); if (cl) cl.style.gap = ""; }, 750); } /* (closing: the buttons keep their spacing until they've faded and the outline has narrowed, 0.7 s; dropping it at once made them jump left) */ fit(); openSeq(v); };   // (open: fit() sets the width, navGrid)   // (open: the outline turns the wordmark's darker grey, style.css)
  // on small screens the whole bar (open or closed) is scaled down from its top-left corner so that, open, it keeps the
  // same distance from the right edge as from the left and top
  // opening the menu: the buttons' outlines un-outline and outline again one after the other (strokeLap, MENU_LAP_STAG ms apart; each later one is that much quicker, so they all finish together), then both glow once at the same time in their own colors (.mglow, style.css);
  // closing the menu stops whatever hasn't started yet
  const MENU_LAP_AT = 250, MENU_LAP_STAG = 250, MENU_GLOW_GAP = 0;   // ms: first lap after the menu starts opening; the next one this much later; pause between the last lap and the glow
  let seqT = [];
  const openSeq = v=>{ seqT.forEach(clearTimeout); seqT = [];
    const bs = [...menu.querySelectorAll(".side-cta.lined")]; bs.forEach(b=>b.classList.remove("mglow"));
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    bs.forEach((b, i)=>seqT.push(setTimeout(()=>strokeLap(b, LAP.dur - i*MENU_LAP_STAG), MENU_LAP_AT + i*MENU_LAP_STAG)));
    seqT.push(setTimeout(()=>bs.forEach(b=>{ b.classList.remove("mglow"); void b.offsetWidth; b.classList.add("mglow"); b.addEventListener("animationend", ()=>b.classList.remove("mglow"), {once:true}); }), MENU_LAP_AT + LAP.dur + MENU_GLOW_GAP)); };
  let gapT = 0;
  let navExtra = 0;   // px added to the open bar so its right side lands on a grid line (spread evenly over the gaps, navGrid)
  const openW = ()=>Math.round(menu.offsetLeft + menu.offsetWidth - navExtra + 9.35);   // (+ the right padding, which includes the outline; whole px, so the outline's right side sits on the pixels the same way as its left)
  // open: the outline's right side extends to the next grid line; the extra room is shared evenly by the gaps (caret to the
  // first button, and between the buttons), so the buttons stay evenly spaced; k = the bar's scale (fit)
  const navGrid = k=>{ const bar = document.getElementById("altBar"), clip = bar.querySelector(".bar-clip");
    if (!menu.classList.contains("open")) return;   // (closed: the spacing is reset by set() once the close has finished)
    const W0 = openW(), home = document.getElementById("home"), L = bar.getBoundingClientRect().left - home.getBoundingClientRect().left,
      g = GRIDINFO.g, ox = GRIDINFO.ox || 0, r0 = L + (W0 - .675) * k, tg = ox + Math.ceil((r0 - ox - .01) / g) * g, target = tg > home.clientWidth - L + .01 ? r0 : tg,   /* (never past the screen padding on the right, the same distance from the right edge as the bar has from the left: if the next grid line is beyond it, no extra) */
      extra = Math.max(0, (target - L) / k + .675 - W0), n = Math.max(1, menu.querySelectorAll(".side-cta").length), d = 14 + extra / n;
    navExtra = extra; menu.style.gap = d + "px"; if (clip) clip.style.gap = d + "px"; bar.style.width = (W0 + extra) + "px"; };
  const fit = ()=>{ const bar = document.getElementById("altBar"); if (!bar.offsetParent) return;
    const room = innerWidth - 2*bar.offsetLeft, base = document.getElementById("home").classList.contains("alt") ? altK() : 1,   // smaller screens: 9/11 size on phones, growing smoothly to full size at ALT_W, like GET THE BOOK and the wordmark (--ak)
      k = Math.min(base, room/openW());
    bar.style.transform = k < 1 ? `scale(${k.toFixed(4)})` : "";
    document.getElementById("home").style.setProperty("--ak", k.toFixed(4)); fitSidebar(); navGrid(k); };   // (fitSidebar: the grid follows the title, which moves with --ak)   // (GET THE BOOK, the wordmark, copyright, SKIP TO END and the tagline's spot follow the bar's own scale, so GET THE BOOK is always as tall as the menu's buttons, even where the bar shrinks further to fit)
  addEventListener("resize", fit); document.addEventListener("alt-change", fit); if (document.fonts) document.fonts.ready.then(fit);
  btn.addEventListener("click", e=>{ e.stopPropagation(); const opening = !menu.classList.contains("open"); set(opening); });
  logo.addEventListener("click", e=>{ e.stopPropagation(); const opening = !menu.classList.contains("open"); set(opening);
    // the four-color circle spins once around: clockwise when the menu opens, counterclockwise when it closes
    const mini = logo.querySelector(".mini");
    if (mini && !matchMedia("(prefers-reduced-motion: reduce)").matches) mini.animate([{transform:"rotate(0deg)"},{transform:opening ? "rotate(360deg)" : "rotate(-360deg)"}], {duration:LOGO_SPIN, easing:"cubic-bezier(.2,0,.3,1)"}); });
  const LOGO_SPIN = 700;   // ms: one turn of the circle
  document.addEventListener("burger-close", ()=>set(false));
  menu.addEventListener("click", e=>{ if (e.target.closest("a,button")) set(false); });   // picking an item closes it
  document.addEventListener("keydown", e=>{ if (e.key === "Escape") set(false); });
  // a click anywhere else closes it (the canvas handles its own clicks, so a tap on a piece only closes the menu)
  document.addEventListener("click", e=>{ if (menu.classList.contains("open") && !menu.contains(e.target) && !btn.contains(e.target) && !logo.contains(e.target) && e.target.id !== "hero") set(false); });
})();

window.addEventListener("hashchange", route);
route();

// bottom-left buttons: a hovered one scales up 12% from its left edge (style.css); the ones after it slide right by its
// extra width (--push), so the gaps stay the same. Measured on hover, so it's right whatever the font and text
{const btns=[...document.querySelectorAll("#corner .side-cta")];
  const push=(b,on)=>{const dx=on?b.offsetWidth*.12:0;btns.slice(btns.indexOf(b)+1).forEach(n=>n.style.setProperty("--push",dx.toFixed(2)+"px"))};
  btns.forEach(b=>{b.addEventListener("pointerenter",()=>push(b,true));b.addEventListener("pointerleave",()=>push(b,false));
    b.addEventListener("focus",()=>push(b,true));b.addEventListener("blur",()=>push(b,false))});}

// the outline of ABOUT, POSTER and GET THE BOOK un-outlining and outlining again (strokeLap): over LAP.dur ms (easing
// LAP.ease) the outline erases itself clockwise from the top left, then draws itself back the same way. The path is 100
// long (pathLength); at progress x (0..200) the visible part is [x, 100] while erasing and [0, x - 100] while drawing.
// Soft ends: LAP.n stacked copies draw that part, copy i shortened at both ends by i/(n-1) of the fade length, with
// opacity 1/(n-i), so together the line fades from nothing to full over the fade length at each end (LAP.fade, path %;
// smaller while the gap or the line is still short, so it's a closed, crisp outline at rest)
const LAP = { dur: 1600, ease: [.45, 0, .35, 1], n: 7, fade: 9 };
function strokeLap(b, dur = LAP.dur){
  const svg = b.querySelector(".btn-line"); if (!svg) return;
  if (!svg._fd){ const ln = svg.querySelector(".ln"); svg._fd = [];
    for (let i = 0; i < LAP.n; i++){ const r = ln.cloneNode(); r.setAttribute("class", "fd"); r.style.opacity = (1/(LAP.n - i)).toFixed(3); svg.appendChild(r); svg._fd.push(r); } }
  const [x1, y1, x2, y2] = LAP.ease, B = (u, p1, p2)=>3*p1*u*(1-u)**2 + 3*p2*u*u*(1-u) + u**3;
  const ease = t=>{ let lo = 0, hi = 1, u = t; for (let k = 0; k < 22; k++){ u = (lo + hi)/2; if (B(u, x1, x2) < t) lo = u; else hi = u; } return B(u, y1, y2); };
  const id = svg._lap = {}, t0 = performance.now();
  svg.classList.add("lapping");
  const frame = now=>{
    if (svg._lap !== id) return;   // a newer lap took over
    const t = Math.min(1, (now - t0)/dur), x = 200 * ease(t);
    const a = x < 100 ? x : 0, L = x < 100 ? 100 - x : x - 100;   // the visible part: from a, L long
    const f = Math.max(0, Math.min(LAP.fade, (100 - L)/2, L/2));
    svg._fd.forEach((r, i)=>{ const sh = f * i/(LAP.n - 1), len = L - 2*sh;
      if (len <= .01){ r.style.strokeDasharray = "0 100"; return; }
      r.style.strokeDasharray = len.toFixed(3) + " " + (100 - len).toFixed(3); r.style.strokeDashoffset = (-(a + sh)).toFixed(3); });
    if (t < 1) requestAnimationFrame(frame); else { svg.classList.remove("lapping"); svg._lap = null; }
  };
  requestAnimationFrame(frame);
}
// hovering ABOUT, POSTER or GET THE BOOK (bottom left or in the hamburger menu) plays it once (restarts if running)
document.querySelectorAll(".side-cta.lined").forEach(b=>{
  b.addEventListener("pointerenter",()=>strokeLap(b)); b.addEventListener("focus",()=>strokeLap(b));
});
// while any of the three bottom-left buttons is hovered (#corner.hold), no new periodic animation starts there (ABOUT /
// POSTER outline laps, GET THE BOOK glow; see menuSeq) and the 10 s repeat is skipped; ones already running finish
{const corner=document.getElementById("corner");
  corner.querySelectorAll(".side-cta").forEach(b=>{
    const on=()=>corner.classList.add("hold"),off=()=>corner.classList.remove("hold");
    b.addEventListener("pointerenter",on);b.addEventListener("pointerleave",off);b.addEventListener("focus",on);b.addEventListener("blur",off)});
  corner.addEventListener("animationend",e=>{const b=e.target.closest(".side-cta");if(b&&e.animationName==="ctaGlow")b.classList.remove("glow")});}

// wide screens: hovering the BRAND [DIS]ASSEMBLY wordmark (bottom left) scrambles it the way the end page's title
// rescrambles (tagIn): BRAND first, then [DIS]ASSEMBLY MK_GAP ms later; in each word every letter cycles through random
// capitals (every MK_CYCLE ms), then they settle left to right, the first after MK_FIRST ms, then one every MK_STEP ms.
// It plays to its end even if the cursor leaves; hovering again restarts it. Off with reduced motion.
// (Before: hovering colored the letters orange, green, yellow, purple, shifting, while the letters of [DIS]ASSEMBLY slid
// sideways and swapped places.)
{const mark=document.getElementById("altMark"),home=document.getElementById("home");
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches,L=[];
  const MK_FIRST=400,MK_STEP=160,MK_GAP=1000,MK_CYCLE=50,SCR_FROM=5;   // SCR_FROM: where [DIS]ASSEMBLY starts (letters, spaces not counted)
  const CAPS="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  // each letter in its own span (spaces left alone), inside the bracket <b>s too, so their tighter kerning stays
  const wrap=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();
    [...c.textContent].forEach(ch=>{if(ch===" "){f.append(" ");return}const s=document.createElement("span");s.className="lc";s.textContent=ch;L.push(s);f.append(s)});
    c.replaceWith(f)}else wrap(c)})};
  if(mark){wrap(mark.querySelector("span")||mark);const orig=L.map(s=>s.textContent);let iv=null;
    mark.addEventListener("pointerenter",()=>{if(home.classList.contains("alt")||still)return;   // wide screens only
      clearInterval(iv);const t0=performance.now();
      const tick=()=>{const e=performance.now()-t0;let all=true;
        L.forEach((s,i)=>{const w=i<SCR_FROM?0:1,j=w?i-SCR_FROM:i,st=w*MK_GAP;
          const ch=e<st||e>=st+MK_FIRST+j*MK_STEP?orig[i]:CAPS[Math.random()*26|0];   // before its word's turn, or settled: its own letter
          if(e<st+MK_FIRST+j*MK_STEP)all=false;
          if(s.textContent!==ch)s.textContent=ch});
        if(all){clearInterval(iv);iv=null}};
      tick();iv=setInterval(tick,MK_CYCLE)});}}

// the game's finale: once the 4th chapter (APPLICATION) has zoomed back into place (or SKIP TO END is pressed), the tagline
// top left scrambles from "Four parts. / One brand." into "BRAND / [DIS]ASSEMBLED": a wave runs along each line from left to
// right (the second line TAG_LAG letters behind): every letter keeps its old character until the wave reaches it
// (TAG_STEP ms per letter), then cycles through random capitals for TAG_SCR ms (changing every TAG_CYCLE ms) and settles
// on its new letter, in its new color (BRAND and ASSEMBLED in the darker grey, [DIS] in the lighter one); a line that gets
// longer grows letter by letter as the wave arrives, one that gets shorter loses its extra letters as they settle. Then it
// flashes twice (.tflash in style.css) and the replay runs (done()). While the title is hidden during the replay it
// becomes "BRAND / [DIS]ASSEMBLY" for the end screen (tagEnd(), called from Hero); the wordmark (a reset) puts the old
// tagline back (tagReset()). (Before: every spot cycled from the start and settled left to right, the lines jumping to
// their new length at once.)
(()=>{
  const el = document.getElementById("tagHead"); if (!el) return;
  const OLD = el.innerHTML;
  const NEW = ["BRAND", "[DIS]ASSEMBLED"], NEW_C = ["dddddd", "lllllddddddddd"];   // per letter: d = darker grey, l = lighter
  const TAG_STEP = 25, TAG_SCR = 230, TAG_CYCLE = 50, TAG_LAG = 2, TAG_FLASH = 1800; const TAG_GO = 200;   // (v696: TAG_FLASH 3 x .6 s, was 2 x .38 s = 760)   // (were 30 / 280 / 900 / 250; TAG_FLASH = the .tflash animation in style.css, 2 x .38 s)   // (the replay now starts with the scramble; it started TAG_GO = 150 ms into the flash, then 450; before that after it + 150 ms, TAG_AFTER)   // ms (TAG_LAG: letters)
  const kern = w=>w.replace("[", '<b class="tb-o">[</b>').replace("]", '<b class="tb-c">]</b>');
  const finalHTML = '<span class="tag-dark">BRAND</span><br>' + kern("[DIS]") + '<span class="tag-dark">ASSEMBLED</span>';
  const endHTML = '<span class="tag-dark">BRAND</span><br>' + kern("[DIS]") + '<span class="tag-dark">ASSEMBLY</span>';   // the end screen's title (in the middle)
  const CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  // the finale is drawn in a second copy of the title in the middle of the screen (mid): as each letter settles it
  // leaves the top-left title and appears in the middle instead; the flashes play there
  const mid = document.createElement("p"); mid.className = "tag-head mid fin gone"; mid.setAttribute("aria-hidden", "true"); el.after(mid);
  const veil = document.createElement("div"); veil.className = "tag-veil"; veil.id = "tagVeil"; veil.setAttribute("aria-hidden", "true"); mid.before(veil);   // everything else dims behind the middle title while it shows (.tag-veil in style.css)
  let timers = [], iv = null;
  const stop = ()=>{ timers.forEach(x=>x && x.clear ? x.clear() : clearTimeout(x)); timers = []; if (iv){ clearInterval(iv); iv = null; } el.classList.remove("tflash", "tbusy", "eflash"); { const ec = document.getElementById("endCredit"); if (ec) ec.classList.remove("eflash"); } mid.classList.remove("tflash"); mid.classList.add("gone"); veil.classList.remove("on"); };
  window.tagReset = ()=>{ stop(); el.innerHTML = OLD; };
  window.tagEnd = ()=>{ stop(); el.innerHTML = endHTML; };
  // the end page: as it shows (from the middle out), its title BRAND / [DIS]ASSEMBLY scrambles in like the finale's, but
  // slower: every letter cycles through random capitals from the start, and they settle one by one from the beginning of
  // the phrase to its end (IN_FIRST, IN_STEP). After that each of the two words scrambles again every so often (RE_EVERY,
  // each on its own schedule, RE_AT): all its letters cycle, then settle left to right (RE_FIRST, RE_STEP), quicker than
  // the first time. Each letter is its own element (kept), so nothing shifts. Called from Hero (tagIn) when the end page starts showing.
  window.tagIn = (opt)=>{   // opt (v693, the end transition): {once: scramble in once, no later rounds; onDone: called END_HOLD ms after it has settled}
    stop();const once = !!(opt && opt.once), END_FLASH_AT = 200, END_HOLD = END_FLASH_AT + 450;   // (v703: one flash as the credit appears, then the restart; was 2000 / 450)   // (v696: 2 s, was 1.2, so the credit, which comes in as the title settles, can be read)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches){ el.innerHTML = endHTML; return; }
    const END = ["BRAND", "[DIS]ASSEMBLY"], END_C = ["ddddd", "llllldddddddd"];
    const IN_FIRST = 400, IN_STEP = 130;   // ms: the first scramble: the first letter settles after IN_FIRST, then one more every IN_STEP, through the whole phrase (about 2.6 s)
    const RE_EVERY = 7000, RE_AT = [2000, 3000], RE_FIRST = 400, RE_STEP = 160;   // ms: the words scramble again every RE_EVERY, BRAND RE_AT[0] and [DIS]ASSEMBLY RE_AT[1] after the first scramble has finished
    // (now: after the first scramble, the whole title scrambles again as one phrase, starting right as the falling circles
    //  start to drop, every second drop (RE_FALLS): the middle column's bottom piece letting go, window.bgLoop from Hero;
    //  RE_EVERY and RE_AT are no longer used)
    const RE_FALLS = 2; let firstDone = false, fdClk = 0, lastRid = null;
    const D0 = IN_FIRST + (END[0].length + END[1].length - 1)*IN_STEP;   // the first scramble's end
    el.innerHTML = END.map((L, li)=>[...L].map((ch, i)=>{ const d = END_C[li][i] === "d" ? ' class="tag-dark"' : "";
      return ch === "[" || ch === "]" ? '<b class="' + (ch === "[" ? "tb-o" : "tb-c") + (d ? " tag-dark" : "") + '"></b>' : '<span' + d + '></span>'; }).join("")).join("<br>");
    const S = [...el.querySelectorAll("span, b")];
    const t0 = performance.now();
    // GET THE BOOK under the title glows once each time the two words have finished unscrambling (after the first
    // scramble, then after each round, once [DIS]ASSEMBLY has settled; .glow, tagCtaGlow in style.css)
    const cta = document.getElementById("tagCta"), doneAt = n=>n < 0 ? D0 : D0 + RE_AT[1] + n*RE_EVERY + RE_FIRST + (END[1].length - 1)*RE_STEP;
    let lastE = 0;
    const glowCta = ()=>{ for (const b of [cta, document.getElementById("tagAbout"), document.getElementById("tagHome"), document.getElementById("tagPortfolio")]){ if (!b) continue; b.classList.remove("glow"); void b.offsetWidth; b.classList.add("glow"); } };   // (ABOUT beside it glows at the same time, in its own orange)
    const render = ()=>{ const e = performance.now() - t0; let k = 0;
      const bl = window.bgLoop ? window.bgLoop() : null, clk = bl ? bl.clk : e;
      const NL0 = END[0].length + END[1].length, reStep = bl && bl.dur > 2*RE_FIRST ? (bl.dur - 2*RE_FIRST) / (NL0 - 2) : RE_STEP,   // (each round ends as the drop on the leftmost side ends: its last letter settles at bl.dur)
        t1 = RE_FIRST + (END[0].length - 1)*reStep, rEnd = t1 + RE_FIRST + (END[1].length - 1)*reStep;   // BRAND scrambles first and settles; [DIS]ASSEMBLY only starts scrambling as BRAND's last letter settles (t1)
      if (!firstDone && e >= D0){ firstDone = true; fdClk = clk; if (once && opt.onSettle) timers.push(setTimeout(opt.onSettle, END_FLASH_AT)); if (once && opt.onDone) setTimeout(opt.onDone, END_HOLD);
        if (once) timers.push(setTimeout(()=>{ const ec = document.getElementById("endCredit"); for (const x of [el, ec]) if (x){ x.classList.remove("eflash"); void x.offsetWidth; x.classList.add("eflash"); } }, END_FLASH_AT)); }   // (v702: the title and the credit under it flash orange twice, .eflash in style.css, once the credit is in)
      let rs = null, rid = null;   // the current round: ms since it started (it starts as a drop starts, every RE_FALLS drops, and only after the first scramble)
      if (firstDone && bl && !once){ const f = Math.floor((clk - bl.hold) / bl.P), fe = f - (((f % RE_FALLS) + RE_FALLS) % RE_FALLS), s = bl.hold + fe * bl.P;
        if (fe >= 0 && s >= fdClk){ rs = clk - s; rid = fe; } }
      END.forEach((L, li)=>{
        for (let i = 0; i < L.length; i++, k++){
          const done = !firstDone ? e >= IN_FIRST + k*IN_STEP : rs === null || (li === 0 ? rs >= RE_FIRST + i*reStep : rs < t1 || rs >= t1 + RE_FIRST + i*reStep);   // first scramble: through the whole phrase; later rounds: BRAND, then [DIS]ASSEMBLY
          const ch = done ? L[i] : CAPS[Math.floor(Math.random()*CAPS.length)];
          if (S[k].textContent !== ch) S[k].textContent = ch; } });
      if (firstDone && lastE < D0 && e >= D0) glowCta();   // the first scramble has just finished
      const NL = END[0].length + END[1].length;
      if (rs !== null && rs >= rEnd && rid !== lastRid){ lastRid = rid; glowCta(); }   // a round has just finished
      lastE = e; };
    render(); iv = setInterval(render, TAG_CYCLE);
  };
  window.tagFinale = done=>{
    stop();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flash = ()=>{ mid.innerHTML = finalHTML; mid.classList.remove("gone"); veil.classList.add("on"); if (reduce){ el.innerHTML = ""; timers.push(setTimeout(()=>{ mid.classList.add("gone"); veil.classList.remove("on"); done(); }, 600)); return; }
      void mid.offsetWidth; mid.classList.add("tflash"); timers.push(setTimeout(()=>{ mid.classList.remove("tflash"); mid.classList.add("gone"); veil.classList.remove("on"); el.classList.remove("tbusy"); }, TAG_FLASH)); };
    if (reduce){ flash(); return; }
    const FIN_MID = false;   // (v700: no title in the middle anymore: BRAND / [DIS]ASSEMBLED now scrambles between the falling circles, LAB_* in Hero; the top-left tagline still scrambles away)
    if (FIN_MID){ mid.classList.remove("gone"); veil.classList.add("on"); }
    el.classList.add("tbusy"); timers.push(setTimeout(done, TAG_GO));   // the replay starts TAG_GO ms into the scramble, easing in slowly (RW_END_IN), so the scramble and the flashes play while the pieces start rising (it started as the flashes started, then after the first flash, then after both; at first right away)
    // the old lines, and each one's color (line 1 lighter, line 2 darker), from the tagline as it is now
    const tmp = document.createElement("div"), oldT = el.innerHTML.split(/<br\s*\/?>/i).map(h=>{ tmp.innerHTML = h; return tmp.textContent.replace(/\u00a0/g, " ").trim(); }), oldC = ["l", "d"];
    const lines = NEW.map((t, li)=>({ t, c: NEW_C[li], o: oldT[li] || "", oc: oldC[li], n: Math.max(t.length, (oldT[li] || "").length) }));
    const esc = ch=>ch === " " ? "&nbsp;" : ch;
    const span = (ch, c, hide)=>{ if (!ch) return ""; const v = hide ? ' style="visibility:hidden"' : "";
      if (ch === "[" || ch === "]") return '<b class="' + (ch === "[" ? "tb-o" : "tb-c") + '"' + v + '>' + ch + '</b>';   // (kerned like the final title, so the middle copy's letters don't shift)
      return c === "d" || hide ? '<span' + (c === "d" ? ' class="tag-dark"' : "") + v + '>' + esc(ch) + '</span>' : esc(ch); };
    // (v699) the middle title scrambles as slowly as the end title (tagIn: the first letter settles after FIN_FIRST, then one
    // more every FIN_STEP, through the whole phrase, about 2.7 s): each letter shows in the middle as soon as it has left the
    // top left, cycling through random capitals until its turn to settle (brackets don't cycle); meanwhile the whole middle
    // title keeps flashing orange and back (FIN_FLASH ms a flash, driven here: --fk in style.css), from the start of the
    // scramble until the last letter has settled; it then finishes the flash under way and fades out (FIN_OUT ms)
    const FIN_FIRST = 400, FIN_STEP = 130, FIN_FLASH = 600, FIN_OUT = 600;
    const t0 = performance.now();
    let fl = 0, flOn = true; const flashLoop = ()=>{ if (!flOn) return; const p = ((performance.now() - t0) % FIN_FLASH) / FIN_FLASH; mid.style.setProperty("--fk", (.5 - .5*Math.cos(2*Math.PI*p)).toFixed(3)); fl = requestAnimationFrame(flashLoop); };
    if (FIN_MID){ mid.classList.add("jflash"); flashLoop(); }
    const endFlash = ()=>{ flOn = false; cancelAnimationFrame(fl); mid.classList.remove("jflash"); mid.style.removeProperty("--fk"); };
    timers.push({ clear: endFlash });
    const render = ()=>{ const e = performance.now() - t0; let all = true;
      const top = [], mids = [];
      lines.forEach((L, li)=>{ let s = "", m = "";
        for (let i = 0; i < L.n; i++){ const at = (i + li*TAG_LAG) * TAG_STEP, left = e >= at + TAG_SCR, ch = L.t[i] || "";
          if (!FIN_MID){ const o = L.o[i]; if (!o) continue;   // (v719: the old letters only: each scrambles in place and vanishes, nothing new grows to the right)
            if (e < at){ all = false; s += span(o, L.oc); continue; }
            if (!left){ all = false; s += span(o === " " ? " " : CAPS[Math.floor(Math.random()*CAPS.length)], L.oc); continue; }
            s += span(o, L.oc, true); continue; }
          const k = li ? lines[0].t.length + i : i, fix = Math.max(at + TAG_SCR, FIN_FIRST + k*FIN_STEP);   // when it settles in the middle
          if (ch && e < fix) all = false;
          m += !left ? span(ch, L.c[i], true) : e >= fix || ch === "[" || ch === "]" ? span(ch, L.c[i]) : span(ch ? CAPS[Math.floor(Math.random()*CAPS.length)] : "", L.c[i]);   // hidden, settled, or cycling
          if (e < at){ all = false; s += span(L.o[i] || "", L.oc); continue; }   // the wave hasn't reached it: the old letter (or nothing yet)
          if (!left){ all = false; s += span(CAPS[Math.floor(Math.random()*CAPS.length)], L.c[i] || L.oc); continue; }   // cycling
          s += span(L.t[i] || L.o[i] || "", L.c[i] || L.oc, true); }   // gone from the top left (it holds its place, so the rest don't shift)
        top.push(s); mids.push(m); });
      el.innerHTML = top.join("<br>"); mid.innerHTML = mids.join("<br>");
      if (all && !FIN_MID){ clearInterval(iv); iv = null; mid.innerHTML = ""; el.classList.remove("tbusy"); return; }
      if (all){ clearInterval(iv); iv = null; mid.innerHTML = finalHTML;
        timers.push(setTimeout(()=>{ endFlash(); mid.style.transition = `opacity ${FIN_OUT}ms ease, visibility 0s ${FIN_OUT}ms`; mid.classList.add("gone"); veil.classList.remove("on"); el.classList.remove("tbusy");
          timers.push(setTimeout(()=>{ mid.style.transition = ""; }, FIN_OUT + 50)); }, FIN_FLASH - (e % FIN_FLASH))); } };   // (the flash under way plays to its end first)
    render(); iv = setInterval(render, TAG_CYCLE);
  };
})();

// the About page: the four parts, from CHAPTERS (a small square in each chapter's colors, its number, name and description)
{const ol=document.getElementById("abParts");
  if(ol)ol.innerHTML=ORDER.map(id=>{const c=CHAPTERS[id],k={strategy:"orange",language:"green",visuals:"yellow",application:"purple"}[id];
    return `<li style="--c:var(--${k==="yellow"?"yellow-ink":k});--cf:var(--${k}-fill)"><i class="sw" style="border-color:var(--${k})"></i><span><span class="nm">${c.name}</span><span class="d">${c.desc}</span></span></li>`}).join("")}
// each chapter description on the About page is set on exactly two lines, as equal in length as possible with the first
// the longer one (measured in its own font; split again whenever a font finishes loading)
{const cv=document.createElement("canvas").getContext("2d");
  const split=()=>document.querySelectorAll("#abParts .d").forEach(d=>{const t=d.dataset.t||(d.dataset.t=d.textContent),w=t.split(" ");if(w.length<2)return;
    const cs=getComputedStyle(d);cv.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    let best=-1,bd=1e9,alt=1,ad=1e9;
    for(let k=1;k<w.length;k++){const a=cv.measureText(w.slice(0,k).join(" ")).width,b=cv.measureText(w.slice(k).join(" ")).width,df=a-b;
      if(df>=0&&df<bd){bd=df;best=k}if(Math.abs(df)<ad){ad=Math.abs(df);alt=k}}
    const k=best>0?best:alt;d.innerHTML=`<span class="ln1">${w.slice(0,k).join(" ")}</span><br><span class="ln2">${w.slice(k).join(" ")}</span>`});
  split();if(document.fonts){document.fonts.ready.then(split);document.fonts.addEventListener("loadingdone",split)}}

// About page, lined up with the background grid (the home page's squares, ABGRID): the grid scrolls with the text
// (its fade toward the corners stays fixed to the screen), and every line and shape sits on a grid line:
// - the box: left, top, right and bottom edges on grid lines (a whole number of squares wide and tall; its padding is
//   AB_PAD squares, a little more where needed to bring the lines below onto the grid)
// - the line under the title, and under FOUR PARTS / THE AUTHOR: each moved down onto the next grid line
//   (the title moves with its line, so the line stays halfway between "the book" and the lead paragraph)
// - each chapter's small square: its top on a grid line; the PORTFOLIO button: its top on the nearest grid line
// - the box's outline: a jigsaw tab sticking out of the middle of each side (like the pieces' tabs), a whole number of
//   squares long (about AB_NOTCH.span of its side, centered) and half a square deep, its corners rounded by half its depth;
//   the box's own corners AB_NOTCH.r
// Strokes are centered on the grid lines' pixels.
const AB_NOTCH = {span:1/3, r:12}, AB_PAD = {wide:2, narrow:1};
const AB_TITLE_SQ = [2, 3];   // the About title spans this many grid squares (least, most), capitals' top to last baseline   // AB_PAD: the box's padding in squares (narrow: under 700 px)
const AB_TITLE_H = true;   // the title ABOUT THE BOOK styled like the section headings (THE FOUR CHAPTERS, THE AUTHOR): 12 px (11 px under 700 px), one grey; not sized to the grid (false: the big two-grey title sized by the grid)
const AB_DESC_CUT = 7;   // px: the chapter descriptions (THE FOUR CHAPTERS, wider screens only) have line spacing this much tighter than a grid square (17 px on a 24 px grid; they matched the lead, AB_BODY_CUT = 4, 20 px)
const AB_BODY_CUT = 4;   // px: the lead paragraph's and the author lines' line spacing is this much less than a grid square (it was one square)
const AB_FRAME = "none";   // "none": no line (the box has a soft clean background instead, style.css); "line": just a vertical line on the grid line left of the content, from the top of the content to its bottom; "tabs": the outlined box with a jigsaw tab on each side (tried first)
const AB_UP = 4, AB_TITLE_UP = 3;   // squares: everything on the About page moved up AB_UP grid lines, except the title, only AB_TITLE_UP
const AB_DOWN = 1;   // squares: then the whole About content (all three boxes) moved back down this many grid lines
const AB_SEC_UP = [1, 6];   // squares: each section (THE FOUR CHAPTERS, THE AUTHOR) moved up this much further than the content above it
const AB_SEC_PLUS = [0, 1];   // squares: then moved back down this many (THE AUTHOR: one square below the tightest spot allowed under the chapter names)
const AB_NOGRID = 700;   // px: narrower than this, the About page has no grid (and nothing is lined up to one)
const AB_LIST_UP = 1;   // squares: the chapter list (and THE AUTHOR below it) moved up this much closer to THE FOUR CHAPTERS' line
const AB_MID = {w:1400, up:1};   // narrower than w px: everything a further `up` squares higher (and the chapter descriptions are left out, style.css)
                            // (the gap above it that much shorter; never closer than 12 px to what's above)
                                    // (it sits AB_UP - AB_TITLE_UP lower in the box, and the gap under it is that much shorter)
var abLayout = (()=>{   // (var: route() runs before this line on a direct load of #about; it skips it then and the call at the end does it)
const about=document.getElementById("about"),gr=document.getElementById("abGrid"),
    box=about&&about.querySelector(".ab-main"),path=box&&box.querySelector(".ab-frame path");
  if(!path)return ()=>{};
  let sq={n:1,m:1,p:2};   // the box's size in squares (across, down)
  const draw=()=>{const g=ABGRID.g,W=box.offsetWidth,H=box.offsetHeight;if(!W||!H)return;
    if(AB_FRAME==="none"){path.setAttribute("d","");return}
    if(AB_FRAME==="line"){const p=sq.p*g;path.setAttribute("d",`M.5 ${(p+.5).toFixed(2)}V${(H-p+.5).toFixed(2)}`);return}
    const {span,r}=AB_NOTCH,d=g/2,f=d/2,x0=.5,y0=.5,x1=W+.5,y1=H+.5,cx=(x0+x1)/2,cy=(y0+y1)/2,
      // tab length in whole squares, with the same parity as the side so it sits centered between grid lines
      len=n=>{let k=Math.max(1,Math.round(n*span));if((n-k)%2)k+=(n*span>k?1:-1);return Math.max(1,k)*g},
      w=len(sq.n),h=len(sq.m),
      v=[[x0,y0,r],
         [cx-w/2,y0,f],[cx-w/2,y0-d,f],[cx+w/2,y0-d,f],[cx+w/2,y0,f],    // top tab
         [x1,y0,r],
         [x1,cy-h/2,f],[x1+d,cy-h/2,f],[x1+d,cy+h/2,f],[x1,cy+h/2,f],    // right
         [x1,y1,r],
         [cx+w/2,y1,f],[cx+w/2,y1+d,f],[cx-w/2,y1+d,f],[cx-w/2,y1,f],    // bottom
         [x0,y1,r],
         [x0,cy+h/2,f],[x0-d,cy+h/2,f],[x0-d,cy-h/2,f],[x0,cy-h/2,f]];   // left
    const toward=(a,b,k)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return[a[0]+dx/l*k,a[1]+dy/l*k]};
    let dd="";v.forEach((p,i)=>{const pr=v[(i+v.length-1)%v.length],nx=v[(i+1)%v.length],A=toward(p,pr,p[2]),B=toward(p,nx,p[2]);
      dd+=(i?"L":"M")+A[0].toFixed(2)+" "+A[1].toFixed(2)+"Q"+p[0].toFixed(2)+" "+p[1].toFixed(2)+" "+B[0].toFixed(2)+" "+B[1].toFixed(2)});
    path.setAttribute("d",dd+"Z")};
  // the grid is drawn here on a canvas (like the home page's), not as a CSS background: a repeated background tile is rounded
  // to whole screen pixels, so its lines drifted a pixel or two away from where they should be further down the page.
  // Each line is on its exact spot, rounded to the screen's pixels (lineY), and moves with the text as it scrolls.
  const cv=document.createElement("canvas");cv.className="ab-cv";gr.appendChild(cv);const cx=cv.getContext("2d");
  // under AB_NOGRID px wide there's no grid at all: none is drawn and nothing is snapped (the page keeps its plain CSS layout)
  const GS=()=>ABGRID.g,noGrid=()=>about.clientWidth<AB_NOGRID;
  const lineY=j=>Math.round(((ABGRID.oy||0)+j*GS())*GRID_DPR())/GRID_DPR();   // grid row j's line, in the scrolling page
  const scroll=()=>{const r=GRID_DPR(),W=gr.clientWidth,H=gr.clientHeight,g=GS(),st=about.scrollTop;if(!W||!H)return;
    if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}
    cx.setTransform(r,0,0,r,0,0);cx.clearRect(0,0,W,H);if(noGrid())return;cx.fillStyle="rgba(179,176,170,.09)";   // (the home grid's GRID_COLOR)
    const colX=i=>Math.round(i*g*r)/r;for(let i=0;colX(i)<W;i++)cx.fillRect(colX(i),0,1/r*Math.round(r),H);
    const oy=ABGRID.oy||0;for(let j=Math.floor((st-oy)/g)-1;;j++){const y=Math.round((lineY(j)-st)*r)/r;if(y>H)break;if(y>-1)cx.fillRect(0,y,W,1/r*Math.round(r))}};   // the grid moves with the text
  about.addEventListener("scroll",scroll,{passive:true});
  // the three sections, each in its own box: 1. the title + lead paragraph, 2. THE FOUR CHAPTERS, 3. THE AUTHOR; dashed and
  // marching like the end page's outline (#tagBox): 1.5 px, 8 px dashes with round ends fitted evenly around, 12 px corners,
  // no fill. With the grid: the content one square inside the outline on all four sides (see boxes()), the outlines on grid
  // lines, AB_BOX.gap squares apart. Without the grid (under 700 px): AB_BOX.padNo px around the
  // text, the sides on the column's edges (its padding is widened by that much in style.css), AB_BOX.gapNo px apart.
  const AB_BOX={lineMin:8,rowMin:12,gap:1,padNo:14,gapNo:24,navNo:16,r:12,D:ANT_D,march:1350};
  // the outline's thickness scales with the window's overall size (its diagonal): 1.5 px at a 1440 x 900 window (AB_SW) and bigger, down to AB_SW.min of that
  const AB_SW={w:1440,h:900,min:.6},abSW=()=>1.5*Math.min(1,Math.max(AB_SW.min,Math.hypot(innerWidth,innerHeight)/Math.hypot(AB_SW.w,AB_SW.h)));window.abSW=abSW;
  let bxEl=null;
  const boxes=(grid,Y,B)=>{if(!bxEl){bxEl=document.createElement("div");bxEl.className="ab-boxes";bxEl.setAttribute("aria-hidden","true");box.prepend(bxEl)}
    const g=GS(),t=box.querySelector(".ab-title"),ld=box.querySelector(".ab-lead"),sec=[...box.querySelectorAll(".ab-sec")];
    const vis=el=>el&&el.offsetParent&&el.getBoundingClientRect().height>0;
    // each box's content (its ink: from the capitals of its first line to the baseline of its last text line, or the buttons'
    // bottom) sits exactly one grid square (no grid: AB_BOX.padNo px) inside the outline on all four sides, like left and
    // right; the outlines are on grid lines and a whole number of squares tall, exactly AB_BOX.gap squares apart. The content
    // is moved to fit with CSS translates (off the grid inside; translates don't push anything else around, so the blocks
    // don't disturb each other): the whole block to its spot, and the part under the title's / heading's line a little
    // further down by the room left over from rounding the box to whole squares (.ab-shift: the title, lead, sections and
    // their lists / author rows; everything is measured with them cleared)
    const AB_CAP=.7,mark=(el,end)=>{const c=end?"ab-mk-e":"ab-mk-s";let m=[...el.children].find(x=>x.classList.contains(c));if(!m){m=document.createElement("span");m.className=c;m.setAttribute("aria-hidden","true");m.style.cssText="display:inline-block;width:0;height:0";end?el.append(m):el.prepend(m)}return Y(m)};   // (permanent markers: inserting and removing one changed the lead's height, its last-line trimming, so what was measured wasn't what showed)
    const capTop=el=>mark(el,false)-AB_CAP*parseFloat(getComputedStyle(el).fontSize);
    const inkBot=els=>{let b=-1e9;for(const e of els)if(vis(e))b=Math.max(b,e.matches(".ab-btns a")?B(e):mark(e,true));return b};
    const tr=(el,y)=>{if(el)el.style.translate=Math.abs(y)>.01?`0 ${y.toFixed(2)}px`:""};
    const blocks=[{first:t,base:()=>B(t)-parseFloat(getComputedStyle(t).paddingBottom),next:()=>ld&&vis(ld)?capTop(ld):null,bot:()=>inkBot([ld||t]),set:(dy,e)=>{tr(t,dy);tr(ld,dy+e)}}];
    sec.forEach(s=>{const h=s.querySelector(".ab-h"),inner=s.querySelector(".ab-parts")||s.querySelector(".ab-author");const lis=[...s.querySelectorAll(".ab-parts > li")],r2=lis.slice(2).filter(vis);
      blocks.push({first:h,base:()=>mark(h,false),next:()=>{let y=1e9;const n=s.querySelector(".ab-parts .nm"),a=s.querySelector(".ab-author p");if(vis(n))y=Math.min(y,capTop(n));const sw=s.querySelector(".ab-parts .sw");if(vis(sw))y=Math.min(y,Y(sw));if(vis(a))y=Math.min(y,capTop(a));for(const e of s.querySelectorAll(".ab-btns a"))if(vis(e))y=Math.min(y,Y(e));return y<1e8?y:null},bot:()=>inkBot(s.querySelectorAll(".ab-parts .nm,.ab-parts .d,.ab-author p,.ab-btns a")),set:(dy,e)=>{tr(s,dy);tr(inner,e)}})});
    // (THE FOUR CHAPTERS: the second row, VISUALS and APPLICATION, can move up or down on its own, AB_BOX.rowMin px at least
    // under the first row, so the room at the bottom of the box is exactly one square)
    blocks.forEach(bk=>{const s=bk.first.closest(".ab-sec");if(!s)return;const lis=[...s.querySelectorAll(".ab-parts > li")].filter(vis);if(lis.length<3)return;
      const r1=lis.slice(0,2),r2=lis.slice(2);bk.rows={r2,gap:()=>{let b=-1e9,t=1e9;for(const l of r1)for(const e of l.querySelectorAll(".nm,.d"))if(vis(e))b=Math.max(b,mark(e,true));
        for(const l of r2){const sw=l.querySelector(".sw"),n=l.querySelector(".nm");if(vis(sw))t=Math.min(t,Y(sw));if(vis(n))t=Math.min(t,capTop(n))}return t-b}}});
    for(const el of [t,ld,...sec,...box.querySelectorAll(".ab-parts,.ab-author,.ab-parts > li,.ab-author .ab-btns")])if(el)el.style.translate="";   // (measured as laid out)
    // (THE AUTHOR: PORTFOLIO / GET THE BOOK centered on the author text beside them: their middle on the middle between the
    // capitals of its first line and the baseline of its last)
    {const ap=box.querySelector(".ab-author p"),bw=box.querySelector(".ab-author .ab-btns"),ba=bw?[...bw.querySelectorAll("a")].filter(vis):[];
      if(vis(ap)&&ba.length){const tm=(capTop(ap)+mark(ap,true))/2,bm=(Math.min(...ba.map(Y))+Math.max(...ba.map(B)))/2;tr(bw,tm-bm)}}
    const prevL=y=>{let j=Math.floor((y-(ABGRID.oy||0))/g)+1;while(lineY(j)>y+1e-6)j--;return lineY(j)};
    const pad=grid?g:AB_BOX.padNo,gap=grid?AB_BOX.gap*g:AB_BOX.gapNo,rects=[];let lastB=null;
    // (with the grid) the line under the title / heading goes on the first grid line or half-way point between two grid lines
    // that's at least AB_BOX.lineMin px under the text's baseline, and the content under it moves so it's exactly as far
    // under the line as the text's baseline is above it; the box's bottom then goes on the first grid line at least one
    // square under the last text (so the room at the bottom is one square or a little more). Without the grid: the content
    // one AB_BOX.padNo inside on all sides and the line centered in the gap as laid out.
    const nextL=y=>{let j=Math.ceil((y-(ABGRID.oy||0))/g)-1;while(lineY(j)<y-1e-6)j++;return lineY(j)},
      halfL=y=>{let j=Math.floor((y-(ABGRID.oy||0))/g)-1,best=1e9;for(let k=j;k<j+4;k++)for(const v of [lineY(k),(lineY(k)+lineY(k+1))/2])if(v>=y-1e-6&&v<best)best=v;return best};
    for(const bk of blocks){if(!vis(bk.first))continue;
      const top=capTop(bk.first),b=bk.bot();if(b<-1e8)continue;
      const y0=lastB==null?(grid?prevL(top-pad):top-pad):lastB+gap;bk.dy=y0+pad-top;bk.e=0;bk.H=null;
      const nx=bk.next();if(grid&&nx!=null){const bs=bk.base()+bk.dy;bk.H=halfL(bs+AB_BOX.lineMin);bk.e=(2*bk.H-bs)-(nx+bk.dy)}
      let y1=grid?nextL(b+bk.dy+bk.e+pad-2):b+bk.dy+pad;bk.set(bk.dy,bk.e);
      if(grid&&bk.rows){const bb=bk.bot(),L=y1-pad-bb;if(L>.05){const up=g-L,gp=bk.rows.gap();const sh=gp-up>=AB_BOX.rowMin?-up:L;if(sh<0)y1-=g;bk.rows.r2.forEach(l=>tr(l,sh))}}
      if(grid&&bk===blocks[blocks.length-1]&&bk.first.closest(".ab-sec")&&y1-g-bk.bot()>=AB_BOX.rowMin)y1-=g;   // (the last box, THE AUTHOR: its bottom one square higher wherever AB_BOX.rowMin px still stay under its content)
      bk.r=[y0,y1];rects.push(bk.r);lastB=y1}
    // (then checked as drawn and corrected, a few passes: measured once laid out, the result could come out a few px off)
    for(let pass=0;pass<3;pass++){let worst=0;for(const bk of blocks){if(!bk.r)continue;
      let d=bk.r[0]+pad-capTop(bk.first);if(Math.abs(d)>.05){bk.dy+=d;bk.set(bk.dy,bk.e);worst=Math.max(worst,Math.abs(d))}
      if(bk.H!=null){d=(2*bk.H-bk.base())-bk.next();if(Math.abs(d)>.05){bk.e+=d;bk.set(bk.dy,bk.e);worst=Math.max(worst,Math.abs(d))}}}if(worst<.05)break}
    // the line under the title / each heading: exactly halfway between the text's baseline and the top of the content under it
    // (its .ab-rule moved inside the title / heading; it used to sit a fixed distance under the text)
    for(const bk of blocks){if(!bk.r)continue;const ru=bk.first.querySelector(":scope>.ab-rule"),nx=bk.next();if(!ru||nx==null)continue;
      const mid=(bk.base()+nx)/2,sw=parseFloat(ru.style.height)||1.5;ru.style.bottom="auto";ru.style.top=(mid-Y(bk.first)-sw/2).toFixed(2)+"px"}
    // each box's content (its ink: from the capitals of its first line to the baseline of its last text line, or the buttons'
    const br=box.getBoundingClientRect(),cs=getComputedStyle(box),cl=parseFloat(cs.paddingLeft),cr=parseFloat(cs.paddingRight),
      ext=grid?g:AB_BOX.padNo,x0=cl-ext,x1=box.clientWidth-cr+ext,by=Y(box),sw=abSW(),{r,D}=AB_BOX;
    let html="";
    for(const [y0,y1] of rects){const bw=x1-x0,bh=y1-y0;if(bh<=2*r)continue;
      const len=2*(bw-2*r)+2*(bh-2*r)+2*Math.PI*r,n=Math.max(4,Math.round(len/(D+4.5))),gv=len/n-D;
      html+=`<svg style="left:${(x0-sw/2).toFixed(2)}px;top:${(y0-by-sw/2).toFixed(2)}px" width="${(bw+sw).toFixed(2)}" height="${(bh+sw).toFixed(2)}"><rect x="${sw/2}" y="${sw/2}" width="${bw.toFixed(2)}" height="${bh.toFixed(2)}" rx="${r}" stroke-width="${sw.toFixed(2)}" stroke-dasharray="${(D-sw).toFixed(2)} ${(gv+sw).toFixed(3)}" style="--rp:${(D+gv).toFixed(3)}px;animation-duration:${AB_BOX.march}ms"/></svg>`}
    if(bxEl._h!==html){bxEl._h=html;bxEl.innerHTML=html}
    // the first box at least one grid square (no grid: AB_BOX.navNo px) under the top-left nav's bottom edge: if it comes
    // closer, the whole page moves down by whole squares (so it stays on the grid; the boxes move with it)
    const bar=document.getElementById("altBar"),nr=bar&&bar.offsetParent?bar.getBoundingClientRect():null;
    if(nr&&nr.height>0&&rects.length){const nb=nr.bottom-about.getBoundingClientRect().top+about.scrollTop,need=nb+(grid?(1+AB_DOWN)*g:AB_BOX.navNo),y0=rects[0][0];
      if(y0<need-.01){const dy=grid?Math.ceil((need-y0-.01)/g)*g:need-y0;box.style.marginTop=((parseFloat(getComputedStyle(box).marginTop)||0)+dy)+"px"}}};
  const layout=()=>{if(!document.getElementById("home").classList.contains("about-on"))return;
    fitSidebar();const g=ABGRID.g,oy=ABGRID.oy||0,Wv=about.clientWidth,Hv=about.clientHeight;
    scroll();
    if(noGrid()){   // no grid: undo every adjustment, back to the plain layout from style.css
      for(const el of [box,...box.querySelectorAll(".ab-title,.ab-lead,.ab-sec,.ab-parts,.ab-parts li,.ab-parts .d,.ab-author,.ab-author p,.ab-author .ab-btns")])
        for(const k of ["fontSize","width","maxWidth","marginLeft","marginRight","marginTop","marginBottom","padding","paddingTop","paddingBottom","lineHeight","translate"])el.style[k]="";
      {const t0=about.getBoundingClientRect().top;boxes(false,el=>el.getBoundingClientRect().top-t0+about.scrollTop,el=>el.getBoundingClientRect().bottom-t0+about.scrollTop)}   // (the three section boxes, AB_BOX)
      draw();return}
    const top0=about.getBoundingClientRect().top,
      Y=el=>el.getBoundingClientRect().top-top0+about.scrollTop,      // an element's top, in the scrolling page
      B=el=>el.getBoundingClientRect().bottom-top0+about.scrollTop,
      next=y=>{let j=Math.ceil((y-oy)/GS())-1;while(lineY(j)<y-1e-6)j++;return lineY(j)},   // the next grid line at or below y (as drawn)
      near=y=>{const j=Math.round((y-oy)/GS());return [lineY(j-1),lineY(j),lineY(j+1)].reduce((a,b)=>Math.abs(b-y)<Math.abs(a-y)?b:a)};
    // the box: whole squares wide (at most 656 px, 24 px clear of the screen's sides), left edge on a grid line, centered as near as the grid allows
    const P=(Wv>=700?AB_PAD.wide:AB_PAD.narrow),n=Math.max(2*P+4,Math.floor(Math.min(656,Wv-48)/g)),k=Math.round((Wv/g-n)/2);
    const sec=[...box.querySelectorAll(".ab-sec")],lis=[...box.querySelectorAll(".ab-parts li")],btn=box.querySelector(".ab-author .ab-btns");   // (PORTFOLIO + GET THE BOOK, moved together)
    Object.assign(box.style,{width:n*g+"px",maxWidth:"none",marginLeft:k*g+"px",marginRight:"0",padding:P*g+"px",
      marginTop:next(Math.min(180,Math.max(120,Hv*.18))-(AB_UP-AB_DOWN+(Wv<AB_MID.w?AB_MID.up:0))*g)+"px"});
    sec.forEach(s=>{s.style.marginTop="";s.style.translate="";const pl=s.querySelector(".ab-parts");if(pl)pl.style.paddingTop=""});lis.forEach(l=>l.style.marginTop="");if(btn)btn.style.translate="";
    const pt=P*g;
    // each line's stroke center onto the center of the next grid line's pixel row (y + .5)
    // the title "About / the book": sized so it takes up exactly 2 or 3 grid squares from the top of its capitals to its last
    // baseline (whichever is nearer its CSS size, never more than 3; AB_TITLE_SQ), measured from Proto Mono's capitals
    {const tt=box.querySelector(".ab-title");tt.style.fontSize="";if(!AB_TITLE_H){const two=!!tt.querySelector("br"),cs=getComputedStyle(tt),f0=parseFloat(cs.fontSize),lr=(parseFloat(cs.lineHeight)||f0*1.1)/f0,
      mc=document.createElement("canvas").getContext("2d");mc.font=`400 100px "Proto Mono"`;const cr=(mc.measureText("A").actualBoundingBoxAscent||70)/100,
      n=Math.min(AB_TITLE_SQ[1],Math.max(AB_TITLE_SQ[0],Math.round(f0*(cr+lr)/g)));tt.style.fontSize=(two?n*g/(cr+lr):g/cr).toFixed(3)+"px"}}   // (on one line: its capitals exactly one grid square tall)
    const t=box.querySelector(".ab-title"),tk=AB_UP-AB_TITLE_UP;t.style.marginBottom="";box.style.paddingTop=pt+(next(B(t)-.75-.5)-(B(t)-.75-.5))+tk*g+"px";   // (its line, 1.5 px, centered on a grid line)
    t.style.marginBottom=`calc(var(--abG) - ${tk*g}px)`;   // (a negative margin is fine here: the lead below has no top margin to merge with)
    // the lead paragraph: lines one grid square apart, moved down so each line's letters sit on a grid line (baseline on the
    // line's top edge); the baseline is measured directly with an invisible marker at the start of its first line
    const ld=box.querySelector(".ab-lead");
    box.querySelectorAll(".ab-parts .d").forEach(d=>d.style.lineHeight=(g-AB_DESC_CUT)+"px");   // (the chapter descriptions: the same line spacing as the lead paragraph)
    if(ld){ld.style.paddingTop="";ld.style.lineHeight=(g-AB_BODY_CUT)+"px";
      let mk=ld.querySelector(".ab-bl");if(!mk){mk=document.createElement("span");mk.className="ab-bl";mk.setAttribute("aria-hidden","true");ld.prepend(mk)}
      const bl=Y(mk);ld.style.paddingTop=(next(bl)-bl)+"px"}   // (padding, not margin: a top margin would merge with the title's bottom margin and do nothing)
    const cs=s=>parseFloat(getComputedStyle(s).marginTop);
    // (strictly top to bottom: each snap moves everything below it, so later ones are measured after earlier ones)
    // (each section, and everything after it, AB_SEC_UP[i] squares higher, but never closer than 12 px under what's above it)
    if(ld)ld.style.marginBottom="0";
    sec.forEach((s,si)=>{const h=s.querySelector(".ab-h");let m=cs(s)-(AB_SEC_UP[si]||0)*g,c;const above=si===0?ld:sec[si-1],aboveB=()=>{if(si===0)return B(ld);let b=-1e9;for(const e of sec[si-1].querySelectorAll(".nm,.d,p"))if(e.offsetParent)b=Math.max(b,B(e));return b>-1e9?b:B(sec[si-1])};
      const snap=(f=next)=>{s.style.marginTop=m+"px";c=B(h)-.75-.5;m+=f(c)-c;s.style.marginTop=m+"px"};snap();   // (after a whole-square step, snap to the nearest line: pixel rounding could otherwise push it a line further)
      if(above)for(let k=0;k<6&&Y(h)-aboveB()<(si===0?12:8);k++){m+=g;snap(near)}
      if(AB_SEC_PLUS[si]){m+=AB_SEC_PLUS[si]*g;snap(near)}   // (then this many squares lower: a fixed step from wherever the shift and the 8 / 12 px limit left it)   // (measured from the bottom of the text above it, not its padding)
      // the chapter squares (two per row): their top outline onto the next grid line
      const li=[...s.querySelectorAll(".ab-parts li")];
      // (the first row, and everything below it, AB_LIST_UP squares higher, but its squares never closer than 6 px under the heading's line)
      for(let i=0;i<li.length;i+=2){if(i>0){[li[i],li[i+1]].forEach(l=>{if(l)l.style.marginTop=""});continue}   // (only the first row moves; the rows below just follow it at their CSS spacing, off the grid, so they sit closer)
        const sw=li[i].querySelector(".sw"),c=Y(sw)+.675-.5;let dl=next(c)-c-(i===0?AB_LIST_UP*g:0);
        const set=()=>[li[i],li[i+1]].forEach(l=>{if(l)l.style.marginTop=dl+"px"});set();
        if(i===0)for(let k=0;k<4&&Y(sw)-B(h)<6;k++){dl+=g;set()}}});
    // the author lines: like the lead paragraph, lines one grid square apart and the bottoms of the letters on a grid line
    // (baseline measured with the same invisible marker); the whole row (PORTFOLIO button included) moves to the nearest
    // such position, up or down (down: top padding; up: a negative top margin, which merges with the heading's 16 px)
    const au=box.querySelector(".ab-author"),ap=au&&au.querySelector("p");
    if(ap){au.style.paddingTop=au.style.marginTop="";ap.style.lineHeight=(g-AB_BODY_CUT)+"px";
      let mk=ap.querySelector(".ab-bl");if(!mk){mk=document.createElement("span");mk.className="ab-bl";mk.setAttribute("aria-hidden","true");ap.prepend(mk)}
      const bl=Y(mk),dl=near(bl)-bl;if(dl>=0)au.style.paddingTop=dl+"px";else au.style.marginTop=dl+"px"}
    // the PORTFOLIO button: its bottom outline on the grid line the author text's last line sits on (bottom-aligned with the text;
    // a second invisible marker at the end of the text gives that baseline; the outline's stroke is centered on the line's pixel)
    if(btn&&ap){let me=ap.querySelector(".ab-bl.end");if(!me){me=document.createElement("span");me.className="ab-bl end";me.setAttribute("aria-hidden","true");ap.append(me)}
      const c=btn.getBoundingClientRect().bottom-top0+about.scrollTop+.825;btn.style.translate=`0 ${Y(me)+.5-c}px`}
    boxes(true,Y,B);   // the three section boxes (AB_BOX), moving a section down whole squares if two boxes would come too close
    // the box's bottom onto a grid line
    const b=B(box);box.style.paddingBottom=pt+(next(b)-b)+"px";
    {const ls=box.querySelector(".ab-boxes svg:last-of-type");if(ls)for(let k=0;k<10&&B(box)<B(ls)+pt-.5;k++)box.style.paddingBottom=(parseFloat(box.style.paddingBottom)+g)+"px"}   // (the boxes are moved with translates, which don't make room: whole squares more at the bottom if the last one would come too close to the page's end)
    sq={n,m:Math.round(box.offsetHeight/g),p:P};draw();if(window.__abSz)window.__abSz()};
  new ResizeObserver(draw).observe(box);addEventListener("resize",layout);
  // (and again whenever the text blocks change size after a layout, e.g. a font finishing loading changes the lead's line
  // metrics without a loadingdone event in time; compared with their size right after the last layout, so it doesn't loop)
  {let sz="";const key=()=>[...box.querySelectorAll(".ab-title,.ab-lead,.ab-sec")].map(e=>e.offsetHeight).join(",");let q=0;
    const ro=new ResizeObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;const k=key();if(k!==sz){layout();sz=key()}})});
    box.querySelectorAll(".ab-title,.ab-lead,.ab-sec").forEach(e=>ro.observe(e));window.__abSz=()=>{sz=key()};}
  if(document.fonts){document.fonts.ready.then(layout);document.fonts.addEventListener("loadingdone",layout)}layout();   // (again whenever a font finishes loading: the text's font, e.g. Jost, may only load once the page shows, and a fallback font's metrics put everything a few px off)
  return layout})();
// the About page's lines (under the title and under each section heading): dashed and marching right like the end page's
// divider (#tagRule): 1.5 px, 8 px dashes with round ends, the gaps stretched evenly (about 4.5 px) so a whole dash sits at
// each end, one dash + gap every AB_RULE_MARCH ms (@keyframes ruleMarch in style.css); an inline SVG in a .ab-rule span at
// the bottom of each element, redrawn when its width changes
(()=>{const AB_RULE_MARCH=1350;
  const draw=el=>{let s=el.querySelector(":scope>.ab-rule");if(!s){s=document.createElement("span");s.className="ab-rule";s.setAttribute("aria-hidden","true");el.appendChild(s)}
    const w=el.clientWidth;if(!w)return;const sw=window.abSW?window.abSW():1.5,wk=w.toFixed(1)+"/"+sw.toFixed(2);if(s._w===wk)return;s._w=wk;s.style.height=sw+"px";
    const D=ANT_D,n=Math.max(2,Math.round((w+4.5)/(D+4.5))),gv=(w-n*D)/(n-1);
    s.innerHTML=`<svg width="${w}" height="${sw}"><line x1="${sw/2}" y1="${sw/2}" x2="${w-sw/2}" y2="${sw/2}" stroke-width="${sw.toFixed(2)}" stroke-dasharray="${(D-sw).toFixed(2)} ${gv+sw}" style="--rp:${(D+gv).toFixed(3)}px;animation-duration:${AB_RULE_MARCH}ms"/></svg>`};
  const els=document.querySelectorAll("#about .ab-title, #about .ab-h");if(!els.length)return;
  const ro=new ResizeObserver(es=>es.forEach(e=>draw(e.target)));els.forEach(el=>{draw(el);ro.observe(el)});addEventListener("resize",()=>els.forEach(draw))})();


// the game-done page: HOME, ABOUT, PORTFOLIO and GET THE BOOK in a row under the title, 14 px apart, centered together
// (smaller screens show only HOME and GET THE BOOK: the hidden ones are skipped); each button's shift from the middle of
// the screen goes on #home as --taH / --taA / --taP / --taC (style.css)
{let ruCv=null;const bs=[["tagHome","--taH"],["tagAbout","--taA"],["tagPortfolio","--taP"],["tagCta","--taC"]].map(([id,v])=>[document.getElementById(id),v]).filter(b=>b[0]),home=document.getElementById("home");
  // wide screens (on the end page): the row is scaled (--taK) to exactly the width of the title's [DIS]ASSEMBLY line
  const th=document.getElementById("tagHead"),lineW=()=>{if(!th||!th.classList.contains("mid"))return 0;const br=th.querySelector("br");if(!br)return 0;
    const rg=document.createRange();rg.setStartAfter(br);rg.setEnd(th,th.childNodes.length);return rg.getBoundingClientRect().width};
  // the [DIS]ASSEMBLY line's ink: from the left edge of the "[" to the right edge of the last letter (the boxes include each
  // letter's side bearings, and the "[" has a wide one, so the box started visibly left of the bracket); [left, right] in page px
  const inkSpan=()=>{if(!th||!th.classList.contains("mid"))return null;const br=th.querySelector("br");if(!br)return null;
    const tw=document.createTreeWalker(th,NodeFilter.SHOW_TEXT),ns=[];let n,after=false;
    while((n=tw.nextNode())){if(!after){if(br.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)after=true;else continue}if(n.nodeValue.trim())ns.push(n)}
    if(!ns.length)return null;const f=ns[0],l=ns[ns.length-1],fi=f.nodeValue.search(/\S/),li=l.nodeValue.replace(/\s+$/,"").length-1;
    const rr=(nd,i)=>{const g=document.createRange();g.setStart(nd,i);g.setEnd(nd,i+1);return g.getBoundingClientRect()};
    const fs=parseFloat(getComputedStyle(th).fontSize),m=ruCv||(ruCv=document.createElement("canvas").getContext("2d"));m.font=`400 ${fs}px "Proto Mono"`;
    const a=rr(f,fi),b=rr(l,li);return [a.left-m.measureText("[").actualBoundingBoxLeft,b.left+m.measureText("Y").actualBoundingBoxRight]};   // (the final letters' edges, "[" and "Y", even while the title scrambles: Proto Mono is monospaced, so the letter boxes don't move and the buttons stay put)
  const place=()=>{const on=bs.filter(([b])=>b.offsetWidth>0);if(!on.length)return;const P=on.reduce((s,[b])=>s+b.offsetWidth,0)+14*(on.length-1);
    const wide=home.classList.contains("free"),ink=wide?inkSpan():null,T=ink?ink[1]-ink[0]:0,k=T>0?T/P:1;const kS=k.toFixed(4);if(home.style.getPropertyValue("--taK")!==kS){home.style.setProperty("--taK",kS);if(wide&&typeof fitSidebar==="function")fitSidebar()}   // (the buttons' size changed: snap them to the grid again, fitSidebar measures their middle at this size)
    const hb=home.getBoundingClientRect(),dx=ink?(ink[0]+ink[1])/2-(hb.left+hb.width/2):0;   // (the row and the divider are centered on the ink, not the box)
    let x=-P*k/2+dx;for(const [b,v] of on){home.style.setProperty(v,x.toFixed(2)+"px");x+=(b.offsetWidth+14)*k}
    // the divider: exactly halfway between the baseline of the title's second line and the top of the buttons, as wide as the
    // [DIS]ASSEMBLY line
    const ru=document.getElementById("tagRule");if(ru&&th&&th.classList.contains("mid")){const s0=parseFloat(home.style.getPropertyValue("--boxShift"))||0;   // (everything below is measured as if not shifted, --boxShift)
      const hr=home.getBoundingClientRect(),tr=th.getBoundingClientRect(),cs=getComputedStyle(th),
        fs=parseFloat(cs.fontSize),L=cs.lineHeight.endsWith("px")?parseFloat(cs.lineHeight):fs*1.05,m=ruCv||(ruCv=document.createElement("canvas").getContext("2d"));
      m.font=`400 ${fs}px "Proto Mono"`;const mt=m.measureText("B"),A=mt.fontBoundingBoxAscent||fs*.8,D=mt.fontBoundingBoxDescent||fs*.2,
        base2=tr.top-hr.top-s0+L+(L-(A+D))/2+A,bTop=Math.min(...on.map(([b])=>b.getBoundingClientRect().top))-hr.top-s0,w=T||P*k;
      ru.style.top=((base2+bTop)/2).toFixed(2)+"px";ru.style.width=w.toFixed(2)+"px";ru.style.marginLeft=dx.toFixed(2)+"px";
      // dashed (8 px dashes with round ends, was 4.5; the gaps stretched evenly, about 4.5 px, so a whole number fit), and
      // always moving like a conveyor belt: the dashes slide slowly to the right, one dash + gap every RULE_MARCH ms
      // (--rp, @keyframes ruleMarch in style.css; still with reduced motion); an inline SVG drawn to the line's exact
      // width, only again when the width changes
      const esw=window.abSW?window.abSW():1.5,wk=w.toFixed(1)+"/"+esw.toFixed(2);if(ru._w!==wk){ru._w=wk;const D=ANT_D,n=Math.max(2,Math.round((w+4.5)/(D+4.5))),gv=(w-n*D)/(n-1);
        ru.innerHTML=`<svg width="${w}" height="${esw}" style="top:${(.75-esw/2).toFixed(3)}px"><line x1="${esw/2}" y1="${esw/2}" x2="${w-esw/2}" y2="${esw/2}" stroke-width="${esw.toFixed(2)}" stroke-dasharray="${(D-esw).toFixed(2)} ${gv+esw}" style="--rp:${(D+gv).toFixed(3)}px;animation-duration:${RULE_MARCH}ms"/></svg>`}
      // the outline around the title and the buttons: its sides on grid lines, each axis on its own as evenly around the
      // content as the grid allows (left room = right room as near as possible, top = bottom likewise; the two axes don't
      // have to match), at least BOX_PAD px clear of the title's capitals, the edges of its ink and the bottom of the
      // buttons; drawn dashed and marching like the divider (an inline SVG rounded rect, redrawn when its size changes)
      const bx=document.getElementById("tagBox");if(bx){
        const capTop=base2-L-(mt.actualBoundingBoxAscent||fs*.7),bBot=Math.max(...on.map(([b])=>b.getBoundingClientRect().bottom))-hr.top-s0,
          cx=hr.width/2+dx,half=Math.max(w,P*k)/2,g=GRIDINFO.g,sn=v=>Math.round(v*GRID_DPR())/GRID_DPR();
        // pick the pair of grid lines (o = the grid's offset on that axis) around [a, b] with the most even room, then the snuggest
        const fit=(a,b,o)=>{const j0=Math.floor((a-BOX_PAD-o)/g),j1=Math.ceil((b+BOX_PAD-o)/g);let best=null;
          for(let i=0;i<4;i++)for(let j=0;j<4;j++){const u=o+(j0-i)*g,v=o+(j1+j)*g,s=Math.abs((a-u)-(v-b))+.15*((a-u)+(v-b));if(!best||s<best[2])best=[u,v,s]}
          return [sn(best[0]),sn(best[1])]};
        const [x0,x1]=fit(cx-half,cx+half,GRIDINFO.ox||0),[y0,y1]=fit(capTop,bBot,GRIDINFO.oy||0),sw=window.abSW?window.abSW():1.5,bw=x1-x0,bh=y1-y0;
        Object.assign(bx.style,{left:(x0-sw/2)+"px",top:(y0-sw/2)+"px",width:(bw+sw)+"px",height:(bh+sw)+"px"});
        // the title, the divider and the buttons then move together as one piece so there's the same room above and below them
        // inside the outline (--boxShift, a CSS translate; they leave the grid lines for this, the outline stays on them)
        const bs=Math.round(((y1-bBot)-(capTop-y0))/2*GRID_DPR())/GRID_DPR();if(Math.abs(bs-s0)>.01)home.style.setProperty("--boxShift",bs+"px");
        const bk=bw.toFixed(1)+"x"+bh.toFixed(1)+"/"+sw.toFixed(2);if(bx._k!==bk){bx._k=bk;const r=12,len=2*(bw-2*r)+2*(bh-2*r)+2*Math.PI*r,D=ANT_D,n=Math.max(4,Math.round(len/(D+4.5))),gv=len/n-D;
          bx.innerHTML=`<svg width="${bw+sw}" height="${bh+sw}"><rect x="${sw/2}" y="${sw/2}" width="${bw}" height="${bh}" rx="${r}" stroke-width="${sw.toFixed(2)}" stroke-dasharray="${(D-sw).toFixed(2)} ${gv+sw}" style="--rp:${(D+gv).toFixed(3)}px;animation-duration:${RULE_MARCH}ms"/></svg>`}}}};
  const BOX_PAD=16;   // px: the outline's least room around the title and buttons (then out to grid lines, each axis as evenly as it can)
  const RULE_MARCH=1350;   // ms: the divider's dashes move one dash + gap to the left in this time (half a cycle of the falling circles)
  window.tagBtnPlace=place;   // (also run every frame on the end page, script above: the title's size and text settle there)
  addEventListener("resize",place);document.addEventListener("alt-change",()=>requestAnimationFrame(place));
  if(document.fonts){document.fonts.ready.then(place);document.fonts.addEventListener("loadingdone",place)}
  bs.forEach(([b])=>new ResizeObserver(place).observe(b));place()}

// ABOUT pressed on the home page (the menu, or the end page's button): the About transition plays first, then the page opens.
// Switched off for now (ABOUT_FLY = false: ABOUT just opens the page); set it to true to bring the transition back
const ABOUT_FLY = false;
document.querySelectorAll('a[href="#about"]').forEach(a=>a.addEventListener("click",e=>{
  if (!ABOUT_FLY || current !== "home") return;
  e.preventDefault(); Hero.aboutFly(()=>{ location.hash = "about"; });
}));

// the alternate look (smaller screens) scales its nav, tagline position, wordmark, copyright, SKIP TO END and GET THE BOOK
// smoothly with the window's width: 9/11 at ALT_K_LO px wide and under, growing evenly to full size at ALT_W (where the
// wide look starts), so nothing jumps at the switch; --ak on #home is used in style.css, altK() by the menu's fit()
const ALT_K_LO = 400;
function altK(){ const w = document.getElementById("home").clientWidth || innerWidth;
  return Math.min(1, Math.max(9/11, 9/11 + (2/11) * (w - ALT_K_LO) / (ALT_W - ALT_K_LO))); }
{const setAk = ()=>{ const b = document.getElementById("altBar"); if (b && b.offsetParent) return;   // (while the bar is shown, its fit() sets --ak to its own scale)
    document.getElementById("home").style.setProperty("--ak", altK().toFixed(4)); };
  addEventListener("resize", setAk); setAk();}

// going between the home page and the About page (ABOUT from the home page, HOME from the About page): everything on the
// home view fades out first, the same fade as the end page's HOME (#home.restarting, RESTART_OUT ms), then the page
// switches and its own entrance plays (the About page's grid and text fading in; the home page's intro from the start).
// Before, the switch happened at once and looked jumpy. Not with reduced motion; the browser's back button still switches at once.
function pageFade(h, before){
  const home = document.getElementById("home");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || home.classList.contains("restarting")){ if (before) before(); location.hash = h; return; }
  // (the About page's entrance animations, .rev, are ended first: an animated opacity doesn't transition, so its content
  // dropped out at once while the nav took the full fade and seemed to lag behind; now both fade on the same curve)
  for (const id of ["about","abGrid"]){ const el = document.getElementById(id); if (el) el.classList.remove("rev"); }
  void home.offsetWidth;
  home.classList.add("restarting");
  setTimeout(()=>{
    addEventListener("hashchange", ()=>{
      // (going home: the nav pieces start hidden, as on a fresh load; the intro shows them again at its own moment, it sets
      // them every frame. Without this they flashed up for a moment, released from the About page's forced visibility.)
      if (!h) for (const id of ["altBar","altMark","copyLine","zoomCta","tagHead","tagCount","bottomFade","skipGame"]){ const el = document.getElementById(id); if (el) el.classList.add("gone"); }
      requestAnimationFrame(()=>requestAnimationFrame(()=>home.classList.remove("restarting")));   // (two frames: after the intro's first frame)
    }, {once:true});
    if (before) before();   // (e.g. HOME: the game reset, only once the page has faded out)
    location.hash = h;
  }, 450);
}
document.querySelectorAll('a[href="#about"]').forEach(a=>a.addEventListener("click", e=>{
  if (current !== "home" || (typeof ABOUT_FLY !== "undefined" && ABOUT_FLY)) return;
  e.preventDefault(); document.dispatchEvent(new Event("burger-close")); pageFade("about");
}));
