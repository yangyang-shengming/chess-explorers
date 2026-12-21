import {cinematicTiming as cue} from './music.js?v=7';
import {drawEclipse} from './eclipse.js?v=1';

// All stages use the same clock as the score. Recompute on each frame rather
// than queuing callbacks that could fire during a replay or a different duel.
export function sceneAt(seconds){
  const stage=seconds<cue.blackout?'victory':seconds<cue.summoning?'blackout':
    seconds<cue.charged?'summoning':seconds<cue.ready?'charged':'ready';
  const fraction=Math.max(0,Math.min(1,(seconds-cue.refill)/(cue.charged-cue.refill)));
  return {stage,fraction};
}

export function runAwakening(root,onReady){
  const find=s=>root.querySelector(s);
  const title=find('#dialog-title'),victory=find('.victory-copy'),boss=find('.return-copy');
  const line=find('.summon-line'),options=find('.cinema-options'),skip=find('[data-do=skipReveal]');
  const [red,purple]=root.querySelectorAll('.second-life i');
  const label=find('.life-label strong'),count=find('.life-label b');
  const effects=drawEclipse(find('.corona'));
  const minimal=matchMedia('(prefers-reduced-motion: reduce)');
  let start=performance.now(),hiddenAt=document.hidden?start:null,frame,stage,stopped=false;
  const elapsed=()=>((hiddenAt??performance.now())-start)/1000;
  function visibility(){
    if(document.hidden){
      hiddenAt=performance.now();
      cancelAnimationFrame(frame);
    }else if(hiddenAt!=null){
      start+=performance.now()-hiddenAt;
      hiddenAt=null;
      tick();
    }
  }
  function stop(){
    stopped=true;
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',visibility);
    effects.clear();
  }
  function enter(next){
    stage=next;
    root.dataset.stage=next;
    const returned=next==='charged'||next==='ready';
    victory.hidden=next!=='victory';
    boss.hidden=!returned;
    line.hidden=next!=='summoning';
    label.textContent=returned?'覺醒魔王':next==='summoning'?'？？？':'終極魔王';
    title.textContent=returned?'覺醒魔王，血量全滿':next==='summoning'?'第二條血量正在回復':next==='blackout'?'咚、咚……':'第十關通關！';
    if(next==='ready'){
      const focus=skip.matches(':focus')||!root.querySelector(':focus')||victory.contains(document.activeElement);
      skip.hidden=true;
      options.inert=false;
      if(focus)boss.querySelector('h2').focus({preventScroll:true});
      stop();
      onReady();
    }
  }
  function tick(){
    if(stopped)return;
    if(!root.isConnected||!root.closest('dialog[open]'))return stop();
    const t=elapsed();
    const {stage:next,fraction}=sceneAt(t);
    const reduced=minimal.matches;
    const remaining=reduced?0:Math.max(0,1-t/.68);
    const value=next==='victory'?Math.ceil(remaining*16):Math.floor(fraction*16);
    if(next!==stage)enter(next);
    if(count.textContent!==value+' / 16')count.textContent=value+' / 16';
    red.style.width=remaining*100+'%';
    purple.style.width=fraction*100+'%';
    if(stopped)return;
    if(next==='summoning'){
      line.classList.toggle('answer',fraction>=.48);
      root.style.setProperty('--charge',fraction);
    }
    effects.draw(t,reduced);
    if(hiddenAt==null)frame=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',visibility);
  tick();
  return {
    stop,elapsed,
    get ready(){return stage==='ready'},
    skip(){
      if(stopped)return;
      red.style.width='0%';purple.style.width='100%';count.textContent='16 / 16';
      enter('ready');
    },
  };
}
