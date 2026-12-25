import { startTour } from './3d/tour.js?v=welcome-1';

// Each page binds its own controls after rendering. Only guided links carry
// the suffix to the next page. Ordinary lesson URLs never start the tour.
export function practiceSteps(page) {
  const step = (target,title,text,extra) => ({target,title,text,group:'楊洋老師',...extra});
  switch (page) {
    case 'home': return [
      step('.gate-destinations a[href="#overview"]','跟我備一堂課',
        '先點「準備一堂課」。另外兩張圖能帶你示範走棋、講故事。',{link:true}),
    ];
    case 'overview': return [
      step('.lesson-grid a[href="#lesson-1"]','選第一堂「棋盤送貨員」',
        '點亮框裡的棋盤。下方的進度條會記住你在這台裝置勾好的備課清單。',{link:true}),
    ];
    case 'lesson-1': return [
      step('.lesson-heading [data-section="demo-visual"]','先看白車怎麼走',
        '點「看棋步示範」。上課時，可以先讓孩子猜白車能不能直走到另一個亮格。'),
      step('[data-demo="1"] [data-demo-action="next"]','換你示範了',
        '點「下一步」，讓白車把貨送到亮格。',{below:true}),
      step('[data-demo="1"] .demo-board-wrap','白車送到了！',
        '車能沿直線走。現在可以追問孩子：「如果路上多了一枚棋，還能直接過去嗎？」',
        {info:true, nextLabel:'接著選教室 →'}),
      step('#flow a[href="#live/1"]','這堂課要怎麼安排？',
        '這裡能依課長、年級和人數排時間。先點「選教室與列印帶課單」。',
        {link:true}),
    ];
    case 'live': return [
      step('.lc-settings .lc-track','選一下你的教室',
        '有投影機或電視就點「大螢幕」。用實體棋盤帶課，可以點「只有黑板」。',
        {choices:'button'}),
      step('.lc-start','準備好了！','按「開始上課」投影，或完成導覽，留在這裡調整設定。',
        {optional:true, nextLabel:'完成導覽', more:true}),
    ];
    default: return [];
  }
}

export function practice(app, page) {
  const steps = practiceSteps(page);
  const first = {home:1,overview:2,'lesson-1':3,live:7}[page];
  const links = [];
  for (const [i,step] of steps.entries()) {
    step.progress = `${first+i} / 8`;
    if (step.link) {
      const link = app.querySelector(step.target);
      const original = link.getAttribute('href');
      links.push([link,original]);
      link.setAttribute('href',original+'/practice');
      step.target = step.target.replace(original,original+'/practice');
    }
    step.before = () => {
      if (step.more && app.querySelector('[data-track="board"][aria-pressed="true"]')) {
        step.target = '.lc-settings .lc-print';
        step.text = '按「列印帶課單」印出紙本，或完成導覽，留在這裡調整設定。';
      }
      // Keep the diagram visible alongside its own next-step button.
      const index = first+i;
      const anchor = index===4 ? '[data-demo="1"]' : step.target;
      const nearTop = (index===1 && innerHeight<490) || (index===7 && innerHeight<410) || (index===4 && innerWidth<641) ||
        (index===5 && innerWidth<641 && innerHeight<635);
      app.querySelector(anchor)?.scrollIntoView({block:nearTop?'start':'center',behavior:'instant'});
      if (nearTop) window.scrollBy(0,-18);
      if (index===6) window.scrollBy(0,-Math.round(innerHeight*.1));
    };
  }
  const route = location.hash;
  return startTour(steps, {mentor:true, onExit() {
    for (const [link,href] of links) link.setAttribute('href',href);
    if (location.hash===route) history.replaceState(history.state,'',route.replace(/\/practice$/,''));
  }});
}
