// Controlled latency, real browser filesystem writes. No Telegram requests.
const { launch, openPage } = require('../tests/helpers.cjs');
const assert = require('node:assert/strict');

async function run(browser, files, mib) {
  const page = await openPage(browser);
  try {
    return await page.evaluate(async ({ files, mib }) => {
      const unit = 1024 * 1024;
      const directory = await navigator.storage.getDirectory();
      let inFlight = 0, peak = 0, count = 0;
      window.createWriter = async name => (await directory.getFileHandle(name, { create: true })).createWritable();
      window.fetch = async (url, { headers }) => {
        const [start, last] = headers.Range.match(/\d+/g).map(Number);
        const end = Math.min(last + 1, start + unit, mib * unit);
        const file = Number(new URL(url).pathname.slice(1, -4));
        count++;
        peak = Math.max(peak, ++inFlight);
        await new Promise(resolve => setTimeout(resolve, 60));
        inFlight--;
        const data = new Uint8Array(end - start).fill(file * 20 + start / unit);
        return response('video/mp4', `bytes ${start}-${end-1}/${mib*unit}`, data);
      };
      const start = performance.now();
      const results = await Promise.all(Array.from({ length: files }, (_, i) =>
        downloads.video(`https://web.telegram.org/${i}.mp4`)));
      const ms = Math.round(performance.now() - start);
      for (const [i, result] of results.entries()) {
        if (result.state !== 'completed') throw new Error(errors.join(',') || result.state);
        const saved = await (await directory.getFileHandle(`${i}.mp4`)).getFile();
        const bytes = new Uint8Array(await saved.arrayBuffer());
        if (bytes.length !== mib * unit || bytes.some((b, j) => b !== i * 20 + Math.floor(j / unit))) {
          throw new Error('Output differs from source');
        }
      }
      return { ms, peak, count };
    }, { files, mib });
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await launch();
  try {
    for (const [files, mib] of [[1, 16], [8, 1], [6, 5]]) {
      const times = [];
      for (let i = 0; i < 3; ++i) {
        const sample = await run(browser, files, mib);
        assert.equal(sample.count, files * mib);
        times.push(sample);
      }
      times.sort((a, b) => a.ms - b.ms);
      console.log(JSON.stringify({ files, mib, medianMs: times[1].ms, samples: times }));
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
