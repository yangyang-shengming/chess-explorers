import {newDuel,playMove} from './duel.js?v=night-1';
import {icon} from './art.js?v=6';

// A rehearsal never reads or writes the student's browser storage, including
// the ordinary board, music, party and review preferences.
export function previewStorage(){
  // Start with visible coordinates for the optional one-move demonstration.
  const items=new Map([['chess-odyssey:board','2d']]);
  return {
    getItem:key=>items.get(key)??null,
    setItem:(key,value)=>items.set(key,String(value)),
  };
}

export function finalMove(){
  const duel=newDuel(10,'w');
  for(const move of ['e4','e5','Bc4','Nc6','Qh5','Nf6'])playMove(duel,move);
  return duel;
}

export function previewPage(){
  return `<section class="preview-stage" aria-labelledby="preview-title">
    <div class="preview-copy">
      <div class="realm"><strong>LV. 10</strong><i></i>通關演出</div>
      <h1 id="preview-title">魔王覺醒</h1>
      <p>「你以為，這就將死我了？」</p>
      <button class="play" data-do="preview">${icon('play')}播放覺醒動畫${icon('sound')}</button>
      <div class="cue">覺醒音效 ＋ 原創配樂《黑日加冕》</div>
      <button class="last-move" data-do="lastMove">${icon('swords')}親手走最後一步${icon('right')}</button>
    </div>
  </section>`;
}
