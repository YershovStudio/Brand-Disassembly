// motion.html: the end page's falling circles on their own, as a looping motion piece. The same pieces, colors, timing,
// landing dip, BRAND / [DIS]ASSEMBLED labels, faint grid and edge fade as the end page (script.js), but no zoom, no
// fade-out, no title, no nav. Options in the address: ?labels=0 (no labels), ?feather=0 (no edge fade), ?grid=0 (no grid),
// ?cell=460 (cell width in px; default 32% of the width), ?bg=ffffff (background), ?render (the MP4 export panel).
// Keys (live): space pauses / plays, R starts over, H hides / shows the cursor.
// Render mode: every frame is drawn at its exact time and encoded in the browser (WebCodecs, H.264) into an .mp4 that
// downloads when done: no screen recording, no dropped frames. Its length is rounded to whole cycles of the pattern
// (P = 1.95 s), starting mid-run, so the file loops seamlessly.
(()=>{
  const Q=new URLSearchParams(location.search);
  const LABELS=Q.get("labels")!=="0",FEATHER=Q.get("feather")!=="0",GRID=Q.get("grid")!=="0",CELL=+Q.get("cell")||0,RENDER=Q.has("render");
  const BG=/^[0-9a-f]{6}$/i.test(Q.get("bg")||"")?"#"+Q.get("bg"):"#fdfcf7";
  document.body.style.background=BG;

  const bez=(x1,y1,x2,y2)=>t=>{if(t<=0)return 0;if(t>=1)return 1;const B=(u,p1,p2)=>3*p1*u*(1-u)**2+3*p2*u*u*(1-u)+u**3;
    let lo=0,hi=1,u=t;for(let i=0;i<24;i++){u=(lo+hi)/2;if(B(u,x1,x2)<t)lo=u;else hi=u}return B(u,y1,y2)};
  const eIO=bez(.65,0,.35,1),bgDown=bez(.55,0,.26,1);
  const clamp=v=>v<0?0:v>1?1:v,lerp=(a,b,t)=>a+(b-a)*t;
  const mix=(h1,h2,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(h1),B=p(h2);
    return "#"+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,"0")).join("")};

  // the piece outline (script.js: R, a, b, d, tr, H, ro, rc, ops)
  const R=458,a=152,b=306,d=38,tr=19,H=24,ro=20,rc=36,ga=Math.PI+ro/R,gb=1.5*Math.PI-ro/R;
  const ops=[["M",0,-R+ro],["L",0,-b-tr],["Q",0,-b,tr,-b],["L",d-tr,-b],["Q",d,-b,d,-b+tr],["L",d,-a-tr],["Q",d,-a,d-tr,-a],["L",tr,-a],["Q",0,-a,0,-a+tr],
    ["L",0,-rc],["Q",0,0,-rc,0],["L",-a+tr,0],["Q",-a,0,-a,-tr],["L",-a,-d+tr],["Q",-a,-d,-a-tr,-d],["L",-b+tr,-d],["Q",-b,-d,-b,-d+tr],["L",-b,-tr],["Q",-b,0,-b-tr,0],
    ["L",-R+ro,0],["Q",-R,0,R*Math.cos(ga),R*Math.sin(ga)],["A",ga,gb],["Q",0,-R,0,-R+ro]];
  const cv=document.getElementById("cv"),ctx=cv.getContext("2d");
  const trace=()=>{ctx.beginPath();for(const o of ops){if(o[0]==="M")ctx.moveTo(o[1],o[2]);else if(o[0]==="L")ctx.lineTo(o[1],o[2]);
    else if(o[0]==="Q")ctx.quadraticCurveTo(o[1],o[2],o[3],o[4]);else ctx.arc(0,0,R,o[1],o[2])}ctx.closePath()};
  const pieces=[{k:0,fill:"#f6eaf3",stroke:"#8b6fa8",dir:[-1,-1],order:3},{k:1,fill:"#f8e3d5",stroke:"#c8693a",dir:[1,-1],order:0},
    {k:2,fill:"#f4f7ec",stroke:"#869f81",dir:[1,1],order:1},{k:3,fill:"#fdf6e2",stroke:"#d9bb4f",dir:[-1,1],order:2}];
  pieces.forEach(p=>{p.side=mix(p.fill,p.stroke,.38)});

  // the end page's fixed isometric view and pattern settings (script.js: cTf/sTf/cPf/sPf, BG_*, PL_*)
  const TH=Math.acos(1/Math.sqrt(3)),cT=Math.cos(TH),sT=Math.sin(TH),cP=Math.SQRT1_2,sP=Math.SQRT1_2;
  const BG_SIZE=.3,BG_ROW=.5,BG_HOLD=500,BG_STAG=150,BG_DROP=1000,BG_WAVE_X=160,BG_HOVER=.07,BG_DIP_T=140,P=BG_HOLD+3*BG_STAG+BG_DROP;
  const BG_PERMS=[[2,0,3,1],[1,3,0,2],[3,2,1,0],[0,2,1,3]];
  const PL_W=.34,PL_IN=150,PL_SHOW=850,PL_SET0=900,PL_FL=450,PL_HOLD=100,PL_OUT=300,PL_CYC=50,Pf=P-BG_HOLD,PL_END=Pf+PL_FL+PL_HOLD+PL_OUT;
  const CAPS="ABCDEFGHIJKLMNOPQRSTUVWXYZ",ORG="#c8693a",INK="#5f5e5b",LN="#9d9b97";
  const FADE=[.3,1.1],FADE_X=.75;   // the end page on wider screens (GRID_FADE_WIDE, FADE_X_FREE)
  function bgDip(raw,tau,b){if(raw<BG_HOLD+BG_DROP)return 0;const win=P-BG_DROP,s=(((tau-BG_HOLD-BG_DROP)%P)+P)%P;
    if(s>=win)return 0;const u=clamp((tau-BG_HOLD-b*BG_STAG)/BG_DROP),w=u>0&&u<1?bgDown(u):1,x=s/BG_DIP_T;
    return BG_HOVER*w*x*x*Math.exp(2*(1-x))*(1-eIO(clamp((s-Math.min(3*BG_DIP_T,.55*win))/Math.min(3*BG_DIP_T,.45*win))))}

  // letters from the font's outlines (fonts/proto-mono-regular-paths.js)
  const PP=window.PROTO_PATHS,pc=new Map();let PP_MID=.35;
  const glyph=(ch,x,y,size,color)=>{if(!PP||!PP.g[ch]||ch===" ")return;let p=pc.get(ch);if(!p){p=new Path2D(PP.g[ch][1]);pc.set(ch,p)}
    const k=size/PP.upm;ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.fillStyle=color;ctx.fill(p);ctx.restore()};
  const fontsIn=document.fonts?document.fonts.load(`400 40px "Proto Mono"`).then(()=>{const k=document.createElement("canvas").getContext("2d");k.font=`400 40px "Proto Mono"`;
    k.textBaseline="alphabetic";const a1=k.measureText("H").actualBoundingBoxAscent;k.textBaseline="middle";const a2=k.measureText("H").actualBoundingBoxAscent;
    if(a1&&isFinite(a1-a2))PP_MID=(a1-a2)/40}).catch(()=>{}):Promise.resolve();

  // W, Hh: the picture's size in its own px; dpr: device px per px (the screen's in live mode, 1 when rendering)
  let W=0,Hh=0,dpr=1,rendering=false;
  const size=()=>{if(rendering)return;dpr=Math.max(1,window.devicePixelRatio||1);W=innerWidth;Hh=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);
    cv.style.width="100vw";cv.style.height="100vh"};
  addEventListener("resize",size);size();

  // one frame at clk ms of the loop
  function draw(clk){
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.fillStyle=BG;ctx.fillRect(0,0,cv.width,cv.height);
    const cw=CELL||Math.max(160,Math.round(W*.32)),ch=cw*BG_ROW,gq=cw/22,k1=W/1440;   // (22 grid squares to a cell, like the end page at 1440 px; k1: thicknesses scale with the width)
    const bR=Math.hypot(W,Hh)/2,fade=(x,y)=>FEATHER?eIO(clamp((FADE[1]-Math.hypot((x-W/2)*FADE_X,y-Hh/2)/bR)/(FADE[1]-FADE[0]))):1;
    // the faint grid, centered on the screen, faded toward the corners like the end page's
    if(GRID){const lw=Math.max(1,Math.round(k1*dpr)),ox=W/2-Math.ceil(W/2/gq)*gq,oy=Hh/2-Math.ceil(Hh/2/gq)*gq;
      ctx.save();ctx.fillStyle="rgba(179,176,170,.09)";
      for(let x=ox;x<=W;x+=gq)ctx.fillRect(Math.round(x*dpr),0,lw,cv.height);
      for(let y=oy;y<=Hh;y+=gq)ctx.fillRect(0,Math.round(y*dpr),cv.width,lw);
      if(FEATHER){const fK=FADE[1],R0=Math.hypot(cv.width,cv.height)/2*fK;ctx.globalCompositeOperation="destination-in";
        const sx=1/FADE_X;ctx.setTransform(sx,0,0,1,cv.width/2*(1-sx),0);
        const g=ctx.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,R0);g.addColorStop(0,"#000");g.addColorStop(FADE[0]/fK,"#000");g.addColorStop(1,"rgba(0,0,0,0)");
        ctx.fillStyle=g;ctx.fillRect(-cv.width,-cv.height,3*cv.width,3*cv.height);ctx.globalCompositeOperation="source-over"}
      ctx.restore();ctx.save();ctx.globalCompositeOperation="destination-over";ctx.fillStyle=BG;ctx.fillRect(0,0,cv.width,cv.height);ctx.restore()}
    const g=BG_SIZE*cw/(2*R),dz=2*ch/(g*sT),N=Math.max(2,Math.min(6,Math.ceil(g*H*sT*dpr)));
    const RN=Math.ceil(Hh/2/ch)+3,CN=Math.ceil(W/2/cw)+2,L=[],LB=[];
    ctx.lineWidth=Math.max(.6,1.08*k1)*dpr;ctx.lineJoin="round";ctx.lineCap="round";
    for(let row=-RN;row<=RN;row++)for(let c=-CN;c<=CN;c++){
      const col=2*c+(((row%2)+2)%2),X=W/2+col/2*cw,Y=Hh/2+row*ch;
      if(LABELS)LB.push([col,row,X,Y]);
      if(X<-cw||X>W+cw||Y<-3*ch||Y>Hh+ch)continue;
      const raw=clk+col*BG_WAVE_X,tau=((raw%P)+P)%P,perm=BG_PERMS[((col%4)+4)%4];
      pieces.forEach(p=>{const b=3-p.order,u=raw<0?0:clamp((tau-BG_HOLD-b*BG_STAG)/BG_DROP),z=-dz*bgDown(u)-(raw<0?0:bgDip(raw,tau,b)*dz/2);
        const cc=pieces[perm[p.k]],al=fade(X,Y-g*sT*z),dep=sP*p.dir[0]+cP*p.dir[1];if(al<=.001)return;
        const pl=h=>[g*cP*dpr,g*cT*sP*dpr,-g*sP*dpr,g*cT*cP*dpr,X*dpr,(Y-g*sT*h)*dpr];
        const shape=h=>{ctx.setTransform(...pl(h));ctx.rotate(p.k*Math.PI/2);trace()};
        const fill=mix(cc.fill,BG,1-al),side=mix(cc.side,BG,1-al),line=mix(cc.stroke,BG,1-al);
        L.push({h:z-H,d:dep,f:()=>{shape(z-H);ctx.fillStyle=side;ctx.fill();ctx.setTransform(1,0,0,1,0,0);ctx.strokeStyle=line;ctx.stroke()}});
        for(let q=N-1;q>=1;q--)L.push({h:z-H*q/N,d:dep,f:()=>{shape(z-H*q/N);ctx.fillStyle=side;ctx.fill()}});
        L.push({h:z,d:dep,f:()=>{shape(z);ctx.fillStyle=fill;ctx.fill();ctx.setTransform(1,0,0,1,0,0);ctx.strokeStyle=line;ctx.stroke()}})})}
    // the labels, right of each circle, halfway to the next one in its row (under the pieces, as on the end page)
    if(LB.length&&PP){const u=x=>PP.g[x]?PP.g[x][0]/PP.upm-.05:.55,L1=[..."BRAND"],L2=[..."[DIS]ASSEMBLED"],C2="lllllddddddddd";
      const w2=L2.reduce((a,x)=>a+u(x),0)-2*.15,sz=PL_W*cw/w2,nA=L1.length+L2.length,cyc=Math.floor(clk/PL_CYC);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      for(const [col,row,X,Y] of LB){const lx=X+cw/2,ly=Y+g*sT*H/2;
        if(lx<-sz*6||lx>W+sz*6||ly<-sz*2||ly>Hh+sz*2)continue;
        const raw=clk+col*BG_WAVE_X;if(raw<0)continue;
        let s=(((raw-BG_HOLD)%P)+P)%P;if(s<PL_SHOW){s+=P;if(s>=PL_END)continue}
        if(raw-s<BG_HOLD-.5)continue;   // (only whole cycles, from the first drop on)
        const life=s<PL_SHOW+PL_IN?eIO((s-PL_SHOW)/PL_IN):s>PL_END-PL_OUT?1-eIO(clamp((s-(PL_END-PL_OUT))/PL_OUT)):1,al=life*fade(lx,ly);if(al<=.003)continue;
        const f=s>=Pf&&s<Pf+PL_FL?Math.sin(Math.PI*(s-Pf)/PL_FL):0;ctx.globalAlpha=al;
        const line=(chs,cs,k0,cy)=>{let w=0;chs.forEach((x,i)=>{w+=u(x);if(x==="["||chs[i+1]==="]")w-=.15});let x=lx-w*sz/2;
          chs.forEach((x0,i)=>{const k=k0+i,set=s>=PL_SET0+k*(Pf-PL_SET0)/(nA-1),br=x0==="["||x0==="]";
            const chr=set||br?x0:CAPS[(Math.imul(Math.imul(col+977,73856093)^Math.imul(row+331,19349663)^Math.imul(k+17,83492791)^Math.imul(cyc,2654435761|0),2246822519|0)>>>8)%26];
            const base=cs[i]==="l"?LN:INK;glyph(chr,x,cy+PP_MID*sz,sz,f?mix(base,ORG,f):base);x+=(u(x0)-(x0==="["||chs[i+1]==="]"?.15:0))*sz})};
        line(L1,"ddddd",0,ly-.525*sz);line(L2,C2,L1.length,ly+.525*sz)}
      ctx.globalAlpha=1}
    L.sort((A,B)=>A.h-B.h||A.d-B.d);L.forEach(e=>e.f());ctx.setTransform(1,0,0,1,0,0)}

  // live playback
  let t0=performance.now(),paused=false,pauseAt=0;
  addEventListener("keydown",e=>{if(e.target&&e.target.tagName==="INPUT")return;
    if(e.code==="Space"){e.preventDefault();if(paused){t0+=performance.now()-pauseAt;paused=false}else{pauseAt=performance.now();paused=true}}
    else if(e.key==="r"||e.key==="R"){t0=performance.now();pauseAt=t0}
    else if(e.key==="h"||e.key==="H")document.body.classList.toggle("nocursor")});
  function frame(){requestAnimationFrame(frame);if(rendering)return;draw((paused?pauseAt:performance.now())-t0)}
  requestAnimationFrame(frame);

  // ---------- render to MP4 (?render) ----------
  if(!RENDER)return;
  const panel=document.createElement("div");panel.className="rpanel";
  panel.innerHTML=`<b>Render MP4</b>
    <label>Width <input id="rw" type="number" value="3840" step="2"></label>
    <label>Height <input id="rh" type="number" value="2160" step="2"></label>
    <label>FPS <input id="rf" type="number" value="60"></label>
    <label>Seconds <input id="rs" type="number" value="10" step="any"></label>
    <label>Mbps <input id="rb" type="number" value="80"></label>
    <button id="rgo">Render</button><div id="rmsg"></div>`;
  document.body.appendChild(panel);
  const $=id=>panel.querySelector("#"+id),msg=t=>{$("rmsg").textContent=t};
  if(!("VideoEncoder" in window))msg("This browser can't encode video (no WebCodecs). Use Chrome, Brave or a recent Safari.");
  $("rgo").onclick=async()=>{
    const w=Math.round(+$("rw").value/2)*2,h=Math.round(+$("rh").value/2)*2,fps=Math.max(1,+$("rf").value|0),mbps=Math.max(1,+$("rb").value);
    const cycles=Math.max(1,Math.round(+$("rs").value*1000/P)),dur=cycles*P,n=Math.round(dur*fps/1000),START=20*P;   // (whole cycles, from well into the run, so it loops)
    $("rgo").disabled=true;
    try{
      await fontsIn;
      let codec=null;for(const c of ["avc1.640034","avc1.640033","avc1.640032","avc1.4d0034","avc1.42003e"]){
        const s=await VideoEncoder.isConfigSupported({codec:c,width:w,height:h,bitrate:mbps*1e6,framerate:fps,avc:{format:"avc"}}).catch(()=>null);if(s&&s.supported){codec=c;break}}
      if(!codec)throw new Error("H.264 at "+w+"x"+h+" isn't supported by this browser; try 3840x2160 or 1920x1080");
      const chunks=[];let desc=null,err=null;
      const enc=new VideoEncoder({output:(c,meta)=>{const buf=new Uint8Array(c.byteLength);c.copyTo(buf);chunks.push({buf,key:c.type==="key"});
          if(meta&&meta.decoderConfig&&meta.decoderConfig.description&&!desc){const D=meta.decoderConfig.description;desc=ArrayBuffer.isView(D)?new Uint8Array(D.buffer,D.byteOffset,D.byteLength).slice():new Uint8Array(D).slice()}},
        error:e=>{err=e}});
      enc.configure({codec,width:w,height:h,bitrate:mbps*1e6,bitrateMode:"variable",framerate:fps,latencyMode:"quality",avc:{format:"avc"}});
      rendering=true;W=w;Hh=h;dpr=1;cv.width=w;cv.height=h;cv.style.width="100vw";cv.style.height="100vh";cv.style.objectFit="contain";
      for(let i=0;i<n;i++){if(err)throw err;
        draw(START+i*1000/fps);
        const vf=new VideoFrame(cv,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
        enc.encode(vf,{keyFrame:i%(fps*2)===0});vf.close();
        while(enc.encodeQueueSize>6)await new Promise(r=>setTimeout(r,5));
        if(i%10===0){msg(`Frame ${i+1} / ${n}`);await new Promise(r=>setTimeout(r,0))}}
      msg("Finishing…");await enc.flush();enc.close();if(err)throw err;
      if(!desc)throw new Error("the encoder gave no stream description");
      const blob=mp4({w,h,fps,desc,chunks}),url=URL.createObjectURL(blob),A=document.createElement("a");
      A.href=url;A.download=`brand-disassembly-pattern-${w}x${h}-${fps}fps.mp4`;document.body.appendChild(A);A.click();A.remove();
      msg(`Done: ${n} frames, ${(dur/1000).toFixed(2)} s (${cycles} loops), ${(blob.size/1e6).toFixed(1)} MB. Check your Downloads.`);
    }catch(e){msg("Error: "+(e&&e.message||e))}
    rendering=false;size();$("rgo").disabled=false};

  // a minimal MP4 (one H.264 track, no B-frames, moov after mdat)
  function mp4({w,h,fps,desc,chunks}){
    const TS=fps*1000,DELTA=1000,n=chunks.length;
    const u32=v=>[(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255],u16=v=>[(v>>>8)&255,v&255],str=s=>[...s].map(c=>c.charCodeAt(0));
    const box=(type,...parts)=>{const body=[];for(const p of parts){if(p instanceof Uint8Array)body.push(...p);else body.push(...p)}return new Uint8Array([...u32(8+body.length),...str(type),...body])};
    const cat=(...a)=>{const L=a.reduce((s,x)=>s+x.length,0),o=new Uint8Array(L);let k=0;for(const x of a){o.set(x,k);k+=x.length}return o};
    const full=(type,ver,flags,...parts)=>box(type,[ver,(flags>>16)&255,(flags>>8)&255,flags&255],...parts);
    const mat=[...u32(0x10000),...u32(0),...u32(0),...u32(0),...u32(0x10000),...u32(0),...u32(0),...u32(0),...u32(0x40000000)];
    const ftyp=box("ftyp",str("isom"),u32(512),str("isomiso2avc1mp41"));
    const dataLen=chunks.reduce((s,c)=>s+c.buf.length,0),mdatHead=new Uint8Array([...u32(8+dataLen),...str("mdat")]);
    const dataOff=ftyp.length+8,durMs=Math.round(n*1000/fps),durTS=n*DELTA;
    const avcC=box("avcC",desc);
    const avc1=box("avc1",[0,0,0,0,0,0],u16(1),u16(0),u16(0),u32(0),u32(0),u32(0),u16(w),u16(h),u32(0x480000),u32(0x480000),u32(0),u16(1),new Uint8Array(32),u16(0x18),u16(0xffff),avcC);
    const stsd=full("stsd",0,0,u32(1),avc1);
    const stts=full("stts",0,0,u32(1),u32(n),u32(DELTA));
    const keys=[];chunks.forEach((c,i)=>{if(c.key)keys.push(...u32(i+1))});
    const stss=full("stss",0,0,u32(keys.length/4),keys);
    const stsc=full("stsc",0,0,u32(1),u32(1),u32(n),u32(1));
    const sizes=[];chunks.forEach(c=>sizes.push(...u32(c.buf.length)));
    const stsz=full("stsz",0,0,u32(0),u32(n),sizes);
    const stco=full("stco",0,0,u32(1),u32(dataOff));
    const stbl=box("stbl",stsd,stts,stss,stsc,stsz,stco);
    const dref=full("dref",0,0,u32(1),full("url ",0,1));
    const minf=box("minf",full("vmhd",0,1,u16(0),u16(0),u16(0),u16(0)),box("dinf",dref),stbl);
    const hdlr=full("hdlr",0,0,u32(0),str("vide"),u32(0),u32(0),u32(0),str("VideoHandler"),[0]);
    const mdhd=full("mdhd",0,0,u32(0),u32(0),u32(TS),u32(durTS),u16(0x55c4),u16(0));
    const mdia=box("mdia",mdhd,hdlr,minf);
    const tkhd=full("tkhd",0,3,u32(0),u32(0),u32(1),u32(0),u32(durMs),u32(0),u32(0),u16(0),u16(0),u16(0),u16(0),mat,u32(w*65536),u32(h*65536));
    const trak=box("trak",tkhd,mdia);
    const mvhd=full("mvhd",0,0,u32(0),u32(0),u32(1000),u32(durMs),u32(0x10000),u16(0x100),u16(0),u32(0),u32(0),mat,new Uint8Array(24),u32(2));
    const moov=box("moov",mvhd,trak);
    return new Blob([ftyp,mdatHead,...chunks.map(c=>c.buf),moov],{type:"video/mp4"})}
})();
