const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, openPage } = require('./helpers.cjs');

let browser, page;
before(async () => { browser = await launch(); });
afterEach(async () => { await page?.close(); });
after(async () => { await browser?.close(); });

const tile = (id, peer = -42, time = '1:23') => `<div class="grid-item media-container no-background search-super-item"
    data-mid="${id}" data-peer-id="${peer}" data-timestamp="1730000000">
    ${time ? `<span class="video-time">${time}</span>` : ''}
    <img class="media-photo grid-item-media" src="/thumb/${id}.jpg">
  </div>`;
const chat = '<div id="column-center"><div class="chat active"><div class="bubbles-inner"><div class="bubble"><video src="/chat.mp4"></video></div></div></div></div>';
const gallery = tiles => `<div id="column-right" class="sidebar-right">
  <div class="sidebar-slider-item shared-media-container active">
    <div class="search-super-tab-container search-super-container-media tabs-tab active">
      <div class="search-super-content-media"><div class="search-super-content-media-grid">${tiles}</div></div>
    </div>
    <div class="search-super-container-gifs">${tile(92)}</div>
    <div class="search-super-container-media">${tile(93)}</div>
  </div>
</div>`;
const beforeScript = () => {
  document.body.classList.add('is-right-column-shown');
  window.clickedTiles = 0;
  document.addEventListener('click', event => {
    if (event.target.closest('.grid-item')) clickedTiles++;
  });
  window.lookups = [];
  window.mediaMessage = (peerId, mid) => ({
    peerId, mid, message: 'Video ' + mid, media: {
      document: { id: String(mid), type: 'video', mime_type: 'video/mp4', file_name: `film-${mid}.mp4`, size: 2048 },
    },
  });
  window.apiManagerProxy = {
    getMessageByPeer(peer, mid) {
      lookups.push([peer, mid]);
      return mediaMessage(peer, mid);
    },
    getCacheContext(doc) {
      return { url: 'stream/' + encodeURIComponent(JSON.stringify({
        fileName: doc.file_name, location: { id: doc.id }, mimeType: doc.mime_type, size: doc.size,
      })) };
    },
  };
};
const setup = (...ids) => openPage(browser, chat + gallery(ids.map(id => tile(id)).join('')), '/k/',
  { locale: 'tr-TR', beforeScript });
const open = async () => page.locator('.batch-open').click({ timeout: 2500 });
const waitRows = n => page.waitForFunction(n => document.querySelectorAll('.batch-list input').length === n,
  n, { timeout: 3300 });

const waitSelected = n => page.waitForFunction(n => {
  const button = document.querySelector('.batch-open');
  return !button.hidden && +button.dataset.selected === n &&
    button.querySelector('.batch-label').textContent === (n ? 'Seçilenleri indir' : 'Toplu video');
}, n, { timeout: 2500 });

test('native K sidebar selection replaces the badge and directly saves only the marked videos', async () => {
  page = await openPage(browser, chat + gallery(tile(1) + tile(2) + tile(3) + tile(4, -42, '') + tile(5, -42, 'GIF')),
    '/k/', { locale: 'tr-TR', beforeScript });
  await page.waitForSelector('.batch-badge[data-ready="3"]');
  await page.evaluate(() => {
    for (const mid of [1, 3, 4, 5, 93]) document.querySelector('[data-mid="' + mid + '"]').classList.add('is-selected');
    document.querySelector('.bubble').classList.add('is-selected');
  });
  await waitSelected(2);
  assert.equal(await page.locator('.batch-badge').textContent(), '2');
  await page.evaluate(() => document.querySelector('.batch-open').click());
  assert.deepEqual(await page.evaluate(() => [picked, requests.length, clickedTiles, lookups.length]), [0, 0, 0, 3]);
  await open();
  await page.waitForFunction(() => saved.length === 2, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved.map(f => f.name).sort(), requests.length, clickedTiles, errors]),
    [1, ['film-1.mp4', 'film-3.mp4'], 2, 0, []]);
  assert.ok(await page.locator('.batch-choose').isHidden());
  await page.locator('.batch-close').click();
  await page.evaluate(() => document.querySelectorAll('.is-selected').forEach(n => n.classList.remove('is-selected')));
  await waitSelected(0);
  assert.equal(await page.locator('.batch-badge').textContent(), '3');
  await open();
  await waitRows(3);
});

test('native K selection follows a real checkbox, respects cancellation and asks again even for one video', async () => {
  page = await setup(11, 12);
  await open();
  await waitRows(2);
  await page.evaluate(() => {
    const tile = document.querySelector('[data-mid="12"]');
    tile.insertAdjacentHTML('afterbegin', '<label class="checkbox-field"><input type="checkbox" class="checkbox-field-input" checked></label>');
    tile.classList.add('is-selected');
    window.showDirectoryPicker = async ({ mode }) => {
      if (mode !== 'readwrite') throw Error('unexpected mode');
      if (++picked === 1) throw new DOMException('cancel', 'AbortError');
      return makeDirectory();
    };
  });
  await waitSelected(1);
  await open();
  assert.deepEqual(await page.evaluate(() => [picked, requests, saved, errors]), [1, [], [], []]);
  assert.ok(await page.locator('.selection-error').isHidden());
  await page.locator('.checkbox-field-input').uncheck();
  await waitSelected(0);
  await page.locator('.checkbox-field-input').check();
  await waitSelected(1);
  await open();
  await page.waitForFunction(() => saved.length === 1, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved[0].name, errors]), [2, 'film-12.mp4', []]);
});

test('virtualized Web K grid keeps offscreen selections during selection mode and forgets unchecked tiles', async () => {
  page = await setup(1, 2, 3);
  const grid = page.locator('.search-super-content-media-grid');
  await page.waitForSelector('.batch-badge[data-ready="3"]');
  await grid.evaluate(node => {
    node.closest('.tabs-tab').classList.add('is-selecting');
    node.firstElementChild.classList.add('is-selected');
    node.lastElementChild.classList.add('is-selected');
  });
  await waitSelected(2);
  await grid.evaluate((node, html) => { node.innerHTML = html; }, tile(3) + tile(4));
  await waitSelected(1);
  await grid.locator('[data-mid="4"]').evaluate(node => node.classList.add('is-selected'));
  await waitSelected(2);
  await open();
  await page.waitForFunction(() => saved.length === 2, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved.map(f => f.name).sort(), errors]),
    [1, ['film-1.mp4', 'film-4.mp4'], []]);
});

test('a large native selection shares one destination and creates no manual list rows', async () => {
  page = await setup(...Array.from({ length: 102 }, (_, i) => i + 1));
  await page.waitForSelector('.batch-badge[data-ready="102"]');
  await page.evaluate(() => {
    const tiles = document.querySelectorAll('.search-super-content-media-grid .grid-item');
    for (const tile of Array.from(tiles).slice(1, -1)) tile.classList.add('is-selected');
  });
  await waitSelected(100);
  await open();
  await page.waitForFunction(() => saved.length === 100, null, { timeout: 8000 });
  assert.equal(await page.locator('.batch-list input').count(), 0);
  assert.deepEqual(await page.evaluate(() => [picked, requests.length, lookups.length, errors]), [1, 100, 102, []]);
  assert.deepEqual(await page.evaluate(() => saved.map(f => f.name).sort()),
    Array.from({ length: 100 }, (_, i) => `film-${i+2}.mp4`).sort());
});

test('K chat selection resolves the exact album video by message id without opening a player', async () => {
  page = await openPage(browser, '<div class="chat active"><div class="bubbles-inner">' +
    '<div class="bubble is-grouped" data-peer-id="-42" data-mid="19">' +
    '<div class="grouped-item album-item" data-mid="18"><video src="/other.mp4"></video></div>' +
    '<div class="grouped-item album-item" data-mid="19"><img src="/thumb.jpg"></div></div>' +
    '<div class="bubble is-selected is-photo" data-peer-id="-42" data-mid="20"></div></div></div>',
    '/k/', { locale: 'tr-TR', beforeScript });
  await waitSelected(0);
  await page.locator('[data-mid="19"].album-item').evaluate(node => node.classList.add('is-selected'));
  await waitSelected(1);
  await open();
  await page.waitForFunction(() => saved.length === 1, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved[0].name, requests.length, errors]), [1, 'film-19.mp4', 1, []]);
});

test('selection of detached messages belongs to the current Web K chat only', async () => {
  page = await openPage(browser, chat, '/k/', { locale: 'tr-TR', beforeScript });
  await page.evaluate(() => {
    window.appImManager = { chat: {
      peerId: -42, container: document.querySelector('.chat'),
      selection: { selectedMids: new Map([[-42, new Set([3, 8])], [-50, new Set([4])]]) },
    } };
    document.querySelector('.bubbles-inner').classList.add('is-selecting');
  });
  await waitSelected(2);
  await open();
  await page.waitForFunction(() => saved.length === 2, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved.map(f => f.name).sort(), errors]),
    [1, ['film-3.mp4', 'film-8.mp4'], []]);
});

test('Web A chat picks marked messages and individual album items, excluding GIFs, replies and duplicates', async () => {
  page = await openPage(browser, `<div id="MiddleColumn"><div class="MessageList select-mode-active">
    <div class="Message is-selected" data-message-id="1">
      <div class="Reply"><video src="/reply.mp4"></video></div><video src="/a.mp4"></video>
    </div>
    <div class="Message" data-message-id="2"><div class="Album">
      <div class="album-item"><div class="album-item-select-wrapper is-selected"><video src="/b.mp4"></video></div></div>
      <div class="album-item"><div class="album-item-select-wrapper"><video src="/c.mp4"></video></div></div>
    </div></div>
    <div class="Message" aria-selected="true"><video src="/a.mp4"></video></div>
    <div class="Message is-selected"><video src="/gif.mp4"></video><span class="message-media-duration">GIF</span></div>
    <div class="Message is-selected" aria-hidden="true"><video src="/hidden.mp4"></video></div>
    <div class="Message is-selected"><img src="/still.jpg"></div>
    </div></div>`, '/a/', { locale: 'tr-TR' });
  await waitSelected(2);
  await open();
  await page.waitForFunction(() => saved.length === 2, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved.map(f => f.name).sort(), requests.length, errors]),
    [1, ['a.mp4', 'b.mp4'], 2, []]);
});

test('a channel change during folder selection aborts the old selection', async () => {
  page = await setup(31, 32);
  await page.evaluate(() => {
    document.querySelector('[data-mid="31"]').classList.add('is-selected');
    window.showDirectoryPicker = () => new Promise(resolve => {
      picked++;
      window.finishPick = () => resolve(makeDirectory());
    });
  });
  await waitSelected(1);
  await open();
  await page.evaluate(() => {
    location.hash = 'another';
    document.querySelector('#column-right').remove();
    finishPick();
  });
  await waitSelected(0);
  assert.deepEqual(await page.evaluate(() => [picked, requests, saved, errors]), [1, [], [], []]);
});

test('pending chat metadata never silently reduces a selection or starts a download before the picker', async () => {
  page = await openPage(browser, `<div class="chat active"><div class="bubbles-inner">
    <div class="bubble is-selected"><video src="/first.mp4"></video></div>
    <div class="bubble is-selected" data-mid="45" data-peer-id="-42"><span class="video-time">1:00</span></div>
    </div></div>`, '/k/', { locale: 'tr-TR', beforeScript: () => {
      window.apiManagerProxy = {
        getMessageByPeer(peerId, mid) {
          return new Promise(resolve => {
            window.ready = () => resolve({ peerId, mid, media: {
              document: { id: '45', type: 'video', mime_type: 'video/mp4', file_name: 'İkinci.mp4' },
            } });
          });
        },
        getCacheContext: () => ({ url: '/second.mp4' }),
      };
    } });
  await waitSelected(2);
  await open();
  assert.deepEqual(await page.evaluate(() => [picked, requests.length]), [1, 0]);
  await page.evaluate(() => ready());
  await page.waitForFunction(() => saved.length === 2, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved.map(f => f.name).sort(), errors]),
    [1, ['first.mp4', 'İkinci.mp4'], []]);
});

test('an unavailable selected video shows an error and never falls back to downloading the full list', async () => {
  page = await openPage(browser, `<div id="MiddleColumn"><div class="MessageList">
    <div class="Message is-selected"><video src="/ok.mp4"></video></div>
    <div class="Message is-selected"><span class="message-media-duration">1:00</span><img></div>
    <div class="Message"><video src="/no.mp4"></video></div>
    </div></div>`, '/a/', { locale: 'tr-TR' });
  await waitSelected(2);
  await open();
  assert.match(await page.locator('.selection-error').innerText(), /henüz hazır değil/);
  assert.deepEqual(await page.evaluate(() => [picked, requests, saved, errors]), [1, [], [], []]);
  await page.locator('.Message').nth(1).evaluate(node => node.classList.remove('is-selected'));
  await waitSelected(1);
  assert.ok(await page.locator('.selection-error').isHidden());
  await open();
  await page.waitForFunction(() => saved.length === 1, null, { timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => [picked, saved[0].name]), [2, 'ok.mp4']);
});

test('Web K detects a gallery on entry without opening a player or downloading any bytes', async () => {
  page = await openPage(browser, chat, '/k/', { locale: 'tr-TR', beforeScript });
  await page.evaluate(html => document.body.insertAdjacentHTML('beforeend', html),
    gallery(tile(10) + tile(11) + tile(12, -42, '') + tile(13, -42, 'GIF') + tile(14, -55)));
  await page.waitForFunction(() => document.querySelector('.batch-badge')?.textContent === '2',
    null, { timeout: 2200 });
  assert.ok(await page.locator('.batch-badge').isVisible());
  await open();
  await waitRows(2);
  assert.deepEqual(await page.locator('.batch-name b').allTextContents(), ['film-10.mp4', 'film-11.mp4']);
  assert.match(await page.locator('.batch-hint').textContent(), /Medya · 2 videodan 2/);
  assert.match(await page.locator('.batch-name small').first().textContent(), /Video 10 · 1:23/);
  assert.deepEqual(await page.evaluate(() => ({ clickedTiles, requests, lookups })),
    { clickedTiles: 0, requests: [], lookups: [[-42, 10], [-42, 11]] });
  await page.locator('.batch-list input').first().uncheck();
  await page.locator('.batch-folder').click();
  await page.waitForFunction(() => saved.length === 1);
  const result = await page.evaluate(() => [saved[0].name, requests.length, new URL(requests[0].url).pathname.slice(0,10), errors]);
  assert.deepEqual(result, ['film-11.mp4', 1, '/k/stream/', []]);
});

test('document filename survives a numeric stream URL, a caption, a retry and a subsequent viewer save', async () => {
  const original = 'İstanbul – Üsküdar, Gün Batımı ve Vapur Yolculuğu (Çekim 2026).1080p.MP4';
  page = await openPage(browser, chat, '/k/', { beforeScript });
  await page.evaluate(({ html, name }) => {
    apiManagerProxy.getMessageByPeer = (peer, mid) => {
      const msg = mediaMessage(peer, mid);
      msg.media.document.file_name = '823459023.mp4';
      msg.media.document.attributes = [{ _: 'documentAttributeFilename', file_name: name }];
      return msg;
    };
    apiManagerProxy.getCacheContext = () => ({ url: '/progressive/document71' });
    window.tries = 0;
    fetch = async () => ++tries === 1 ? response('video/mp4', null, 'error', 500)
      : response('video/mp4', 'bytes 0-2/3');
    document.body.insertAdjacentHTML('beforeend', html);
  }, { html: gallery(tile(71)), name: original });
  await open();
  await waitRows(1);
  assert.equal(await page.locator('.batch-name b').innerText(), original);
  assert.match(await page.locator('.batch-name small').innerText(), /Video 71/);
  await page.locator('.batch-folder').click();
  await page.locator('[data-action=retry]').click();
  await page.waitForFunction(() => saved.length === 1);
  await page.locator('.batch-close').click();
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<div class="media-viewer-whole"><div class="media-viewer-movers"><div class="media-viewer-aspecter"><video src="/progressive/document71"></video></div></div><div class="media-viewer-topbar"><div class="media-viewer-buttons"></div></div></div>');
    refresh();
  });
  await page.locator('.media-viewer-buttons .tel-download').click();
  await page.waitForFunction(() => saved.length === 2);
  assert.deepEqual(await page.evaluate(() => saved.map(item => item.name)), [original, original]);
});

test('a gallery tile with its own video URL still uses the original document name', async () => {
  page = await openPage(browser, chat + gallery(tile(44).replace('<img', '<video src="/990.mp4"></video><img')),
    '/k/', { beforeScript });
  await open();
  await waitRows(1);
  assert.equal(await page.locator('.batch-name b').innerText(), 'film-44.mp4');
  await page.locator('.batch-folder').click();
  await page.waitForFunction(() => saved.length === 1);
  assert.equal(await page.evaluate(() => saved[0].name), 'film-44.mp4');
});

test('clear discards old gallery results including an outstanding lookup but keeps scanning new rows', async () => {
  page = await setup(10, 20);
  await open();
  await waitRows(2);
  const grid = page.locator('.search-super-content-media-grid');
  await page.evaluate(() => {
    apiManagerProxy.getMessageByPeer = (peer, mid) => new Promise(resolve => {
      window.resume = () => resolve(mediaMessage(peer, mid));
    });
  });
  await grid.evaluate((el, html) => el.insertAdjacentHTML('beforeend', html), tile(30));
  await page.waitForFunction(() => typeof resume === 'function');
  await page.locator('.batch-clear').click();
  await page.evaluate(() => { resume(); apiManagerProxy.getMessageByPeer = mediaMessage; refresh(); });
  await waitRows(0);
  assert.equal(await page.locator('.batch-badge').textContent(), '0');
  await grid.evaluate((el, html) => el.insertAdjacentHTML('beforeend', html), tile(40));
  await waitRows(1);
  assert.deepEqual(await page.locator('.batch-name b').allTextContents(), ['film-40.mp4']);
  await page.locator('.batch-clear').click();
  await page.locator('.batch-clear').click();
  await waitRows(4);
  assert.deepEqual(await page.evaluate(() => [requests.length, errors]), [0, []]);
});

test('the gallery tracks virtual scrolling while closed and does not reselect unchecked items', async () => {
  page = await setup(1, 2);
  const grid = page.locator('.search-super-content-media-grid');
  await grid.evaluate((el, html) => { el.innerHTML = html; }, tile(2) + tile(3));
  await open();
  await waitRows(3);
  await page.locator('.batch-list input').first().uncheck();
  await grid.evaluate((el, html) => { el.innerHTML = html; }, tile(3) + tile(4));
  await waitRows(4);
  assert.equal(await page.locator('.batch-list input:checked').count(), 2);
  await page.evaluate(() => { refresh(); refresh(); });
  assert.equal(await page.evaluate(() => lookups.length), 4);
  await page.locator('.batch-close').click();
  assert.equal(await page.locator('.batch-badge').textContent(), '4');
  await page.evaluate(() => document.body.classList.remove('is-right-column-shown'));
  await open();
  await waitRows(1);
  assert.deepEqual(await page.locator('.batch-name b').allTextContents(), ['chat.mp4']);
  assert.deepEqual(await page.evaluate(() => errors), []);
});

test('recycled rows, stale lookups and changed peers never mix two galleries', async () => {
  page = await setup(4);
  await open();
  await waitRows(1);
  await page.evaluate(() => {
    const item = document.querySelector('.search-super-content-media-grid .grid-item');
    apiManagerProxy.getMessageByPeer = (peer, mid) => new Promise(resolve => {
      window.resume = () => resolve(mediaMessage(peer, mid));
    });
    item.dataset.mid = '7';
  });
  await page.waitForFunction(() => typeof window.resume === 'function');
  await page.evaluate(() => {
    const item = document.querySelector('.search-super-content-media-grid .grid-item');
    apiManagerProxy.getMessageByPeer = mediaMessage;
    item.dataset.peerId = '-78';
    item.dataset.mid = '9';
    refresh();
    resume();
  });
  await page.waitForFunction(() => document.querySelector('.batch-name b')?.textContent === 'film-9.mp4');
  await page.evaluate(() => refresh());
  assert.deepEqual(await page.locator('.batch-name b').allTextContents(), ['film-9.mp4']);
  assert.deepEqual(await page.evaluate(() => [requests, errors]), [[], []]);
});

test('cached message manager fallback is bounded and rejects unrelated media and unsafe sources', async () => {
  page = await openPage(browser, chat + gallery(Array.from({ length: 52 }, (_, i) => tile(i + 1)).join('')),
    '/k/', { beforeScript });
  await page.evaluate(() => {
    document.body.classList.remove('is-right-column-shown');
    refresh();
    let running = 0;
    window.peak = 0;
    delete apiManagerProxy.getMessageByPeer;
    window.rootScope = { managers: { appMessagesManager: {
      async getMessageByPeer(peer, mid) {
        peak = Math.max(peak, ++running);
        await new Promise(resolve => setTimeout(resolve, 2));
        running--;
        const msg = mediaMessage(peer, mid);
        if (mid === 1) msg.peerId = 27;
        if (mid === 2) msg.media.document.type = 'gif';
        if (mid === 3) msg.media.document.id = '4';
        return msg;
      },
    } } };
    apiManagerProxy.getCacheContext = doc => ({
      url: doc.id === '5' ? 'https://unrelated.invalid/watch.mp4' : `/film-${doc.id}.mp4`,
    });
    document.body.classList.add('is-right-column-shown');
    refresh();
  });
  await open();
  await waitRows(48);
  assert.equal(await page.locator('.batch-badge').textContent(), '52');
  assert.deepEqual(await page.evaluate(() => [peak, requests, clickedTiles, errors]), [6, [], 0, []]);
});

test('Web A picks up direct gallery videos and retains the active viewer fallback', async () => {
  page = await openPage(browser, `<div id="RightColumn"><div>
    <div class="Media" id="shared-media1"><span class="video-duration">0:35</span><video src="/clip.mp4"></video></div>
    <div class="Media" id="shared-media2"><span class="video-duration">2:33</span><img src="/preview.jpg"></div>
    <div class="Media" id="shared-media3"><span class="video-duration">GIF</span><video src="/gif.mp4"></video></div>
    </div></div>`, '/a/');
  await open();
  await waitRows(1);
  assert.equal(await page.locator('.batch-badge').textContent(), '2');
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
    '<div id="MediaViewer"><div class="MediaViewerSlide--active"><div class="VideoPlayer"><video src="/second.mp4"></video></div></div></div>'));
  await waitRows(2);
  assert.deepEqual(await page.locator('.batch-name b').allTextContents(), ['clip.mp4', 'second.mp4']);
  assert.deepEqual(await page.evaluate(() => [requests, errors]), [[], []]);
});
