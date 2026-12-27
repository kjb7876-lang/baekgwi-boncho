'use strict';
/*
 * Phone performance probe. One shot: serves a build the way GitHub Pages does
 * (gzip, ETag, max-age=600), opens it in Chromium with phone emulation and
 * prints one JSON report.
 *
 *   node scripts/perf_phone.cjs [dist-dir] [--out report.json]
 *
 * Needs Playwright (not a project dependency). CI runs it as a report-only job.
 * Numbers come from an emulated mid-range phone (CPU 4x slower, throttled
 * network). They rank builds against each other; they are not a real device.
 *   PERF_CPU=6      slow the CPU 6x instead of 4x (a low-end phone)
 *   PERF_MEMORY=2   report 2GB of memory to the page, so the game picks its low-end graphics itself
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');
const {chromium} = require('playwright');

const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
const out = outAt < 0 ? null : args.splice(outAt, 2)[1];
const root = path.resolve(args[0] || 'dist');
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.json':'application/json', '.css':'text/css',
  '.webp':'image/webp', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.webmanifest':'application/manifest+json',
  '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.m4a':'audio/mp4'};
const squeezed = new Map();
let maxAge = 600;
const server = http.createServer((req, res) => {
  let name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (name.endsWith('/')) name += 'index.html';
  const file = path.join(root, name);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  const stat = fs.statSync(file), etag = '"' + stat.size.toString(16) + '-' + Math.floor(stat.mtimeMs).toString(16) + '"';
  const type = types[path.extname(file)] || 'application/octet-stream';
  const head = {'content-type': type, etag, 'cache-control': 'max-age=' + maxAge};
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); res.end(); return; }
  let body = fs.readFileSync(file);
  if (/text|javascript|json|svg|manifest/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    if (!squeezed.has(file)) squeezed.set(file, zlib.gzipSync(body, {level: 6}));
    body = squeezed.get(file); head['content-encoding'] = 'gzip';
  }
  head['content-length'] = body.length;
  res.writeHead(200, head); res.end(body);
});

const networks = {
  // Chrome DevTools presets.
  slow4g: {label: '느린 4G (1.6Mbps)', download: 1.6e6 / 8 * .9, upload: 750e3 / 8 * .9, latency: 150 * 3.75},
  fast4g: {label: '빠른 4G (9Mbps)', download: 9e6 / 8 * .9, upload: 1.5e6 / 8 * .9, latency: 60 * 2.75}
};
const phone = {viewport: {width: 390, height: 844}, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A546N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'};
const probe = () => {
  // Fixed seed so both builds play the same first night.
  crypto.getRandomValues = a => { a[0] = 18210321; return a; };
  window.__pictures = [];
  const Native = window.Image;
  window.Image = function (...a) {
    const image = new Native(...a), born = performance.now();
    image.addEventListener('load', () => window.__pictures.push({ms: Math.round(performance.now() - born), at: Math.round(performance.now()), inline: image.src.startsWith('data:')}));
    return image;
  };
  window.Image.prototype = Native.prototype;
};
const round = n => Math.round(n * 10) / 10;
const CPU = Number(process.env.PERF_CPU) || 4, MEMORY = Number(process.env.PERF_MEMORY) || 0;
const memoryProbe = gb => { Object.defineProperty(Navigator.prototype, 'deviceMemory', {configurable: true, get: () => gb}); };

function rendererMemory(browserPid) {
  // Largest renderer below the browser process is the game tab.
  const kids = [];
  for (const pid of fs.readdirSync('/proc').filter(n => /^\d+$/.test(n))) {
    try {
      const cmd = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8');
      if (!cmd.includes('--type=renderer')) continue;
      const roll = fs.readFileSync('/proc/' + pid + '/smaps_rollup', 'utf8');
      kids.push(Number(/Pss:\s+(\d+)/.exec(roll)[1]) / 1024);
    } catch {}
  }
  return kids.length ? round(Math.max(...kids)) : null;
}

async function load(browser, base, net, repeat) {
  const context = await browser.newContext(phone);
  await context.addInitScript(probe);
  if (MEMORY) await context.addInitScript(memoryProbe, MEMORY);
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Performance.enable');
  let bytes = 0, requests = 0;
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; requests++; });
  const visit = async () => {
    await page.goto(base, {waitUntil: 'load', timeout: 180000});
    const timing = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0], paint = performance.getEntriesByName('first-contentful-paint')[0];
      return {firstPaint: paint ? Math.round(paint.startTime) : null, playable: Math.round(nav.domContentLoadedEventEnd)};
    });
    // A new player reads the foreword first; the battlefield picture is requested once it closes.
    await page.evaluate(() => { window.__pictures.length = 0; if (typeof TitleScreen !== 'undefined') TitleScreen.skip(); if (!document.getElementById('chronicleWrap').hidden) closeChronicle(); });
    await page.waitForFunction(() => window.__pictures.length > 0, null, {timeout: 30000}).catch(() => {});
    timing.fieldArtWait = await page.evaluate(() => window.__pictures.length ? window.__pictures[0].ms : null);
    return timing;
  };
  if (repeat) {
    // Unthrottled first visit, then let any service worker settle before the measured return visit.
    await visit(); await page.waitForTimeout(repeat === 'offline' ? 25000 : 4000);
    bytes = 0; requests = 0;
  }
  if (repeat === 'offline') await context.setOffline(true);
  else await cdp.send('Network.emulateNetworkConditions', {offline: false, downloadThroughput: net.download, uploadThroughput: net.upload, latency: net.latency});
  await cdp.send('Emulation.setCPUThrottlingRate', {rate: CPU});
  let timing;
  try { timing = await visit(); } catch (error) { await context.close(); return {failed: String(error.message).split('\n')[0]}; }
  const result = {...timing, kilobytes: Math.round(bytes / 1024), requests};
  await context.close();
  return result;
}

async function play(browser, base) {
  const context = await browser.newContext(phone);
  await context.addInitScript(probe);
  if (MEMORY) await context.addInitScript(memoryProbe, MEMORY);
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
  await page.goto(base, {waitUntil: 'load'});
  await page.evaluate(() => { if (typeof TitleScreen !== 'undefined') TitleScreen.skip(); if (!document.getElementById('chronicleWrap').hidden) closeChronicle(); });
  await page.waitForTimeout(3000);
  await cdp.send('HeapProfiler.collectGarbage');
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const idle = await metric();
  const memory = {heapMb: round(idle.JSHeapUsedSize / 1048576), tabMb: rendererMemory(), nodes: idle.Nodes};
  await cdp.send('Emulation.setCPUThrottlingRate', {rate: CPU});
  const busy = async seconds => {
    await page.evaluate(() => {
      const run = window.__run = (window.__run || 0) + 1; let last = 0;
      window.__frames = 0; window.__slow = 0; window.__script = 0;
      if (!window.__timed) { const game = window.frame; window.__timed = true; window.frame = ms => { const a = performance.now(); game(ms); window.__script += performance.now() - a; }; }
      const count = t => { if (run !== window.__run) return; if (last && t - last > 50) window.__slow++; last = t; window.__frames++; requestAnimationFrame(count); };
      requestAnimationFrame(count);
    });
    const a = await metric(); await page.waitForTimeout(seconds * 1000); const b = await metric();
    const frames = await page.evaluate(() => [window.__frames, window.__slow, window.__script]);
    const wall = b.Timestamp - a.Timestamp;
    return {cpuPercent: round((b.TaskDuration - a.TaskDuration) / wall * 100), scriptPercent: round((b.ScriptDuration - a.ScriptDuration) / wall * 100),
      layoutPercent: round((b.LayoutDuration + b.RecalcStyleDuration - a.LayoutDuration - a.RecalcStyleDuration) / wall * 100),
      fps: round(frames[0] / wall), framesOver50ms: frames[1], gameMsPerFrame: round(frames[2] / Math.max(1, frames[0]))};
  };
  const shop = await busy(8);
  // Same first night as tests/support.cjs beginNight, then real time.
  const phase = await page.evaluate(() => {
    S.meta.brewOff = true; // measure the battle, not the brewing scene before it
    Rx.writeDraft('base', '쌍화탕'); Rx.lockFormula(); Weather.spin(); Weather.tick(4); Weather.beginHarvest();
    tick(1); tick(1); tick(1); Weather.tick(200); startWave(); return S.phase;
  });
  await page.waitForTimeout(1500);
  const combat = phase === 'combat' ? await busy(10) : {failed: phase};
  await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1});
  await cdp.send('HeapProfiler.collectGarbage');
  const after = await metric();
  memory.combatHeapMb = round(after.JSHeapUsedSize / 1048576); memory.combatTabMb = rendererMemory();
  const graphics = await page.evaluate(() => (S.meta.graphics || 'auto') + (S.meta.graphicsAuto ? ' (auto)' : ''));
  await context.close();
  return {memory, shop, combat, graphics};
}

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const files = [];
  (function walk(dir) { for (const n of fs.readdirSync(dir)) { const f = path.join(dir, n); fs.statSync(f).isDirectory() ? walk(f) : files.push(f); } })(root);
  const html = fs.readFileSync(path.join(root, 'index.html'));
  const report = {phone: {cpuSlowdown: CPU, deviceMemoryGb: MEMORY || 'browser default'}, build: {files: files.length, totalKb: Math.round(files.reduce((s, f) => s + fs.statSync(f).size, 0) / 1024),
    htmlKb: Math.round(html.length / 1024), htmlGzipKb: Math.round(zlib.gzipSync(html, {level: 6}).length / 1024)}, firstVisit: {}, returnVisit: {}};
  for (const [key, net] of Object.entries(networks)) {
    console.error('measuring', key);
    report.firstVisit[key] = {network: net.label, ...await load(browser, base, net, false)};
    report.returnVisit[key] = {network: net.label, ...await load(browser, base, net, true)};
  }
  // Pages lets the browser reuse the page for ten minutes; a later offline visit depends on the service worker.
  maxAge = 1;
  report.offlineReturn = await load(browser, base, null, 'offline');
  maxAge = 600;
  Object.assign(report, await play(browser, base));
  await browser.close(); server.close();
  const text = JSON.stringify(report, null, 1);
  if (out) fs.writeFileSync(out, text + '\n');
  console.log(text);
})().catch(error => { console.error(error); process.exit(1); });
