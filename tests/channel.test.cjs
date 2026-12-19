const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, openPage, media } = require('./helpers.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

const webKChat = `
  <div id="column-center"><div class="chat active" data-peer-id="-900">
    <div class="chat-info"><span class="peer-title">Kaynak Kanal</span></div>
    <div class="bubbles-inner">
      <div class="bubble" data-mid="10" data-peer-id="-900">
        <span class="translatable-message">Birinci video açıklaması</span>
        <video src="/first.mp4"></video>
      </div>
      <div class="bubble" data-mid="11" data-peer-id="-900">
        <span class="translatable-message">İkinci video açıklaması</span>
        <video src="/second.mp4"></video>
      </div>
    </div>
  </div></div>`;

const setupMockWebK = () => {
  window.sentFiles = [];
  const listeners = new Map();
  const peers = new Map([
    [1001, { _: 'user', id: 1001, first_name: 'Test User' }],
    [-2002, { _: 'channel', id: 2002, title: 'Benim Kanalım', username: 'benimkanalim', pFlags: { broadcast: true, creator: true } }],
    [-3003, { _: 'channel', id: 3003, title: 'Sadece Okuma', pFlags: { broadcast: true } }],
    [-4004, { _: 'channel', id: 4004, title: 'Özel Arşiv', username: 'ozelarsiv', pFlags: { broadcast: true }, admin_rights: { pFlags: { post_messages: true } } }],
  ]);
  window.appImManager = { chat: { peerId: -2002 } };
  window.rootScope = {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, payload) {
      for (const fn of listeners.get(type) || []) fn(payload);
    },
    managers: {
      appUsersManager: {
        getSelf: async () => peers.get(1001),
        resolveUsername: async name => {
          for (const peer of peers.values()) {
            if (peer.username?.toLowerCase() === String(name).toLowerCase()) return peer;
          }
          return null;
        },
      },
      appPeersManager: {
        getPeer: async id => peers.get(Number(id)) || null,
      },
      appChatsManager: {
        getChat: async id => peers.get(-Math.abs(Number(id))) || null,
        hasRights: async (id, right) => {
          const p = peers.get(-Math.abs(Number(id)));
          return Boolean(p?.pFlags?.creator || p?.admin_rights?.pFlags?.[right]);
        },
      },
      dialogsStorage: {
        getDialogs: async () => ({
          dialogs: [{ peerId: -2002 }, { peerId: -3003 }, { peerId: -4004 }],
        }),
      },
      appMessagesManager: {
        sendFile: async opts => {
          const text = await opts.file.text();
          window.sentFiles.push({
            peerId: opts.peerId,
            name: opts.file.name,
            type: opts.file.type,
            caption: opts.caption,
            isMedia: opts.isMedia,
            body: text,
          });
          const tempId = window.sentFiles.length * 100;
          setTimeout(() => window.rootScope.dispatch('message_sent', { tempId, mid: tempId }), 10);
          return { message: { mid: tempId, random_id: String(tempId) }, uploadingFileName: 'up-' + tempId };
        },
      },
    },
  };
};

test('lists writable Web K channels and sends selected videos with original captions without opening folder picker', async () => {
  page = await openPage(browser, webKChat, '/k/', { locale: 'tr-TR', beforeScript: setupMockWebK });
  await page.evaluate(() => {
    window.fetch = async url => response('video/mp4', 'bytes 0-5/6', new URL(url).pathname.slice(1, 7));
  });
  await page.locator('#tel-bulk .batch-open').click();
  await page.locator('.batch-channel-head').click();
  await page.waitForFunction(() => document.querySelectorAll('.batch-channel-select option').length >= 4);
  const options = await page.locator('.batch-channel-select option').allTextContents();
  assert.ok(options.some(t => t.includes('Benim Kanalım')));
  assert.ok(options.some(t => t.includes('Özel Arşiv')));
  assert.ok(options.some(t => t.includes('Kayıtlı Mesajlar')));
  assert.ok(!options.some(t => t.includes('Sadece Okuma')));

  await page.locator('.batch-channel-select').selectOption('-2002');
  await page.locator('.batch-send').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 2);

  const result = await page.evaluate(() => ({
    picked,
    saved: saved.length,
    sent: window.sentFiles,
    summary: document.querySelector('.batch-result').textContent,
    errors,
  }));
  assert.equal(result.picked, 0);
  assert.equal(result.saved, 0);
  assert.equal(result.sent.length, 2);
  assert.deepEqual(result.sent.map(f => [f.peerId, f.name, f.caption, f.isMedia]), [
    [-2002, 'first.mp4', 'Birinci video açıklaması', true],
    [-2002, 'second.mp4', 'İkinci video açıklaması', true],
  ]);
  assert.match(result.summary, /2 gönderildi · 0 hata · 0 iptal/);
  assert.deepEqual(result.errors, []);
});

test('disabling keep caption sends empty captions and manual @username / -100 ID resolution works', async () => {
  page = await openPage(browser, webKChat, '/k/', { locale: 'tr-TR', beforeScript: setupMockWebK });
  await page.locator('#tel-bulk .batch-open').click();
  await page.locator('.batch-channel-head').click();
  await page.locator('.batch-channel-manual-btn').click();
  await page.locator('.batch-channel-input').fill('@ozelarsiv');
  await page.locator('.batch-channel-apply').click();
  await page.waitForFunction(() => document.querySelector('.batch-channel-select').value === '-4004');

  await page.locator('.batch-keep-caption').uncheck();
  await page.locator('.batch-list input').last().uncheck();
  await page.locator('.batch-send').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 1);

  const sent = await page.evaluate(() => window.sentFiles);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].peerId, -4004);
  assert.equal(sent[0].caption, '');
});

test('native Telegram selection exposes Kanala gönder button and single viewer send button respects trusted clicks', async () => {
  const html = webKChat + media('<video src="/viewer.mp4"></video><div class="media-viewer-caption">Oynatıcı açıklaması</div>');
  page = await openPage(browser, html, '/k/', {
    locale: 'tr-TR',
    beforeScript: () => {
      localStorage.setItem('tel-media-downloader-webk-target', JSON.stringify({ peerId: -2002, title: 'Benim Kanalım', username: 'benimkanalim' }));
      window.sentFiles = [];
      const listeners = new Map();
      window.rootScope = {
        addEventListener(type, fn) {
          if (!listeners.has(type)) listeners.set(type, new Set());
          listeners.get(type).add(fn);
        },
        removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
        managers: {
          appMessagesManager: {
            sendFile: async opts => {
              window.sentFiles.push({ peerId: opts.peerId, name: opts.file.name, caption: opts.caption });
              const tempId = window.sentFiles.length * 100;
              setTimeout(() => {
                for (const fn of listeners.get('message_sent') || []) fn({ tempId, mid: tempId });
              }, 10);
              return { message: { mid: tempId, random_id: String(tempId) }, uploadingFileName: 'up-' + tempId };
            },
          },
        },
      };
    },
  });
  await page.evaluate(() => {
    document.querySelector('[data-mid="11"]').classList.add('is-selected');
    refresh();
  });
  await page.waitForSelector('.batch-send-selected:not([hidden])');
  await page.locator('.batch-send-selected').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 1);

  const sendBtn = page.locator('.media-viewer-buttons button[data-tgvsend]');
  await sendBtn.evaluate(b => b.click()); // untrusted click must be ignored
  assert.equal(await page.evaluate(() => window.sentFiles.length), 1);

  await sendBtn.click(); // trusted click sends viewer video
  await page.waitForFunction(() => window.sentFiles.length === 2);
  const sent = await page.evaluate(() => window.sentFiles);
  assert.equal(sent[0].name, 'second.mp4');
  assert.equal(sent[1].name, 'viewer.mp4');
  assert.equal(sent[1].peerId, -2002);
});

test('protected (noforwards) channel streams 512 KiB chunks straight via MTProto with zero disk/OPFS writes', async () => {
  page = await openPage(browser, webKChat, '/k/', {
    locale: 'tr-TR',
    beforeScript: () => {
      localStorage.setItem('tel-media-downloader-webk-target', JSON.stringify({ peerId: -2002, title: 'Benim Kanalım', username: 'benimkanalim' }));
      // Poison OPFS so any temporary disk write fails the test immediately.
      Object.defineProperty(navigator, 'storage', {
        configurable: true,
        value: { getDirectory: async () => { throw new Error('FORBIDDEN_DISK_WRITE'); } },
      });
      // 1.2 MiB synthetic video (> 2 x 512 KiB parts) + 8 KiB thumbnail
      const total = 524288 * 2 + 200000;
      const videoBytes = new Uint8Array(total);
      for (let i = 0; i < total; i++) videoBytes[i] = (i * 31 + 7) & 0xff;
      const thumbBytes = new Uint8Array(8192).fill(0xab);
      const uploadedParts = new Map();
      const apiCalls = [];
      window.__mtproto = { videoBytes, thumbBytes, uploadedParts, apiCalls, sentMedia: [] };

      const doc = {
        id: '777',
        access_hash: '999',
        file_reference: new Uint8Array([1, 2, 3, 4]),
        dc_id: 2,
        size: total,
        mime_type: 'video/mp4',
        file_name: 'protected-clip.mp4',
        thumbs: [{ _: 'photoSize', type: 'm', w: 320, h: 180, size: 8192 }],
        attributes: [{ _: 'documentAttributeVideo', duration: 42, w: 1280, h: 720 }],
      };
      const peers = new Map([
        [-900, { _: 'channel', id: 900, title: 'Korumalı Kanal', pFlags: { broadcast: true, noforwards: true } }],
        [-2002, { _: 'channel', id: 2002, title: 'Benim Kanalım', pFlags: { broadcast: true, creator: true } }],
      ]);
      window.apiManagerProxy = {
        getMessageByPeer: async (peerId, mid) => ({
          peerId, mid, message: 'Korumalı açıklama', pFlags: { noforwards: true }, media: { document: doc },
        }),
      };
      window.rootScope = {
        managers: {
          appPeersManager: {
            getPeer: async id => peers.get(Number(id)) || null,
            getInputPeerById: async id => ({ _: 'inputPeerChannel', channel_id: Math.abs(Number(id)), access_hash: '1' }),
          },
          apiFileManager: {
            requestFilePart: async ({ location, offset, limit }) => {
              if (location.thumb_size === 'm') return { _: 'upload.file', bytes: thumbBytes };
              return { _: 'upload.file', bytes: videoBytes.slice(offset, Math.min(videoBytes.length, offset + limit)) };
            },
          },
          apiManager: {
            invokeApi: async (method, params) => {
              apiCalls.push(method);
              if (method === 'upload.saveFilePart' || method === 'upload.saveBigFilePart') {
                const map = uploadedParts.get(params.file_id) || new Map();
                map.set(params.file_part, new Uint8Array(params.bytes));
                uploadedParts.set(params.file_id, map);
                return true;
              }
              if (method === 'messages.sendMedia') {
                window.__mtproto.sentMedia.push(params);
                return { _: 'updates', updates: [] };
              }
              throw new Error('Unexpected method: ' + method);
            },
          },
          apiUpdatesManager: { processUpdateMessage: async () => {} },
        },
      };
    },
  });

  await page.locator('#tel-bulk .batch-open').click();
  await page.locator('.batch-list input').last().uncheck();
  await page.locator('.batch-send').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 1);

  const report = await page.evaluate(() => {
    const { videoBytes, thumbBytes, uploadedParts, apiCalls, sentMedia } = window.__mtproto;
    const req = sentMedia[0];
    const videoFile = req.media.file;
    const parts = uploadedParts.get(videoFile.id);
    let offset = 0;
    let bytesMatch = parts.size === videoFile.parts;
    for (let i = 0; i < videoFile.parts; i++) {
      const chunk = parts.get(i);
      for (let j = 0; j < chunk.length; j++) {
        if (chunk[j] !== videoBytes[offset++]) { bytesMatch = false; break; }
      }
    }
    const thumbPart = uploadedParts.get(req.media.thumb.id)?.get(0);
    return {
      apiCalls,
      hasForward: apiCalls.includes('messages.forwardMessages'),
      httpFetches: requests.length,
      partCount: videoFile.parts,
      totalMatched: offset === videoBytes.length && bytesMatch,
      thumbMatched: thumbPart?.length === thumbBytes.length && thumbPart[0] === 0xab,
      caption: req.message,
      videoAttr: req.media.attributes.find(a => a._ === 'documentAttributeVideo'),
      errors,
    };
  });
  assert.equal(report.hasForward, false);
  assert.equal(report.httpFetches, 0);
  assert.equal(report.partCount, 3);
  assert.equal(report.totalMatched, true);
  assert.equal(report.thumbMatched, true);
  assert.equal(report.caption, 'Birinci video açıklaması');
  assert.equal(report.videoAttr.w, 1280);
  assert.equal(report.videoAttr.h, 720);
  assert.equal(report.videoAttr.duration, 42);
  assert.deepEqual(report.errors, []);
});

test('unprotected channel uses instant server-side forwardMessages with zero download or upload traffic', async () => {
  page = await openPage(browser, webKChat, '/k/', {
    locale: 'tr-TR',
    beforeScript: () => {
      localStorage.setItem('tel-media-downloader-webk-target', JSON.stringify({ peerId: -2002, title: 'Benim Kanalım', username: 'benimkanalim' }));
      window.__calls = [];
      const peers = new Map([
        [-900, { _: 'channel', id: 900, title: 'Açık Kanal', pFlags: { broadcast: true } }],
        [-2002, { _: 'channel', id: 2002, title: 'Benim Kanalım', pFlags: { broadcast: true, creator: true } }],
      ]);
      window.apiManagerProxy = {
        getMessageByPeer: async (peerId, mid) => ({
          peerId, mid, message: 'Açık açıklama', pFlags: {}, media: { document: { id: '1', mime_type: 'video/mp4', size: 1024 } },
        }),
      };
      window.rootScope = {
        managers: {
          appPeersManager: {
            getPeer: async id => peers.get(Number(id)) || null,
            getInputPeerById: async id => ({ _: 'inputPeerChannel', channel_id: Math.abs(Number(id)), access_hash: '1' }),
          },
          apiManager: {
            invokeApi: async (method, params) => {
              window.__calls.push({ method, params });
              return { _: 'updates', updates: [] };
            },
          },
          apiUpdatesManager: { processUpdateMessage: async () => {} },
        },
      };
    },
  });

  await page.locator('#tel-bulk .batch-open').click();
  await page.locator('.batch-channel-head').click();
  await page.locator('.batch-list input').last().uncheck();
  await page.locator('.batch-keep-caption').uncheck();
  await page.locator('.batch-send').click();
  await page.waitForFunction(() => document.querySelector('#tel-bulk progress').value === 1);

  const report = await page.evaluate(() => ({ calls: window.__calls, fetches: requests.length, errors }));
  assert.equal(report.fetches, 0);
  assert.equal(report.calls.length, 1);
  assert.equal(report.calls[0].method, 'messages.forwardMessages');
  assert.equal(report.calls[0].params.drop_author, true);
  assert.equal(report.calls[0].params.drop_media_captions, true);
  assert.deepEqual(report.calls[0].params.id, [10]);
  assert.deepEqual(report.errors, []);
});
