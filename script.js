/* ─────────────────────────────────────────────
   CONTENT — edit chapter copy here.
   Each chapter: number, title (use \n for a line break),
   label for the dashed rule, and a list of blocks.
   ───────────────────────────────────────────── */
const CHAPTERS = {
  strategy: {
    n:"01", name:"STRATEGY", color:"var(--orange)",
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
    title:"FIND THE\nVOICE", line:"CH.02: SPEAK",
    blocks:[
      {h:"THE NAME",    p:[], ph:true},
      {h:"THE VOICE",   p:[], ph:true},
      {h:"THE MESSAGE", p:[], ph:true}
    ]
  },
  visuals: {
    n:"03", name:"VISUALS", color:"var(--yellow)",
    title:"BUILD THE\nLOOK", line:"CH.03: SEE",
    blocks:[
      {h:"THE MARK",  p:[], ph:true},
      {h:"THE COLOR", p:[], ph:true},
      {h:"THE TYPE",  p:[], ph:true}
    ]
  },
  application: {
    n:"04", name:"APPLICATION", color:"var(--purple)",
    title:"PUT IT TO\nWORK", line:"CH.04: USE",
    blocks:[
      {h:"THE TOUCHPOINTS", p:[], ph:true},
      {h:"THE SYSTEM",      p:[], ph:true},
      {h:"THE GUIDELINES",  p:[], ph:true}
    ]
    
  }
};
const ORDER = ["strategy","language","visuals","application"];

/* ─────────────── the puzzle circle ─────────────── */
const NS = "http://www.w3.org/2000/svg";
const R = 440, G = 0, D = 36;   // G was 4        // radius, gap, tab depth
const T0 = 150, T1 = 290;              // tab span along the edge

// One piece (upper-right quadrant). The other three are this, rotated.
function piecePath(){
  const r = 50;
  const yTop = Math.sqrt(R*R - G*G);
  const S = [G + r, -Math.sqrt(R*R - (G + r)**2)];     // arc start (after rounded corner)
  const E = [Math.sqrt(R*R - (G + r)**2), -G - r];     // arc end
  // corners walking clockwise from the arc end back to the arc start
  const C = [
    [Math.sqrt(R*R - G*G), -G, r],
    [T1, -G, 20], [T1, D, 20], [T0, D, 20], [T0, -G, 20],        // tab poking down
    [G, -G, 50],                                              // centre corner
    [G, -(T0 - G), 20], [G + D + G, -(T0 - G), 20],
    [G + D + G, -(T1 + G), 20], [G, -(T1 + G), 20],             // notch receiving neighbour's tab
    [G, -yTop, r]
  ];
  let d = `M${S} A${R} ${R} 0 0 1 ${E}`;
  for (let i = 0; i < C.length; i++){
    const p = i ? C[i-1] : E, c = C[i], n = i < C.length - 1 ? C[i+1] : S;
    const u = (a,b)=>{const dx=a[0]-b[0], dy=a[1]-b[1], L=Math.hypot(dx,dy); return [dx/L,dy/L,L]};
    const a = u(p,c), b = u(n,c), rad = Math.min(c[2], a[2]/2, b[2]/2);
    d += ` L${c[0]+a[0]*rad} ${c[1]+a[1]*rad} Q${c[0]} ${c[1]} ${c[0]+b[0]*rad} ${c[1]+b[1]*rad}`;
  }
  return d + " Z";
}


const PATH = piecePath();

function el(tag, attrs, parent){
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

// mini circle in the chapter top bar
function buildMini(){
  const mini = document.getElementById("mini");
  [["#f6eaf3","#8b6fa8",270],["#f8e3d5","#c8693a",0],["#f4f7ec","#869f81",90],["#fdf6e2","#d9bb4f",180]]
    .forEach(([f,s,r])=>el("path",{d:PATH, transform:`rotate(${r})`, fill:f, stroke:s, "stroke-width":"30"}, mini));
}

/* ─────────────────────────────────────────────
   HOME HERO — the animated title that turns into
   the 3D chapter tower. Drawn on a <canvas>.
   Sequence: pieces float in → tagline types →
   "Designed by" in the gap → circle locks →
   tilts into 3D → stacks into a tower → labels.
   Once settled, pieces and labels are clickable.
   ───────────────────────────────────────────── */
const Hero = (()=>{
  const cv = document.getElementById("hero"), ctx = cv.getContext("2d");
  const FONT = '"Share Tech Mono", ui-monospace, monospace';
  const GREY = "#b3b0aa";

  // easing
  const bez=(x1,y1,x2,y2)=>t=>{
    if(t<=0)return 0;if(t>=1)return 1;
    const B=(u,p1,p2)=>3*p1*u*(1-u)**2+3*p2*u*u*(1-u)+u**3;
    let lo=0,hi=1,u=t;for(let i=0;i<24;i++){u=(lo+hi)/2;if(B(u,x1,x2)<t)lo=u;else hi=u}
    return B(u,y1,y2);
  };
  const eOut=bez(.2,.8,.2,1), eSnap=bez(.55,0,.35,1), eIO=bez(.65,0,.35,1);
  const clamp=v=>v<0?0:v>1?1:v, lerp=(a,b,t)=>a+(b-a)*t;
  const prog=(t,s,d)=>clamp((t-s)/d);
  const kf=(p,fr)=>{for(let i=1;i<fr.length;i++)if(p<=fr[i][0]){const [o0,v0]=fr[i-1],[o1,v1]=fr[i];return lerp(v0,v1,(p-o0)/(o1-o0))}return fr[fr.length-1][1]};
  const mix=(h1,h2,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(h1),B=p(h2);
    return "#"+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,"0")).join("")};

  // geometry: one quarter piece (top-left); the others are it turned 90° at a time
  const R=458,a=152,b=306,d=38,tr=13,H=24;   // radius, tab span, tab depth, fillet, thickness
  const ops=[
   ["M",0,-R],
   ["L",0,-b-tr],["Q",0,-b,tr,-b],["L",d-tr,-b],["Q",d,-b,d,-b+tr],
   ["L",d,-a-tr],["Q",d,-a,d-tr,-a],["L",tr,-a],["Q",0,-a,0,-a+tr],
   ["L",0,0],
   ["L",-a+tr,0],["Q",-a,0,-a,-tr],["L",-a,-d+tr],["Q",-a,-d,-a-tr,-d],
   ["L",-b+tr,-d],["Q",-b,-d,-b,-d+tr],["L",-b,-tr],["Q",-b,0,-b-tr,0],
   ["L",-R,0],["A"]
  ];
  const trace=()=>{ctx.beginPath();for(const o of ops){
    if(o[0]==="M")ctx.moveTo(o[1],o[2]);else if(o[0]==="L")ctx.lineTo(o[1],o[2]);
    else if(o[0]==="Q")ctx.quadraticCurveTo(o[1],o[2],o[3],o[4]);else ctx.arc(0,0,R,Math.PI,1.5*Math.PI)}
    ctx.closePath()};
  const CORNERS=[[0,-R,[[0,-1],[1,0]]],[0,0,[[1,0],[0,1]]],[-R,0,[[0,1],[-1,0]]]];

  // id = chapter key in CHAPTERS; order = position in the tower (0 = top)
  const pieces=[
   {id:"application",k:0,fill:"#f6eaf3",stroke:"#8b6fa8",ink:"#8b6fa8",dir:[-1,-1],rot:-14,order:3,right:false,
    lines:[{t:"BRAND",x:-228,y:-218,s:44,ls:6,al:"c"}]},
   {id:"strategy",k:1,fill:"#f8e3d5",stroke:"#c8693a",ink:"#c8693a",dir:[1,-1],rot:12,order:0,right:true,
    lines:[{t:"[DIS]",x:236,y:-218,s:44,ls:6,al:"c"}]},
   {id:"language",k:2,fill:"#f4f7ec",stroke:"#869f81",ink:"#7b9476",dir:[1,1],rot:-10,order:1,right:false,
    lines:[{t:"ASSEMBLY",x:196,y:238,s:44,ls:6,al:"c"}]},
   {id:"visuals",k:3,fill:"#fdf6e2",stroke:"#d9bb4f",ink:"#c2a434",dir:[-1,1],rot:14,order:2,right:true,
    lines:[{t:"AN INTERACTIVE GUIDE TO",x:-32,y:48,s:20,ls:2.2,al:"r"},
           {t:"DESIGNING A BRAND",x:-32,y:74,s:20,ls:2.2,al:"r"}]}
  ];
  pieces.forEach(p=>{p.side=mix(p.fill,p.stroke,.38);p.h=0;p.focus=false;
    const c=CHAPTERS[p.id];p.ch=`CH.${c.n} — ${c.name}`});
  const credit=[{t:"Designed by",x:0,y:-4,s:14,ls:1.5,al:"c"},{t:"Oleg Yershov",x:0,y:12,s:14,ls:1.5,al:"c"}];

  // timeline (ms)
  const T={hover:24,snap:480,cStep:18,hold:350,turnD:1200,explD:1200,gap:14,labelD:700};
  T.cred=1950;T.credOut=T.cred+23*T.cStep+T.hold;T.lock=T.credOut+200;
  T.textOut=T.lock+620;T.turn=T.textOut+300;T.expl=T.turn+350;
  T.labels=T.expl+T.explD+250;T.settled=T.expl+T.explD+300;T.end=T.labels+480+T.labelD+600;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

  // final tower layout (computed once)
  const TH=Math.acos(1/Math.sqrt(3)),cTf=Math.cos(TH),sTf=Math.sin(TH),cPf=Math.SQRT1_2,sPf=Math.SQRT1_2;
  const outline=(()=>{const pts=[];let cx=0,cy=0;for(const o of ops){
    if(o[0]==="M"||o[0]==="L"){cx=o[1];cy=o[2];pts.push([cx,cy])}
    else if(o[0]==="Q"){for(let i=1;i<=6;i++){const u=i/6;pts.push([(1-u)**2*cx+2*u*(1-u)*o[1]+u*u*o[3],(1-u)**2*cy+2*u*(1-u)*o[2]+u*u*o[4]])}cx=o[3];cy=o[4]}
    else for(let i=0;i<=30;i++){const g=Math.PI+i/30*Math.PI/2;pts.push([R*Math.cos(g),R*Math.sin(g)])}}
    return pts})();
  const scr=(x,y)=>[cPf*x-sPf*y,cTf*(sPf*x+cPf*y)];
  pieces.forEach(p=>{
    const al=p.k*Math.PI/2,c=Math.cos(al),n=Math.sin(al);
    p.poly=outline.map(([x,y])=>scr(x*c-y*n,x*n+y*c));
    const ys=p.poly.map(q=>q[1]);p.lo=Math.min(...ys);p.hiTop=Math.max(...ys);p.hi=p.hiTop+H*sTf;
  });
  { // stack the pieces so no two share any horizontal strip of the screen
    let cur=0;const ord=[...pieces].sort((A,B)=>A.order-B.order);
    for(const p of ord){p.zf=(p.lo-cur)/sTf;cur=p.hi-sTf*p.zf+T.gap}
    const mean=pieces.reduce((s,p)=>s+p.zf,0)/4;pieces.forEach(p=>p.zf-=mean);
    T.top=Math.min(...pieces.map(p=>p.lo-sTf*p.zf));T.bot=Math.max(...pieces.map(p=>p.hi-sTf*p.zf));
    pieces.forEach(p=>{const ys=[],P=p.poly;
      for(let j=0;j<P.length;j++){const A=P[j],B=P[(j+1)%P.length];
        if(Math.abs(A[0])<1e-6)ys.push(A[1]);
        if(A[0]*B[0]<0)ys.push(A[1]+(B[1]-A[1])*(-A[0])/(B[0]-A[0]))}
      p.axLo=Math.min(...ys);p.axHi=Math.max(...ys)+H*sTf});
    let mx=0;pieces.forEach(p=>p.poly.forEach(q=>mx=Math.max(mx,Math.abs(q[0]))));T.colX=mx+170;T.halfW=mx;
    // centre of each piece's top face, for labels on small screens
    pieces.forEach(p=>{let sx=0,sy=0;p.poly.forEach(q=>{sx+=q[0];sy+=q[1]});p.mid=[sx/p.poly.length,sy/p.poly.length-sTf*p.zf]});
    ord.forEach((p,i)=>{
      let e=p.poly[0];for(const q of p.poly)if(p.right?q[0]>e[0]:q[0]<e[0])e=q;
      p.lab={x:e[0],y:e[1]+H*sTf/2-sTf*p.zf};p.li=i;
    });
  }

  function pieceState(p,i,t){
    const [dx,dy]=p.dir,t0=150+i*300;let o,rot=0,sc=1,al=1,z=0;
    const ex=T.expl+p.order*90;
    if(t<T.lock){const e=eOut(prog(t,t0,650));o=lerp(170,T.hover,e);rot=lerp(p.rot,0,e);sc=lerp(.9,1,e);al=e}
    else if(t<ex)o=kf(eSnap(prog(t,T.lock,T.snap)),[[0,T.hover],[.55,-4],[.8,1.5],[1,0]]);
    else{const e=eOut(prog(t,ex,T.explD));o=0;z=p.zf*e}
    return {o,rot,sc,al,z,dx,dy,t0};
  }

  // state
  let W=0,Hh=0,dpr=1,mouse=null,lastNow=performance.now(),start=0,raf=0,running=false;
  let leaving=null;   // {id, at}
  let hov=null;
  const inPoly=([x,y],P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
  function resize(){dpr=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;Hh=cv.clientHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr)}
  new ResizeObserver(resize).observe(cv);

  function drawText(lines,alphaFor,color){
    let idx=0;ctx.fillStyle=color;ctx.textBaseline="alphabetic";
    for(const L of lines){
      ctx.font=`${L.s}px ${FONT}`;const adv=ctx.measureText("M").width+L.ls;
      const total=L.t.length*adv-L.ls;let x=L.al==="c"?L.x-total/2:L.al==="r"?L.x-total:L.x;
      for(const ch of L.t){const A=alphaFor(idx++);if(A>0){ctx.globalAlpha*=A;ctx.fillText(ch,x,L.y);ctx.globalAlpha/=A}x+=adv}
    }
  }

  function frame(t){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    if(!W||!Hh)return;
    const tu=eIO(prog(t,T.turn,T.turnD));
    const th=tu*TH,ph=tu*Math.PI/4;
    const cT=Math.cos(th),sT=Math.sin(th),cP=Math.cos(ph),sP=Math.sin(ph);
    const ex=eIO(prog(t,T.expl,T.explD+270));
    const S0=Math.min(W/1060,Hh/1080);
    const narrow=W<640;   // phones: labels go on the pieces instead of beside them
    const S1=narrow?Math.min((W-32)/(2*T.halfW),Hh/(T.bot-T.top+170)):Math.min(W/(2*(T.colX+520)+40),Hh/(T.bot-T.top+170));
    const S=lerp(S0,S1,ex);
    const cx=W/2,cy=Hh/2-S*lerp(0,(T.top+T.bot)/2,ex);
    const plane=z=>[S*cP*dpr,S*cT*sP*dpr,-S*sP*dpr,S*cT*cP*dpr,cx*dpr,(cy-S*sT*z)*dpr];
    const proj=(x,y,z)=>[cx+S*(cP*x-sP*y),cy+S*(cT*(sP*x+cP*y)-sT*z)];
    const screen=()=>ctx.setTransform(dpr,0,0,dpr,0,0);
    const lw=1.8;ctx.lineCap="round";ctx.lineJoin="round";
    const now=performance.now(),dt=Math.min(.1,(now-lastNow)/1000);lastNow=now;
    const leaveP=leaving?eIO(prog(now,leaving.at,420)):0;
    const fadeOther=p=>leaving&&leaving.id!==p.id?1-leaveP:1;

    // logo pulse + ring when the circle locks
    let pulse=1,ringA=0,ringS=1;
    {const q=prog(t,T.lock+270,420);if(q>0&&q<1)pulse=1+.018*Math.sin(q*Math.PI);
     const r=prog(t,T.lock+270,650);if(r>0&&r<1){const e=eOut(r);ringA=.7*(1-e);ringS=1+.09*e}}

    // dashed axis between the tower pieces
    const axA=prog(t,T.expl+600,400)*(leaving?1-leaveP:1);
    let frontSeg=null;
    if(axA>0){const M=10;
      const cuts=pieces.map((p,i)=>{const z=pieceState(p,i,t).z;return [cy+S*(p.axLo-sT*z)-M,cy+S*(p.axHi-sT*z)+M]}).sort((A,B)=>A[0]-B[0]);
      const L=cuts.length-1;frontSeg=[cuts[L-1][1],cuts[L][1]-2*M-S*H*sT];
      screen();ctx.strokeStyle=GREY;ctx.globalAlpha=axA*.8;ctx.setLineDash([5,6]);ctx.lineWidth=1.2;
      for(let i=1;i<L;i++){const a0=cuts[i-1][1],a1=cuts[i][0];if(a1-a0<4)continue;ctx.beginPath();ctx.moveTo(cx,a0);ctx.lineTo(cx,a1);ctx.stroke()}
      ctx.setLineDash([]);ctx.globalAlpha=1}

    if(ringA>0){screen();ctx.strokeStyle=GREY;ctx.globalAlpha=ringA;ctx.lineWidth=1.5;ctx.beginPath();
      for(let g=0;g<=360;g+=3){const ang=g*Math.PI/180;const [X,Y]=proj(460*ringS*Math.cos(ang),460*ringS*Math.sin(ang),0);g?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}
      ctx.stroke();ctx.globalAlpha=1}

    // credit, in the gap between the floating pieces
    const cOut=1-prog(t,T.credOut,180);
    if(t>T.cred&&cOut>0){ctx.setTransform(...plane(0));ctx.globalAlpha=cOut;
      drawText(credit,j=>prog(t,T.cred+j*T.cStep,70),GREY);ctx.globalAlpha=1}

    // hover / focus: only once the tower has settled
    hov=null;
    const live=t>T.settled&&!leaving;
    if(live&&mouse){
      for(const p of pieces){const poly=p.poly.map(q=>[cx+S*q[0],cy+S*(q[1]-sT*p.zf)]),sh=S*H*sT;
        if(inPoly(mouse,poly)||inPoly(mouse,poly.map(q=>[q[0],q[1]+sh]))){hov=p;break}
        const bx=p.box;if(bx&&mouse[0]>=bx[0]&&mouse[0]<=bx[2]&&mouse[1]>=bx[1]&&mouse[1]<=bx[3]){hov=p;break}}
    }
    cv.style.cursor=hov?"pointer":"default";
    for(const p of pieces){const on=(live&&(hov===p||p.focus))||(leaving&&leaving.id===p.id);p.h+=((on?1:0)-p.h)*Math.min(1,dt*12)}

    // pieces, lowest and furthest back first
    const txtA=1-prog(t,T.textOut,300);
    const st=pieces.map((p,i)=>({p,s:pieceState(p,i,t)}));
    st.forEach(q=>{const c=q.s;q.key=c.z+.05*cT*(sP*c.dx+cP*c.dy)*200});
    st.sort((A,B)=>A.key-B.key);
    for(const {p,s} of st){
      const alpha=s.al*fadeOther(p);if(alpha<=0)continue;
      const hv=eIO(clamp(p.h)),grow=1+.07*hv,fillC=hv>0?mix(p.fill,p.stroke,.3*hv):p.fill,sideC=hv>0?mix(p.side,p.stroke,.3*hv):p.side;
      const G=(x,y)=>[s.dx*200+(x-s.dx*200)*grow,s.dy*200+(y-s.dy*200)*grow];
      const local=()=>{ctx.scale(pulse,pulse);ctx.translate(s.dx*s.o,s.dy*s.o);
        const c0=s.dx*200,c1=s.dy*200;ctx.translate(c0,c1);ctx.rotate(s.rot*Math.PI/180);ctx.scale(s.sc*grow,s.sc*grow);ctx.translate(-c0,-c1)};
      const shape=z=>{ctx.setTransform(...plane(z));local();ctx.rotate(p.k*Math.PI/2);trace()};
      ctx.globalAlpha=alpha;
      const N=Math.min(48,Math.ceil(S*H*sT*dpr));
      if(N>=1){
        shape(s.z-H);ctx.fillStyle=sideC;ctx.fill();screen();ctx.strokeStyle=p.stroke;ctx.lineWidth=lw;ctx.stroke();
        ctx.fillStyle=sideC;for(let k=N-1;k>=1;k--){shape(s.z-H*k/N);ctx.fill()}
      }
      shape(s.z);ctx.fillStyle=fillC;ctx.fill();screen();ctx.strokeStyle=p.stroke;ctx.lineWidth=lw;ctx.stroke();
      // vertical edges: far left, far right, and any sharp corner facing the viewer
      if(N>=1){const al=p.k*Math.PI/2,c=Math.cos(al),n=Math.sin(al);let mn=null,mx=null;
        for(const [x0,y0] of outline){const x=x0*c-y0*n+s.dx*s.o,y=x0*n+y0*c+s.dy*s.o,X=cP*x-sP*y;
          if(!mn||X<mn[0])mn=[X,x,y];if(!mx||X>mx[0])mx=[X,x,y]}
        const pts=[G(mn[1],mn[2]),G(mx[1],mx[2])];
        for(const [cx0,cy0,ns] of CORNERS){
          if(!ns.some(([nx,ny])=>{const rx=nx*c-ny*n,ry=nx*n+ny*c;return cT*(sP*rx+cP*ry)>.02}))continue;
          pts.push(G(cx0*c-cy0*n+s.dx*s.o,cx0*n+cy0*c+s.dy*s.o))}
        ctx.beginPath();for(const [x,y] of pts){ctx.moveTo(...proj(x*pulse,y*pulse,s.z));ctx.lineTo(...proj(x*pulse,y*pulse,s.z-H))}ctx.stroke()}
      if(txtA>0){ctx.setTransform(...plane(s.z));local();ctx.globalAlpha=alpha*txtA;
        drawText(p.lines,p.k===3?j=>prog(t,s.t0+330+j*12,80):()=>1,p.ink)}
      ctx.globalAlpha=1;
    }

    if(frontSeg&&axA>0){screen();ctx.strokeStyle=GREY;ctx.globalAlpha=axA*.8;ctx.setLineDash([5,6]);ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(cx,frontSeg[0]);ctx.lineTo(cx,frontSeg[1]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}

    // chapter labels with leader lines
    if(t>T.labels){
      for(const p of pieces){
        const t0=T.labels+p.li*160,lp=eOut(prog(t,t0,T.labelD));if(lp<=0){p.box=null;continue}
        if(narrow){   // small screens: chapter name printed on the piece's top face
          const fs=Math.max(12,24*S),mx0=cx+S*p.mid[0],my0=cy+S*p.mid[1];
          screen();ctx.font=`${fs}px ${FONT}`;ctx.fillStyle=p.ink;ctx.textBaseline="middle";ctx.textAlign="center";
          ctx.globalAlpha=lp*fadeOther(p);ctx.fillText(p.ch.replace(" — "," "),mx0,my0);
          ctx.textAlign="start";ctx.textBaseline="alphabetic";ctx.globalAlpha=1;p.box=null;continue;
        }
        const sg=p.right?1:-1,ax=cx+S*p.lab.x+sg*16,ay=cy+S*p.lab.y,col=ax+sg*S*130;
        screen();ctx.globalAlpha=.9*fadeOther(p);ctx.strokeStyle=p.stroke;ctx.lineWidth=1.3;
        ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(lerp(ax,col,lp),ay);ctx.stroke();
        ctx.fillStyle=p.stroke;ctx.beginPath();ctx.arc(ax,ay,2.6*clamp(lp*4),0,7);ctx.fill();
        if(lp>.95){ctx.beginPath();ctx.arc(col,ay,2.6,0,7);ctx.fill()}
        const fs=Math.max(14,25*S);ctx.font=`${fs}px ${FONT}`;ctx.fillStyle=p.ink;ctx.textBaseline="middle";
        const adv=ctx.measureText("M").width+2*S,chars=[...p.ch],w=chars.length*adv-2*S;
        let x=p.right?col+14:col-14-w;
        p.box=[Math.min(ax,x)-6,ay-fs*.8,Math.max(ax,x+w)+6,ay+fs*.8];   // label is clickable too
        const lift=eIO(clamp(p.h));
        chars.forEach((c,j)=>{const A=prog(t,t0+T.labelD*.8+j*22,90)*fadeOther(p);if(A>0){ctx.globalAlpha=A;ctx.fillText(c,x+sg*4*lift,ay+1)}x+=adv});
        ctx.globalAlpha=1;ctx.textBaseline="alphabetic";
      }
    }
  }

  const skipBtn=document.getElementById("skip");
  const loop=now=>{
    const t=reduce?T.end+(now-start):now-start;
    frame(t);
    skipBtn.classList.toggle("gone",t>T.labels);
    raf=running?requestAnimationFrame(loop):0;
  };

  // input
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener("pointermove",e=>{mouse=pos(e)});
  cv.addEventListener("pointerleave",()=>{mouse=null});
  cv.addEventListener("click",e=>{mouse=pos(e);requestAnimationFrame(()=>{if(hov)leave(hov.id)})});
  skipBtn.addEventListener("click",()=>{start=performance.now()-T.settled});
  document.querySelectorAll(".hero-nav a").forEach(a=>{
    const p=pieces.find(q=>q.id===a.dataset.id);
    a.addEventListener("focus",()=>{p.focus=true});
    a.addEventListener("blur",()=>{p.focus=false});
    a.addEventListener("click",e=>{e.preventDefault();leave(p.id)});
  });

  // the chosen piece stays (highlighted), everything else fades, then open the chapter
  function leave(id){
    if(leaving)return;
    leaving={id,at:performance.now()};
    setTimeout(()=>{location.hash=id},460);
  }

  return {
    // intro: true = play the full title sequence, false = start at the settled tower
    show(intro){
      leaving=null;pieces.forEach(p=>{p.h=0;p.focus=false});
      start=performance.now()-(intro?0:T.settled);lastNow=performance.now();
      if(!running){running=true;resize();raf=requestAnimationFrame(loop)}
    },
    hide(){running=false;cancelAnimationFrame(raf)}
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
function route(){
  const id = location.hash.slice(1);
  const isCh = !!CHAPTERS[id];
  document.getElementById("home").classList.toggle("on", !isCh);
  document.getElementById("chapter").classList.toggle("on", isCh);
  if (isCh){ Hero.hide(); renderChapter(id); }
  else {
    document.title = "Brand [Dis]assembly";
    // full intro on the first visit of a session; straight to the tower after that
    let seen = false;
    try { seen = sessionStorage.getItem("bd-intro") === "1"; sessionStorage.setItem("bd-intro","1"); } catch(e){}
    Hero.show(!seen);
  }
}

buildMini();
window.addEventListener("hashchange", route);
route();
