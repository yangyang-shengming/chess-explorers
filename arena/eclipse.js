import {cinematicTiming as cue} from './music.js?v=7';

const turn=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const pulse=(t,start,length)=>Math.sin(Math.PI*clamp((t-start)/length));

// Draw in CSS pixels. Limit the backing store for projectors and phones, and
// release it after the impact. The illustrations remain ordinary backgrounds.
export function drawEclipse(canvas){
  const ctx=canvas.getContext('2d');
  const seeds=Array.from({length:145},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  let width,height,last=-1;
  function glow(radius,rgb,alpha){
    const gradient=ctx.createRadialGradient(0,0,0,0,0,radius);
    for(const [at,amount] of [[0,1],[.38,.52],[.7,.14],[1,0]])
      gradient.addColorStop(at,'rgba('+rgb+','+amount*alpha+')');
    ctx.fillStyle=gradient;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
  }
  function circle(r,color,weight=1){
    ctx.strokeStyle=color;ctx.lineWidth=weight;
    ctx.beginPath();ctx.arc(0,0,r,0,turn);ctx.stroke();
  }
  function seal(r,t,charge){
    glow(r*2.8,'113,34,246',.72);
    ctx.save();
    ctx.rotate(t*.15);
    // The outer band is a rotating astronomical dial with 64 divisions.
    circle(r*1.26,'#c49fff80');circle(r*1.38,'#dbc0ff66');
    for(let i=0;i<64;i++){
      ctx.rotate(turn/64);
      ctx.fillStyle=i%8?'#e6d6ff9c':'#ffe3a5';
      if(i%8)ctx.fillRect(-.6,r*1.29,1.2,r*(i%2 ? .04 : .07));
      else{
        ctx.beginPath();ctx.moveTo(0,r*1.17);ctx.lineTo(.04*r,1.31*r);
        ctx.lineTo(0,r*1.48);ctx.lineTo(-.04*r,r*1.31);ctx.fill();
      }
    }
    ctx.rotate(-t*.40);
    ctx.strokeStyle='#aeafffc2';ctx.lineWidth=1;
    for(let j=0;j<2;j++){
      ctx.rotate(turn/8);
      ctx.strokeRect(-.9*r,-.9*r,r*1.8,r*1.8);
    }
    ctx.restore();
    // Tangled filaments along the corona, continuous from frame to frame.
    for(let layer=0;layer<4;layer++){
      ctx.beginPath();
      for(let i=0;i<=240;i++){
        const a=i*turn/240;
        const d=r*(1+.026*layer+(.022+.035*charge)*Math.sin(a*13+t*5+layer*1.7)
          +.016*Math.cos(a*37-t*9+layer*2)+.012*Math.sin(a*91+t*11));
        ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
      }
      ctx.strokeStyle=['#fff6ff','#c795ff','#6f96ff','#e1adff'][layer];ctx.stroke();
    }
    ctx.beginPath();ctx.arc(0,0,r,0,turn);ctx.fillStyle='#050217';ctx.fill();
    ctx.save();ctx.shadowColor='#bc65ff';ctx.shadowBlur=14;
    circle(r,'#eed7ff',r*.021);circle(r*.97,'#ad6bfdab');
    glow(.88*r,'94,29,167',.38);
    // A crown rematerialises inside the black sun.
    ctx.scale(r/100,r/100);
    ctx.beginPath();
    ctx.moveTo(-51,-27);ctx.lineTo(-21,-8);ctx.lineTo(0,-42);ctx.lineTo(21,-8);
    ctx.lineTo(51,-27);ctx.lineTo(37,24);ctx.lineTo(-37,24);ctx.closePath();
    ctx.fillStyle='#512470ab';ctx.fill();
    ctx.moveTo(-34,34);ctx.lineTo(34,34);
    ctx.lineWidth=3.3;ctx.strokeStyle='#ffe5ae';ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(8,0);ctx.lineTo(0,14);ctx.lineTo(-8,0);
    ctx.fillStyle='#fff3ff';ctx.fill();
    ctx.restore();
  }
  // Grow six streams of lightning out of the seal. Reuse a continuous path
  // over time so the forks crawl across the sky without strobing.
  function lightning(r,t,power,limit){
    ctx.save();
    ctx.rotate(.12*Math.sin(2*t));
    ctx.beginPath();
    for(let arm=0;arm<6;arm++){
      ctx.rotate(turn/6);
      const phase=t*4+arm*13;
      const length=(limit-r)*power*(.75+.24*Math.sin(phase));
      ctx.moveTo(r,0);
      for(let i=1;i<=44;i++){
        const u=i/44;
        const [jitter,offset]=seeds[arm*17+i];
        const x=r+length*(u+.028*(jitter-.5));
        const y=Math.sqrt(u)*length*(.11*Math.sin(phase+u*9)+.06*Math.cos(phase+i*.7)+.09*(offset-.5));
        ctx.lineTo(x,y);
        if(i===12||i===29){
          const fork=length*(i===12 ? .12 : -.09);
          ctx.lineTo(x+length*.056,y+fork*.68);
          ctx.lineTo(x+length*.1,y+fork*.6);
          ctx.lineTo(x+length*.18,y+fork*1.5);
          ctx.moveTo(x,y);
        }
      }
    }
    ctx.lineJoin='round';
    for(const [weight,color] of [[12,'#8330ff33'],[4,'#ae6fff88'],[1.25,'#f2dfff']]){
      ctx.lineWidth=weight;
      ctx.strokeStyle=color;
      ctx.stroke();
    }
    ctx.restore();
  }
  function draw(t,reduced){
    if(!ctx||t-last<1/50)return;
    last=t;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w!==width||h!==height){
      width=w;height=h;
      const scale=Math.min(devicePixelRatio,1.6,1920/Math.max(1,w),1200/Math.max(1,h));
      canvas.width=w*scale;canvas.height=h*scale;
      ctx.setTransform(scale,0,0,scale,0,0);
    }
    ctx.clearRect(0,0,w,h);
    const size=Math.min(w,h);
    if(!size)return;
    if(t<cue.blackout){
      if(reduced)return;
      // Gold leaf slows, tumbles and drifts as it falls.
      for(const [x,y,s,d] of seeds){
        ctx.save();
        ctx.translate(x*w+Math.sin(t*2+y*50)*25,((y+t*(.085+s*.18))%1)*h);
        ctx.rotate(d*12+t*(2+s));ctx.scale(1+s,1+s);
        ctx.fillStyle=d>.4?'#ffcf68':'#fff8d4';
        ctx.globalAlpha=.38+.58*s;
        ctx.fillRect(-1,-2,2,5*Math.cos(d*20+t*4));ctx.restore();
      }
      return;
    }
    const impact=t-cue.charged;
    const charging=t-cue.summoning;
    const power=clamp((t-cue.refill)/(cue.charged-cue.refill));
    const radius=Math.min(w*.22,h*.155);
    ctx.save();
    ctx.translate(w*.5,h*.355);
    if(charging<0){
      const beat=pulse(t,cue.blackout+.58,.58)+pulse(t,cue.blackout+1.21,.59);
      const r=radius*(reduced ? .68 : .54+.17*beat);
      glow(r*2.3,'115,37,204',.08+.48*beat);
      ctx.fillStyle='#02010a';ctx.beginPath();ctx.arc(0,0,r,0,turn);ctx.fill();
      circle(r,'rgba(206,160,255,'+(.05+.6*beat)+')',1+beat);
    }else if(impact<0){
      const r=radius*(reduced?1:(.77+.23*power)*(.78+.22*clamp(charging*4)));
      if(!reduced){
        ctx.lineWidth=1.5;
        for(const [x,y,s,d] of seeds){
          const k=1-((x+charging*(.15+s*.33)+.45*power*power)%1);
          const a=turn*y+k*k*2+t*.18,dist=r+k*k*Math.hypot(w,h)*.68;
          const len=(.018+s*.075)*(1+power)*dist;
          ctx.strokeStyle=d>.8?'#fee1ab':s>.35?'#dda6ff':'#687dff';
          ctx.globalAlpha=Math.min(1,k*6)*(.2+d*.75);
          ctx.beginPath();ctx.moveTo(Math.cos(a)*dist,Math.sin(a)*dist);
          ctx.lineTo(Math.cos(a+.028)*(dist+len),Math.sin(a+.028)*(dist+len));ctx.stroke();
        }
        ctx.globalAlpha=1;
        lightning(r,t,power*power,Math.hypot(w,h)*.6);
      }
      seal(r,reduced?0:t,reduced?0:power);
      if(!reduced&&charging<.72)circle(r*(1+4*charging),'rgba(235,211,255,'+(1-charging/.72)+')',2);
    }else if(!reduced){
      // The seal bursts away from the camera as the final portrait arrives.
      const fade=clamp(1-impact/1.16);
      ctx.globalAlpha=fade;
      if(impact<.38){
        ctx.globalAlpha=1-impact/.38;
        lightning(radius+size*impact*1.8,t,1,Math.hypot(w,h)*.8);
        ctx.globalAlpha=fade;
      }
      circle(radius+size*(1-Math.exp(-impact*3)),'#ebcbff',4*fade);
      glow(size*.83,'220,175,255',.64*fade*fade);
      for(const [x,y,s,d] of seeds){
        const a=turn*x,dist=radius+size*(.25+y)*Math.sqrt(impact);
        ctx.save();ctx.translate(Math.cos(a)*dist,Math.sin(a)*dist+impact*impact*size*.11);
        ctx.rotate(a+impact*d*7);ctx.fillStyle=d>.6?'#fff0ac':'#edcfff';
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(5+15*s,3);ctx.lineTo(9,5*d);ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  return {draw,clear(){canvas.width=canvas.height=0}};
}
