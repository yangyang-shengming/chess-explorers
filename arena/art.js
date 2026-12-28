const paths={
  pause:'M8 5v14M16 5v14',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  party:'M12 13a5 5 0 1 0 0-10 5 5 0 1 0 0 10ZM3 21a9 8 0 0 1 18 0M21 4v6m-3-3h6',
  swords:'M3 3l5 1 12 12-4 4L4 8zM14 21l7-7m-3 4 4 4M14.5 7.5 18 4l4-1-1 5-3.5 3.5M9 15l-5 5m-2 2 2-2m-2-6 8 8',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3zM17 10l5 5m-5 0 5-5',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  history:'M3 11a9 9 0 1 1 2.6 7.4M3 5v6h6m3-4v6l3 2',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',
  undo:'M9 4 3 10l6 6M3 10h12a6 6 0 0 1 0 12h-3',
  home:'M3 11 12 3l9 8m-16-1v11h5v-7h4v7h5V10',
  right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',close:'M6 6l12 12M6 18 18 6',
  flag:'M5 22V4q3-3 8 0t8 0v10q-3 3-8 0t-8 0',
  crown:'M3 6l5 5 4-8 4 8 5-5-2 11H5zM6 21h12',
  check:'M4 12l6 6L21 6',play:'M6 4v16l14-8z',
  flip:'M3 9a9 9 0 0 1 16-3l2 3m0-6v6h-6M21 15a9 9 0 0 1-16 3l-2-3m0 6v-6h6',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
  sparkle:'M10 3q0 9 8 9-8 1-8 10Q9 13 2 12q7 0 8-9ZM19 2v6m-3-3h6M19 17v4m-2-2h4',
  save:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  bell:'M6 17v-6a6 6 0 0 1 12 0v6l2 2H4zM10 22h4M12 2v3',
  random:'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-4-4 4 4-4 4',
  arrow:'M3 12h17m-7-7 7 7-7 7',
  chart:'M4 19v-5m5 5V9m5 10v-6m5 6V4',
};
export const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;

// Advect a few scales of noise up from the lava, with a turbulent hot core.
// Render only the bottom edge at low resolution. Keep the board legible.
function makeFire(){
  const band=document.createElement('canvas');
  const width=320,height=72;
  band.width=width;band.height=height;
  const field=band.getContext('2d');
  const pixels=field.createImageData(width,height);
  const sample=Float32Array.from({length:65536},()=>Math.random()-.5);
  const ease=f=>f*f*(3-2*f);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y);
    const a=(i+j*256)&65535;
    const u=ease(x-i),v=ease(y-j);
    const p=sample[a]*(1-u)+sample[(a+1)&65535]*u;
    const q=sample[(a+256)&65535]*(1-u)+sample[(a+257)&65535]*u;
    return p+(q-p)*v;
  }
  return (ctx,w,h,t)=>{
    for(let y=0;y<height;y++){
      const z=y/height;
      for(let x=0;x<width;x++){
        const offset=(y*width+x)*4;
        const v=y*.052+t*2.6;
        const u=x*.098+.7*noise(x*.05,v*2);
        const heat=z-.72+.59*noise(u,v)+.31*noise(u*2.3,v*2)+.18*noise(u*5,v*4);
        pixels.data[offset]=255;
        pixels.data[offset+1]=32+heat*225;
        pixels.data[offset+2]=heat*heat*65;
        pixels.data[offset+3]=Math.min(184,Math.max(0,heat+.06)*395)*z;
      }
    }
    field.putImageData(pixels,0,0);
    ctx.globalAlpha=1;
    ctx.drawImage(band,0,h*.65,w,h*.35);
  };
}

// Lit motes for the sky realms. The last realm adds a rising wall of flame.
export function scenery(){
  const scenes=document.querySelector('#scenes');
  const canvas=document.querySelector('#world canvas');
  const ctx=canvas.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let level=-1,art,frame,last=0,w=0,h=0,flames;
  const motes=Array.from({length:90},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  function draw(ms) {
    if (document.hidden || !ctx) return;
    if (!reduce.matches) frame=requestAnimationFrame(draw);
    if (ms-last<40 && ms!==0) return;
    last=ms;
    if(w!==canvas.clientWidth || h!==canvas.clientHeight) {
      w=canvas.width=canvas.clientWidth;
      h=canvas.height=canvas.clientHeight;
    }
    ctx.clearRect(0,0,w,h);
    const t=ms*.001;
    const fire=level===10;
    ctx.globalCompositeOperation='lighter';
    if (fire) {
      flames??=makeFire();
      flames(ctx,w,h,t);
    }
    ctx.fillStyle=fire?'#ff9638':document.body.style.getPropertyValue('--light');
    for(const [a,b,c,d] of motes){
      const x=w*a+Math.sin(t*1.2+b*40)*18;
      const y=h*((b+(level===7?1:-1)*t*(fire ? .13 : .022)*(c+.35))%1+1)%h;
      ctx.globalAlpha=(.45+.37*Math.sin(t*2+a*25))*d;
      ctx.beginPath();ctx.ellipse(x,y,1+c*1.8,fire?2+d*5:1+c*1.8,fire ? .4 : 0,0,2*Math.PI);ctx.fill();
    }
  }
  function restart(){cancelAnimationFrame(frame);draw(0)}
  document.addEventListener('visibilitychange',restart);
  reduce.addEventListener('change',restart);
  return l=>{
    document.body.style.setProperty('--gold',l.gold);
    document.body.style.setProperty('--light',l.light);
    if(art===l.art)return;
    art=l.art;
    level=l.id;
    document.body.dataset.level=level;
    const img=new Image();
    img.alt='';
    img.onload=()=>{
      if(art!==l.art)return;
      const prev=scenes.lastElementChild;
      scenes.replaceChildren(...(prev?[prev]:[]),img);
      if(prev)setTimeout(()=>prev.remove(),560);
    };
    img.src='art/'+l.art+'.webp';
    restart();
  };
}
