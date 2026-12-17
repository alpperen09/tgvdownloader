const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, openPage, media } = require('./helpers.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

const chat = (...sources) => `<div id="column-center"><div class="chat active"><div class="bubbles-inner">
  ${sources.map((src, i) => `<div class="bubble" data-mid="${i+1}"><video src="${src}"></video></div>`).join('')}
  </div></div></div>`;
const choose = async () => page.locator('#tel-bulk .batch-open').click({ timeout: 2500 });
const waitDone = async n => page.waitForFunction(
  count => document.querySelector('#tel-bulk progress').value === count, n, { timeout: 4000 });
const rows = '#tel-bulk .batch-list input';

test('only the checkbox changes a video selection, with readable controls under page styles', async () => {
  page = await openPage(browser, chat('/one.mp4', '/two.mp4').replace('<video',
    '<span class="translatable-message">Video açıklaması</span><video'), '/k/', { locale: 'tr-TR' });
  await page.addStyleTag({ content: `
    .primary { color: #8774e1 !important; }
    input[type=checkbox] { display: none !important; opacity: 0; position: absolute; }
  ` });
  await choose();
  const check = page.getByRole('checkbox', { name: 'one.mp4' });
  const folder = page.getByRole('button', { name: 'İndir', exact: true });
  for (const theme of ['', 'night', 'theme-dark']) {
    await page.evaluate(theme => document.documentElement.className = theme, theme);
    await folder.hover();
    assert.deepEqual(await folder.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.color, css.webkitTextFillColor, css.opacity];
    }), ['rgb(255, 255, 255)', 'rgb(255, 255, 255)', '1']);
  }
  assert.ok(await check.isVisible());
  for (const selector of ['.batch-name b', '.batch-name small', '.batch-index', '.batch-row']) {
    await page.locator(selector).first().click();
    assert.ok(await check.isChecked());
  }
  await check.uncheck();
  await page.locator('.batch-name').first().click();
  assert.equal(await check.isChecked(), false);
  assert.equal(await page.locator('.batch-count').textContent(), '2 videodan 1 tanesi seçili');
  await page.locator('.batch-all').check();
  assert.equal(await page.locator(rows + ':checked').count(), 2);
  await page.locator('.batch-all').uncheck();
  assert.ok(await folder.isDisabled());
  assert.deepEqual(await page.evaluate(() => [picked, requests, errors]), [0, [], []]);
});

test('the batch panel stays directly above downloads as the list resizes, folds and clears', async () => {
  page = await openPage(browser, chat(...Array.from({ length: 12 }, (_, i) => `/video-${i}.mp4`)),
    '/k/', { locale: 'tr-TR' });
  await page.evaluate(() => {
    const gate = new Promise(resolve => { window.finish = resolve; });
    window.fetch = async () => { await gate; return response('video/mp4', 'bytes 0-2/3'); };
  });
  const assertStack = async () => {
    const top = await page.locator('#tel-bulk-picker').boundingBox();
    const bottom = await page.locator('#tel-downloader-progress-bar-container').boundingBox();
    assert.equal(top.x, bottom.x);
    assert.equal(top.width, bottom.width);
    const gap = bottom.y - top.y - top.height;
    assert.ok(gap >= 0 && gap <= 12);
    assert.ok(top.y >= 0 && bottom.y + bottom.height <= page.viewportSize().height);
  };
  await choose();
  await page.locator('.batch-folder').click();
  await page.waitForSelector('.tel-task');
  await assertStack();
  await page.setViewportSize({ width: 320, height: 480 });
  await assertStack();
  assert.ok(await page.locator('.tel-task-list').evaluate(list => list.clientHeight < list.scrollHeight));
  await page.locator('.tel-panel-toggle').click();
  await assertStack();
  await page.locator('.tel-panel-toggle').click();
  await page.locator('.tel-settings-toggle').click();
  await assertStack();
  await page.evaluate(() => finish());
  await waitDone(12);
  await assertStack();
  await page.locator('.batch-close').click();
  await choose();
  await assertStack();
  const button = await page.locator('.batch-folder').boundingBox();
  assert.ok(button.y + button.height <= (await page.locator('.tel-panel-heading').boundingBox()).y);
  await page.locator('.tel-clear').click();
  assert.ok(await page.locator('#tel-downloader-progress-bar-container').isHidden());
  assert.ok(await page.locator('.batch-folder').isVisible());
  assert.deepEqual(await page.evaluate(() => errors), []);
});

// Use the browser's real origin-private filesystem in place of a native
// file chooser. The handles and streamed writes are real, no user files.
const useDirectory = async () => {
  window.picked = 0;
  window.dir = await navigator.storage.getDirectory();
  window.showDirectoryPicker = async ({ mode }) => {
    if (mode !== 'readwrite') throw new Error('expected writable directory');
    picked++;
    return dir;
  };
  window.showSaveFilePicker = () => { throw new Error('unexpected individual picker'); };
};

test('WebK accumulates loaded videos, deduplicates and saves only selected sources', async () => {
  page = await openPage(browser, chat('/one.mp4', '/two.mp4', '/one.mp4', 'https://example.org/third.mp4') +
    media('<video src="/two.mp4"></video>') +
    '<div class="avatar"><video src="/outside.mp4"></video></div>', '/k/', { locale: 'tr-TR' });
  await choose();
  assert.equal(await page.locator(rows).count(), 2);
  await page.locator(rows).last().uncheck();
  await page.evaluate(() => {
    document.querySelector('.bubbles-inner').innerHTML =
      '<div class="bubble"><video><source src="/three.mp4"></video></div>';
    refresh();
  });
  assert.equal(await page.locator(rows).count(), 3);
  assert.equal(await page.locator(rows).last().isChecked(), false);
  await page.locator(rows).last().check();
  assert.equal(await page.locator('.batch-count').textContent(), '3 videodan 2 tanesi seçili');
  assert.equal(await page.evaluate(() => requests.length), 0);
  await page.locator('.batch-folder').click();
  await waitDone(2);
  assert.deepEqual(await page.evaluate(() => saved.map(item => item.name).sort()), ['one.mp4', 'three.mp4']);
  assert.equal(await page.locator('.tel-task').count(), 2);
  assert.deepEqual(await page.evaluate(() => errors), []);
});

test('WebA detects current chat and active viewer, resets on a chat change', async () => {
  page = await openPage(browser, `<div id="MiddleColumn"><div class="MessageList">
    <div class="Message"><span class="text-content">Boğazda gün batımı</span><video src="/v1.mp4"></video></div>
    <div data-message-id="2"><video src="/v2.mp4"></video></div>
    <div class="Message" hidden><video src="/hidden.mp4"></video></div>
    </div></div>
    <div id="MediaViewer">
      <div class="MediaViewerSlide--active"><div class="VideoPlayer"><video src="/v3.mp4"></video></div></div>
      <div class="VideoPlayer"><video src="/not-active.mp4"></video></div>
    </div>`, '/a/');
  await choose();
  assert.equal(await page.locator(rows).count(), 3);
  assert.equal(await page.locator('.batch-name b').first().textContent(), 'v1.mp4');
  assert.match(await page.locator('.batch-name small').first().textContent(), /Boğazda gün batımı/);
  await page.locator('.batch-all').uncheck();
  assert.ok(await page.locator('.batch-folder').isDisabled());
  await page.locator('.batch-all').check();
  assert.equal(await page.locator(rows + ':checked').count(), 3);
  await page.evaluate(() => {
    location.hash = 'another';
    document.querySelector('#MediaViewer').remove();
    document.querySelector('.MessageList').innerHTML = '<div class="Message"><video src="/other.mp4"></video></div>';
    refresh();
  });
  assert.equal(await page.locator(rows).count(), 0);
  await choose();
  assert.deepEqual(await page.locator('.batch-name b').allTextContents(), ['other.mp4']);
  assert.equal(await page.evaluate(() => requests.length), 0);
});

test('one folder choice, duplicate filenames and an existing file survive, failures are isolated', async () => {
  page = await openPage(browser, chat('/a/movie.mp4', '/b/movie.mp4', '/broken.mp4', '/c/movie.mp4'),
    '/k/', { beforeScript: useDirectory });
  await page.evaluate(async () => {
    const existing = await dir.getFileHandle('movie.mp4', { create: true });
    const writer = await existing.createWritable();
    await writer.write('keep me');
    await writer.close();
    window.fetch = async url => {
      if (url.endsWith('broken.mp4')) return response('video/mp4', 'bytes 0-8/9', 'bad');
      return response('video/mp4', 'bytes 0-2/3', new URL(url).pathname.slice(0, 3));
    };
  });
  await choose();
  await page.locator('.batch-folder').click();
  await waitDone(4);
  const result = await page.evaluate(async () => {
    const content = {};
    for await (const [key, file] of dir.entries()) content[key] = await (await file.getFile()).text();
    return { picked, content, browserDownloads: saved.length };
  });
  assert.equal(result.picked, 1);
  assert.equal(result.browserDownloads, 0);
  assert.equal(result.content['movie.mp4'], 'keep me');
  assert.deepEqual(Object.keys(result.content).sort(), ['movie (2).mp4', 'movie (3).mp4', 'movie (4).mp4', 'movie.mp4']);
  assert.deepEqual(Object.values(result.content).sort(), ['/a/', '/b/', '/c/', 'keep me']);
  assert.match(await page.locator('.batch-result').textContent(), /3 saved .* 1 failed/);
});

test('cancelling the folder chooser does not enqueue tasks or use the browser fallback', async () => {
  page = await openPage(browser, chat('/x.mp4', '/y.mp4'), '/k/', {
    beforeScript: () => {
      window.showDirectoryPicker = async () => { throw new DOMException('dismissed', 'AbortError'); };
    },
  });
  await choose();
  await page.locator('.batch-folder').click();
  assert.equal(await page.locator(rows + ':checked').count(), 2);
  assert.equal(await page.locator('.tel-task').count(), 0);
  assert.deepEqual(await page.evaluate(() => [requests, saved, errors]), [[], [], []]);
});

test('batch stop cancels running and waiting tasks without cancelling individual saves', async () => {
  page = await openPage(browser, chat('/a.mp4','/b.mp4','/c.mp4','/d.mp4','/single.mp4'));
  await page.evaluate(() => {
    window.fetch = (url, opts) => new Promise((resolve, reject) => {
      requests.push(url);
      opts.signal.addEventListener('abort', () => reject(opts.signal.reason));
      if (url.endsWith('single.mp4')) window.finishSingle = () => resolve(response('video/mp4', 'bytes 0-2/3'));
    });
    window.single = downloads.video('https://web.telegram.org/single.mp4');
  });
  await choose();
  await page.locator('.batch-folder').click();
  assert.equal(await page.evaluate(() => requests.length), 4);
  await page.locator('.batch-stop').click();
  await waitDone(5);
  assert.match(await page.locator('.batch-result').textContent(), /4 cancelled · 1 already downloading/);
  const state = await page.evaluate(async () => {
    finishSingle();
    return { single: (await single).state, num: requests.length, errors };
  });
  assert.deepEqual(state, { single: 'completed', num: 4, errors: [] });
});

test('folder mode streams a multi-part Blob and preserves its bytes in Chrome', async () => {
  page = await openPage(browser, chat(), '/k/', { beforeScript: useDirectory });
  await page.evaluate(async () => {
    // Recover native blob APIs from a fresh same-origin frame.
    const frame = document.createElement('iframe');
    document.body.appendChild(frame);
    const runtime = frame.contentWindow;
    const data = new Uint8Array(4 * 1024 * 1024 + 7).fill(87);
    data[data.length - 1] = 31;
    const src = runtime.URL.createObjectURL(new Blob([data], { type: 'video/mp4' }));
    window.fetch = (url, options) => {
      requests.push(options.headers.Range);
      return runtime.fetch(url, options);
    };
    document.querySelector('.bubbles-inner').innerHTML =
      `<div class="bubble"><video src="${src}"></video></div>`;
  });
  await choose();
  await page.locator('.batch-folder').click();
  await waitDone(1);
  const state = await page.evaluate(async () => {
    const handle = (await dir.values().next()).value;
    if (!handle) return { errors };
    const file = await handle.getFile();
    const buffer = new Uint8Array(await file.arrayBuffer());
    return { size: file.size, last: buffer.at(-1), first: buffer[0], requests, errors };
  });
  assert.deepEqual(state, { size: 4194311, last: 31, first: 87,
    requests: ['bytes=0-4194303', 'bytes=4194304-4194310'], errors: [] });
});
