const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, openPage } = require('./helpers.cjs');
let browser, page;
before(async () => { browser = await launch(); });
afterEach(async () => { await page?.close(); });
after(async () => { await browser?.close(); });

const chat = '<div class="chat active"><div class="bubbles-inner">' +
  '<div class="bubble"><video src="/one.mp4"></video></div>' +
  '<div class="bubble"><video src="/two.mp4"></video></div></div></div>';
const start = async () => {
  await page.locator('.batch-open').click();
  assert.equal(await page.locator('.batch-browser, .tel-destination').count(), 0);
  await page.locator('.batch-folder').click();
};
const done = async n => page.waitForFunction(n => {
  const p = document.querySelector('#tel-bulk progress');
  return p.value === n && !p.parentElement.hidden;
}, n, { timeout: 12000 });

test('two groups prompt once each and singles between them never use either folder', async () => {
  page = await openPage(browser, chat, '/k/', { beforeScript: () => {
    window.showDirectoryPicker = async options => {
      if (options.mode !== 'readwrite') throw Error('Missing write access');
      const root = await navigator.storage.getDirectory();
      return root.getDirectoryHandle('group-' + (++picked), { create: true });
    };
  }});
  for (let i = 1; i <= 2; i++) {
    await start();
    await done(2);
    await page.locator('.batch-close').click();
    await page.evaluate(() => downloads.video('/single.mp4'));
    const actual = await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('group-' + picked);
      const names = [];
      for await (const name of dir.keys()) names.push(name);
      return [picked, names.sort(), saved.length, errors];
    });
    assert.deepEqual(actual, [i, ['one.mp4', 'two.mp4'], i, []]);
  }
});

test('cancelling or denying a group picker does not start any requests and allows a new choice', async () => {
  page = await openPage(browser, chat);
  await page.evaluate(() => {
    window.showDirectoryPicker = () => {
      picked++;
      if (picked < 3) throw new DOMException('blocked', picked === 1 ? 'AbortError' : 'NotAllowedError');
      return makeDirectory();
    };
  });
  await start();
  await page.locator('.batch-folder').click();
  assert.deepEqual(await page.evaluate(() => [requests.length, picked]), [0, 2]);
  assert.ok(await page.locator('.batch-error').isVisible());
  await page.locator('.batch-folder').click();
  await done(2);
  assert.deepEqual(await page.evaluate(() => [requests.length, picked]), [2, 3]);
});

test('a failure at the start of 140 items can be retried without double counting or a second picker', async () => {
  const rows = Array.from({length: 140}, (_,i) => `<div class="bubble"><video src="/film-${i}.mp4"></video></div>`).join('');
  page = await openPage(browser, `<div class="chat active"><div class="bubbles-inner">${rows}</div></div>`, '/k/', {locale:'tr-TR'});
  await page.evaluate(() => {
    window.attempts = 0;
    fetch = async url => {
      if (url.endsWith('/film-0.mp4') && ++attempts < 3) return response('video/mp4', null, 'bad', 500);
      return response('video/mp4', 'bytes 0-2/3');
    };
  });
  await start();
  await done(140);
  const result = page.locator('.batch-result');
  assert.equal(await result.innerText(), '139 kaydedildi · 1 hata · 0 iptal');
  assert.equal(await page.locator('.tel-task').first().getAttribute('data-state'), 'failed');
  const retry = page.locator('.tel-task[data-state=failed] [data-action=retry]');
  await retry.click();
  await done(140);
  assert.equal(await result.innerText(), '139 kaydedildi · 1 hata · 0 iptal');
  await retry.click();
  await done(140);
  assert.equal(await result.innerText(), '140 kaydedildi · 0 hata · 0 iptal');
  assert.equal(await page.locator('.batch-done').innerText(), '140 / 140');
  assert.deepEqual(await page.evaluate(() => [picked, attempts, saved.length, saved.at(-1).name]), [1,3,140,'film-0.mp4']);
  await page.locator('.tel-clear').click();
  assert.equal(await page.locator('.tel-task').count(), 0);
  assert.equal(await page.evaluate(() => saved.length), 140);
});

test('retrying an older group keeps its original filename and folder, leaving the latest group summary unchanged', async () => {
  page = await openPage(browser, chat);
  await page.evaluate(() => {
    window.showDirectoryPicker = async () => {
      const root = await navigator.storage.getDirectory();
      return root.getDirectoryHandle('batch-' + (++picked), { create: true });
    };
    window.attempt = 0;
    fetch = async url => url.endsWith('two.mp4') && ++attempt === 1 ?
      response('video/mp4', null, 'error', 500) : response('video/mp4', 'bytes 0-2/3');
  });
  await start();
  await done(2);
  await page.locator('.batch-close').click();
  await start();
  await done(2);
  await page.locator('.tel-task[data-state=failed] [data-action=retry]').click();
  await page.waitForFunction(() => document.querySelectorAll('.tel-task[data-state=completed]').length === 4);
  assert.equal(await page.locator('.batch-result').textContent(), '2 saved · 0 failed · 0 cancelled');
  const result = await page.evaluate(async () => {
    const folders = [];
    for await (const [name,dir] of await navigator.storage.getDirectory()) {
      const files = [];
      for await (const file of dir.keys()) files.push(file);
      folders.push([name, files.sort()]);
    }
    return [picked, folders.sort()];
  });
  const expected = ['one.mp4', 'two.mp4'];
  assert.deepEqual(result, [2, [['batch-1', expected], ['batch-2', expected]]]);
});

test('progress rows stay above saved files and clearing saved history preserves ongoing jobs', async () => {
  page = await openPage(browser, chat);
  await page.evaluate(() => {
    window.resolveVideo = {};
    fetch = url => new Promise(resolve => {
      resolveVideo[url.split('/').pop()] = () => resolve(response('video/mp4', 'bytes 0-2/3'));
    });
  });
  await start();
  await page.evaluate(() => resolveVideo['one.mp4']());
  await page.waitForSelector('[data-state=completed]');
  const states = () => page.locator('.tel-task').evaluateAll(nodes => nodes.map(node => node.dataset.state));
  assert.deepEqual(await states(), ['downloading', 'completed']);
  await page.locator('.tel-clear').click();
  assert.deepEqual(await states(), ['downloading']);
  await page.evaluate(() => resolveVideo['two.mp4']());
  await done(2);
  assert.deepEqual(await page.evaluate(() => [picked, saved.length, errors]), [1, 2, []]);
});

test('clear excludes old chat videos across scans, new ones appear, rescan restores the loaded set', async () => {
  page = await openPage(browser, chat, '/k/', { locale: 'tr-TR' });
  await page.locator('.batch-open').click();
  const clear = page.locator('.batch-clear');
  assert.equal(await clear.innerText(), 'Temizle');
  await clear.click();
  await page.evaluate(() => { refresh(); refresh(); });
  assert.equal(await page.locator('.batch-list input').count(), 0);
  assert.ok(await page.locator('.batch-folder').isDisabled());
  await page.evaluate(() => {
    document.querySelector('.bubbles-inner').insertAdjacentHTML('beforeend', '<div class="bubble"><video src="/three.mp4"></video></div>');
    refresh();
  });
  assert.deepEqual(await page.locator('.batch-name b').allTextContents(), ['three.mp4']);
  await clear.click();
  assert.equal(await clear.innerText(), 'Yeniden tara');
  await clear.click();
  assert.equal(await page.locator('.batch-list input').count(), 3);
  assert.deepEqual(await page.evaluate(() => [requests.length, picked]), [0, 0]);
});
