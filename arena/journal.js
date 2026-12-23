import {levels,levelOf,num} from './levels.js?v=7';
import {companionName} from './companions.js?v=night-1';
import {icon} from './art.js?v=6';
import {dayLimit} from './passport.js?v=2';
import {lessons} from '../course.js?v=night-1';
import {recaps} from '../lesson-recap.js?v=night-1';

export function today(date=new Date()){
  return [date.getFullYear(),num(date.getMonth()+1),num(date.getDate())].join('-');
}

const face=l=>`<img class="portrait" alt="" src="art/face-${l.art}.webp">`;

export function partyPage(party,rival){
  return `${party.count===10?'<div class="hint"><strong>終章　·　黎明再臨</strong><p>十位夥伴把棋子放回鐘下。第十聲響起，第一束陽光越過村莊，橘貓把披風甩上肩。「明天，換我們來守這座鐘樓吧！」</p></div>':''}
    <p>打贏一場正式對戰就能招募對手。選一位同行，輪到你走棋時，他會給你觀察局面的提示。</p>
    <p>在獲勝的對局裡真的用出他的棋招，就能敲響他的鐘聲印記。目前 ${party.seals} / 10。</p>
    <div class="team-list">${levels.slice().sort((a,b)=>Number(party.has(b.id))-Number(party.has(a.id))).map(l=>{
      const active=party.active===l.id;
      const unlocked=party.has(l.id);
      const waiting=rival===l.id;
      return `<div class="teammate ${unlocked?'unlocked':''}">
        ${face(l)}
        <div><strong>${companionName(l.id)}</strong><small>${l.skill}</small>
          ${unlocked?`<small class="bell-line ${party.sealed(l.id)?'rung':''}">${icon('bell')}${party.sealed(l.id)?'鐘聲印記已敲響':'印記：'+l.seal}</small>`:''}</div>
        ${unlocked?`<button class="btn ${active?'gold':''}" data-ally="${active?0:l.id}" aria-label="${active?'休息':'帶上'}${companionName(l.id)}" ${waiting&&!active?'disabled':''}>${waiting&&!active?'對戰中':active?'休息':'同行'}</button>`:
          `<small>打贏第 ${l.id} 關</small>`}
      </div>`;
    }).join('')}</div>`;
}

const pct=(n,d)=>d?Math.round(100*n/d)+'%':'—';
const results={win:'勝',loss:'負',draw:'和'};
function recentChart(recent,shelf){
  return `<div class="last-ten" style="--count:${recent.length}" aria-label="最近十局的好棋率">${recent.map(r=>{
    const tag=shelf.some(e=>e.id===r.id)?'button':'div';
    const rate=pct(r.good,r.moves);
    return `<${tag} class="result-bar ${r.result}" ${tag==='button'?'data-open="'+r.id+'"':''} title="第 ${r.level} 級 · ${results[r.result]} · 好棋率 ${rate}">
      <small>${rate}</small><i><b style="height:${r.moves?rate:'0'}"></b></i>
      <strong>${results[r.result]}</strong><small>Lv.${r.level}</small>
    </${tag}>`;
  }).join('')}</div>`;
}

// 上課的題目和遠征放在同一個網站，家長在這裡一次看完。
export function lessonProgress(db=globalThis.localStorage){
  let ids=[];
  try{const saved=JSON.parse(db.getItem('chess-explorers:completed:v1'));if(Array.isArray(saved))ids=saved}catch{/* 讀不到就當作還沒開始 */}
  const has=new Set(ids),all=lessons.flatMap(l=>l.exercises);
  const finished=lessons.filter(l=>l.exercises.every(id=>has.has(id)));
  return {done:all.filter(id=>has.has(id)).length,total:all.length,finished,next:lessons.find(l=>!finished.includes(l))};
}

// 家長不一定會下棋。用幾句話說：會了什麼、接著練什麼、在家可以問什麼。
export function familyNote(s,party,course={done:0}){
  if(!s.games&&!course.done)return '';
  const used=levels.filter(l=>party.sealed(l.id)).slice(-3).map(l=>l.skill);
  const beaten=s.levels.filter(r=>r.wins).at(-1);
  const learned=used.length?[used.join('、'),'在贏的對局裡真的用出來過。']:
    beaten?['打贏第 '+beaten.level+' 關','下一步是把這一關的棋招用出來。']:
    s.games&&['下完 '+s.games+' 局棋','還沒贏也沒關係，每一局都能找到要練的地方。'];
  const weak=s.mistakes.find(m=>m.unsolved)||s.mistakes[0];
  const next=levels.find(l=>!party.sealed(l.id));
  const last=course.finished?.at(-1);
  const practice=weak?[weak.practice,'提醒孩子：'+weak.tip]:course.done&&course.next?['第 '+course.next.number+' 堂　'+course.next.title,'<a class="text-link" href="../">回課程接著做</a>']:next?[next.skill,'提醒孩子：'+next.mission]:['十種棋招都用過了','找真人對手，下一盤完整的棋。'];
  const ask=weak?weak.ask:last?recaps[last.number].parent[1]:'今天哪一步你最得意？走給我看好嗎？';
  const row=(label,[title,detail])=>`<div><dt>${label}</dt><dd><strong>${title}</strong>${detail?'<span>'+detail+'</span>':''}</dd></div>`;
  return `<section class="family"><h2>給家長看</h2><dl>
    ${course.done?row('上課練習',['過關 '+course.done+' / '+course.total+' 題',course.finished.length===lessons.length?'八堂都完成了！':last?'第 '+course.finished.map(l=>l.number).join('、')+' 堂全部完成。':'做完一堂，這裡就會記下來。']):''}${learned?row(used.length?'已經會用':'下棋',learned):''}${row('接著練',practice)}${row('在家可以問',['「'+ask+'」',(!weak&&last?'參考答案：'+recaps[last.number].parent[2]+'<br>':'')+'不會下棋也能問，請孩子擺給你看。'])}</dl></section>`;
}

export function journal(s,party,shelf,course){
  const headline=s.games?'你已經完成 '+s.games+' 局遠征':'你的第一筆戰績，從一場對戰開始。';
  const metric=(label,value,sub)=>`<div><small>${label}</small><b>${value}</b><span>${sub}</span></div>`;
  return `<section class="journal">
    <div class="log-title">
      <div><div class="realm">${icon('chart')}遠征手札</div><h1>成長紀錄</h1><p>${headline}</p></div>
      <button class="btn gold" data-do="daily">${icon(s.today?'check':'sun')}${s.today?'今日已完成':'每日挑戰'}${icon('right')}</button>
    </div>
    ${s.saved?'':'<p class="alarm">目前無法儲存，請留意關閉分頁後可能會失去進度。</p>'}
    ${familyNote(s,party,course)}
    <div class="ledger">
      ${s.games&&s.games<5?metric('下過的棋',s.games+' 局',s.wins+' 勝 · '+s.draws+' 和 · '+s.losses+' 負　下滿 5 局再算勝率'):metric('對戰勝率',pct(s.wins,s.games),s.wins+' 勝 · '+s.draws+' 和 · '+s.losses+' 負')}
      ${s.moves&&s.analyzed<5?metric('好棋（電腦估算）',s.good+' 手','覆盤滿 5 局再算比率'):metric('好棋率（電腦估算）',pct(s.good,s.moves),s.moves?s.good+' 手好棋 / '+s.moves+' 手':'等待第一次覆盤')}
      ${metric('每日連續過關',s.streak+' 天','共完成 '+s.days+' 天')}
      ${metric('招募夥伴',party.count+' / 10',party.count?'鐘聲印記 '+party.seals+' / 10':'打贏就能邀請')}
    </div>
    <div class="panels">
      <div class="log-column">
        <section><div class="log-row"><h2>最近十局</h2><button class="text-link" data-do="history">對局紀錄 ›</button></div>
        ${s.recent.length?recentChart(s.recent,shelf)+'<p>由左到右是每局的好棋率。點選保留的對局就能覆盤，橫線表示還沒有分析數據。</p>':
        '<p>完成對戰後，這裡會依序顯示每一局的結果和好棋率。</p><button class="btn" data-do="home">選個對手</button>'}
        <div id="auto-state" role="status"></div>
        </section>
        <section><div class="log-row"><h2>常犯錯誤</h2>${s.mistakes.length?'<button class="btn gold" data-drill="all">弱點特訓</button>':''}</div>
          ${s.mistakes.map(m=>`<div class="topic">
            <div><strong>${m.label}　<em>${m.count} 次</em></strong><p>${m.tip}</p></div>
            <button class="btn" data-drill="${m.key}">${m.unsolved?'練這題':'再練習'}</button></div>`).join('')||
            `<p>${s.analyzed?'這些走法暫時沒有需要特訓的地方，挑戰下一位對手吧！':'覆盤後，這裡會用你自己的棋局出題。'+(s.today?'今天的挑戰完成了，去下一盤吧！':'還沒有錯題？先試試今天的挑戰。')}</p>
            ${s.today?`<button class="btn" data-do="home">${icon('swords')}選個對手</button>`:`<button class="btn" data-do="daily">${icon('sun')}去解每日挑戰</button>`}`}
        </section>
      </div>
      <section><div class="log-row"><h2>各關戰績</h2><button class="text-link" data-do="party">遠征夥伴 ›</button></div>
        <div class="match-line labels"><span>難度</span><span>勝</span><span>和</span><span>負</span></div>
        ${s.levels.map(r=>{
          const l=levelOf(r.level);
          return `<button class="match-line" data-challenge="${l.id}"><span>${face(l)} <small>${num(l.id)}</small> ${l.title}</span>
            <b>${r.wins}</b><b>${r.draws}</b><b>${r.losses}</b>${icon('right')}</button>`;
        }).join('')}
        ${party.has(10)?`<p class="achieved"><strong>${party.defeatedAwakened?'已擊敗覺醒魔王':'覺醒魔王已解鎖'}</strong><br>覺醒戰不計入主線統計。到「對局紀錄」就能覆盤。</p>`:''}
      </section>
    </div>
    <section class="passport">
      <div><h2>換裝置繼續</h2>
      <p>用遠征密碼帶走夥伴、鐘聲印記和各關戰績。每日挑戰可帶走最近 ${dayLimit} 次的過關日期。棋譜和錯題留在原裝置。</p></div>
      <div class="row"><button class="btn" data-do="passport">${icon('save')}取得遠征密碼</button>
      <button class="btn" data-do="passportEnter">${icon('right')}輸入遠征密碼</button></div>
    </section>
    <p class="fine">資料只保存在這台裝置的瀏覽器。戰績依對戰難度統計，含認輸，不含重試或練習。好棋率和錯題採最近 ${s.analyzed} 局覆盤中你走的棋（上限 100 局，含未完局），「最佳一手」「漂亮好棋」「穩穩走」都算好棋。雙方差距已經很大時，不影響勝負的棋步標成「勝負已明」，不列入計算。好棋率由電腦估算，同一局再算一次可能差幾個百分點。看長期的變化就好，不代表正式棋力積分。</p>
  </section>`;
}

const carryRules='每關的勝、和、負場數分別取較大的數字。例如同一關在平板上有 2 勝，電腦上有 3 勝，搬家後保留 3 勝，不會加成 5 勝。';

export function passportPage(code){
  return `<p>複製密碼或拍照。在另一台裝置打開棋境遠征，到「成長紀錄」輸入，就能接著玩。</p>
    <output class="code" aria-label="遠征密碼">${code}</output>
    <div class="end-buttons"><button class="btn gold" data-do="passportCopy">${icon('save')}複製密碼</button>
    <button class="btn" data-do="dismiss">完成</button></div>
    <p class="fine">${carryRules}</p>
    <p class="fine">密碼只記到現在為止。換裝置前，記得再取得一次最新的密碼。</p>`;
}
export function passportEntry(){
  return `<p>輸入另一台裝置的遠征密碼。夥伴和印記會合併。每日挑戰可帶走最近 ${dayLimit} 次的過關日期。棋譜和錯題留在原裝置。</p>
    <p>${carryRules}</p>
    <input class="code-field" aria-label="遠征密碼" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例如 04G2H-…">
    <p class="code-error" role="alert"></p>
    <div class="end-buttons"><button class="btn gold" data-do="passportApply">${icon('right')}接續遠征</button>
    <button class="btn" data-do="dismiss">取消</button></div>`;
}
