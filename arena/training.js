import {Chess} from '../vendor/chess.js';
import {deeds,feat} from './companions.js?v=night-1';
import {levelOf} from './levels.js?v=7';
import {examples} from './examples.js';

// An optional one-move lesson. Keep it separate from real wins and daily tasks.
const lessons = {
  5: {
    goal: '找一手捉雙，同時攻擊兩個目標，下一手能賺到子力。',
    hint: '先找對手的王和高分棋子。哪一格能同時瞄準兩個目標？',
    invitation: '「一聲狼嚎，兩道爪痕。你能一招盯住兩個目標嗎？」',
  },
  7: {
    goal: '走出絕對牽制，讓對方的馬、主教、車或皇后必須替王擋住攻擊線。',
    hint: '從敵王往外看直線和斜線，哪枚棋子正好能替王擋住你？',
    invitation: '「我在晶洞留了一道光。你能讓一枚棋子離不開這條光線嗎？」',
  },
};

export function canTrain(duel, count) {
  return Boolean(lessons[duel.level] && duel.end && !duel.awakened && duel.practiceFrom == null &&
    duel.records.some(row => row.move?.color === duel.player) &&
    (count ?? deeds(duel.level,duel.records,duel.player).count) === 0);
}

function task(level, fen, ply) {
  const game = new Chess(fen);
  const moves = game.moves({verbose:true});
  // Do not advise a child to pass up checkmate to satisfy a side mission.
  if (moves.some(m => m.san.endsWith('#'))) return null;
  const answers = moves.filter(m => feat(level, m)).map(m => m.lan);
  if (!answers.length) return null;
  const {goal,hint} = lessons[level];
  const {title,skill} = levelOf(level);
  return {
    training:true, level, fen, ply, answers, goal, hint,
    title: ply ? '再看第 '+Math.ceil(ply/2)+' 回合' : title+'的挑戰',
    source: ply ? '你的實戰' : '加練一題',
    explanation: '你用出了'+skill+'！',
  };
}

export function invitation(level) {
  return lessons[level].invitation;
}

// Search only after the player asks to train. Yield for input on long scoresheets.
export async function trainingTask(duel, signal) {
  if (signal?.aborted || !canTrain(duel)) return null;
  const {records,level,player}=duel;
  let last=performance.now();
  for (let i=records.length-1;i>0;i--) {
    if (signal?.aborted) return null;
    if (records[i].move.color!==player) continue;
    const found=task(level,records[i-1].fen,i);
    if (found) return found;
    if (performance.now()-last>12) {
      await new Promise(resolve=>setTimeout(resolve,0));
      last=performance.now();
    }
  }
  if (signal?.aborted) return null;
  return task(level,examples[level-1].fen,null);
}
