import {exercises} from '../../course.js?v=night-1';

const sample = (fen,from,to,success) => ({
  fen:fen+' w - - 0 1',solution:{from,to},success,
  incomplete:'先試試指定的走法，看看這枚棋怎麼出招。',
});

export const demonstrations = {
  n:exercises.find(p=>p.id==='6B'),
  walk:sample('4k3/8/8/8/8/8/4P3/4K3','e2','e4','白兵從起點衝過 e3，停在 e4。中間和終點都要是空格。'),
  p:sample('7k/8/8/3pp3/3P4/8/8/K7','d4','e5','盾守正前方，劍刺斜前方。白兵吃掉 e5 的黑兵，正前方的 d5 還在。'),
  q:sample('7k/8/5r2/8/8/2Q5/8/K7','c3','f6','白后沿斜線吃掉黑車，接著將軍。'),
  r:sample('7k/8/5b2/8/8/8/5R2/K7','f2','f6','白車沿著 f 線直行，吃掉黑主教。'),
  b:sample('6k1/8/5n2/8/8/2B5/8/K7','c3','f6','白主教沿斜線吃掉黑馬，始終在同色格上。'),
  k:sample('7k/8/8/4p3/3K4/8/8/8','d4','e5','白王吃掉黑兵後，e5 沒有其他黑棋攻擊。'),
};
export const titles={walk:'兩格衝刺',p:'盾劍突擊',n:'飛馬衝鋒',r:'城堡重砲',b:'雷霆裁決',q:'星環光束',k:'王者聖劍'};
