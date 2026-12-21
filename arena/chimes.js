// Project the crack in dawn.webp through the same object-fit:cover crop as the artwork.
function crack(img,w,h){
  if(!img)return {x:w*.69,y:h*.22};
  const r=img.getBoundingClientRect();
  const [px,py]=getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
  const scale=Math.max(r.width/1672,r.height/941);
  return {x:r.left+1150*scale+(r.width-1672*scale)*px/100,
          y:r.top+291*scale+(r.height-941*scale)*py/100};
}

function glint(ctx,x,y,r){
  const halo=ctx.createRadialGradient(x,y,0,x,y,r*2);
  halo.addColorStop(0,'#fff9be');
  halo.addColorStop(.25,'#ffbf3faa');
  halo.addColorStop(1,'#ff922000');
  ctx.fillStyle=halo;
  ctx.fillRect(x-2*r,y-2*r,4*r,4*r);
  ctx.beginPath();
  ctx.moveTo(x,y-r*1.4);
  ctx.quadraticCurveTo(x+r*.08,y-r*.1,x+r,y);
  ctx.quadraticCurveTo(x+r*.08,y+r*.1,x,y+r*1.4);
  ctx.quadraticCurveTo(x-r*.08,y+r*.1,x-r,y);
  ctx.quadraticCurveTo(x-r*.08,y-r*.1,x,y-r*1.4);
  ctx.fillStyle='#fffeeb';
  ctx.fill();
}

function ripple(ctx,x,y,r,t){
  if(t<0||t>=1)return;
  ctx.globalAlpha=(1-t)**2;
  ctx.beginPath();
  ctx.arc(x,y,r*(.28+1.35*t),0,Math.PI*2);
  ctx.strokeStyle='#ffbb46aa';ctx.lineWidth=7;ctx.stroke();
  ctx.strokeStyle='#fff9ba';ctx.lineWidth=1.7;ctx.stroke();
}

// One stage-relative burst. No timers or interaction handlers survive a page change.
export function playChimes(root){
  const seals=[...root.querySelectorAll('.waypoints .seal')];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  if(!seals.length||reduce.matches)return ()=>{};
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return ()=>{};
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  document.body.append(canvas);
  const start=performance.now();
  let frame;
  function stop(){
    cancelAnimationFrame(frame);
    canvas.remove();
  }
  function draw(now){
    const elapsed=(now-start)/1000;
    if(!root.isConnected||reduce.matches||elapsed>3.72)return stop();
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio,1.75,Math.sqrt(3200000/(w*h)));
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.lineCap='round';
    }
    ctx.clearRect(0,0,w,h);
    const from=crack(document.querySelector('#scenes img:last-child'),w,h);
    const copy=root.querySelector('.legend-copy')?.getBoundingClientRect();
    const size=Math.max(7,Math.min(19,w*.013,h*.019));
    ripple(ctx,from.x,from.y,size*8,elapsed/1.3);
    ripple(ctx,from.x,from.y,size*6,(elapsed-.19)/1.35);
    if(elapsed<1.8){
      ctx.globalAlpha=1-elapsed/1.8;
      glint(ctx,from.x,from.y,size*(1.6+1.9*Math.sin(Math.PI*Math.min(1,elapsed/.6))));
    }
    seals.forEach((seal,i)=>{
      const t=(elapsed-.14-i*.147)/1.7;
      if(t<0||t>1.32)return;
      const r=seal.getBoundingClientRect();
      const x=r.left+r.width/2,y=r.top+r.height/2;
      if(t>=1){
        const impact=(t-1)/.32;
        ripple(ctx,x,y,r.width*.74,impact);
        ctx.globalAlpha=1-impact;
        glint(ctx,x,y,r.width*.6*(1-impact));
        return;
      }
      // Stagger launch angles. Gravity pulls each spark down into its own seal.
      const rise=Math.min(h*.32,Math.max(0,from.y)*.85)+i*size*.42;
      const point=u=>[from.x+(x-from.x)*u*u+(i-4)*size*2*u*(1-u),
        from.y+(y-from.y)*u-rise*4*u*(1-u)];
      const [cx,cy]=point(t);
      // The path to the portraits crosses the story text in portrait mode.
      const distance=copy?Math.max(0,cx-copy.right,copy.left-cx,cy-copy.bottom,copy.top-cy):Infinity;
      const opacity=Math.min(1,.34+distance/(size*5));
      let last=[cx,cy];
      for(let j=1;j<=15;j++){
        const tail=point(Math.max(0,t-j*.009));
        ctx.globalAlpha=opacity*(1-j/16)**2;
        ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...tail);
        ctx.lineWidth=size*.48;ctx.strokeStyle='#ffa21a7a';ctx.stroke();
        ctx.lineWidth=size*.16;ctx.strokeStyle='#fff3b3';ctx.stroke();
        last=tail;
      }
      ctx.globalAlpha=opacity;
      glint(ctx,cx,cy,size*(.9+.18*Math.cos(19*t)));
    });
    frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
  return stop;
}
