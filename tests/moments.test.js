import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const at = (path) => new URL(path, import.meta.url);
const page = readFileSync(at('../teacher/moments.html'), 'utf8');

test('每個狀況都有一句能照著說的話和一件要做的事', () => {
  const rows = page.match(/<article class="mo-row"[\s\S]*?<\/article>/g);
  assert.equal(rows.length, 10);
  rows.forEach((row, i) => {
    assert.ok(row.includes(`id="m${i + 1}"`) && page.includes(`href="#m${i + 1}"`));
    const said = row.match(/<b>先說<\/b>「(.+?)」<\/p>/)[1];
    assert.ok(said.length <= 30, `${said} 太長，現場說不出口`);
    assert.match(row, /<b>再做<\/b>.{10,}/);
  });
});

test('連結的頁面都在，教師入口和每堂小抄都找得到這一頁', () => {
  for (const [, path] of page.matchAll(/(?:src|href)="(\.{1,2}\/[^"#?]*)/g)) assert.ok(existsSync(new URL(path, at('../teacher/moments.html'))), path);
  for (const file of ['portal.js', 'teacher.js']) assert.match(readFileSync(at('../teacher/' + file), 'utf8'), /moments\.html/);
});
