const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const source = fs.readFileSync(path.join(__dirname, '../src/tel_download.js'), 'utf8')
  // Unit tests substitute the disk sink. extension.test.cjs runs the real
  // bridge and Chrome downloads API in an isolated extension profile.
  .replace('single: batch ? null : reserveSingle()', 'single: batch ? null : { open: name => window.createWriter(name), dispose() {} }')
  .replace('logger.info("Completed script setup.");',
    'window.downloads = { video: url => downloadMedia(url, "video"), audio: url => downloadMedia(url, "audio"), image: url => downloadMedia(url, "image") }; window.downloadI18n = { messages: UI_MESSAGES, languages: UI_LANGUAGES, translate };');

exports.launch = () => chromium.launch({
  headless: true,
  ...(process.env.TEL_TEST_BROWSER ? { executablePath: process.env.TEL_TEST_BROWSER } : { channel: 'chromium' }),
});

exports.installScript = page => page.addScriptTag({ content: source });

exports.openPage = async (browser, html = '', pathname = '/k/', options = {}) => {
  const page = options.context ? await options.context.newPage()
    : await browser.newPage({ locale: options.locale || 'en-US' });
  await page.route('**/*', route => route.request().isNavigationRequest()
    ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
    : route.abort());
  await page.goto('https://web.telegram.org' + pathname);
  await page.evaluate(() => {
    window.ticks = [];
    window.setInterval = fn => ticks.push(fn);
    window.refresh = () => ticks.forEach(fn => fn());
    window.showSaveFilePicker = () => { throw new Error('Unexpected per-file picker'); };
    window.saved = [];
    window.blobs = [];
    window.requests = [];
    window.errors = [];
    window.console.error = (...args) => errors.push(args.map(String).join(' '));
    window.addEventListener('unhandledrejection', event => {
      errors.push(String(event.reason));
      event.preventDefault();
    });
    window.addEventListener('error', event => {
      errors.push(event.message);
      event.preventDefault();
    });
    HTMLAnchorElement.prototype.click = () => errors.push('Unexpected browser download');
    window.picked = 0;
    window.createWriter = async name => {
      const chunks = [];
      return {
        write: async chunk => { chunks.push(chunk); },
        close: async () => {
          const blob = new Blob(chunks);
          blobs.push(blob);
          saved.push({ name });
        },
        abort: async () => {},
      };
    };
    window.makeDirectory = (name = 'Videos') => {
      const files = new Map();
      return {
        name,
        getFileHandle: async (name, options) => {
          if (!files.has(name)) {
            if (!options?.create) throw new DOMException('Missing', 'NotFoundError');
            const handle = {
              name, isSameEntry: async item => handle === item,
              getFile: async () => ({ size: 0 }),
              createWritable: () => createWriter(name),
            };
            files.set(name, handle);
          }
          return files.get(name);
        },
        removeEntry: async name => files.delete(name),
      };
    };
    window.showDirectoryPicker = async () => { picked++; return makeDirectory(); };
    window.waitUntil = async check => {
      for (let i = 0; i < 300; i++) {
        if (check()) return;
        await new Promise(resolve => setTimeout(resolve, 10));
      }
      throw Error('Timed out waiting for ' + check);
    };
    window.response = (type, range, body = 'abc', status = 206) => new Response(body, {
      status,
      headers: { 'Content-Type': type, ...(range ? { 'Content-Range': range } : {}) },
    });
    window.fetch = async (url, options) => {
      requests.push({ url, range: options?.headers?.Range });
      return response(/\.(jpg|jpeg|png)$/.test(url) ? 'image/jpeg' : 'video/mp4', 'bytes 0-2/3');
    };
    window.settle = () => new Promise(resolve => setTimeout(resolve, 50));
  });
  if (options.beforeScript) await page.evaluate(options.beforeScript);
  await exports.installScript(page);
  return page;
};

exports.media = content => `<div class="media-viewer-whole"><div class="media-viewer-movers"><div class="media-viewer-aspecter">${content}</div></div><div class="media-viewer-topbar"><div class="media-viewer-buttons"></div></div></div>`;
