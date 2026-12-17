const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, openPage } = require('./helpers.cjs');

let browser, page;
before(async () => { browser = await launch(); });
afterEach(async () => { await page?.close(); });
after(async () => { await browser?.close(); });

test('the first headers open a bounded window; shuffled short replies assemble byte for byte', async () => {
  page = await openPage(browser);
  const result = await page.evaluate(async () => {
    const source = 'abcdefghijklmnopqrstuvwxyz';
    let first;
    fetch = async (url, { headers }) => {
      const [start, last] = headers.Range.match(/\d+/g).map(Number);
      const end = Math.min(last + 1, source.length, start + (start === 6 ? 2 : 6));
      requests.push([start, end]);
      const body = start ? source.slice(start, end) : new ReadableStream({ start(c) { first = c; } });
      return response('video/mp4', `bytes ${start}-${end-1}/${source.length}`, body);
    };
    const done = downloads.video('/video.mp4');
    await settle();
    const early = requests.slice();
    first.enqueue(new TextEncoder().encode(source.slice(0, 6)));
    first.close();
    const task = await done;
    return { early, requests, task, text: await blobs[0]?.text(), errors };
  });
  assert.deepEqual(result.early, [[0, 6], [6, 8], [12, 18], [18, 24], [8, 12]]);
  assert.deepEqual(result.requests.at(-1), [24, 26]);
  assert.equal(result.text, 'abcdefghijklmnopqrstuvwxyz');
  assert.equal(result.task.received, 26);
  assert.deepEqual(result.errors, []);
});

test('six simultaneous files share eight request slots and cannot starve the queue', async () => {
  page = await openPage(browser, '', '/k/', {
    beforeScript: () => localStorage.setItem('tel-media-downloader-files', '6'),
  });
  const result = await page.evaluate(async () => {
    let active = 0, peak = 0, initial;
    const inflight = new Map();
    let maxFiles = 0;
    fetch = async (url, { headers }) => {
      const start = Number(headers.Range.match(/\d+/)[0]);
      const id = Number(url[1]);
      requests.push([id, start]);
      inflight.set(id, (inflight.get(id) || 0) + 1);
      maxFiles = Math.max(maxFiles, inflight.size);
      peak = Math.max(peak, ++active);
      await new Promise(resolve => setTimeout(resolve, start % 3 === 0 ? 20 : 5));
      initial ??= requests.length;
      active--;
      if (inflight.get(id) === 1) inflight.delete(id);
      else inflight.set(id, inflight.get(id) - 1);
      return response('video/mp4', `bytes ${start}-${start}/10`, new Uint8Array([id * 10 + start]));
    };
    const jobs = Array.from({ length: 9 }, (_, i) => downloads.video(`/${i}.mp4`));
    await Promise.all(jobs);
    const bytes = await Promise.all(blobs.map(async b => [...new Uint8Array(await b.arrayBuffer())]));
    return { initial, maxFiles, peak, requests: requests.length, bytes: bytes.sort((a,b) => a[0]-b[0]).flat(), errors };
  });
  assert.deepEqual(result, { initial: 6, maxFiles: 6, peak: 8, requests: 90,
    bytes: Array.from({ length: 90 }, (_, i) => i), errors: [] });
});

test('limits persist, stay in sync between panels, and immediately unblock queued tasks', async () => {
  page = await openPage(browser, '<div class="chat active"><div class="bubbles-inner"></div></div>', '/k/', {
    locale: 'tr-TR', beforeScript: () => {
      localStorage.setItem('tel-media-downloader-files', '0');
      localStorage.setItem('tel-media-downloader-parts', '999');
    },
  });
  await page.locator('.batch-open').click();
  const files = page.locator('#tel-bulk [data-limit=files]');
  const parts = page.locator('#tel-bulk [data-limit=parts]');
  assert.equal(await files.inputValue(), '4');
  assert.equal(await parts.inputValue(), '4');
  await files.selectOption('1');
  await parts.selectOption('1');
  await page.locator('.batch-close').click();
  await page.evaluate(() => {
    window.finish = [];
    fetch = (url, { headers }) => {
      const start = Number(headers.Range.match(/\d+/)[0]);
      requests.push([url, start]);
      return new Promise(resolve => finish.push(() =>
        resolve(response('video/mp4', `bytes ${start}-${start}/2`, 'x'))));
    };
    window.done = Promise.all([downloads.video('/a.mp4'), downloads.video('/b.mp4')]);
  });
  await page.waitForFunction(() => requests.length === 1, null, { timeout: 2500 });
  await page.locator('.tel-settings-toggle').click();
  const fileLimit = page.locator('#tel-download-settings [data-limit=files]');
  assert.equal(await fileLimit.inputValue(), '1');
  await fileLimit.selectOption('2');
  assert.equal(await files.inputValue(), '2');
  const stats = await page.evaluate(async () => {
    const initial = requests.length;
    finish.splice(0).forEach(release => release());
    await settle();
    const second = requests.length;
    finish.splice(0).forEach(release => release());
    await done;
    return { initial, second, files: localStorage.getItem('tel-media-downloader-files'),
      parts: localStorage.getItem('tel-media-downloader-parts'), saved: saved.length, errors };
  });
  assert.deepEqual(stats, { initial: 2, second: 4, files: '2', parts: '1', saved: 2, errors: [] });
});

test('a failed later range interrupts outstanding readers and aborts the file', async () => {
  page = await openPage(browser);
  const result = await page.evaluate(async () => {
    let aborted = 0, closed = 0, stopped = 0;
    window.createWriter = async () => ({
      write: async () => {}, abort: async () => { aborted++; }, close: async () => { closed++; },
    });
    fetch = async (url, { headers, signal }) => {
      const start = Number(headers.Range.match(/\d+/)[0]);
      if (!start) return response('video/mp4', 'bytes 0-1/16', 'ab');
      if (start === 4) return response('video/mp4', 'bytes 4-6/16', 'xyz'); // overlaps next
      return new Promise((_, reject) => signal.addEventListener('abort', () => {
        stopped++;
        reject(signal.reason);
      }));
    };
    const task = await downloads.video('/video.mp4');
    await settle();
    return { aborted, closed, stopped, state: task.state, errorCount: errors.length };
  });
  assert.deepEqual(result, { aborted: 1, closed: 0, stopped: 2, state: 'failed', errorCount: 1 });
});

test('a transient partial read retries only that range, with no double-counted bytes', async () => {
  page = await openPage(browser);
  const result = await page.evaluate(async () => {
    let calls = 0;
    fetch = async (url, { headers }) => {
      const start = Number(headers.Range.match(/\d+/)[0]);
      requests.push(start);
      let body = 'abcdefgh'.slice(start, start + 2);
      if (start === 2 && !calls++) {
        body = new ReadableStream({
          start(c) {
            c.enqueue(new Uint8Array([99]));
            setTimeout(() => c.error(new TypeError('closed connection')), 10);
          },
        });
      }
      return response('video/mp4', `bytes ${start}-${start+1}/8`, body);
    };
    const task = await downloads.video('/video.mp4');
    return { bytes: task.received, requests, file: await blobs[0]?.text(), errors };
  });
  assert.deepEqual(result, { bytes: 8, requests: [0, 2, 4, 6, 2], file: 'abcdefgh', errors: [] });
});

test('a rate limit pauses new requests on this page and respects Retry-After', async () => {
  page = await openPage(browser);
  const result = await page.evaluate(async () => {
    const begin = performance.now();
    fetch = async url => {
      requests.push(Math.round(performance.now() - begin));
      if (requests.length === 1) return new Response(null, { status: 429, headers: { 'Retry-After': '1' } });
      return response('video/mp4', 'bytes 0-2/3');
    };
    const first = downloads.video('/a.mp4');
    await settle();
    await Promise.all([first, downloads.video('/b.mp4')]);
    return { requests, saved: saved.length, errors };
  });
  assert.equal(result.requests.length, 3);
  assert.ok(result.requests[1] >= 985, JSON.stringify(result.requests));
  assert.equal(result.saved, 2);
  assert.deepEqual(result.errors, []);
});

test('changed strong validators reject a seemingly valid same-length video', async () => {
  page = await openPage(browser);
  const state = await page.evaluate(async () => {
    fetch = async (url, { headers }) => {
      const offset = Number(headers.Range.match(/\d+/)[0]);
      const res = response('video/mp4', `bytes ${offset}-${offset+1}/4`, 'aa');
      res.headers.set('ETag', offset ? '"new"' : '"old"');
      return res;
    };
    return { state: (await downloads.video('/v.mp4')).state, count: saved.length };
  });
  assert.deepEqual(state, { state: 'failed', count: 0 });
});

test('stopping a large selection cancels waiting ranges and never submits untouched files', async () => {
  const rows = Array.from({ length: 180 }, (_, i) =>
    `<div class="bubble"><video src="/${i}.mp4"></video></div>`).join('');
  page = await openPage(browser, `<div class="chat active"><div class="bubbles-inner">${rows}</div></div>`);
  await page.evaluate(() => {
    window.aborts = 0;
    fetch = async (url, { signal, headers }) => {
      const start = Number(headers.Range.match(/\d+/)[0]);
      requests.push([url, start]);
      if (!start) return response('video/mp4', 'bytes 0-1/64', 'ab');
      return new Promise((_, reject) => signal.addEventListener('abort', () => {
        aborts++;
        reject(signal.reason);
      }));
    };
  });
  await page.locator('.batch-open').click();
  await page.locator('.batch-folder').click();
  await page.waitForFunction(() => requests.length === 12, null, { timeout: 2500 });
  assert.equal(await page.locator('.tel-task').count(), 8);
  await page.locator('.batch-stop').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 180,
    null, { timeout: 2500 });
  assert.match(await page.locator('.batch-result').textContent(), /180 cancelled/);
  assert.deepEqual(await page.evaluate(() => ({ aborts, sent: saved.length, requests: requests.length, errors })),
    { aborts: 8, sent: 0, requests: 12, errors: [] });
  const next = await page.evaluate(async () => {
    fetch = async () => response('video/mp4', 'bytes 0-2/3');
    return (await downloads.video('/next.mp4')).state;
  });
  assert.equal(next, 'completed');
});

test('four real Blob ranges per file reach the correct on-disk file without mixing bytes', async () => {
  page = await openPage(browser, '<div class="chat active"><div class="bubbles-inner"></div></div>');
  const checksums = await page.evaluate(async () => {
    const iframe = document.createElement('iframe');
    document.body.append(iframe);
    const native = iframe.contentWindow;
    const digest = async blob => Array.from(new Uint8Array(
      await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))).join('.');
    window.dir = await navigator.storage.getDirectory();
    window.showDirectoryPicker = async () => dir;
    window.outputDigest = digest;
    const hashes = [];
    const chat = document.querySelector('.bubbles-inner');
    for (let i = 0; i < 3; i++) {
      const data = new Uint8Array(12 * 1024 * 1024 + 47 + i);
      for (let j = 0; j < data.length; j++) data[j] = (i * 29 + j) % 251;
      const blob = new Blob([data], { type: 'video/mp4' });
      hashes.push(await digest(blob));
      const src = native.URL.createObjectURL(blob);
      chat.insertAdjacentHTML('beforeend', `<div class="bubble"><video data-file-name="segment-${i}.mp4" src="${src}"></video></div>`);
    }
    window.fetch = async (url, options) => {
      requests.push(options.headers.Range);
      if (options.headers.Range.startsWith('bytes=4194304-')) await settle();
      return native.fetch(url, options);
    };
    return hashes;
  });
  await page.locator('.batch-open').click();
  await page.locator('.batch-folder').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 3,
    null, { timeout: 10000 });
  const result = await page.evaluate(async () => {
    const hashes = [];
    for await (const [name, h] of dir.entries()) hashes[Number(/^segment-(\d+)\.mp4$/.exec(name)[1])] = await outputDigest(await h.getFile());
    return { hashes, count: requests.length, errors };
  });
  assert.deepEqual(result, { hashes: checksums, count: 12, errors: [] });
});
