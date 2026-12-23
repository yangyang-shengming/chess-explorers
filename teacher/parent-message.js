import { recaps } from '../lesson-recap.js?v=night-1';
import { firstTime } from './first-time.js?v=night-1';

// 下課後傳給家長的訊息。重點、問題和答案跟學生的過關收尾是同一份，老師可以再改。
export function parentMessage({ number, title }, page) {
  const { parent: [point, ask, answer] } = recaps[number], { home } = firstTime[number];
  return [
    `各位家長好，今天上了西洋棋第 ${number} 堂「${title}」。`,
    `今天學的是${point.replace('這堂的重點是', '')}`,
    `回家可以問：「${ask}」\n參考答案：${answer}`,
    `回家任務：${home.text}\n${new URL(home.href, page).href}`,
  ].join('\n\n');
}
