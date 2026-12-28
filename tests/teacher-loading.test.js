import test from 'node:test';
import assert from 'node:assert/strict';
import { startWelcome, portalBrand } from '../teacher/welcome.js';
import { renderChapter } from '../teacher/chapter-zero.js';
import { prepare } from '../teacher/sections.js';

test('直接進封面與從備課站回封面顯示相同班型，網址優先於上次的課長', () => {
  const app = { querySelector: () => null };
  globalThis.document = { body:{classList:{add(){}}}, querySelector:()=>({}) };
  globalThis.window = { addEventListener(){}, removeEventListener(){} };
  globalThis.localStorage = { getItem: () => '{"duration":90}' };
  try {
    for (const [search,count,duration] of [['',8,90],['?plan=5x60',5,60],['?plan=8x60',8,60],['?plan=5x90',5,90]]) {
      globalThis.location = {search};
      const stop = startWelcome(app);
      assert.equal(app.innerHTML, renderChapter('welcome',portalBrand(false),null,{count,duration}));
      stop();
    }
  } finally {
    for (const name of ['location','localStorage','document','window']) delete globalThis[name];
  }
});

test('快速切課共用已載入的樣式，失敗可以重試，不會載入故事庫或列印樣式', async () => {
  const fetched = [];
  let failFirst = true;
  const links = ['main','lesson-1 live','stories','live'].map(name => ({
    dataset:{for:name,src:name+'.css'},
    removeAttribute(){},
    set href(url) {
      fetched.push(url);
      queueMicrotask(() => {
        if (name==='lesson-1 live' && failFirst) { failFirst=false; this.onerror(); }
        else this.onload();
      });
    },
  }));
  globalThis.document = {querySelectorAll:()=>links};
  try {
    const one = prepare('lesson-1');
    assert.equal(prepare('lesson-1'),one);
    await assert.rejects(one);
    await Promise.all([prepare('overview'),prepare('lesson-1'),prepare('lesson-2')]);
    assert.deepEqual(fetched, ['main.css','lesson-1 live.css','lesson-1 live.css']);
  } finally {
    delete globalThis.document;
  }
});
