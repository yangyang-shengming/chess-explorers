export const prompts = [
  {
    title: '玩過哪些棋？',
    question: 'Have you played chess?',
    direction: '請看過西洋棋的人舉手。玩過象棋、圍棋或飛行棋的，也說一個你記得的玩法。',
    answer: '<p><strong lang="en">chess · C-H-E-S-S</strong>　西洋棋</p><p>一起說一次 <span lang="en">chess</span>。再請一位同學用手指比出自己玩過的棋是怎麼擺的。</p>',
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
    title: '哪一局的王還有解？',
    question: 'Can the king get out of check?',
    direction: '兩局都輪到黑方。先投票 A 或 B，再請一組到桌上實擺，試著幫黑王走一步。',
    answer: '<p><strong>B 局還有解。</strong> 黑王可以吃掉 g7 的白后。A 局的白王護住了白后，黑王也找不到安全格，所以已經將死。</p><p>王正被攻擊，而且所有合法走法都無法解圍，就是 <strong lang="en">checkmate</strong>（將死）。對局在這裡結束，王留在棋盤上。</p><p>換你們試。每桌拿一枚車，先指給同桌看你想走哪一條直線。</p>',
    teacher: '先讓孩子看同樣三枚棋怎麼因為白王位置不同而改變結果。一般遇到將軍時，可以看看能不能移王、擋住攻擊或吃掉攻擊棋，前提是王走完仍安全。收束時把王留在盤上，再請每桌拿出車，試著走一條直線。',
  },
];

export const comparePositions = [
  { label: 'A 局', fen: '7k/6Q1/5K2/8/8/8/8/8 b - - 0 1', pieces: '白王 f6、白后 g7、黑王 h8' },
  { label: 'B 局', fen: '7k/6Q1/4K3/8/8/8/8/8 b - - 0 1', pieces: '白王 e6、白后 g7、黑王 h8' },
];

function boards(diagram) {
  return '<div class="opening-boards">' + comparePositions.map(({ label, fen, pieces }) =>
    '<figure aria-label="' + label + '，' + pieces + '">' + diagram({ fen }) + '<figcaption>' + label + '</figcaption></figure>',
  ).join('') + '</div>';
}

export function renderOpening(diagram) {
  return [
    '<section class="panel page-section lesson-opening" id="bilingual-opening" tabindex="-1" aria-labelledby="bilingual-title">',
    '<h2 id="bilingual-title">引起動機｜雙語破冰</h2>',
    '<p>舉手聊棋、一起說 chess，再用實體棋盤猜哪個王還能脫困。</p>',
    '<button type="button" class="button" data-opening="open">開啟破冰投影</button>',
    '<details class="timing-notes"><summary>無投影口語版與擺棋</summary>',
    '<ol class="opening-script">' + prompts.map(({ title, teacher }) => '<li><strong>' + title + '</strong><p>' + teacher + '</p></li>').join('') + '</ol>',
    '<p class="opening-setup">用黑王 h8、白后 g7。第一局白王 f6，第二局改放 e6，兩局都輪到黑方。</p>',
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
    const { title, question, direction, answer } = prompts[index];
    dialog.querySelector('[data-opening-progress]').textContent = (index + 1) + ' / ' + prompts.length;
    body.innerHTML = '<h3 id="opening-prompt-title" tabindex="-1">' + title + '</h3>' +
      '<p class="opening-question" lang="en">' + question + '</p><p>' + direction + '</p>' +
      (index === prompts.length - 1 ? boards(diagram) : '') +
      '<div class="opening-answer" id="opening-answer" role="status" hidden>' + answer + '</div>';
    reveal.setAttribute('aria-expanded', 'false');
    reveal.textContent = '聽完再揭曉';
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
      reveal.textContent = answer.hidden ? '聽完再揭曉' : '收起答案';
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
