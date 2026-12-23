import test from 'node:test';
import assert from 'node:assert/strict';

// 棋盤預設：先用好認的 2D，3D 由孩子自己決定。
async function viewWith({ stored = null, still = false, flatOnly = false } = {}) {
  const items = new Map(stored ? [['chess-odyssey:board', stored]] : []);
  globalThis.matchMedia = () => ({ matches: still });
  const { createView } = await import('../arena/view.js');
  return createView({
    tap() {}, toast() {}, flatOnly,
    storage: { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) },
  });
}
const pressed = (view) => /data-view="3d"[^>]*aria-pressed="true"/.test(view.buttons());

test('沒選過棋盤的人一律先用 2D，過關只送上邀請，不會自動換', async () => {
  const view = await viewWith();
  assert.equal(pressed(view), false);
  assert.equal(view.offer(), true);
  assert.equal(pressed(view), false);
});

test('選過就照選擇，也不再邀請', async () => {
  for (const stored of ['2d', '3d']) {
    const view = await viewWith({ stored });
    assert.equal(pressed(view), stored === '3d');
    assert.equal(view.offer(), false);
  }
});

test('關閉動態效果或示範棋盤不邀請 3D', async () => {
  assert.equal((await viewWith({ still: true })).offer(), false);
  const flat = await viewWith({ stored: '3d', flatOnly: true });
  assert.equal(pressed(flat), false);
  assert.equal(flat.offer(), false);
});
