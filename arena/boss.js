import {levelOf} from './levels.js?v=5';
import {icon} from './art.js?v=5';

// A second form of the same guardian. It never adds an eleventh story slot.
export const awakenedKing={
  ...levelOf(10),art:'awakened',title:'覺醒魔王',realm:'黑日王座',
  gold:'#e7c4ff',light:'#a7abff',
  quote:'你救回了黎明。再接我一招！',
  tip:'Stockfish 以最高棋力應戰，每手最多思考約 3 秒。和棋也值得驕傲！',
  mission:'將死覺醒魔王，奪下黑日王冠。',
};

export const bossWin=duel=>duel.level===10 && duel.end?.result==='win' && duel.practiceFrom==null;

// A teaching aid, independent of the chess result. The king keeps the last
// segment even if alone, unless the player actually delivers checkmate.
export function strengthLeft({game,player,end}){
  if(end?.result==='win')return 0;
  return game.board().flat().filter(piece=>piece && piece.color!==player).length;
}

export function bossBar(awakened){
  return `<div class="boss-bar" title="每枚敵棋代表一格血量，將死魔王就能獲勝。">
    <div><strong>${awakened?'覺醒魔王':'終極魔王'}</strong><small></small></div>
    <div class="life" role="meter" aria-label="魔王血量" aria-valuemin="0" aria-valuemax="16"><i></i></div></div>`;
}
export function updateBossBar(root,duel){
  const value=strengthLeft(duel);
  const bar=root.querySelector('.life');
  bar.style.setProperty('--remaining',(value/16*100)+'%');
  bar.setAttribute('aria-valuenow',value);
  root.querySelector('small').textContent=value+' / 16';
}

export function phasePicker(awake,defeated){
  return `<div class="phases" role="group" aria-label="魔王形態">
    <button data-do="normal" aria-pressed="${!awake}">${icon('swords')}主線挑戰</button>
    <button data-do="ascend" aria-pressed="${awake}">${icon(defeated?'crown':'sparkle')}覺醒魔王${defeated?' · 已擊敗':''}</button>
  </div>`;
}

// The controls and the opponent stay hidden until the second life is full.
export function reveal(won,party,preview=false,controls=''){
  const reward=won?'終極魔王加入隊伍 · 鐘聲 '+party.count+' / 10':'你再次擊敗了終極魔王';
  return `<section class="reveal" data-stage="victory">
    <span id="dialog-title" role="status">第十關通關！</span>
    <div class="cinema-art dawn-bell" aria-hidden="true"></div>
    <div class="cinema-art night-king" aria-hidden="true"></div>
    <canvas class="corona" aria-hidden="true"></canvas>
    <div class="cinema-tools">
      <button class="btn" data-do="skipReveal">略過 ${icon('right')}</button>
      <button class="tool" data-do="music" aria-label="音樂"></button>
      <button class="tool" data-do="dismiss" aria-label="關閉">${icon('close')}</button>
    </div>
    <div class="cinema-copy">
      <div class="victory-copy">
        <div class="cinema-mark">${icon('crown')} VICTORY</div>
        <h2 tabindex="-1" autofocus>第十關通關！</h2>
        <p>${preview?'你將死了終極魔王！':reward}</p>
      </div>
      <div class="return-copy" hidden>
        <div class="cinema-mark">${icon('crown')} 隱藏挑戰 <i></i> 黑日王座</div>
        <h2 tabindex="-1">覺醒魔王</h2>
        <p>「你打碎了影子，卻漏算了一步。<br>　我的王冠裡，還藏著一盤棋。」</p>
        <div class="cinema-options" inert>
          <button data-do="duelBoss" class="btn duel-boss">${icon('swords')}迎戰覺醒魔王${icon('arrow')}</button>
          <small>另開新局 · 最高棋力 · 每手思考約 3 秒</small>
          <div class="cinema-links">${controls}</div>
          <p class="earned">${preview?'開發者模式 · 試戰不影響正式存檔':'第十關已通關，輸了也保留通關紀錄。'}</p>
        </div>
      </div>
    </div>
    <div class="summon-line" hidden>
      <div>「你打碎了影子，卻漏算了一步。」</div>
      <div>「我的王冠裡，還藏著一盤棋。」</div>
    </div>
    <div class="second-life">
      <div class="life-label"><strong>終極魔王</strong><b>16 / 16</b></div>
      <div class="life"><i></i></div><div class="life"><i></i></div>
    </div>
  </section>`;
}
