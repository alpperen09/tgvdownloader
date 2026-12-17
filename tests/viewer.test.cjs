const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, openPage, media } = require('./helpers.cjs');
let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

test('WebK toolbar follows a replacement media node', async () => {
  page = await openPage(browser, media('<img class="thumbnail" src="https://test.invalid/first.jpg">'));
  await page.evaluate(() => {
    refresh();
    const replacement = document.createElement('div');
    replacement.className = 'media-viewer-aspecter';
    replacement.innerHTML = '<img class="thumbnail" src="https://test.invalid/second.jpg">';
    document.querySelector('.media-viewer-aspecter').replaceWith(replacement);
    refresh();
  });
  await page.locator('.media-viewer-buttons .tel-download').click();
  await page.waitForSelector('[data-state="completed"]', { timeout: 3000 });
  const result = await page.evaluate(() => {
    return requests[0]?.url;
  });
  assert.equal(result, 'https://test.invalid/second.jpg');
});

test('WebK toolbar follows an image-to-video transition', async () => {
  page = await openPage(browser, media('<img class="thumbnail" src="https://test.invalid/first.jpg">'));
  await page.evaluate(() => {
    refresh();
    document.querySelector('.media-viewer-aspecter').innerHTML = '<video src="https://test.invalid/second.mp4"></video>';
    refresh();
  });
  await page.locator('.media-viewer-buttons .tel-download').click();
  await page.waitForSelector('[data-state="completed"]', { timeout: 3000 });
  const result = await page.evaluate(() => {
    return { url: requests[0]?.url, errors };
  });
  assert.equal(result.url, 'https://test.invalid/second.mp4');
  assert.deepEqual(result.errors, []);
});

test('pinned audio recovers when its new source loads later', async () => {
  page = await openPage(browser, '<div class="pinned-audio" data-mid="1"><div class="pinned-container-wrapper-utils"></div></div><div class="bubble"><audio-element data-mid="1"></audio-element></div>');
  const result = await page.evaluate(async () => {
    const element = document.querySelector('audio-element');
    element.audio = document.createElement('audio');
    element.audio.src = 'https://test.invalid/first.ogg';
    refresh();
    document.querySelector('.pinned-audio').setAttribute('data-mid', '2');
    element.setAttribute('data-mid', '2');
    element.audio.removeAttribute('src');
    refresh();
    const button = document.querySelector('._tel_download_button_pinned_container');
    const loadingDisabled = button.disabled;
    element.audio.src = 'https://test.invalid/second.ogg';
    refresh();
    fetch = async url => { requests.push(url); return response('audio/ogg', 'bytes 0-2/3'); };
    return { loadingDisabled, readyDisabled: button.disabled };
  });
  await page.locator('._tel_download_button_pinned_container').click();
  await page.waitForSelector('[data-state="completed"]', { timeout: 3000 });
  const saved = await page.evaluate(() => {
    return { requests, errors };
  });
  assert.equal(result.loadingDisabled, true);
  assert.equal(result.readyDisabled, false);
  assert.deepEqual(saved.requests, ['https://test.invalid/second.ogg']);
  assert.deepEqual(saved.errors, []);
});

test('Web K places a distinct button at the exact native slot and never clicks or restores the original', async () => {
  for (const attr of ['class="hide"', 'hidden', 'disabled', 'aria-disabled="true"', 'class="quality-download-options-button-menu"', '']) {
    page = await openPage(browser, media('<img class="thumbnail" alt="sample" src="/photo.jpg">'));
    await page.evaluate(attr => {
      const row = document.querySelector('.media-viewer-buttons');
      row.innerHTML = `<button class="hide" aria-label="Delete"></button><button id="native" aria-label="Download" ${attr}><span class="tgico">&#xe973;</span></button><button id="next"></button>`;
      window.nativeClicks = 0;
      document.querySelector('#native').onclick = () => nativeClicks++;
      refresh();
      refresh();
    }, attr);
    const custom = page.locator('.media-viewer-buttons .tel-download');
    assert.equal(await custom.count(), 1);
    assert.equal(await custom.getAttribute('title'), 'tgvdownloader · Download');
    assert.ok(await custom.locator('.tel-download-icon svg').isVisible());
    assert.ok(await page.locator('#native').isHidden());
    assert.ok(await page.locator('.hide[aria-label="Delete"] + .tel-download + #native + #next').count());
    assert.equal(await page.locator('#native').evaluate(node => node.classList.contains('hide')), attr === 'class="hide"');
    await custom.click();
    await page.waitForSelector('[data-state="completed"]', { timeout: 3000 });
    assert.deepEqual(await page.evaluate(() => [nativeClicks, picked, saved[0].name, errors]), [0, 0, 'photo.jpg', []]);
    await page.close();
  }
});

test('a story uses the extension logo independently of Telegram icon fonts', async () => {
  page = await openPage(browser, '<div id="stories-viewer"><div class="_ViewerStoryHeaderRight_test"></div></div>');
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<button class="quality-download-options-button-menu"><span class="tgico">&#xe973;</span></button>');
    refresh();
    document.querySelector('.quality-download-options-button-menu .tgico').textContent = '\uea55';
    refresh();
  });
  assert.equal(await page.locator('.tel-download-icon svg').count(), 1);
  assert.ok(await page.locator('.quality-download-options-button-menu').isVisible());
});

test('Web A replaces an existing icon in place and ignores synthetic clicks', async () => {
  page = await openPage(browser, '<div id="MediaViewer"><div class="MediaViewerActions"><button id="share"></button><button id="native"><i class="icon-download"></i></button></div><div class="MediaViewerSlide--active"><div class="VideoPlayer"><video src="/film.mp4"></video></div></div></div>', '/a/');
  assert.ok(await page.locator('#native').isHidden());
  const custom = page.locator('#share + .tel-download');
  assert.equal(await custom.count(), 1);
  await custom.evaluate(node => node.click());
  assert.equal(await page.evaluate(() => picked), 0);
  await custom.click();
  await page.waitForSelector('[data-state="completed"]', { timeout: 3000 });
  assert.deepEqual(await page.evaluate(() => [picked, saved[0].name, errors]), [0, 'film.mp4', []]);
});

test('WebA renders separate toolbar and player buttons and follows media changes', async () => {
  page = await openPage(browser, '<div id="MediaViewer"><div class="MediaViewerActions"></div><div class="MediaViewerSlide--active"><div class="MediaViewerContent"><div class="VideoPlayer"><video src="https://test.invalid/first.mp4"></video><div class="VideoPlayerControls"><div class="buttons"><div class="spacer"></div></div></div></div></div></div></div>', '/a/');
  await page.evaluate(() => {
    refresh();

    document.querySelector('video').src = 'https://test.invalid/second.mp4';
  });
  await page.locator('.MediaViewerActions .tel-download').click();
  await page.waitForSelector('[data-state="completed"]', { timeout: 3000 });
  const result = await page.evaluate(() => {
    return { count: document.querySelectorAll('#MediaViewer .tel-download').length, timers: ticks.length, url: requests[0]?.url, errors };
  });
  assert.deepEqual(result, { count: 2, timers: 1, url: 'https://test.invalid/second.mp4', errors: [] });
});

test('partially mounted story and player controls do not throw', async () => {
  page = await openPage(browser, '<div id="StoryViewer"></div><div id="MediaViewer"><div class="MediaViewerActions"></div><div class="MediaViewerSlide--active"><div class="MediaViewerContent"><div class="VideoPlayer"><div class="VideoPlayerControls"></div></div></div></div></div>', '/a/');
  const result = await page.evaluate(() => { refresh(); return errors; });
  assert.deepEqual(result, []);
});

test('media mounted later is detected without polling', async () => {
  page = await openPage(browser);
  await page.evaluate(html => { document.body.insertAdjacentHTML('beforeend', html); }, media('<img class="thumbnail" src="https://test.invalid/photo.jpg">'));
  await page.waitForSelector('.media-viewer-buttons .tel-download');
  assert.equal(await page.locator('.media-viewer-buttons .tel-download').count(), 1);
  assert.equal(await page.evaluate(() => ticks.length), 1);
});
