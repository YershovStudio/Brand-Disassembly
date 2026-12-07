// record.js: index.html?record (or intro.html) renders parts of the home page's animation to MP4. Not part of the site:
// it does nothing unless the address has ?record. Three scenes (picked in the panel, or &scene= in the address):
//   intro    the pieces flying in, "Assembled by / Oleg Yershov", the stack into the tower
//   chapter  the settled tower, then a piece is clicked: zoom in, name + description, zoom back out (one chapter, or all four)
//   finale   the settled tower, then SKIP TO END: the rise into the circle, the zoom out over the falling pattern, the end
//            title BRAND / [DIS]ASSEMBLY with "Assembled by Oleg Yershov", its flash and the fade out
//   loop     the settled tower with its labels: the pieces and caption boxes drifting, the dots running along the lines, the
//            boxes glowing; exactly loop s long (24) and seamless (its last frame leads straight into its first)
// Options in the address: w, h (video size, 3840 x 2160), fps (60), mbps (80), grid=1 (the faint grid), tail (ms held at
// the end, 1200), loop (the tower loop's length in s, 24), view (the page width it is laid out at, 1920), bg (page color, fdfcf7).
// Everything runs on a virtual clock (performance.now, requestAnimationFrame, setTimeout, setInterval), so each frame is
// drawn at its exact time and the video is smooth however long the encoding takes. CSS transitions and animations are
// switched off; the finale's title and credit (page text) are drawn into the video by drawDom(), their flash recreated.
(()=>{
  if(!/[?&]record(&|=|$)/.test(location.search))return;   // (only with ?record; otherwise nothing changes)
  const Q=new URLSearchParams(location.search),num=(k,d)=>{const v=+Q.get(k);return isFinite(v)&&v>0?v:d};
  const w=Math.round(num("w",3840)/2)*2,h=Math.round(num("h",2160)/2)*2,fps=Math.round(num("fps",60)),mbps=num("mbps",80);
  const BG="#"+(Q.get("bg")||"fdfcf7").replace(/[^0-9a-f]/gi,""),DPR=w/num("view",1920);   // (laid out view px wide whatever the video size, so every size shows the same picture)
  const tail=Q.has("tail")?Math.max(0,+Q.get("tail")||0):1200;
  const CHS=["strategy","language","visuals","application"];
  const KEY="bd-rec",saved=(()=>{try{return JSON.parse(sessionStorage.getItem(KEY)||"null")}catch(e){return null}})();sessionStorage.removeItem(KEY);
  const go=!!(saved&&saved.href===location.href&&saved.render);
  const scene=saved&&saved.scene||Q.get("scene")||"intro",ch=saved&&saved.ch||Q.get("ch")||"all";
  const LOOP=num("loop",24);   // s: the tower loop's length (the dots' 2.4 s run fits it exactly; each drift is rounded to fit it, qP in script.js)
  const R=window.__REC={t:-1,end:Infinity,grid:Q.get("grid")==="1",tail,busy:false,labels:scene==="loop",loop:scene==="loop"?LOOP:0};
  const SETTLE=3500,LEAD=700,GAP=600,FADE=450;   // ms: the tower settles (drift swelled in) before the chapter / finale scenes start; held still before the click; between chapters; the restart's fade at the end of the finale

  // ---------- the virtual clock ----------
  let vt=0,q=[],qid=0,tid=0,timers=[];
  const rAF0=window.requestAnimationFrame.bind(window),pnow=performance.now.bind(performance),sT0=window.setTimeout.bind(window);
  performance.now=()=>vt;
  window.requestAnimationFrame=cb=>{q.push({cb,id:++qid});return qid};
  window.cancelAnimationFrame=id=>{q=q.filter(o=>o.id!==id)};
  window.setTimeout=(fn,d,...a)=>{const id=++tid;timers.push({id,at:vt+Math.max(0,+d||0),fn,a,ev:0});return id};
  window.setInterval=(fn,d,...a)=>{const id=++tid,e=Math.max(1,+d||0);timers.push({id,at:vt+e,fn,a,ev:e});return id};
  window.clearTimeout=window.clearInterval=id=>{timers=timers.filter(o=>o.id!==id)};
  const flush=()=>{
    for(let n=0;n<10000;n++){let b=null;for(const o of timers)if(o.at<=vt&&(!b||o.at<b.at||o.at===b.at&&o.id<b.id))b=o;if(!b)break;
      if(b.ev)b.at+=b.ev;else timers=timers.filter(o=>o!==b);
      try{typeof b.fn==="function"?b.fn(...b.a):0}catch(e){console.error(e)}}
    const c=q;q=[];for(const o of c)o.cb(vt)};
  Object.defineProperty(window,"devicePixelRatio",{get:()=>DPR,configurable:true});
  const VW=w/DPR,VH=h/DPR,cl=(a,x,b)=>Math.min(b,Math.max(a,x));   // the page as if the window were VW x VH CSS px
  Object.defineProperty(window,"innerWidth",{get:()=>VW,configurable:true});Object.defineProperty(window,"innerHeight",{get:()=>VH,configurable:true});

  // ---------- the page: the canvas alone, at the video's size, scaled down to fit the window ----------
  const st=document.createElement("style");
  st.textContent=`html,body{background:${BG}!important;overflow:hidden!important}
    *,*::before,*::after{transition:none!important;animation:none!important}
    #home{position:fixed!important;left:0;top:0;width:${w/DPR}px!important;height:${h/DPR}px!important;transform-origin:0 0;background:${BG};opacity:1!important}
    #chapter{display:none!important}
    /* (the sizes the site sets in vw, worked out for a VW px wide window: CSS vw follows the real window) */
    #home .tag-head{font-size:${cl(24,12+.019*VW,48)}px}#home{--tagGap:${cl(16,8+.017*VW,32)}px}
    #home.free:not(.alt){--endF:${cl(30,7.5+.028125*VW,48)}px}#home.endsolo .end-credit{font-size:${cl(11,6+.006*VW,15)}px}
    .rpanel{position:fixed;top:16px;right:16px;z-index:50;background:rgba(253,252,247,.94);border:1px solid #cdcac4;border-radius:8px;padding:12px 14px;font:12px/1.6 "Proto Mono",ui-monospace,monospace;color:#5f5e5b;display:flex;flex-direction:column;gap:6px;width:240px}
    .rpanel button,.rpanel select{font:inherit;padding:4px 8px;cursor:pointer}.rpanel .row{display:flex;gap:6px}.rpanel .row>*{flex:1}`;
  document.head.appendChild(st);

  // ---------- the director: what happens when, and which frames are recorded ----------
  const mkDir=()=>{const d={phase:"pre",rec:false,done:false,k:0,at:0,was:false,fadeK:0};
    const ids=scene==="chapter"?(ch==="all"?CHS.slice():[ch]):[];
    d.tick=()=>{const home=document.getElementById("home");
      if(scene==="intro"){if(d.phase==="pre"&&R.t>=0){d.phase="run";d.rec=true}
        if(d.phase==="run"&&R.t>R.end+R.tail)d.done=true;return}
      if(d.phase==="pre"){if(R.t>=R.end+SETTLE+(scene==="loop"?2500:0)){d.phase=scene==="loop"?"loop":"lead";d.at=vt;d.rec=true}return}
      if(d.phase==="loop"){if(vt-d.at>LOOP*1000-500/fps)d.done=true;return}   // (exactly LOOP x fps frames: the next one would be the first again)
      if(d.phase==="lead"&&vt-d.at>=LEAD){
        if(scene==="finale"){R.finale();d.phase="run"}else{R.open(ids[0]);d.phase="open";d.was=false}return}
      if(d.phase==="open"){if(R.busy)d.was=true;else if(d.was){d.phase="gap";d.at=vt;d.k++}return}
      if(d.phase==="gap"){if(d.k<ids.length){if(vt-d.at>=GAP){R.open(ids[d.k]);d.phase="open";d.was=false}}else if(vt-d.at>=R.tail)d.done=true;return}
      if(d.phase==="run"&&home.classList.contains("restarting")){d.phase="fade";d.at=vt}
      if(d.phase==="fade"){d.fadeK=Math.min(1,(vt-d.at)/FADE);if(vt-d.at>=FADE)d.done=true}};
    return d};
  let dir=mkDir();

  // ---------- page text drawn into the video (the finale's title and credit) ----------
  const bez=(x1,y1,x2,y2)=>t=>{let a=0,b=1,u=t;for(let i=0;i<30;i++){u=(a+b)/2;const x=3*(1-u)*(1-u)*u*x1+3*(1-u)*u*u*x2+u*u*u;if(x<t)a=u;else b=u}return 3*(1-u)*(1-u)*u*y1+3*(1-u)*u*u*y2+u*u*u};
  const FL_E=bez(.45,0,.35,1),FL_D=700,ORANGE=[200,105,58];
  const rgb=s=>{const m=s.match(/[\d.]+/g)||[0,0,0];return m.slice(0,3).map(Number)};
  const flashCol=(el,c)=>{let e=el;while(e&&e.id!=="tagHead"&&e.id!=="endCredit")e=e.parentElement;if(!e||e._fa==null)return c;
    const p=(vt-e._fa)/FL_D;if(p<0||p>=1)return c;const k=p<.5?FL_E(p*2):1-FL_E((p-.5)*2),a=rgb(c);
    return `rgb(${a.map((v,i)=>Math.round(v+(ORANGE[i]-v)*k)).join(",")})`};
  function compose(o){const hero=document.getElementById("hero"),top=document.querySelector("#home .hero-top");
    o.setTransform(1,0,0,1,0,0);o.globalAlpha=1;o.fillStyle=BG;o.fillRect(0,0,w,h);
    o.drawImage(hero,0,0,w,h);
    o.save();o.setTransform(DPR,0,0,DPR,0,0);drawDom(o);o.restore();   // (in CSS px)
    if(top&&top.width)o.drawImage(top,0,0,w,h);
    if(dir.fadeK>0){o.globalAlpha=easeIO(dir.fadeK);o.fillStyle=BG;o.fillRect(0,0,w,h);o.globalAlpha=1}}   // the restart's fade at the end of the finale
  const easeIO=x=>x<.5?2*x*x:1-2*(1-x)*(1-x);
  function drawDom(o){const home=document.getElementById("home"),hr=home.getBoundingClientRect(),sc=hr.width/(w/DPR);
    drawCaps(o,home,hr,sc);if(!home.classList.contains("endsolo"))return;
    for(const id of ["tagHead","endCredit"]){const root=document.getElementById(id);if(!root)continue;
      const fl=root.classList.contains("eflash");if(fl&&root._fa==null)root._fa=vt;if(!fl)root._fa=null;
      const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
      while((n=tw.nextNode())){const el=n.parentElement,cs=getComputedStyle(el);if(cs.visibility==="hidden"||cs.display==="none")continue;
        let a=1;for(let e=el;e&&e!==home;e=e.parentElement)a*=+getComputedStyle(e).opacity;if(a<=.002)continue;
        o.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;o.fillStyle=flashCol(el,cs.color);o.globalAlpha=a;o.textBaseline="alphabetic";
        const asc=o.measureText("H").fontBoundingBoxAscent,s=n.textContent,rg=document.createRange();
        for(let i=0;i<s.length;i++){const c=s[i];if(/\s/.test(c))continue;rg.setStart(n,i);rg.setEnd(n,i+1);const r=rg.getBoundingClientRect();if(!r.width&&!r.height)continue;
          o.fillText(c,(r.left-hr.left)/sc,(r.top-hr.top)/sc+asc)}}}
    o.globalAlpha=1}

  // the caption boxes' text (CH.01 | STRATEGY): page text over the canvas (.cap in #capLayer), moved and scaled with a transform
  function drawCaps(o,home,hr,sc){
    for(const e of document.querySelectorAll("#capLayer .cap")){if(e.style.display==="none")continue;
      let a=1;for(let x=e;x&&x!==home;x=x.parentElement)a*=+getComputedStyle(x).opacity;if(a<=.002)continue;
      const k=(+((e.style.transform.match(/scale\(([^)]+)\)/)||[])[1])||1),cs=getComputedStyle(e),fs=parseFloat(cs.fontSize)*k;
      o.globalAlpha=a;o.fillStyle=cs.color;o.font=`${cs.fontWeight} ${fs}px ${cs.fontFamily}`;o.textBaseline="alphabetic";
      const asc=o.measureText("H").fontBoundingBoxAscent,rg=document.createRange();
      for(const sp of e.querySelectorAll("span")){const n=sp.firstChild;if(!n)continue;const s=n.textContent;
        for(let i=0;i<s.length;i++){if(/\s/.test(s[i]))continue;rg.setStart(n,i);rg.setEnd(n,i+1);const r=rg.getBoundingClientRect();if(!r.width&&!r.height)continue;
          o.fillText(s[i],(r.left-hr.left)/sc,(r.top-hr.top)/sc+asc)}}
      const b=e.querySelector(".bar");if(b&&getComputedStyle(b).visibility!=="hidden"){const r=b.getBoundingClientRect();
        o.fillRect((r.left+r.width/2-hr.left)/sc-.375*k,(r.top-hr.top)/sc,.75*k,r.height/sc)}}
    o.globalAlpha=1}

  // ---------- preview: the virtual clock follows real time; the preview is drawn into a canvas over the page ----------
  let pv=null;
  if(!go){let last=pnow();const tick=()=>{const n=pnow();vt+=Math.min(100,n-last);last=n;flush();
      if(!dir.done)dir.tick();
      if(pv){const o=pv.getContext("2d");if(dir.done){o.globalAlpha=1;o.fillStyle=BG;o.fillRect(0,0,w,h)}else compose(o)}
      rAF0(tick)};rAF0(tick)}

  addEventListener("DOMContentLoaded",()=>{
    // the preview canvas: exactly what goes into the video, over the page
    pv=document.createElement("canvas");pv.width=w;pv.height=h;
    Object.assign(pv.style,{position:"fixed",left:"0",top:"0",zIndex:40,width:w/DPR+"px",height:h/DPR+"px",transformOrigin:"0 0",pointerEvents:"none"});
    const back=document.createElement("div");Object.assign(back.style,{position:"fixed",inset:"0",zIndex:39,background:"#e9e7e2"});document.body.appendChild(back);   // (covers the live page around the preview when the window isn't 16:9)
    const pfit=()=>{const cw=document.documentElement.clientWidth,chh=document.documentElement.clientHeight,k=Math.min(cw/VW,chh/VH);pv.style.transform=`translate(${(cw-VW*k)/2}px,${(chh-VH*k)/2}px) scale(${k})`};pfit();addEventListener("resize",pfit);
    document.body.appendChild(pv);
    const panel=document.createElement("div");panel.className="rpanel";
    panel.innerHTML=`<b>Render MP4</b>
      <select id="rsc"><option value="intro">Intro</option><option value="chapter">Chapter reveal</option><option value="finale">Finale</option><option value="loop">Tower loop</option></select>
      <select id="rch"><option value="all">All four, one file</option>${CHS.map(c=>`<option value="${c}">${c[0].toUpperCase()+c.slice(1)}</option>`).join("")}</select>
      <div>${w} x ${h}, ${fps} fps, ${mbps} Mbps</div>
      <div class="row"><button id="rpl">Preview</button><button id="rgo">Render</button></div><div id="rmsg"></div>`;
    document.body.appendChild(panel);
    const $=id=>panel.querySelector("#"+id),msg=t=>{$("rmsg").textContent=t};
    $("rsc").value=scene;$("rch").value=ch;const vis=()=>{$("rch").style.display=$("rsc").value==="chapter"?"":"none"};vis();$("rsc").onchange=vis;
    if(!("VideoEncoder" in window))msg("This browser can't encode video (no WebCodecs). Use Chrome or Brave.");
    const reload=render=>{sessionStorage.setItem(KEY,JSON.stringify({href:location.href,render,scene:$("rsc").value,ch:$("rch").value}));location.reload()};
    $("rpl").onclick=()=>reload(false);$("rgo").onclick=()=>reload(true);
    if(!go)msg(scene==="intro"?"Previewing the intro.":"Previewing: the tower settles first (not in the video), then the scene plays.");
    if(go){$("rgo").disabled=true;$("rpl").disabled=true;addEventListener("load",()=>render(msg).catch(e=>msg("Error: "+(e&&e.message||e))))}
  });

  async function render(msg){
    await document.fonts.ready;
    let codec=null;for(const c of ["avc1.640034","avc1.640033","avc1.640032","avc1.4d0034","avc1.42003e"]){
      const s=await VideoEncoder.isConfigSupported({codec:c,width:w,height:h,bitrate:mbps*1e6,framerate:fps,avc:{format:"avc"}}).catch(()=>null);if(s&&s.supported){codec=c;break}}
    if(!codec)throw new Error("H.264 at "+w+"x"+h+" isn't supported by this browser; try w=1920&h=1080");
    const chunks=[];let desc=null,err=null;
    const enc=new VideoEncoder({output:(c,meta)=>{const buf=new Uint8Array(c.byteLength);c.copyTo(buf);chunks.push({buf,key:c.type==="key"});
        if(meta&&meta.decoderConfig&&meta.decoderConfig.description&&!desc){const D=meta.decoderConfig.description;desc=ArrayBuffer.isView(D)?new Uint8Array(D.buffer,D.byteOffset,D.byteLength).slice():new Uint8Array(D).slice()}},
      error:e=>{err=e}});
    enc.configure({codec,width:w,height:h,bitrate:mbps*1e6,bitrateMode:"variable",framerate:fps,latencyMode:"quality",avc:{format:"avc"}});
    const out=document.createElement("canvas");out.width=w;out.height=h;const o=out.getContext("2d");
    const step=1000/fps;let i=0,n=0;dir=mkDir();
    // the scene's lead-in (the intro's clock starting, or the tower settling) runs without recording, in whole frames
    const t0=vt;
    for(;n<1e6;n++){if(err)throw err;
      vt=t0+n*step;flush();dir.tick();
      if(dir.done)break;
      if(!dir.rec){if(n%120===0){msg(`Getting ready… ${(vt/1000).toFixed(1)} s`);await new Promise(r=>sT0(r,0))}continue}
      compose(o);
      const vf=new VideoFrame(out,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
      enc.encode(vf,{keyFrame:i%(fps*2)===0});vf.close();i++;
      if(i%10===1&&pv)pv.getContext("2d").drawImage(out,0,0);   // (the window shows how far it has got)
      while(enc.encodeQueueSize>6)await new Promise(r=>sT0(r,5));
      if(i%10===0){msg(`Frame ${i} (${(i/fps).toFixed(2)} s)`);await new Promise(r=>sT0(r,0))}}
    msg("Finishing…");await enc.flush();enc.close();if(err)throw err;
    if(!desc)throw new Error("the encoder gave no stream description");
    const name=scene==="chapter"?"chapter-"+ch:scene==="loop"?"tower-loop":scene;
    const blob=mp4({w,h,fps,desc,chunks}),url=URL.createObjectURL(blob),A=document.createElement("a");
    A.href=url;A.download=`brand-disassembly-${name}-${w}x${h}-${fps}fps.mp4`;document.body.appendChild(A);A.click();A.remove();
    msg(`Done: ${i} frames, ${(i/fps).toFixed(2)} s, ${(blob.size/1e6).toFixed(1)} MB. Check your Downloads.`);
    R.done={frames:i,bytes:blob.size};
  }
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
