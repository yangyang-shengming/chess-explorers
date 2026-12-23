import { Chess } from '../vendor/chess.js';

const goals = {
  mate: '走一步，將死對方的王。',
  royal: '用馬同時攻擊對方的王和皇后。',
  fork: '用兵同時攻擊對方的王和車。',
  queen: '吃掉皇后，讓對手沒辦法立刻吃回來。',
  rook: '吃掉車，讓對手沒辦法立刻吃回來。',
  escape: '王被將軍了！移王到安全的空格。',
  block: '王被將軍了！不移王、不吃子，用其他棋子擋住攻擊。',
  strike: '吃掉正在將軍的那枚棋子，救出自己的王。',
  double: '走一步，讓兩枚棋子同時將軍。',
  promote: '讓兵升變，並在這一步將軍。',
};

// Original compositions. Uppercase is the side to move, initially facing up.
// The tips describe the tactic, not absolute files or colours, so they remain
// true for every reflection and every move that meets the stated goal.
const puzzles = [
  ['mate', 'Kg1 Ra3 Pf2 Pg2 Ph2 kg8 pf7 pg7 ph7', '城牆上的缺口',
    '王前面站著三個兵，還能往前逃嗎？', '車攻上底線，三個兵擋住了自己國王的退路。'],
  ['royal', 'Kb1 Nc3 kf6 qc7', '馬蹄下的王冠',
    '從王和皇后的位置各倒推一次馬步，找兩條路重合的格子。', '馬跳到兩個目標之間。對手必須先救王，皇后就危險了。'],
  ['block', 'Kg1 Bf1 Pf2 Ph2 kc8 rg8', '城門救援',
    '找出王和敵車之間，主教走得到的格子。', '主教斜走到王旁邊，切斷車的直線，王也保護著主教。'],
  ['queen', 'Kb1 Qe2 Pe4 ka8 qd5 rc6', '不起眼的小兵',
    '兵能吃掉斜前方的哪枚棋？', '小兵斜吃皇后。哪怕是最小的棋子，也能抓住大機會。'],
  ['mate', 'Kf6 Qg6 kh8', '秘塔的角落',
    '讓自己的王保護皇后，試著把對手關在角落。', '皇后貼近對手的王，又有自己的王保護。沒有逃路了！'],
  ['escape', 'Kg1 Rb7 Qd6 ke8 ra1 qh3', '穿越箭雨',
    '先排除敵車掃過的那排，再看皇后盯住哪些格子。', '王躲開車的直線，也避開皇后的攻擊。走之前記得看第二個對手。'],
  ['fork', 'Kh1 Bg2 Pc4 ke6 rc6 pd5', '小兵的兩支矛',
    '兵斜吃一步之後，又會盯著哪兩格？', '小兵斜吃後同時攻擊王和車，身後還有主教保護。'],
  ['strike', 'Kh2 Nc3 Rf1 kb8 qe2', '失竊的密令',
    '找出正在將軍的棋子。你的馬能直接跳到它的位置嗎？', '馬跳過去吃掉將軍的皇后，同時解除危機。'],
  ['mate', 'Kg1 Ne5 Rd1 kh8 rg8 pg7 ph7', '盔甲太擠了',
    '對方的棋子包住了王。誰可以跳進去將軍？', '馬能跳過防線。對方的王被自己人包圍，這叫悶殺。'],
  ['rook', 'Kg1 Bd3 Qb1 ke8 rh7 pb7', '斜坡上的高塔',
    '沿主教的斜線一路看，哪枚車沒有守衛？', '主教沿空曠的斜線吃車，對手沒有棋子能立刻吃回來。'],
  ['double', 'Kg1 Re1 Be2 ke8 pc7 pg7', '雙重閃電',
    '你的車前面有一枚棋子。讓它閃開，又能親自將軍。', '主教斜走將軍，身後的車也同時將軍。對方只能移王。'],
  ['promote', 'Kg1 Pe7 kg7 qc7', '出乎意料的升變',
    '從對方的王往回看，哪種走法能繞個彎攻擊它？', '小兵升變成馬，跳躍的攻擊同時盯住王和皇后。'],
  ['mate', 'Kg1 Ra6 Rb7 kg8', '雙塔天梯',
    '一輛車已經封住王的退路，試試另一輛車。', '一輛車封路，另一輛車將軍。兩輛車就像一架梯子。'],
  ['block', 'Ka1 Pa2 Bb1 Nd3 Pf4 kg8 bh8', '林間護衛',
    '馬能跳進攻擊線上嗎？找找有同伴保護的格子。', '馬跳到斜線上。就算對方主教吃了馬，也有同伴可以吃回去。'],
  ['queen', 'Kg1 Rc1 Nd5 ka8 qc7 pd7', '皇后的兩道影子',
    '試著找兩種不同的吃法。一枚棋走直線，另一枚會跳。', '車和馬都能安全地吃掉皇后。多看一眼，常能找到另一條路。'],
  ['strike', 'Kg1 Pf2 Be2 kc8 rh1 ra8', '城牆下的突襲',
    '王也能吃子，先確認將軍的棋子有沒有守衛。', '敵車雖然緊貼著王，卻沒有人保護。王自己就能解除威脅。'],
  ['mate', 'Kg1 Ne7 Ra5 kh8 pg7', '峽谷封鎖',
    '馬已經封住角落旁的一格。車可以從哪條直線攻進去？', '車封住邊線，馬守住另一條退路，對手的兵也擋住了王。'],
  ['rook', 'Kc1 Pd4 Pe4 kh8 re5 ra5 pd5', '誰替車擋路',
    '敵方兩輛車之間還有一枚棋子。哪輛車在你的兵斜前方？', '兵斜吃了車。另一輛車的路被自己的兵擋住，無法立刻吃回來。'],
  ['royal', 'Kb1 Nb4 ke7 qa7', '林地伏擊',
    '看看馬的落點，哪個同時離王和皇后各一步馬步？', '馬同時威脅王和皇后。馬的將軍無法用別的棋子擋住。'],
  ['escape', 'Ka1 Ph3 Rf4 kh8 rb8 nc2', '月下暗箭',
    '馬的將軍擋不住。移王前，也別忘了看敵車的直線。', '王走出馬的攻擊範圍，還避開了車守住的直線。'],
  ['mate', 'Kg1 Bc1 kh8 bg8 ph7', '對角線的盡頭',
    '敵王身旁的棋子堵住了出口。沿著棋盤最長的斜線找路。', '主教沿著長斜線直達角落。對方的主教和兵反而堵住了王。'],
  ['queen', 'Kf1 Ng4 Bc4 ke8 qf6 pa6', '危機也是機會',
    '你的王正被皇后將軍。找找能直接解決危險的馬步。', '馬吃掉皇后解除將軍，還能反過來將軍！'],
  ['double', 'Kh1 Rd1 Nd4 kd8 pb7 pf7', '雷鳴與迴聲',
    '試著讓馬一跳就將軍，順便打開車的路。', '馬一跳開，車的直線就通了。兩枚棋子同時將軍，對方只能移王。'],
  ['promote', 'Kg1 Pc7 kf8 pg7 ph7', '通往城堡的階梯',
    '兵走到底線後，哪兩種棋可以沿著整排攻擊？', '兵升變成車或皇后，都能沿底線將軍。'],
  ['mate', 'Kf7 Bd3 Pg6 kh8', '最小的攻城隊',
    '主教的斜線被自己的兵擋住了。那個兵能不能幫忙將軍？', '兵往前走一步將軍，也讓主教封住了退路，自己的王還保護著兵。'],
  ['royal', 'Kg1 Nh5 ke8 qd5', '邊境奇襲',
    '試著從棋盤邊緣往中央跳，看看哪裡能將軍。', '馬從邊緣跳入，同時威脅王和皇后。這叫捉雙，也叫雙攻。用馬捉雙又叫馬叉。'],
  ['escape', 'Kh1 Rb1 Pg2 ka8 rh6 ng4', '最後一道門',
    '敵車佔據邊線，自己的兵也佔了一格。王還能往哪裡走？', '王離開敵車的直線，也避開了馬的攻擊。這是唯一的出口。'],
  ['strike', 'Ke1 Bc4 Pa3 kh8 nd3 rb7', '林間的跳馬',
    '找出正在將軍的馬，沿著斜線看看誰能吃掉它。', '馬的將軍不能擋。主教沿斜線把它吃掉，就解除了將軍。'],
  ['mate', 'Kg1 Qh5 Bc4 ke8 pf7 pe7 pd7 qd8 bf8 nc6', '城堡的薄弱點',
    '皇后和主教同時盯著哪一個兵？', '皇后與主教一起攻擊王身邊的兵。任何一枚吃進去，都有另一枚保護。'],
  ['rook', 'Kh1 Ra1 Bd4 kh7 ra8 pf7', '長廊盡頭',
    '沿著自己的車往前看，這條路中間有障礙物嗎？', '車直衝到底，吃掉沒人保護的敵車。走長路之前，先看沿途有沒有阻擋。'],
  ['block', 'Kh1 Nf4 kb8 be4', '守住最後一格',
    '從攻擊你的主教一路往王的方向看，哪一格能讓馬跳進去？', '馬跳到王旁邊，替王擋住斜線。王也能保護這匹馬。'],
  ['promote', 'Kg1 Pd7 ka8 rc8 pf7 pg7', '攻城後的加冕',
    '兵可以直走，也可以斜吃。哪條路能讓升變後的直線暢通？', '兵斜吃擋路的車，升變成車或皇后，就能沿底線將軍。'],
];

function position(pieces, variant) {
  const ranks = Array.from({length: 8}, () => Array(8).fill(1));
  const swap = variant & 2;
  for (const [symbol, file, rank] of pieces.split(' ')) {
    const x = file.charCodeAt(0) - 97;
    const lower = symbol.toLowerCase();
    const opposite = lower === symbol ? symbol.toUpperCase() : lower;
    // Flipping ranks must also exchange colours to preserve pawn direction.
    ranks[swap ? rank - 1 : 8 - rank][variant & 1 ? 7 - x : x] = swap ? opposite : symbol;
  }
  const layout = ranks.map(row => row.join('').replace(/1+/g, run => run.length)).join('/');
  return layout + (swap ? ' b' : ' w') + ' - - 0 1';
}

function solutions(game, topic) {
  const us = game.turn();
  const them = us === 'w' ? 'b' : 'w';
  const [king] = game.findPiece({color: them, type: 'k'});
  const [mine] = game.findPiece({color: us, type: 'k'});
  const attackers = game.attackers(mine, them);
  const [target] = game.findPiece({color: them, type: topic === 'royal' ? 'q' : 'r'});
  return game.moves({verbose: true}).filter(move => {
    switch (topic) {
      case 'mate': return move.san.endsWith('#');
      case 'promote': return move.promotion && /[+#]$/.test(move.san);
      case 'escape': return move.piece === 'k' && !move.captured;
      case 'block': return move.piece !== 'k' && !move.captured;
      case 'strike': return attackers.includes(move.to);
      case 'double': return new Chess(move.after).attackers(king, us).length === 2;
      case 'royal':
      case 'fork': {
        if (move.piece !== (topic === 'royal' ? 'n' : 'p')) return false;
        const next = new Chess(move.after);
        return [king, target].every(sq => next.attackers(sq, us).includes(move.to));
      }
      case 'queen':
      case 'rook':
        return move.captured === (topic === 'queen' ? 'q' : 'r')
          && !new Chess(move.after).moves({verbose: true}).some(reply => reply.to === move.to);
    }
  }).map(move => move.lan);
}

// Use the device's local calendar date supplied by the caller. UTC arithmetic
// here counts whole dates even in time zones with 23- or 25-hour days.
export function dailyPuzzle(day) {
  const time = Date.parse(day + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== day) {
    throw new RangeError('請提供有效的 YYYY-MM-DD 日期');
  }
  const ordinal = (time - Date.UTC(2026, 11, 22)) / 86400000;
  const index = ((ordinal % puzzles.length) + puzzles.length) % puzzles.length;
  const round = Math.floor(ordinal / puzzles.length);
  const variant = (round + index * 2 + Math.floor(index / 2)) & 3;
  const [topic, pieces, title, hint, explanation] = puzzles[index];
  const fen = position(pieces, variant);
  const answers = solutions(new Chess(fen), topic);
  return {id: 'day-' + day, topic, title, fen, goal: goals[topic], hint, answers, explanation};
}

// Three mates in one for a first game: the back rank, a queen beside her king
// and two rooks. Each is the plainest form of a mate the student will need.
const plain = ['城牆上的缺口', '秘塔的角落', '雙塔天梯'];
export function primer() {
  return plain.map((name, i) => {
    const [topic, pieces, title, hint, explanation] = puzzles.find(puzzle => puzzle[2] === name);
    const fen = position(pieces, 0);
    return {id: 'primer-' + i, primer: i, topic, title, fen, goal: goals[topic], hint,
      answers: solutions(new Chess(fen), topic), explanation};
  });
}

// 三題一組的回家練習，對應課堂第 3 堂的救王和第 4 堂的將死。每次抽不同的題目。
export const sets = {
  rescue: { title: '救王特訓', topics: ['escape', 'block', 'strike'], line: '走開、擋住、吃掉，三招各練一次。',
    learned: '走開、擋住、吃掉，救王的三招都練過了。下次被將軍，先把這三招想一遍。' },
  mates: { title: '將死特訓', topics: ['mate', 'mate', 'mate'], line: '每題都是一步將死。',
    learned: '將死要三件事都做到：正在將軍、王沒有地方逃、沒有棋子能擋或吃。' },
};
export function practice(name, recent = [], random = Math.random) {
  const old = new Set(recent);
  const used = new Set();
  return sets[name].topics.map((topic, i) => {
    // 將死的第一題一定是最基本的樣子，後面兩題才出變化。
    const all = puzzles.filter(puzzle => puzzle[0] === topic && !used.has(puzzle[2]) && (name !== 'mates' || plain.includes(puzzle[2]) === (i === 0)));
    const fresh = all.filter(puzzle => !old.has(puzzle[2]));
    const pool = fresh.length ? fresh : all;
    const [, pieces, title, hint, explanation] = pool[Math.floor(random() * pool.length)];
    used.add(title);
    // 和課堂一樣都執白棋，只左右翻轉。
    const fen = position(pieces, Math.floor(random() * 2));
    return {id: 'practice-' + name + '-' + i, set: name, step: i, topic, title, fen, goal: goals[topic], hint,
      answers: solutions(new Chess(fen), topic), explanation};
  });
}

// 三題做完的收尾：說出學到什麼，再說幾題是自己想出來的。
export function wrapUp(name, tasks) {
  const own = tasks.filter(task => task.own).length;
  return sets[name].learned + (own === 3 ? '三題都是你自己想出來的！' : own ? '有 ' + own + ' 題是你自己想出來的，再來一組會更熟。' : '看過提示也算練習，再來一組，試著自己想。');
}

// 走得到，但沒達成任務：說出這一步做到了什麼，還差什麼。
const rescued = {
  escape: '這題要練「走開」，把王移到安全的空格。',
  block: '這題要練「擋住」，讓別的棋站到中間。',
  strike: '這題要練「吃掉」，吃掉正在將軍的那枚棋。',
};
const targets = { royal: ['n', '馬', 'q', '皇后'], fork: ['p', '兵', 'r', '車'] };

export function nearMiss(move, topic) {
  const after = new Chess(move.after);
  if (after.isStalemate()) return '啊，逼和！對方的王沒被將軍，卻沒有步可走，這盤會變成平手。再找找別的走法。';
  const check = after.inCheck();
  const replies = after.moves({verbose: true});
  const taken = replies.some(reply => reply.to === move.to);
  if (topic === 'mate') {
    if (!check) return '還沒有將軍。先找一步能攻擊對方的王。';
    const exits = [...new Set(replies.filter(reply => reply.piece === 'k' && reply.to !== move.to).map(reply => reply.to))];
    if (exits.length) return '有將軍！可是對方的王還能跑到 ' + exits.join('、') + '。';
    return taken ? '有將軍！可是走到 ' + move.to + ' 的棋會被吃掉。' : '有將軍！可是對方還能用別的棋擋住。';
  }
  if (rescued[topic]) return '王安全了！' + rescued[topic];
  if (targets[topic]) {
    const [piece, name, type, target] = targets[topic];
    if (move.piece !== piece) return '這題要用' + name + '。找一格，同時盯住王和' + target + '。';
    const aimed = after.findPiece({color: after.turn(), type}).some(square => after.attackers(square, move.color).includes(move.to));
    if (check) return '有將軍！可是' + name + '沒盯住' + target + '。找一格，兩個都盯得到。';
    return aimed ? '盯住' + target + '了！可是還沒有將軍。找一格，兩個都盯得到。' : name + '還沒盯住王和' + target + '。換一格試試。';
  }
  if (topic === 'queen' || topic === 'rook') {
    const name = topic === 'queen' ? '皇后' : '車';
    return move.captured === topic[0] ? '吃到' + name + '了！可是對手能馬上吃回來。換一種吃法。' : '還沒吃到' + name + '。看看哪一枚棋吃得到。';
  }
  if (topic === 'double') return check ? '有將軍！可是只有一枚棋在將軍。讓前面的棋閃開，也由它將軍。' : '還沒有將軍。讓前面的棋閃開，後面的棋就看得到王。';
  if (topic === 'promote') return move.promotion ? '升變了！可是沒有將軍。換一種棋或換一條路試試。' : '這題要讓兵走到底，升變成別的棋。';
  return '這步可以走，還沒達成任務。試試別的走法。';
}
