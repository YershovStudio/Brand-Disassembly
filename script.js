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
const GRIDINFO = { g: 24, n: 1, oy: 0 };   // square size, columns across, vertical offset of the rows
const GRID_DPR = () => Math.min(2, window.devicePixelRatio || 1);          // same resolution cap as the canvas
const gridLine = i => Math.round(i * GRIDINFO.g * GRID_DPR()) / GRID_DPR(); // x (css px) of vertical grid line i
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
  const cv = document.getElementById("hero"); let ctx = cv.getContext("2d");
  // a piece that's fading (flying in, or fading out on a click) is drawn solid on its own layer and the layer is faded
  // as a whole: drawn straight onto the canvas at partial opacity, its stacked thickness layers showed through each
  // other and the piece looked filled with color
  const MAIN = ctx, ocv = document.createElement("canvas"), octx = ocv.getContext("2d");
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
  T.textOut=T.lock;   /* the words fade as soon as the circle starts turning */T.turn=T.lock;   // the pieces close and the tilt/rise start at the same moment
  T.expl=T.turn;   // the circle rises while it tilts: same start, length and easing, so it reads as one move
  // each chapter's label (line, name, description) starts as its piece lands in its spot (a touch before it stops)
  pieces.forEach(p=>{p.labAt=T.expl+T.split+T.stage(p.order)+T.dropD-120});
  const ALT_NAMES_AT=Math.max(...pieces.map(p=>p.labAt)),ALT_NAMES_IN=600;   // alternate look: the names on the pieces all fade in together as the last piece lands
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
  T.blinkAt=T.logo+T.sideIn*.8+T.menuSeq;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  // fly-in spring: damping ratio z (lower = more overshoot), natural frequency wn (rad/s), damped frequency w
  const SPRING=(()=>{const z=.55,wn=3.8;return {z,wn,w:wn*Math.sqrt(1-z*z)}})();
  const springK=ms=>{const s=Math.max(0,ms)/1000;return Math.exp(-SPRING.z*SPRING.wn*s)*Math.cos(SPRING.w*s)};
  const flyO=(i,t)=>{const t0=150+i*300;return t<t0?170:T.hover+(170-T.hover)*springK(t-t0)};   // a piece's offset on the way in (before bounces)
  // idle float: once the tower has formed, each piece (with its lines and caption) drifts gently up/down and left/right,
  // each on its own slow rhythm; it eases in over ~1 s
  const FLOAT={x:3,y:4.5,px:5.3,py:4.1};   // amplitude (px) and period (s) of the drift
  // seed: a number that gives each floating thing its own rhythm; k scales the amplitude
  const floatAt=(seed,t,k=1,t0=T.expl+T.explD,dur=1000,ease=eIO)=>{if(reduce)return [0,0];
    // during a rewind the drift isn't wound back along the timeline (it snapped back): it just calms down gently in
    // real time (RW_FLOAT ms) from wherever it was, so the pieces float back into the circle naturally
    const a=k*(rewind?ease(prog(rewind.clk0,t0,dur))*(1-eIO(clamp((performance.now()-rewind.at)/RW_FLOAT))):ease(prog(t,t0,dur))),s=performance.now()/1000;
    return [a*FLOAT.x*Math.sin(2*Math.PI*s/(FLOAT.px*(1+.13*Math.sin(seed*7.1)))+seed),a*FLOAT.y*Math.sin(2*Math.PI*s/(FLOAT.py*(1+.11*Math.cos(seed*5.3)))+seed*1.37)]};
  const SWING=20,SWING_T=.9,SWING_BACK=1.1;   // px: how far the pieces swing on to the right as the sidebar comes to rest; s: the push out; s: the glide back
  const BOX_SWING=1.15,BOX_SWING_LAG=180;
  const SWAY_TAIL=700;   // ms the fall's sway carries on past the landing, dying away while the idle drift swells in (was 250)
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
    let tt=t,rk=1;if(rewind){if(rewind.clk0<t0)return 0;tt=swayClk;rk=1-eIO(clamp((performance.now()-rewind.at)/RW_FLOAT))}
    const u=(tt-t0)/1000;
    // one smooth bump: eases out to the right over SWING_T s (soft start, soft stop), then glides back slowly
    // (a long soft return, no swing past its spot)
    if(u<=0||u>SWING_T+4)return 0;
    const k=u<SWING_T?Math.sin(Math.PI/2*u/SWING_T)**2:Math.exp(-(((u-SWING_T)/SWING_BACK)**2));
    return SWING*openAmt()*k*rk};
  const floatOf=(p,t)=>{const f=floatAt(p.order*1.9,t,1,landAt(p),LAND_IN,eIO),d=t>=T.expl&&!reduce?dropSway(p,t):{x:0,y:0},dk=1;
    // (+ the tug from its box through the line, ROPE)
    const ak=altLook?ALT_FLOAT:1;f[0]*=ak;f[1]*=ak;   // alternate look: a calmer drift
    return [f[0]*PIECE_FLOAT_X+(p.qx||0)+(p.lpx||0)+d.x*dk+swingOf(p,t),f[1]+(p.qy||0)+(p.lpy||0)+d.y*dk]};   // (+ the sticky pull, + the sway while floating down)   // (+ the sticky pull)          // a piece
  // (+ the same swing as its piece, a moment later and a touch further, like inertia: BOX_SWING_LAG ms, BOX_SWING x)
  const floatBox=(p,t)=>{const f=floatAt(p.order*1.9+3.3,t,1+BOX_FLOAT*clamp(p.bh||0),landAt(p),LAND_IN,eIO);return [f[0]+BOX_SWING*swingOf(p,t,BOX_SWING_LAG),f[1]]};     // its caption box: its own, independent drift (wider while hovered)
  // a dotted line between two floating ends: dots ~9 px apart, each placed along the line plus its own tiny drift
  // n = number of gaps: fixed per line (from its resting length), so dots never get added/removed while it floats
  const dotLine=(x1,y1,x2,y2,frac,seed,t,n)=>{n=Math.max(1,n);
    // blink: like a "loading" indicator, a swell runs along the line from its start (by the piece) to its end, one dot
    // after another, then starts again (each line slightly out of step with the others)
    const on=blinkOn(t),w=blinkPos(seed);
    for(let i=0;i<=n*frac;i++){const u=i/n,[jx,jy]=floatAt(seed+i*.83,t,.3),b=on*Math.max(0,1-Math.abs(u-w)/BLINK.width);
      ctx.beginPath();ctx.arc(lerp(x1,x2,u)+jx,lerp(y1,y2,u)+jy,DOT_R*dotK*(1+BLINK.grow*eIO(b)),0,7);ctx.fill()}};
  const BLINK={period:3.6,width:.14,grow:.9};
  let dotK=1;   // dot size factor (the clicked piece's line zooms with the camera)
  const BOX_GROW=.12;
  const TURN_EASE=8;   // how quickly a hovered piece turns flat and back (lower = slower, softer)
  const LEAVE_DRIFT=0;   // (was 48: removed; the clicked piece keeps only its normal idle drift)   // px: how far the clicked piece floats around while it zooms in (grows from 0)
  // the fly-through into the chapter page is switched off for now (all its code is still there: set this to true to bring it
  // back). Instead the zoomed-in piece holds with its name, description and a GET THE BOOK button under them, until it's
  // clicked again (or Esc), or ZOOM_STAY ms after everything has appeared (counted again after the button is hovered);
  // then the text and button fade (BACK_TXT ms) and the camera zooms back out to the tower while everything else fades
  // back in (BACK_D ms)
  const CLICK_AFTER=.75;   // a click's zoom starts once the hover's turn + shrink is this far along (the rest finishes during the zoom)
  const FLY_THROUGH=false,ZOOM_STAY=400,BACK_TXT=300,BACK_D=1100;
  const backP=now=>leaving&&leaving.back?eIO(prog(now,leaving.back.at+BACK_TXT*.5,BACK_D)):0;   // 0..1: zooming back out
  const backTxt=now=>leaving&&leaving.back?1-eIO(prog(now,leaving.back.at,BACK_TXT)):1;   // the text and button fading
  const NAV_OUT=400;   // a click: how long the top-left nav + tagline take to fade out (from the click)
  const zoomBack=()=>{if(leaving&&!FLY_THROUGH&&!leaving.back&&!leaving.pend)leaving.back={at:performance.now()}};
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
  const blinkPos=seed=>{const x=(swayClk-T.blinkAt)/1000/BLINK.period-(seed-1)/5*.1;if(x<0)return -1;return (x%1)*(1+2*BLINK.width)-BLINK.width};   // (-1: this line's first swell hasn't left yet)   // where the swell is (0 = start, 1 = end)
  // how much the swell is "arriving" at the end of the line right now (0–1): lights up the caption box's outline
  const blinkEnd=(seed,t)=>blinkOn(t)*eIO(Math.max(0,1-Math.abs(1-blinkPos(seed))/BLINK.width));   // seconds per pass, how many of the dots swell at once (share of the line), how much they grow
  const DOT_R=1.8;   // dot radius (px)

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
  // its own rhythm and direction, swelling in the middle of its fall and gone by the time it settles (DROP_SWAY)
  function dropSway(p,t){const a=T.expl+T.split,b=T.expl+T.split+T.stage(p.order)+T.dropD,f=clamp((t-a)/(b-a+(rewind&&!rewind.v0?0:SWAY_TAIL)));   // (rewinding from rest: no tail past the landing, so a piece doesn't sway before it lifts; the sway swells as it rises)
    if(f<=0||f>=1)return {x:0,y:0,r:0};
    // (how strong it is follows the piece's place in its fall; its side-to-side rhythm runs on real time (swayClk), so it
    // keeps going forward instead of playing backwards during a rewind)
    const env=Math.sin(Math.PI*f)**1.5,sd=p.order*2.37+1.1,q=(swayClk-a)/(b-a+SWAY_TAIL)*Math.PI*2;
    return {x:DROP_SWAY.x*env*Math.sin(q*(1.1+.25*Math.sin(sd))+sd),y:DROP_SWAY.y*env*Math.sin(q*(1.6+.3*Math.cos(sd))+sd*1.7),
      r:DROP_SWAY.r*env*Math.sin(q*(.9+.2*Math.cos(sd*1.3))+sd*.6)}}
  function pieceState(p,i,t){
    const [dx,dy]=p.dir,t0=150+i*300;let o,rot=0,sc=1,al=1,z=0,ts=1;
    if(fromCircle&&t<T.lock)o=0;   // coming back from another page: the circle is already closed
    else if(openMode&&t<T.lock)o=T.hover*eOpen(prog(performance.now(),openAt,T.openD));   // (the same soft ease as when the pieces close up; started while still tilting back)   // replay: the closed circle opens up (then closes from T.lock)
    else if(t<T.lock){const f=fly(p,i,t);o=f.o;rot=f.rot;sc=f.sc;al=f.al}
    else{
      // closing: the gap between the pieces eases shut (no overshoot), while the circle already tilts and rises
      // (it starts from wherever the fly-in left it, so a piece still settling doesn't jump)
      const f0=fromCircle?null:openMode?{o:T.hover,rot:0}:fly(p,i,T.lock),c=1-eSoft(prog(t,T.lock,T.snap))*1,kr=rewind?0:1;
      o=f0?f0.o*c*kr:0;rot=f0?f0.rot*c*kr:0;   // (closes up while rewinding)
      if(rewind&&openAt)o=T.hover*eOpen(prog(performance.now(),openAt,T.openD));   // replay: already coming apart before it's flat
      if(t>=T.expl){
      // tower build, top to bottom: the assembled circle rises to where the top piece ends up,
      // then splits one level at a time; the pieces below each split move down together, the last piece lands last
      // stage 0: all four float down from the raised height to the top level (the top piece stays there);
      // stage k: the pieces below level k-1 float on down to level k
      const EB=eSoft,Z=T.Z,drop=k=>(k?splitDown:floatDown)(prog(t,T.expl+T.split+T.stage(k),T.dropD));   // (k = 0: all four float down together)
      z=T.Zlift*EB(prog(t,T.expl,T.riseD))+(Z[0]-T.Zlift)*drop(0);
      for(let k=1;k<=p.order;k++)z+=(Z[k]-Z[k-1])*drop(k);
      if(p.order<3)o+=p.ox*drop(p.order+1);   // side-on pieces slide onto the axis once they've split off
      ts=lerp(1,p.ts,drop(Math.min(3,p.order+1)));   // green / purple shrink to their tower size once fully split off
      }
    }
    if(t>=T.expl&&!reduce){const d=dropSway(p,t);rot+=d.r}
    return {o,rot,sc,al,z,dx,dy,t0,ts};
  }

  // state
  let drag=null,dragClick=false;   // drag: {p, k:"p" (piece) or "b" (its box), x0, y0, moved}
  let downReq=null;   // touch: a finger just went down, the drag starts next frame if it's on a piece
  let W=0,Hh=0,dpr=1,mouse=null,lastNow=performance.now(),start=0,raf=0,running=false;
  let leaving=null;   // {id, at, back: {at} while zooming back out, stay: last time the button was hovered}
  // the game: only one chapter can be opened at a time, in order (ORDER): the top piece first, and each one that has been
  // opened (and has zoomed back into place) unlocks the next. After the last one the replay runs on its own and it starts
  // over from the first. Locked chapters (piece, dotted line, caption box, name) are dimmed to LOCK_A and don't react to
  // hover, clicks or drags; the one to open pulses with a soft glow (GLOW_*).
  // Progress isn't kept: a reload starts from the first chapter again. GAME = false turns it all off.
  const GAME=true,LOCK_A=.35,GLOW_PER=2200,GLOW_BLUR=8,GLOW_SPREAD=1.5,GLOW_A=1,GLOW_PASSES=2,GLOW_UP=.3,GLOW_TOP=.5,GAME_REPLAY=0;   // GLOW_*: the glow on the chapter to open (ms per pulse, blur at the peak in px, solid spread in px, strength at the peak)
  let gameAt=0;   // which chapter (index in ORDER) can be opened now
  const locked=p=>GAME&&ORDER.indexOf(p.id)!==gameAt;   // (after the 4th, gameAt = 4 until the replay starts: all locked, none dimmed)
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
  const capText=(p,L,n,x,y,k,a)=>{let e=p.capEl;
    if(!e){e=p.capEl=document.createElement("div");e.className="cap";e.style.color=p.stroke;
      e.innerHTML='<span></span><i class="bar"></i><span></span>';capLayer&&capLayer.appendChild(e)}
    if(e._w!==L.sepW){e.children[1].style.width=L.sepW+"px";e._w=L.sepW}
    const [p0,p1,p2]=L.parts,a0=Math.min(n,p0.length),a1=n-p0.length,a2=Math.max(0,n-p0.length-p1.length);
    const key=n+"";if(e._n!==key){e.children[0].textContent=p0.slice(0,a0);e.children[1].style.visibility=a1>=2?"visible":"hidden";
      e.children[2].textContent=p2.slice(0,a2);e._n=key}
    e.style.transform=`translate(${x}px,${y-L.capMid*k}px) scale(${k})`;   // y = the box's middle: the capitals' middle lands on it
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
  let fromCircle=false;   // true when the home page was reached from another page (no fly-in, circle already closed)
  let hov=null;
  const inPoly=([x,y],P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
  function resize(){dpr=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;Hh=cv.clientHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);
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
  function drawText(lines,alphaFor,color,font=FONT,move=null){   // move(line, i, xs): where character i goes (default: its own spot, xs[i])
    let idx=0,li=0;ctx.fillStyle=color;ctx.textBaseline="alphabetic";
    for(const L of lines){
      ctx.font=`${L.w||400} ${L.s}px ${font}`;const adv=ctx.measureText("M").width+L.ls;
      // tighter kerning inside square brackets: after "[" and before "]" (BRACKET_KERN em closer)
      const chs=[...L.t],step=i=>adv-((chs[i]==="["||chs[i+1]==="]")?BRACKET_KERN*L.s:0);
      let total=-L.ls;for(let i=0;i<chs.length;i++)total+=i<chs.length-1?step(i):adv;
      let x=L.al==="c"?L.x-total/2:L.al==="r"?L.x-total:L.x;
      const xs=[];chs.forEach((ch,i)=>{xs.push(x);x+=step(i)});const M=move?move.bind(null,li++):null;
      chs.forEach((ch,i)=>{const px=M?M(i,xs):xs[i],A=alphaFor(idx++,px,xs,i);if(A>0){ctx.globalAlpha*=A;glyph(ch,px,L.y,L,color,font);ctx.globalAlpha/=A}})   // (alphaFor also gets where the character is now, and every spot)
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
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    if(!W||!Hh)return;
    // (while rewinding, the moves use eMeet: played backwards they ease into the closed circle without coming to a
    //  full stop, and the replay's opening eases straight back out with the same curve)
    const EB=eSoft;
    const tu=EB(prog(t,T.turn,T.turnD));   // same easing as the rise, so tilt and rise read as one move
    const th=tu*TH,ph=tu*Math.PI/4;
    const cT=Math.cos(th),sT=Math.sin(th),cP=Math.cos(ph),sP=Math.sin(ph);
    const ex=EB(prog(t,T.expl,T.riseD));   // zoom and framing move with the rise
    const S0=Math.min((W-2*GRIDINFO.g)/1060,Hh/1080);   // (the intro's circle keeps one grid square clear of the window's sides)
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
    // wide: the panel and the tower + labels sit side by side as ONE group, centered in the window: one grid square of margin
    // on the left at least, then the panel, a gap of SIDE_GAP squares, then the tower and its labels (shrunk if they wouldn't fit)
    const g=GRIDINFO.g,Pw=overlay?0:sideEl.offsetWidth,gap=SIDE_GAP*g,capR=p=>26+capLayout(p).w;   // (capR: line gap + box beyond the line)
    const gc=Pw?W/2+OPTICAL*(g+Pw)/2:W/2;   // the group's center: optically centered, OPTICAL of the way from the window's center to the center of the space beside the menu
    const fitS=Math.min(...pieces.map(p=>(2*Math.min(gc-(Pw?g+Pw+gap:g),W-g-gc)-capR(p))/(p.lab.x+130-T.minX)));   // (it must still clear the menu on the left and the window edge on the right)
    // the tower keeps its full size (sFull) as the window narrows; as soon as the labels beside it would no longer fit at that
    // size (the pieces would have to shrink), it switches to the alternate look: chapter names on the pieces, no lines or boxes
    const sFull=sWide(Math.max(W,1440)),narrow=fitS<sFull;altLook=narrow;
    // (alternate look: the tower grows to fill the window's width, one grid square clear of each side with room for the
    //  drift, as the tower + labels did in the wide look; it's capped only by the window's height, same rule as sWide)
    // (the height cap keeps BTN_ROOM px clear at the top and bottom, for the logo and the bottom-left buttons)
    const S1=narrow?Math.min((Wa-2*GRIDINFO.g)/(2*T.halfW+60),(Hh-2*BTN_ROOM)/(T.bot-T.top+ALT_PAD)):sFull;   // (alternate look: one grid square clear of each side, with room for the drift)   // (alternate look: same size, shrinking only if the pieces would touch the window's sides)
    const S=lerp(S0,S1,ex);
    // wide screens: the labels all sit on the right, so center the whole group (tower + labels) rather than the tower alone;
    // the shift eases in with the rise, so the closed circle in the intro is still centered
    let shift=0;
    if(!narrow){
      const right=Math.max(...pieces.map(p=>S*p.lab.x+16+S*130+10+capLayout(p).w)),left=S*T.minX;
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
    // clicking a piece: the other three drop off the bottom of the screen (falling, slightly staggered), then the clicked
    // piece turns flat, then its chapter opens (see leave())
    const dropP=p=>leaving&&leaving.id!==p.id?clamp(prog(now,leaving.at+p.order*60,T.leaveDrop))**2:0;
    // clicking a piece: everything but that piece (the other pieces as they drop, all labels and boxes, the menu, REPLAY)
    // fades out together, on one curve (LEAVE_FADE ms from the click)
    const bP=backP(now),bT=backTxt(now);   // zooming back out (no fly-through): everything runs back to the tower
    // (no fly-through: opening is the zoom-back-out played forward: everything else fades out WHILE the camera zooms in,
    //  one BACK_D ms move on the same eIO curve; with the fly-through, the fade came first and the zoom after it)
    const openP=leaving?(FLY_THROUGH?eIO(prog(now,leaving.at,LEAVE_FADE)):eIO(prog(now,leaving.at,BACK_D))):0;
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
    pieces.forEach(p=>{const ix=ORDER.indexOf(p.id),dt=!GAME?0:rewind?(p.dk0||0)*(1-eIO(clamp((now-rewind.at)/RW_BRIGHT))):leaving&&leaving.back&&ix===gameAt&&gameAt<ORDER.length-1?bP:locked(p)?(leaving&&leaving.back&&ix===gameAt+1?1-bP:clamp(2*(t-T.expl-T.split)/(T.stage(p.order)+T.dropD)-1)):0,gt=GAME&&t>T.settled&&!rewind&&!leaving&&!locked(p)?1:0;
      p.dk=rewind?dt:(p.dk||0)+(dt-(p.dk||0))*.08;p.gk=(p.gk||0)+(gt-(p.gk||0))*.06});
    const dimF=p=>1-(1-LOCK_A)*eIO(clamp(p.dk||0));
    const labFade=p=>(leaving&&leaving.id===p.id&&!narrow?1-eIO(clamp((flyP-.7)/.28)):FLY_THROUGH?1-outP:1)*dimF(p)*(rewind&&!rewind.v0?1-eIO(clamp((now-rewind.at)/RW_OUT)):1);   // (replay from the settled tower: the labels fade out right away, RW_OUT ms, instead of un-typing one by one on the way up)   // (game: dimmed while locked)   // (it goes under the color at the very end)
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
    // background grid (zooms with the camera): 1 px lines, snapped to whole canvas pixels
    if(Math.abs(GRIDINFO.n*GRIDINFO.g-W)>.5)fitSidebar();   // grid was sized for a different width: re-fit before drawing
    // it isn't there during the title: it appears when the stack starts breaking down, spreading out from the center (GRID_IN ms)
    const gRev=reduce?1:eSoft(prog(t,T.expl+T.split+(rewind&&!rewind.v0?T.explD-T.split-GRID_IN:0),GRID_IN));   // (replay from the settled tower: the grid draws back in as soon as the pieces start rising, not near the end)
    if(gRev>0&&GRIDINFO.g>=4&&(!cam||GRIDINFO.g*cam.Z>=4)){   // (guard: a bad square size would never finish drawing)
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=GRID_COLOR;ctx.globalAlpha=1;const lw=Math.max(1,Math.round(dpr)),g=GRIDINFO.g;
      // (the last line falls exactly on the right edge of the screen: pull it 1 px in so it's visible and closes the last square)
      if(!cam){for(let i=0;gridLine(i)<=W;i++)ctx.fillRect(Math.min(Math.round(gridLine(i)*dpr),cv.width-lw),0,lw,cv.height);
               for(let j=-Math.ceil(GRIDINFO.oy/g);gridRow(j)<=Hh;j++)ctx.fillRect(0,Math.round(gridRow(j)*dpr),cv.width,lw)}
      else{const gz=g*cam.Z,ox=cam.C[0]-cam.Z*cam.F[0],oy=cam.C[1]+cam.Z*(GRIDINFO.oy-cam.F[1]);
        for(let i=Math.floor(-ox/gz);ox+i*gz<=W;i++)ctx.fillRect(Math.round((ox+i*gz)*dpr),0,lw,cv.height);
        for(let j=Math.floor(-oy/gz);oy+j*gz<=Hh;j++)ctx.fillRect(0,Math.round((oy+j*gz)*dpr),cv.width,lw)}
      // fade the grid out gradually toward the corners (only the grid is on the canvas at this point, so only it fades)
      const R0=Math.hypot(cv.width,cv.height)/2,fade=ctx.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,R0);
      fade.addColorStop(0,"#000");fade.addColorStop(GRID_FADE*gRev,"#000");fade.addColorStop(Math.max(GRID_FADE*gRev+.001,gRev),"rgba(0,0,0,0)");
      ctx.globalCompositeOperation="destination-in";ctx.fillStyle=fade;ctx.fillRect(0,0,cv.width,cv.height);ctx.globalCompositeOperation="source-over"}

    const pulse=1;   // (the lock pulse was removed: the circle is already moving when it closes)



    // credit, in the gap between the floating pieces
    const cOut=1-prog(t,T.credOut,180);
    // the "Assembled by / Oleg Yershov" credit: only on the first load (not when coming back, not on replay)
    if(!fromCircle&&!rewind&&!openMode&&t>T.credIn&&cOut>0&&S0>=CRED_MIN){ctx.setTransform(...plane(0));ctx.globalAlpha=cOut;   // (left out when it would be too small to read)
      // (fades in as a whole, no typing, from T.credIn over the time the typing used to take, 22 x T.cStep + 70 ms)
      drawText(credit,credReveal(t-T.credIn),GREY,TITLE,credMove(t-T.credIn));ctx.globalAlpha=1}
    // smaller screens (where it would be too small in the gap): the credit sits below the circle instead, at a fixed
    // 11 px (the size of the BRAND [DIS]ASSEMBLY wordmark), centered, CRED_BELOW px under the circle's bottom edge; same timing
    else if(!fromCircle&&!rewind&&!openMode&&t>T.credIn&&cOut>0){const k=11/14,CRED_BELOW=36;
      ctx.setTransform(k*dpr,0,0,k*dpr,cx*dpr,(cy+(R+24)*S+CRED_BELOW+8*k)*dpr);ctx.globalAlpha=cOut;
      drawText(credit,credReveal(t-T.credIn),GREY,TITLE,credMove(t-T.credIn));ctx.globalAlpha=1}

    // hover / focus: only once the tower has settled
    hov=null;
    const live=t>T.settled&&!leaving;
    if(live&&mouse){
      // a piece that is (partly) turned flat is tested against its current, larger outline first
      for(const p of [...pieces].sort((A,B)=>B.h-A.h))if(!locked(p)&&p.hitPoly&&inPoly(mouse,p.hitPoly)){hov=p;break}   // (game: locked pieces don't react)
      if(!hov)for(const p of pieces){if(locked(p))continue;const poly=p.poly.map(q=>[cx+S*q[0],cy+S*(q[1]-sT*p.zf)]),sh=S*H*sT;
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
    for(const p of pieces){const bx=p.box,m=10*(p.bh||0),inBox=live&&!narrow&&!!mouse&&!hov&&!!bx&&mouse[0]>=bx[0]-m&&mouse[0]<=bx[2]+m&&mouse[1]>=bx[1]-m&&mouse[1]<=bx[3]+m;   // (a hovered box keeps its hover a little outside its edge, as it drifts)
      // sticky: once the cursor touches a box, the box (and the end of its line) is pulled after the cursor, stretching
      // like a rubber band; past STICK.detach px from its spot it lets go and springs back smoothly
      p.sx=p.sx||0;p.sy=p.sy||0;p.svx=p.svx||0;p.svy=p.svy||0;
      let tx=0,ty=0;
      if(bx&&!reduce){const ax=(bx[0]+bx[2])/2-p.sx,ay=(bx[1]+bx[3])/2-p.sy;   // the box's own spot (without the pull)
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
      if(clicked&&(leaving.pend||leaving.grow)){p.sv=(p.sv||0)+(w*w*(1-(p.s2||0))-2*w*(p.sv||0))*h;p.s2=(p.s2||0)+p.sv*h;leaving.s2=p.s2;
        if(leaving.pend&&p.s2>CLICK_AFTER&&p.h>CLICK_AFTER){leaving.pend=false;leaving.grow=true;leaving.at=now}}   // the click's move starts now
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
    st.forEach(q=>{const c=q.s;q.key=c.z+.05*cT*(sP*c.dx+cP*c.dy)*200+1e4*clamp(q.p.h)-(dropP(q.p)>0?1e5:0)});   // a hovered piece is drawn on top; falling pieces pass behind the rest
    st.sort((A,B)=>A.key-B.key);
    for(const {p,s} of st){
      let alpha=s.al*fadeOther(p)*dimF(p);if(alpha<=0)continue;   // (dimF: game, dimmed while locked)
      const fadeA=alpha<.999?alpha:1;if(fadeA<1){layerOn();alpha=1}   // fading: draw solid on its own layer (see layerOn)
      // (the other pieces don't fall away any more: they just fade out where they are, with everything else)
      const hv=leaving&&leaving.id===p.id?Math.max(eIO(clamp(p.h)),zoomP):eIO(clamp(p.h)),HOVER_FILL=0,fillC=hv>0&&HOVER_FILL?mix(p.fill,p.stroke,HOVER_FILL*hv):p.fill,sideC=hv>0&&HOVER_FILL?mix(p.side,p.stroke,HOVER_FILL*hv):p.side;   // (HOVER_FILL: how much deeper a hovered / clicked piece fills; was .3, now 0: it keeps its own colors)
      const local=()=>{ctx.scale(pulse,pulse);ctx.translate(s.dx*s.o,s.dy*s.o);
        const c0=s.dx*200,c1=s.dy*200;ctx.translate(c0,c1);ctx.rotate(s.rot*Math.PI/180);ctx.scale(s.sc,s.sc);ctx.translate(-c0,-c1)};
      // hover: the piece turns back to flat (facing the viewer) and grows, pivoting around its own middle so it stays in place
      const ca=Math.cos(p.k*Math.PI/2),sa=Math.sin(p.k*Math.PI/2);
      const Cx=cen[0]*ca-cen[1]*sa+s.dx*s.o,Cy=cen[0]*sa+cen[1]*ca+s.dy*s.o;let [Ax,Ay]=camPt(proj(Cx,Cy,s.z));{const [fx,fy]=floatOf(p,t),fz=cam?cam.Z:1;Ax+=fx*fz;Ay+=fy*fz}   // (the drift zooms with the camera too)if(cam&&leaving&&leaving.id===p.id){Ax+=cam.d[0];Ay+=cam.d[1]}
      if(lz){Ax=lz.C[0]+lz.Z*(Ax-lz.F[0]);Ay=lz.C[1]+lz.Z*(Ay-lz.F[1])}
      const shr=eIO(clamp(p.s2||0));   // the hover shrink (not on a clicked piece)
      let g=(1+HOVER_GROW*shr)*s.ts*(cam?cam.Z:1)*(lz?lz.Z:1);   // every piece scales with the camera zoom (and the logo grow)
      const gh=1+HOVER_GROW*shr,thh=th*(1-hv),phh=ph*(1-hv),sTh=Math.sin(thh),cTh=Math.cos(thh),sPh=Math.sin(phh),cPh=Math.cos(phh);
      const ma=S*g*cPh,mc=-S*g*sPh,mb=S*g*cTh*sPh,md=S*g*cTh*cPh,me=Ax-(ma*Cx+mc*Cy),mf0=Ay-(mb*Cx+md*Cy);
      const planeP=z=>[ma*dpr,mb*dpr,mc*dpr,md*dpr,me*dpr,(mf0-S*gh*(cam?cam.Z:1)*sTh*(z-s.z))*dpr];   // thickness isn't affected by the tower scale
      p.face=planeP(s.z);p.faceS=S*g*Math.hypot(cPh,cTh*sPh);   // top face (and how much it scales text along its length), for the narrow-screen label
      if(narrow)p.faceC=[areaCen[0]*ca-areaCen[1]*sa+s.dx*s.o,areaCen[0]*sa+areaCen[1]*ca+s.dy*s.o];   // label: middle of the piece's area
      const shape=z=>{ctx.setTransform(...planeP(z));local();ctx.rotate(p.k*Math.PI/2);trace()};
      p.hitPoly=hv>.01?outline.map(([x,y])=>{const X=x*ca-y*sa+s.dx*s.o,Y=x*sa+y*ca+s.dy*s.o;return [ma*X+mc*Y+me,mb*X+md*Y+mf0]}):null;
      // current left/right edge of the piece on screen (while it's turning flat), so its lines can keep their distance
      p.ext=p.hitPoly?[Math.min(...p.hitPoly.map(q=>q[0])),Math.max(...p.hitPoly.map(q=>q[0]))]:null;
      ctx.globalAlpha=alpha;
      const strokeC=lz?mix(MINI_C[p.id],p.stroke,lz.k):p.stroke;   // (the logo has no outlines: they come in as it grows)
      // outline thickness: as in the intro, but once a piece is shown bigger on screen than the intro circle (zoomed in on a
      // click) it thickens with it, so the zoomed piece looks the same weight as the flat pieces in the opening
      const lwP=lw*Math.max(1,Math.hypot(ma,mb)/S0);   // (hypot(ma, mb): the piece's actual on-screen scale; S0: the intro circle's)
      const N=Math.min(48,Math.ceil(S*gh*H*sTh*dpr));
      // the game: the chapter to open pulses with a soft glow around it, in its light glow color (the chapter color 60%
      // toward white, like the caption boxes' glow), swelling in and out every GLOW_PER ms. The glow comes from the piece's
      // bottom outline (that has the right perspective for what's around the piece) and its top one, filled with a blurred
      // shadow; the piece drawn over them covers the inside. (Ripples were tried before.) With reduced motion: a steady glow.
      if(GAME&&(p.gk||0)>.01&&fadeA>=1){const pl=reduce?.6:.5-.5*Math.cos(2*Math.PI*now/GLOW_PER),a=Math.round(255*GLOW_A*p.gk*pl);
        if(a>0){ctx.save();const gc=mix(p.stroke,"#ffffff",LIT),ga=k=>gc+Math.round(a*k).toString(16).padStart(2,"0");
          const gz=Math.max(1,Math.hypot(ma,mb)/S0),FAR=2e4;ctx.shadowBlur=GLOW_BLUR*(.6+.4*pl)*dpr*gz;ctx.shadowOffsetX=FAR;
          ctx.fillStyle=ctx.strokeStyle="#000";ctx.lineJoin="round";ctx.lineWidth=2*GLOW_SPREAD*dpr*gz;   // the shape itself is drawn far off screen, so only its shadow shows; the thick stroke gives the glow a solid spread before the blur
          for(let i=0;i<GLOW_PASSES;i++)[s.z-H,s.z].forEach(z=>{ctx.shadowColor=ga(z===s.z?GLOW_UP:1);ctx.setTransform(1,0,0,1,-FAR,0);ctx.transform(...planeP(z));local();ctx.rotate(p.k*Math.PI/2);trace();ctx.setTransform(1,0,0,1,-FAR,0);ctx.fill();ctx.stroke()});ctx.restore()}}   // (drawn GLOW_PASSES times over, so the glow builds up stronger)
      if(N>=1){
        shape(s.z-H);ctx.fillStyle=sideC;ctx.fill();screen();ctx.strokeStyle=strokeC;ctx.lineWidth=lwP;ctx.stroke();
        ctx.fillStyle=sideC;for(let k=N-1;k>=1;k--){shape(s.z-H*k/N);ctx.fill()}
      }
      shape(s.z);ctx.fillStyle=lz?mix(MINI_C[p.id],fillC,lz.k):GAME&&(p.gk||0)>.01?mix(fillC,mix(p.stroke,"#ffffff",LIT),GLOW_TOP*p.gk*(reduce?.6:.5-.5*Math.cos(2*Math.PI*now/GLOW_PER))):fillC;   // (the chapter to open: its top face tints toward the glow color with the pulse, GLOW_TOP of the way at the peak)
      ctx.fill();screen();ctx.strokeStyle=strokeC;ctx.lineWidth=lwP;ctx.stroke();
      if(txtA>0&&!(p.k===3&&S0<TAG_MIN)){ctx.setTransform(...planeP(s.z));local();ctx.globalAlpha=alpha*txtA;   // (the tagline is left out when it would be too small to read)
        drawText(p.lines,p.k===3?j=>prog(t,s.t0+330+j*12,80):()=>1,p.ink,TITLE)}
      ctx.globalAlpha=1;
      if(fadeA<1)layerOff(fadeA);
    }


    // chapter labels with leader lines
    if(t>T.labels){
      for(const p of pieces){
        const [lfx,lfy]=floatOf(p,t),[bfx0,bfy0]=floatBox(p,t),bfx=bfx0+(p.sx||0)+(p.lbx||0),bfy=bfy0+(p.sy||0)+(p.lby||0),lcx=cx+lfx,lcy=cy+lfy;   // the piece's drift, and its box's own drift
        // (alternate look: all four names fade in together, once the last piece has landed: ALT_NAMES_IN ms, soft in-out)
        const t0=narrow?ALT_NAMES_AT:p.labAt,lp=narrow?eIO(prog(t,t0,ALT_NAMES_IN)):eOut(prog(t,t0,T.labelD));if(lp<=0){p.box=null;continue}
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
          ctx.globalAlpha=lp*labFade(p)*oN*hN;   // the name fades away as the clicked piece turns flat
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
        const sg=p.right?1:-1,ax0=lcx+S*p.lab.x+sg*16;let ay=lcy+S*p.lab.y,col=cx+bfx+S*p.lab.x+sg*16+sg*S*130*f,cay=cy+bfy+S*p.lab.y;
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
        screen();ctx.globalAlpha=labFade(p);ctx.fillStyle=p.lineC;   // dots: halfway between the piece's fill and stroke
        dotK=zk;dotLine(ax,ay,col,cay,lp,p.order*5+1,t,Math.round(S*130/9));dotK=1;   // dot count from the resting length (hover just spreads them)
        
        // caption: a box like the menu sections (same fill, outline and corner radius), with "CHAPTER 01" in the small
        // section-title style, a divider under it, then the dot + chapter name in the menu-link style; it fades in as the
        // line arrives and its text types in
        // (drawn once into a small image and moved as a whole, so its text doesn't wobble while it floats)
        {const bA=clamp((lp-.8)/.2)*labFade(p);
          if(bA>0){const L=capLayout(p),bs=1+BOX_GROW*clamp(p.bh||0),k0=bs*zk,bw=L.w*k0,bh=L.h*k0;   // (zk: zooming with the camera)
            // hovering the box grows it (around the end of its line, so the line still meets it)
            const x0=p.right?col+10*zk:col-10*zk-bw,y0=cay-bh/2;
            const n=Math.floor(clamp((t-(t0+T.labelD*.8))/T.chStep/L.text.length)*L.text.length);   // letters typed so far
            // at rest: the crisp image at its own size; while growing: one image drawn at the full hover size, scaled smoothly
            // (re-drawing the text at every in-between size made it jitter)
            const fl=blinkEnd(p.order*5+1,t),lit=mix(p.stroke,"#ffffff",LIT),glow=p.glowC||(p.glowC=withL(p.stroke,GLOW_L));
            const box=()=>{ctx.beginPath();ctx.roundRect(x0+L.sw*k0/2,y0+L.sw*k0/2,bw-L.sw*k0,bh-L.sw*k0,8*k0)};
            // the swell reaches the box: it glows like GET THE BOOK's glow (box-shadow 0 0 16px 3px at 55%): a soft glow
            // all around its outside, in its light glow color (the chapter color 60% toward white); only the glow is
            // drawn (its shape is drawn far off screen and only its shadow lands here), then the fill covers the inside
            if(fl>.01){const sp=3*k0,far=1e4;ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=bA*fl;
              ctx.shadowColor=lit+"8c";ctx.shadowBlur=16*k0*dpr;ctx.shadowOffsetX=far*dpr;ctx.fillStyle="#000";
              ctx.beginPath();ctx.roundRect(x0-sp-far,y0-sp,bw+2*sp,bh+2*sp,8*k0+sp);ctx.fill();ctx.restore()}
            // fill: off-white, lighting up toward the glow color (a lighter version of the chapter color) when the swell arrives
            screen();ctx.globalAlpha=bA;ctx.fillStyle=mix(CAP.bg,glow,LIT_FILL*fl);box();ctx.fill();
            // its outline: stroked live every frame at its true width (CAP.sw); a pre-drawn image moved between pixels got
            // resampled, which smeared it thicker, and snapping that image to whole pixels made it jump around
            ctx.strokeStyle=p.stroke;ctx.lineWidth=L.sw*k0;box();ctx.stroke();ctx.globalAlpha=1;
            capText(p,L,n,x0+CAP.padX*k0,y0+bh/2,k0,bA);   // its text, on top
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
        const WORD_TIGHT=.25,PERIOD_KERN=.15;   // PERIOD_KERN: a period sits 0.15 em closer to the letter before it (like the header)
          // spaces between words 0.25 em narrower (like the "Four parts. / One brand." header)
        const vecLine=(ln,cy,alphaAt)=>{const sz=ln.size*k,ls=-.05*sz,chs=[...ln.txt],by=cy+ln.capH*k/2;
          const adv=chs.map((c,i)=>PP.g[c][0]*sz/PP.upm+ls-(c===" "?WORD_TIGHT*sz:0)-(chs[i+1]==="."?PERIOD_KERN*sz:0));
          // centered on the text without a trailing period (the period hangs outside the centering): the width up to where
          // the period starts; otherwise the whole line
          const last=chs.length-1,hang=chs[last]==="."&&last>0,e=hang?last:chs.length;
          // (the width of the letters themselves: without the period's kerning, which pulls the period in, not the letters, and
          // without the last letter's trailing letter spacing; before, the kerning made the line measure short, so it sat too far right)
          const cw=adv.slice(0,e).reduce((a,b)=>a+b,0)+(hang?PERIOD_KERN*sz:0)-ls;let x=cx0-cw/2;
          screen();chs.forEach((c,i)=>{const a=alphaAt(i);if(a>0){ctx.globalAlpha=a;vecGlyph(c,x,by,sz,p.ink)}x+=adv[i]});ctx.setTransform(1,0,0,1,0,0)};
        if(nA>0&&vecOK(L.name))vecLine(L.name,cy0,()=>nA);
        else if(nA>0){const img=L.name.img,w=img.width/L.res*k,h=img.height/L.res*k;ctx.globalAlpha=nA;ctx.drawImage(img,(cx0-w/2)*dpr,(cy0-L.name.mid*k)*dpr,w*dpr,h*dpr)}   // (centered on the middle of its capitals)
        // the description types in letter by letter (like the tagline on the title): each letter is its own slice of
        // its line's image, fading in over T.descFade ms, T.descStep ms after the one before
        if(dA>0&&L.desc.every(vecOK)){let j=0;L.desc.forEach((ln,r)=>{const j0=j;
            vecLine(ln,cy0+(r-(L.desc.length-1)/2)*L.lh*k,i=>dA*clamp((dT-(j0+i)*T.descStep)/T.descFade));j+=[...ln.txt].length+1})}
        else if(dA>0){let j=0;L.desc.forEach((ln,r)=>{const img=ln.img,R=L.res,w=img.width/R*k,h=img.height/R*k,
            lx=cx0-w/2,ly=cy0+(r-(L.desc.length-1)/2)*L.lh*k-ln.mid*k;
          for(let i=0;i<ln.xs.length-1;i++,j++){const a=dA*clamp((dT-j*T.descStep)/T.descFade);if(a<=0)continue;
            const sx=ln.xs[i],sw=ln.xs[i+1]-sx;ctx.globalAlpha=a;
            ctx.drawImage(img,sx*R,0,sw*R,img.height,(lx+sx*k)*dpr,ly*dpr,sw*k*dpr,h*dpr)}
          j++});}   // (+1 for the space the line break took)
        ctx.globalAlpha=1;
        // no fly-through: the hold lasts ZOOM_STAY ms after the description has typed in (counted again after the
        // bottom-right GET THE BOOK button was last hovered), then it zooms back out
        if(!FLY_THROUGH){const revAt=zoomAt+T.descAt+L.n*T.descStep+T.descFade;   // (when this description has finished typing)
          if(zoomCta&&zoomCta.matches(":hover"))leaving.stay=now;
          if(!leaving.back&&now>Math.max(revAt+T.capIn,leaving.stay||0)+ZOOM_STAY)zoomBack()}}
      // the last stretch of the fly-through: the piece's color covers the whole screen (no edges left showing)
      if(p&&flyP>.7){screen();ctx.globalAlpha=eIO(clamp((flyP-.7)/.28));ctx.fillStyle=flyColor(p);ctx.fillRect(0,0,W,Hh);ctx.globalAlpha=1}
      // zoomed all the way back out: back to the normal tower
      // (the game: this chapter is done, so the next one unlocks; after the last one the replay runs and it starts over)
      if(leaving.back&&bP>=1){leaving=null;if(GAME){gameAt++;if(gameAt>=ORDER.length){gameAt=0;replayBtn.click()}}}}   // (after the last one: once it has fitted back in, the same replay as clicking the wordmark)
  }

  const replayBtn=document.getElementById("replay"),cornerEl=document.getElementById("corner"),topLogoEl=document.getElementById("topLogo"),burgerEl=document.getElementById("burger"),homeEl=document.getElementById("home");
  function show(intro){
    leaving=null;rewind=null;openMode=false;openAt=0;lapDone=false;pieces.forEach(p=>{p.h=0;p.hv=0;p.focus=false;p.menuHov=false});
    fromCircle=!intro;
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
  const RW_BRIGHT=700,RW_RISE_IN=400,RW_SKIP=12,RW_KICK=120,RW_FAST=3,RW_FAST_FROM=0,RW_FAST_TO=1100;   // rewinding from rest: one smooth speed-up over RW_RISE_IN ms; RW_FAST x speed until RW_FAST_FROM ms before the last landing, easing to normal by RW_FAST_TO ms before it; RW_KICK ms to get going
  // the replay's opening starts while the circle is still tilting back (OPEN_LEAD ms of the timeline before it's flat);
  // openAt = when it started (real time; 0 = not yet)
  const OPEN_LEAD=650;let openAt=0,flatAt=0;
  let swayClk=0;   // the clock the side-to-side sways and the swing run on: the timeline, but always forward (real time during a rewind)
  replayBtn.addEventListener("click",()=>{
    if(reduce){show(true);return}
    const now=performance.now();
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
        else v=-T.rewindSpeed*eIO(clamp((e-dur)/(RW_RAMP*RW_FALL)))}
      else if(!rewind.v0){const fe=T.expl+T.explD,k=eIO(clamp((rewind.tau-(fe-RW_FAST_TO))/(RW_FAST_TO-RW_FAST_FROM)));
        if(rewind.tau>fe)v=Math.max(-RW_SKIP*eIO(clamp(e/RW_KICK)),(fe-rewind.tau)/Math.max(1,now-rewind.prev));   // (stops exactly at the last landing: overshooting it in one fast frame jumped the bottom piece up)   // the labels un-type quickly: nothing else moves after the last landing (the drift runs on real time and a rest rewind has no sway tail)
        else{if(!rewind.feAt)rewind.feAt=now;v=-(T.rewindSpeed+(RW_FAST-T.rewindSpeed)*k)*eIO(clamp((now-rewind.feAt)/RW_RISE_IN))}}   // then the pieces start rising slowly and gather speed (RW_RISE_IN ms), while the dimmed ones fade back in (RW_BRIGHT ms)
      else{const D=RW_DRAG;v=e<D?rewind.v0*(1-eIO(e/D)):-T.rewindSpeed*eIO(clamp((e-D)/RW_RAMP))}
      rewind.tau+=v*Math.max(0,now-rewind.prev);rewind.prev=now;t=rewind.tau;swayClk=rewind.clk0+(now-rewind.at);   // (from the real moment REPLAY was pressed, not the rewind's start point)
      if(!openAt&&t<=T.lock+OPEN_LEAD)openAt=now;   // the circle starts coming apart while it's still tilting back to flat
      if(t<=T.lock){rewind=null;openMode=true;flatAt=now;start=openAt+T.openD+T.openHold-T.lock;t=now-start;   // (closes again once opened + held)   // part 2: open up, close again, on as normal
        setOpen(!isNarrow(),false)}   // the menu is back to its launch state (open on wide screens), so it slides in again at the end
    }else{t=reduce?T.end+(now-start):now-start;swayClk=t}
    // once the tower is built and the sidebar is in: the chapters' outlines in the sidebar each run one lap, in turn
    if(!lapDone&&!rewind&&!leaving&&t>T.logo+T.sideIn*.8){lapDone=true;if(!reduce)document.dispatchEvent(new Event("tower-ready"))}
    frame(t);
    const navAt=rewind&&!rewind.v0?T.expl+T.explD:T.logo;   // replay from the settled tower: the nav and tagline fade out as soon as the pieces start rising (not when the timeline gets back to T.logo)
    replayBtn.classList.toggle("gone",t<navAt||(isNarrow()&&sideOpen));   // appears with the sidebar; hidden while the menu is open below 1000 px
    sideEl.classList.toggle("on",t>T.logo);
    // clicking a piece: the menu goes away (slides out / rolls up and fades, with its tab and the narrow-screen logo button);
    // only how it looks: the tower doesn't move, and the menu's open/closed setting is kept for when you come back
    const navOut=leaving?eIO(prog(performance.now(),FLY_THROUGH?leaving.at:leaving.clk,FLY_THROUGH?LEAVE_FADE:NAV_OUT))*(1-backP(performance.now())):0;   // (no fly-through: the nav fades quickly, NAV_OUT, from the click itself, not after the hover and over the whole zoom)
    sideEl.style.opacity=navOut?1-navOut:"";menuBtn.style.opacity=navOut?1-navOut:"";replayBtn.style.opacity=navOut?1-navOut:"";
    if(topLogoEl){topLogoEl.classList.toggle("gone",t<navAt);topLogoEl.style.opacity=navOut?1-navOut:""}   // the logo: with the buttons
    if(cornerEl){cornerEl.classList.toggle("gone",t<navAt);cornerEl.style.opacity=navOut?1-navOut:""}   // ABOUT / GET THE BOOK: with REPLAY
    if(homeEl.classList.contains("alt")!==altLook){homeEl.classList.toggle("alt",altLook);if(!altLook)document.dispatchEvent(new Event("burger-close"));document.dispatchEvent(new Event("alt-change"))}   // alternate look: the buttons go into the hamburger menu
    if(zoomCta)zoomCta.classList.toggle("gone",t<navAt);   // GET THE BOOK, bottom right: appears with the nav and doesn't fade on a click
    for(const id of ["altBar","altMark","tagHead","bottomFade","copyLine"]){const el=document.getElementById(id),keep=id==="altMark"||id==="bottomFade"||id==="copyLine";el.classList.toggle("gone",t<navAt);el.style.opacity=navOut&&!keep?1-navOut:"";   // (the wordmark bottom left and the bottom feather never fade on a click)
      el.style.transition=navOut&&!keep?(id==="altBar"?"width .4s cubic-bezier(.45,0,.35,1)":"none"):""}   // (their CSS opacity transition would make the fade lag behind)   // alternate look's circle + menu (top left) and wordmark (bottom left): with the buttons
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
    if(GAME&&pieces.some(q=>q.id===id&&locked(q)))return;   // the game: a locked chapter can't be opened (keyboard, menu)
    if(leaving)return;
    // the click's move only starts once the piece is fully in its hover state (turned flat and shrunk): if it isn't yet
    // (a tap, the keyboard, a quick click), it finishes the hover first (pend; the frame starts the move when it's done)
    const q=pieces.find(r=>r.id===id),ready=FLY_THROUGH||(q&&(q.s2||0)>CLICK_AFTER&&q.h>CLICK_AFTER);
    leaving=ready?{id,at:performance.now()}:{id,at:Infinity,pend:true};leaving.clk=performance.now();   // clk: the click itself (the nav fades from here)
    const p=pieces.find(q=>q.id===id);
    // drop + turn/zoom together, name, fly through it, then go (the chapter page starts in the piece's color and fades in)
    if(FLY_THROUGH)setTimeout(()=>{pendingFlash=p?flyColor(p):null;location.hash=id},leaveAt()+T.leaveFly);
  }

  return {
    // intro: true = play the full title sequence (page load),
    //        false = coming back from another page: start from the closed circle (words on it) and play turn → lift → break-down
    show,
    hide(){running=false;cancelAnimationFrame(raf)},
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
  document.title = `${c.n} ${c.name[0]}${c.name.slice(1).toLowerCase()} — Brand [Dis]assembly`;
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
const PLACEHOLDER_PAGES = ["book","examples","poster","about","get"];

let current = null;   // "home" or a chapter id
function route(){
  let id = location.hash.slice(1);
  if (PLACEHOLDER_PAGES.includes(id)){ if (current) return; id = ""; }   // opened directly: show home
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
    document.title = "Brand [Dis]assembly";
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
document.querySelectorAll(".top-logo,.alt-mark").forEach(a=>a.addEventListener("click",e=>{
  if (current !== "home") return;
  e.preventDefault(); document.getElementById("replay").click();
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
function fitSidebar(){
  const side = document.getElementById("sidebar"), home = document.getElementById("home");
  const W = home.clientWidth, Hh = home.clientHeight;
  if (W < GRID || Hh < GRID) return;   // home page hidden (on a chapter page) or not laid out yet: keep the last grid
  GRIDINFO.n = Math.max(1, Math.round(W / GRID)); GRIDINFO.g = W / GRIDINFO.n;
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
    const bar = document.getElementById("altBar"); bar.style.width = v ? openW() + "px" : ""; bar.classList.toggle("open", v); fit(); openSeq(v); };   // (open: the outline turns the wordmark's darker grey, style.css)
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
  const openW = ()=>Math.round(menu.offsetLeft + menu.offsetWidth + 9.35);   // (+ the right padding, which includes the outline; whole px, so the outline's right side sits on the pixels the same way as its left)
  const fit = ()=>{ const bar = document.getElementById("altBar"); if (!bar.offsetParent) return;
    const room = innerWidth - 2*bar.offsetLeft, base = document.getElementById("home").classList.contains("alt") ? 9/11 : 1,   // smaller screens: 9/11 size, like GET THE BOOK and the wordmark
      k = Math.min(base, room/openW());
    bar.style.transform = k < 1 ? `scale(${k.toFixed(4)})` : ""; };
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

// wide screens: hovering the BRAND [DIS]ASSEMBLY wordmark (bottom left) colors its letters in the four chapter colors,
// repeating orange, green, yellow, purple, and the pattern shifts one step every MARK_STEP ms while hovered (a slow
// scramble); leaving it fades them back to grey. With reduced motion the letters just take the colors (no shifting).
{const mark=document.getElementById("altMark"),home=document.getElementById("home");
  const C=["#c8693a","#869f81","#c2a434","#8b6fa8"],MARK_STEP=240;   // orange, green, yellow (its text shade), purple
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches,L=[];
  // each letter in its own span (spaces left alone), inside the bracket <b>s too, so their tighter kerning stays
  const wrap=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();
    [...c.textContent].forEach(ch=>{if(ch===" "){f.append(" ");return}const s=document.createElement("span");s.className="lc";s.textContent=ch;L.push(s);f.append(s)});
    c.replaceWith(f)}else wrap(c)})};
  if(mark){wrap(mark.querySelector("span")||mark);let step=0,timer=null;
    const paint=(stagger)=>L.forEach((s,i)=>{s.style.transitionDelay=stagger?`${i*18}ms,0ms`:"0ms,0ms";s.style.color=C[(i+step)%4]});
    mark.addEventListener("pointerenter",()=>{if(home.classList.contains("alt"))return;   // wide screens only
      step=0;paint(true);clearInterval(timer);if(!still){timer=setInterval(()=>{step++;paint(false)},MARK_STEP);scramble()}});
    mark.addEventListener("pointerleave",()=>{clearInterval(timer);timer=null;unscramble();L.forEach((s,i)=>{s.style.transitionDelay=`${i*12}ms,0ms`;s.style.color=""})});
    // ...and the letters of [DIS]ASSEMBLY shift places: they slide sideways, swapping with each other (only the word's own
    // letters, nothing new appears), first mixing the word up (SHUF_N swaps), then working it back into DISASSEMBLY, fixing
    // it from left to right, one swap every SWAP_STEP ms (each slide takes .24 s, style.css .lc). BRAND stays put.
    const SCR_FROM=5,SHUF_N=8,SWAP_STEP=90;
    const S=L.map((s,i)=>i).filter(i=>i>=SCR_FROM);   // the characters that move, brackets included, in word order
    let X=[],occ=[],swaps=null;
    const place=()=>occ.forEach((li,slot)=>{const k=S.indexOf(li);L[li].style.transform=slot===k?"":`translateX(${(X[slot]-X[k]).toFixed(2)}px)`});
    const swap=(a,b)=>{[occ[a],occ[b]]=[occ[b],occ[a]];place()};
    const unscramble=()=>{clearInterval(swaps);swaps=null;S.forEach(li=>L[li].style.transform="")};
    const scramble=()=>{unscramble();
      X=S.map(li=>L[li].getBoundingClientRect().left);occ=S.map(li=>li);   // each slot's position (at rest), and who's in it
      const m=S.length,plan=[];
      for(let i=0;i<SHUF_N;i++){const a=Math.random()*m|0;let b=Math.random()*(m-1)|0;if(b>=a)b++;plan.push([a,b])}
      let q=0;   // (the sorting swaps are worked out as it goes, from where the letters actually are)
      swaps=setInterval(()=>{
        if(q<plan.length){swap(...plan[q++]);return}
        const k=occ.findIndex((li,slot)=>li!==S[slot]);if(k<0){clearInterval(swaps);swaps=null;return}
        swap(k,occ.indexOf(S[k]))},SWAP_STEP)};}}
