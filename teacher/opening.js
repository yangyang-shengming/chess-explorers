export const prompts = [
  {
    title: '玩過哪些棋？',
    question: 'Have you played chess?',
    direction: '請看過西洋棋的人舉手。玩過象棋、圍棋或飛行棋的，也說一個你記得的玩法。',
    answer: '<p><strong lang="en">chess · C-H-E-S-S</strong>　西洋棋</p><p>老師唸一次，大家跟著唸一次。</p>',
    reveal: '一起唸 chess',
    teacher: '拿起一枚車問 Have you seen this piece? 再說 Let’s say it together: chess. C-H-E-S-S. 先聽一個孩子分享，再請全班跟讀。若有古棋圖，可以問：「八百多年前的人也玩棋，你猜這顆是哪一種？」',
  },
  {
    title: '象棋的英文怎麼說？',
    question: 'What do we call 象棋 in English?',
    direction: '先兩人一起猜一個說法，再請一組把答案說出來。',
    answer: '<p><strong lang="en">Chinese chess · xiangqi</strong>　象棋</p><p>用 <span lang="en">Chinese chess</span> 或 <span lang="en">xiangqi</span> 都能介紹象棋。</p>',
    teacher: '孩子猜 China chess 時，可以接 Nice try! Chinese chess. 一起說 Chinese chess. 進階班可請孩子補一句 I’ve played Chinese chess. 初學班聽懂或指棋即可。',
  },
  {
    title: '三種遊戲怎麼贏？',
    question: 'How do you win?',
    direction: '老師依序念飛行棋、圍棋、西洋棋。孩子用手指投票：1 先到終點，2 圍出地盤，3 讓對手的王無法解圍。',
    answer: '<ol class="opening-goals"><li><strong>飛行棋</strong>　設法先讓自己的棋子到終點。</li><li><strong>圍棋 <span lang="en">Go</span></strong>　用棋子圍出地盤。</li><li><strong>西洋棋 <span lang="en">chess</span></strong>　想辦法將死對手的王。</li></ol>',
    teacher: '這三種是從孩子玩過的棋挑出的比較例子。每次先投票，再請一人說理由。最後拿起一枚王問：那我們真的會把王拿下棋盤嗎？',
  },
  {
    title: '國王是哪一枚？',
    question: 'Which one is the king?',
    direction: '這是開局的樣子，兩邊各有十六枚棋。找出兩位國王，他們頭上有十字架。',
    answer: '<p><strong>國王站在 e1 和 e8，兩邊正好面對面。</strong></p><p>國王被攻擊，又逃不掉，就叫 <strong lang="en">checkmate</strong>（將死），這一盤就輸了。所以大家都要保護國王。</p>',
    teacher: '桌上最高、頭上有十字架的是國王，旁邊戴皇冠的是皇后。今天只要知道國王逃不掉就輸了，怎麼判斷將死留到第 4 堂。',
  },
  {
    title: 'd6 在哪裡？',
    question: 'Where is d6?',
    direction: '先在最下面找到 d，再往上數到 6。找到了，用手指著它。',
    answer: '<p><strong>先看下面的英文字，再看旁邊的數字。</strong></p><p>兩人輪流報一格，請對方指出來。</p><p>今天先認識三位幫手：車、主教、皇后。每桌拿一枚車，準備送貨。</p>',
    teacher: '每一格都有名字，先說英文字，再說數字。帶全班找一次 d6：在最下面找到 d，往上數到 6。再讓兩人輪流報一格，請對方指出來，每人兩次。棋盤上沒印座標，就用粉筆寫在邊上。',
  },
];

// 座標寫在棋盤外側，第一次學的孩子才找得到 d6。
const label = list => list.map(name => `<i>${name}</i>`).join('');
export const labelled = board => `<div class="board-names" aria-hidden="true"><div>${label([8, 7, 6, 5, 4, 3, 2, 1])}</div>${board}<div>${label([...'abcdefgh'])}</div></div>`;

export const startBoard = { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' };
const startLabel = '開局的棋盤，白王在 e1，黑王在 e8';

export function renderOpening(diagram) {
  return [
    '<section class="panel page-section lesson-opening" id="bilingual-opening" tabindex="-1" aria-labelledby="bilingual-title">',
    '<h2 id="bilingual-title">引起動機｜雙語破冰</h2>',
    '<p>舉手聊棋、一起說 chess，再到開局的棋盤上找出兩位國王，最後學會找座標。</p>',
    '<button type="button" class="button" data-opening="open">開啟破冰投影</button>',
    '<details class="timing-notes"><summary>無投影口語版與擺棋</summary>',
    '<ol class="opening-script">' + prompts.map(({ title, teacher }) => '<li><strong>' + title + '</strong><p>' + teacher + '</p></li>').join('') + '</ol>',
    '<p class="opening-setup">沒有投影時，把棋子全部倒在桌上，請每桌找出兩位國王。</p>',
    '<p class="sources"><a href="https://www.wxf-xiangqi.org/images/xiangqi-intro/xiangqi-introduction-for-wxf.pdf#page=1" target="_blank" rel="noopener">世界象棋聯盟</a> <a href="https://intergofed.org/about-go/" target="_blank" rel="noopener">國際圍棋聯盟</a> <a href="https://handbook.fide.com/chapter/E012023" target="_blank" rel="noopener">FIDE 棋規</a> <a href="https://www.britishmuseum.org/sites/default/files/2023-12/The_British_Museum_Puzzle_Book_Worksheet.pdf" target="_blank" rel="noopener">大英博物館古棋圖</a></p>',
    '</details>',
    '<dialog class="opening-dialog" aria-labelledby="opening-prompt-title">',
    '<div class="opening-top"><p class="meta" data-opening-progress></p><form method="dialog"><button class="button button-outline" type="submit">結束投影</button></form></div>',
    '<div data-opening-prompt></div>',
    '<div class="button-row opening-controls">',
    '<button class="button button-outline" type="button" data-opening="previous">上一題</button>',
    '<button class="button" type="button" data-opening="reveal" aria-controls="opening-answer" aria-expanded="false">聽完再揭曉</button>',
    '<button class="button button-outline" type="button" data-opening="next">下一題</button>',
    '</div>',
    '</dialog></section>',
  ].join('');
}

export function activateOpening(section, diagram) {
  const dialog = section.querySelector('dialog');
  const body = dialog.querySelector('[data-opening-prompt]');
  const reveal = dialog.querySelector('[data-opening="reveal"]');
  const navigation = {
    previous: dialog.querySelector('[data-opening="previous"]'),
    next: dialog.querySelector('[data-opening="next"]'),
  };
  let index = 0;

  function showPrompt() {
    const { title, question, direction, answer, reveal: name } = prompts[index];
    dialog.querySelector('[data-opening-progress]').textContent = (index + 1) + ' / ' + prompts.length;
    body.innerHTML = '<h3 id="opening-prompt-title" tabindex="-1">' + title + '</h3>' +
      '<p class="opening-question" lang="en">' + question + '</p><p>' + direction + '</p>' +
      (index > 2 ? '<figure class="opening-board" aria-label="' + startLabel + '">' + labelled(diagram(startBoard)) + '</figure>' : '') +
      '<div class="opening-answer" id="opening-answer" role="status" hidden>' + answer + '</div>';
    reveal.setAttribute('aria-expanded', 'false');
    reveal.textContent = name || '聽完再揭曉';
    navigation.previous.disabled = index === 0;
    navigation.next.textContent = index === prompts.length - 1 ? '開始摸棋' : '下一題';
    body.querySelector('h3').focus();
  }

  section.addEventListener('click', (event) => {
    const action = event.target.closest('[data-opening]')?.dataset.opening;
    if (action === 'open') {
      index = 0;
      dialog.showModal();
      showPrompt();
    } else if (action === 'reveal') {
      const answer = body.querySelector('#opening-answer');
      answer.hidden = !answer.hidden;
      reveal.setAttribute('aria-expanded', String(!answer.hidden));
      reveal.textContent = answer.hidden ? prompts[index].reveal || '聽完再揭曉' : '收起答案';
    } else if (action === 'previous' && index > 0) {
      index -= 1;
      showPrompt();
    } else if (action === 'next') {
      if (index === prompts.length - 1) {
        dialog.close();
        document.querySelector('#flow').focus();
        return;
      }
      index += 1;
      showPrompt();
    }
  });
}
