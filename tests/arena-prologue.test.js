import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {levels} from '../arena/levels.js';
import {acts,dawn,entrance,acknowledge,legend,epilogue,examplePage,demonstrate} from '../arena/prologue.js';
import {companionName} from '../arena/companions.js';

test('new readers open the prologue once, existing destinations bypass it and it remains replayable',()=>{
  const entries=new Map();
  const storage={getItem:key=>entries.get(key),setItem:(k,v)=>entries.set(k,v)};
  const route=q=>entrance(new URLSearchParams(q),storage);
  assert.equal(route(''),'prologue');
  assert.equal(route('v=release'),'prologue');
  for(const page of ['daily','growth','story','lobby'])assert.equal(route('page='+page),page);
  assert.equal(route('level=10'),'lobby');
  assert.equal(entries.size,0);
  acknowledge(storage);
  assert.equal(route(''),'lobby');
  assert.equal(route('page=prologue'),'prologue');
  assert.equal(route('page=guide'),'guide');
  assert.equal(route('page=story&level=7'),'story');
  const locked={getItem(){throw Error()},setItem(){throw Error()}};
  assert.doesNotThrow(()=>acknowledge(locked));
  assert.equal(entrance(new URLSearchParams(),locked),'prologue');
  assert.equal(entrance(new URLSearchParams('level=5'),null),'lobby');
});

test('the bell invites a tap, then each character points to the next, even before any wins',()=>{
  const party={has:()=>false,sealed:()=>false,count:0};
  assert.deepEqual(acts.map(a=>a.action),['敲響大鐘','誰在敲門？','翻開第一章']);
  assert.match(legend(0,party),/data-do="guide"/);
  const intro=legend(0,party,true);
  assert.match(intro,/data-cinema="advance"/);
  assert.equal((intro.match(/data-act="/g)||[]).length,3);
  for(const {id} of levels){
    const text=legend(id,party,true);
    const lights=[...text.matchAll(/data-chapter="(\d+)"\s+class="beacon"/g)].map(m=>+m[1]);
    assert.deepEqual(lights,id===10?[]:[id+1]);
    if(id<10)assert.ok(text.includes('點發光的「'+companionName(id+1)+'」'));
    else assert.match(text,/data-do="ending"/);
    assert.equal(text.includes('data-do="tryMove"'),id===1);
  }
  // 還沒有夥伴時，大按鈕帶孩子走第一步；有夥伴後改回挑戰本關。
  const main=text=>/class="play" data-do="(\w+)"/.exec(text)[1];
  assert.equal(main(legend(1,party)),'tryMove');
  assert.match(legend(1,party),/data-do="play"/);
  assert.equal(main(legend(2,party)),'play');
  const locked=epilogue(party);
  assert.match(locked,/第十聲還沒響/);
  assert.match(locked,/夥伴 0 \/ 10/);
  assert.match(locked,/data-challenge="1"/);
  assert.doesNotMatch(locked,/黎明再臨|將死！/);
  assert.match(legend(10,party),/終章還鎖著/);
  const nine={has:id=>id!==4,sealed:()=>false,count:9};
  assert.match(epilogue(nine),/data-challenge="4"/);
  const full={has:()=>true,sealed:id=>id===5,count:10};
  assert.match(epilogue(full),/黎明再臨/);
  assert.match(legend(10,full),/點「讀終章」/);
  assert.equal((legend(0,full).match(/鐘聲印記已敲響/g)||[]).length,1);
});

test('the prologue shows all ten characters with their real missions, even without a victory',()=>{
  const party={has:id=>id===2,sealed:()=>false,count:1};
  const cover=legend(0,party);
  assert.ok(statSync(new URL('../arena/art/'+dawn.art+'.webp',import.meta.url)).size>0);
  assert.match(cover,/黎明之鐘/);
  assert.equal((cover.match(/class="seal"/g)||[]).length,10);
  assert.equal((cover.match(/已加入隊伍/g)||[]).length,1);
  assert.deepEqual(levels.map(l=>l.skill),['佔領中心','保護棋子','吃子與回吃','王車易位','捉雙','將軍','絕對牽制','控制逃生格','化解威脅','將死']);
  for(const l of levels){
    assert.ok(cover.includes(companionName(l.id)+'，'+l.skill));
    const chapter=legend(l.id,party);
    assert.ok(chapter.includes(l.story)&&chapter.includes(l.mission));
    assert.ok(chapter.includes('data-chapter="'+l.id+'" aria-current="step"'));
    assert.match(chapter,/data-do="example"/);
    assert.match(chapter,/data-do="play"/);
    assert.ok(chapter.includes('data-chapter="'+(l.id-1)+'"'));
    assert.ok(chapter.includes('data-chapter="'+(l.id%10+1)+'"'));
    assert.ok(examplePage(l.id).includes(l.mission));
  }
});

test('the absolute pin shows one real attack and a blocked line to the king, and rewinds',()=>{
  const box={},prompt={},control={dataset:{}};
  const root={querySelector:key=>key==='.sample-board'?box:key==='.sample-line'?prompt:control};
  demonstrate(root,7,false);
  const before=box.innerHTML;
  assert.match(before,/f1 白主教/);
  assert.doesNotMatch(before,/class="advice"/);
  const previous=globalThis.matchMedia;
  globalThis.matchMedia=()=>({matches:true});
  try{demonstrate(root,7,true)}finally{
    if(previous)globalThis.matchMedia=previous;
    else delete globalThis.matchMedia;
  }
  assert.match(box.innerHTML,/b5 白主教/);
  assert.equal((box.innerHTML.match(/class="advice"/g)||[]).length,2);
  assert.equal((box.innerHTML.match(/stroke-dasharray/g)||[]).length,1);
  assert.match(prompt.textContent,/虛線/);
  demonstrate(root,7,false);
  assert.equal(box.innerHTML,before);
});
