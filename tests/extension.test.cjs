const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

// These tests load the actual MV3 package in a fresh profile. No script injection
// via the unit test helper, external Telegram session, or user download folder.
const root = path.resolve(__dirname, '../tgvdownloader');
const manifest = require(path.join(root, 'manifest.json'));
// Unpacked extensions without an explicit key use a hash of the installation path.
const id = createHash('sha256').update(root, process.platform === 'win32' ? 'utf16le' : 'utf8')
  .digest('hex').slice(0, 32).replace(/./g, c => String.fromCharCode(97 + parseInt(c, 16)));
const popupUrl = `chrome-extension://${id}/${manifest.action.default_popup}`;
const media = [71, 72].map(mid => `<div class="grid-item search-super-item" data-mid="${mid}"
  data-peer-id="-55"><span class="video-time">1:23</span></div>`).join('');
const mock = `<!doctype html><html><body class="is-right-column-shown">
  <div id="column-center"><div class="chat active"><div class="bubbles-inner"></div></div></div>
  <div id="column-right" class="sidebar-right">
    <div class="sidebar-slider-item shared-media-container active">
      <div class="search-super-container-media active"><div class="search-super-content-media">${media}</div></div>
    </div>
  </div>
  <script>
    window.showDirectoryPicker = () => navigator.storage.getDirectory();
    window.apiManagerProxy = {
      getMessageByPeer(peerId, mid) {
        return {peerId, mid, media: {document: {id: String(mid), type: 'video', mime_type: 'video/mp4',
          file_name: 'Original video of the day with a filename longer than fifty two characters ' + mid + '.mp4', size: 24}}};
      },
      getCacheContext(doc) { return {url: '/' + doc.id + '.mp4'}; }
    };
  </script></body></html>`;
let context, page;
const popup = async () => {
  const p = await context.newPage();
  await page.bringToFront();
  await p.goto(popupUrl);
  await p.waitForFunction(() => {
    const text = document.getElementById('status').textContent;
    return text !== 'Bağlantı kontrol ediliyor' && text !== 'Checking connection';
  });
  return p;
};

before(async () => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, locale: 'tr-TR',
    args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`],
  });
  context.setDefaultTimeout(5000);
  page = context.pages()[0];
});
after(async () => { await context?.close(); });

test('MV3 only grants downloads, storage, Bot API host, and Telegram Web content scripts', () => {
  assert.equal(manifest.name, 'tgvdownloader');
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ['downloads', 'storage']);
  assert.deepEqual(manifest.host_permissions, ['https://api.telegram.org/*']);
  assert.deepEqual(manifest.optional_host_permissions, ['http://localhost/*', 'http://127.0.0.1/*']);
  for (const key of ['optional_permissions', 'externally_connectable', 'web_accessible_resources']) {
    assert.equal(manifest[key], undefined);
  }
  for (const script of manifest.content_scripts) {
    assert.deepEqual(script.matches, ['https://web.telegram.org/*', 'https://webk.telegram.org/*', 'https://webz.telegram.org/*']);
    assert.ok(!script.all_frames);
  }
});

test('the packaged popup opens a Web K gallery and the queue writes two multipart files', async () => {
  const payload = { '71.mp4': 'ABCDEFGHIJKLMNOPQRSTUVWX', '72.mp4': 'abcdefghijklmnopqrstuvwx' };
  const requests = [];
  await page.route('**/*', async route => {
    const request = route.request();
    if (request.isNavigationRequest()) return route.fulfill({ contentType: 'text/html', body: mock });
    const name = new URL(request.url()).pathname.slice(1);
    if (!Object.hasOwn(payload, name)) return route.abort();
    const [start, last] = request.headers().range.match(/\d+/g).map(Number);
    const data = payload[name], end = Math.min(last + 1, start + 6, data.length);
    requests.push([name, start]);
    await route.fulfill({
      status: 206, contentType: 'video/mp4', body: data.slice(start, end),
      headers: { 'Content-Range': `bytes ${start}-${end - 1}/${data.length}` },
    });
  });
  await page.goto('https://web.telegram.org/k/');
  await page.waitForSelector('#tel-bulk .batch-badge[data-ready="2"]');
  assert.equal(await page.locator('#tel-bulk').count(), 1);
  const p = await popup();
  assert.equal(await p.locator('#heading').innerText(), '2 video bulundu');
  const closed = p.waitForEvent('close');
  await p.locator('#open').click();
  await closed;
  await page.waitForSelector('.batch-list input');
  assert.deepEqual(requests, [], 'opening the gallery or popup must not start a download');
  await page.locator('.batch-folder').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 2);
  const files = await page.evaluate(async () => {
    const dir = await navigator.storage.getDirectory();
    const result = {};
    for await (const [name, handle] of dir) result[name] = await (await handle.getFile()).text();
    return result;
  });
  assert.equal(requests.length, 8);
  assert.deepEqual(files, {
    'Original video of the day with a filename longer than fifty two characters 71.mp4': payload['71.mp4'],
    'Original video of the day with a filename longer than fifty two characters 72.mp4': payload['72.mp4'],
  });
  const done = await popup();
  assert.equal(await done.locator('#heading').innerText(), 'İşlem tamamlandı');
  await done.close();
});

test('packaged extension reports native selection and saves one selected file to a chosen folder', async () => {
  await page.unrouteAll();
  const requested = [];
  await page.route('**/*', route => {
    const req = route.request();
    if (req.isNavigationRequest()) return route.fulfill({ contentType: 'text/html', body: mock });
    const name = new URL(req.url()).pathname;
    if (!name.endsWith('.mp4')) return route.abort();
    requested.push(name);
    return route.fulfill({ contentType: 'video/mp4', body: 'only-selected' });
  });
  await page.goto('https://web.telegram.org/k/');
  await page.waitForSelector('.batch-badge[data-ready="2"]');
  await page.evaluate(() => {
    window.pickers = 0;
    window.showDirectoryPicker = async () => {
      pickers++;
      return (await navigator.storage.getDirectory()).getDirectoryHandle('selected', { create: true });
    };
    document.querySelector('[data-mid="72"]').classList.add('is-selected');
  });
  await page.waitForSelector('.batch-open[data-selected="1"]');
  const p = await popup();
  assert.equal(await p.locator('#heading').innerText(), '1 video seçildi');
  assert.ok(await p.locator('#open').isHidden());
  await p.close();
  assert.deepEqual(requested, []);
  await page.getByRole('button', { name: /Seçilenleri indir/ }).click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 1);
  const result = await page.evaluate(async () => {
    const directory = await (await navigator.storage.getDirectory()).getDirectoryHandle('selected');
    const files = [];
    for await (const [name, handle] of directory) files.push([name, await (await handle.getFile()).text()]);
    return { pickers, files };
  });
  assert.deepEqual(result, { pickers: 1, files: [
    ['Original video of the day with a filename longer than fifty two characters 72.mp4', 'only-selected'],
  ] });
  assert.deepEqual(requested, ['/72.mp4']);
});

test('a trusted single click saves through Chrome without any picker or leftover staging file', async () => {
  await page.unrouteAll();
  const content = '<div class="media-viewer-whole"><div class="media-viewer-topbar"><div class="media-viewer-buttons"></div></div>' +
    '<div class="media-viewer-movers"><div class="media-viewer-aspecter"><video preload="none" src="/single.mp4"></video></div></div></div>' +
    '<script>window.pickers = 0; window.showDirectoryPicker = window.showSaveFilePicker = () => { pickers++; throw Error("unexpected picker"); }</script>';
  await page.route('**/*', route => route.request().isNavigationRequest()
    ? route.fulfill({ contentType: 'text/html', body: content })
    : route.fulfill({ contentType: 'video/mp4', body: 'test-video' }));
  await page.goto('https://web.telegram.org/k/');
  const control = page.locator('.media-viewer-buttons .tel-download');
  await control.evaluate(button => button.click());
  assert.equal(await page.locator('.tel-task').count(), 0);
  await control.click();
  await page.waitForSelector('.tel-task:is([data-state=completed],[data-state=failed],[data-state=cancelled])');
  assert.equal(await page.locator('.tel-task').getAttribute('data-state'), 'completed',
    await page.locator('.tel-task-error').textContent());
  assert.equal(await page.evaluate(() => pickers), 0);
  // The MV3 worker can go idle after replying. Check the actual download
  // from the extension page without relying on a live worker target.
  const inspector = await popup();
  const downloaded = await inspector.evaluate(async () => {
    const [item] = await chrome.downloads.search({ limit: 1, orderBy: ['-startTime'] });
    return { state: item.state, bytes: item.bytesReceived, path: item.filename };
  });
  await inspector.close();
  // Playwright stores downloads in the isolated profile's temporary directory
  // under generated IDs. Check the bytes there and the requested name in the UI.
  assert.equal(downloaded.state, 'complete');
  assert.equal(downloaded.bytes, 'test-video'.length);
  assert.equal(await page.locator('.tel-task .filename').textContent(), 'single.mp4');
  assert.equal(require('node:fs').readFileSync(downloaded.path, 'utf8'), 'test-video');
  await page.waitForFunction(async () => {
    const root = await navigator.storage.getDirectory();
    for await (const file of root.keys()) if (file.endsWith('.part')) return false;
    return true;
  });
});

test('Web A and both legacy hostnames receive one panel and no nested frames get it', async () => {
  await page.unrouteAll();
  await page.route('**/*', route => route.fulfill({
    contentType: 'text/html', body: '<div id="MiddleColumn"></div><div class="bubbles-inner"></div>' +
      (route.request().frame() === page.mainFrame() ? '<iframe src="https://web.telegram.org/k/"></iframe>' : ''),
  }));
  for (const url of ['https://web.telegram.org/a/', 'https://webk.telegram.org/', 'https://webz.telegram.org/']) {
    await page.goto(url);
    assert.equal(await page.locator('#tel-bulk').count(), 1);
    assert.equal(await page.frameLocator('iframe').locator('#tel-bulk').count(), 0);
  }
});

test('unrelated sites and HTTP get no panel, and the toolbar offers a Telegram link', async () => {
  await page.unrouteAll();
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: '<div id="MiddleColumn"></div>' }));
  for (const url of ['https://example.org/a/', 'http://web.telegram.org/k/']) {
    await page.goto(url);
    assert.equal(await page.locator('#tel-bulk, #tel-downloader-progress-bar-container').count(), 0);
  }
  const p = await popup();
  assert.ok(await p.locator('#launch').isVisible());
  assert.ok(await p.locator('#open').isHidden());
  assert.equal(await p.locator('#heading').innerText(), 'Telegram Web’i açın');
  await p.evaluate(() => {
    Object.defineProperty(navigator, 'languages', { configurable: true, value: ['en-US'] });
    window.dispatchEvent(new Event('languagechange'));
  });
  assert.equal(await p.evaluate(() => document.documentElement.lang), 'en');
  assert.equal(await p.locator('#heading').innerText(), 'Open Telegram Web');
  assert.equal(await p.locator('#channel-config summary span').innerText(), 'Channel sending settings');
  assert.equal(await p.locator('#bot-save').textContent(), 'Save & test');
  await p.close();
});

test('popup manual language switcher overrides browser language and syncs live to Telegram Web', async () => {
  await page.unrouteAll();
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: mock }));
  await page.goto('https://web.telegram.org/k/');
  await page.waitForSelector('#tel-bulk .batch-badge[data-ready="2"]');
  assert.equal(await page.locator('#tel-bulk').getAttribute('lang'), 'tr');

  const p = await popup();
  assert.equal(await p.locator('#ui-language').inputValue(), 'auto');
  assert.equal(await p.locator('#heading').innerText(), '2 video bulundu');

  // Switch manually to English from popup; both popup and open Telegram Web tab update live.
  await p.locator('#ui-language').selectOption('en');
  assert.equal(await p.evaluate(() => document.documentElement.lang), 'en');
  assert.equal(await p.locator('#heading').innerText(), '2 video(s) found');
  await page.waitForFunction(() => document.getElementById('tel-bulk')?.getAttribute('lang') === 'en');
  assert.equal(await page.locator('#tel-bulk .batch-label').innerText(), 'Batch videos');

  // Switch back to Auto (Browser); returns to tr-TR browser locale live.
  await p.locator('#ui-language').selectOption('auto');
  assert.equal(await p.evaluate(() => document.documentElement.lang), 'tr');
  assert.equal(await p.locator('#heading').innerText(), '2 video bulundu');
  await page.waitForFunction(() => document.getElementById('tel-bulk')?.getAttribute('lang') === 'tr');
  assert.equal(await page.locator('#tel-bulk .batch-label').innerText(), 'Toplu video');
  await p.close();
});
