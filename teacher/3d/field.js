// Short, independent positions. Each uses normal match rules so a teacher can
// play alternatives, undo the sprint, or let the en passant opportunity expire.
export const pawnLessons = [
  {
    id:'block', name:'正面相遇', match:true,
    fen:'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',
    prompt:'白兵和黑兵面對面。\n點 d4 的白兵，再點 d5 的黑兵。'
  },
  {
    id:'flank', name:'左右斜吃', match:true,
    fen:'7k/8/8/2ppp3/3P4/8/8/K7 w - - 0 1',
    prompt:'三個黑兵，白兵能吃哪兩個？\n點 d4，再試試左前方和右前方。'
  },
  {
    id:'pass', name:'吃過路兵', match:true,
    fen:'7k/3p4/8/4P3/8/8/8/K7 b - - 0 1',
    prompt:'讓黑兵從 d7 衝到 d5。\n猜猜白兵能在哪一格攔住它？'
  }
];

// The direction marker is a reminder of the field of attack. It must never
// reveal a green legal move on an empty diagonal.
export function pawnMistake(model) {
  const {selected,attempt,chess}=model;
  if (!selected || !attempt) return false;
  const piece=chess.get(selected);
  return piece?.type==='p' && Math.abs(selected.charCodeAt(0)-attempt.charCodeAt(0))<=1
    && (Number(attempt[1])-Number(selected[1]))===(piece.color==='w'?1:-1);
}

// Descriptions are from the mover's perspective, including black's left/right.
export function captions(frame) {
  if (frame.enPassant) return ['吃過路兵','斜進 '+frame.to+'，攔下剛衝過去的兵'];
  if (frame.victim) {
    const lines={
      p:['盾守正前方',frame.from+' → '+frame.to+'　兵只能往斜前方吃一格'],
      n:['飛馬衝鋒','跳 L 形，可以越過其他棋子'],
      r:['城堡重砲','沿直線開砲，不能穿過棋子'],
      b:['雷霆裁決','沿同色的斜線攻擊'],
      q:['星環光束',frame.from[0]===frame.to[0] || frame.from[1]===frame.to[1]?'皇后沿直線攻擊':'皇后沿斜線攻擊'],
      k:['王者聖劍','只走一格，落點必須安全'],
    };
    return lines[frame.type];
  }
  if (!frame.sprint) return ['往前一步','前方空著，直走一格'];
  const via=frame.from[0]+((Number(frame.from[1])+Number(frame.to[1]))/2);
  return ['起步衝刺',frame.progress<.5?'前面兩格都空，才能從起點衝刺':'衝過 '+via+'，停在 '+frame.to];
}
