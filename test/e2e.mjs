// Installs the extension in a throwaway Chrome profile and checks it on a page
// served as https://app.clockify.me, using field markup from Clockify's templates.
// Run: node test/e2e.mjs [folder for popup screenshots]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const shots = process.argv[2];
const text = {
  tracker: '<input id="tracker" type="text" name="autocomplete-input" class="cl-form-control cl-input-timetracker-main cl-cut-text">',
  entry: '<input id="entry" type="text" class="cl-form-control cl-input-description">',
  entryReadOnly: '<div id="entryReadOnly" data-cy="time-entry-description" class="cl-form-control cl-fake-input">x</div>',
  modal: '<app-textarea><textarea id="modal" name="description"></textarea></app-textarea>',
  search: '<input id="search" type="search">',
};
const kept = {
  start: '<input-time-ampm><input id="start" type="text" class="cl-form-control cl-input-time-picker" value="10:30 AM"></input-time-ampm>',
  duration: '<input-duration><input id="duration" type="text" class="cl-form-control cl-input-time-picker-sum" value="01:30:00"></input-duration>',
  sheet: '<input id="sheet" type="text" class="cl-form-control cl-form-control-sm cl-timesheet-input">',
  date: '<single-date-picker2><input id="date" type="text" class="cl-form-control cl-input-date-picker cl-text-center"></single-date-picker2>',
  rate: '<input id="rate" type="text" name="hourlyRate" inputNumber>',
  code: '<input id="code" type="text" autocomplete="one-time-code">',
  email: '<input id="email" type="email">',
  checkbox: '<input id="checkbox" type="checkbox">',
};
const dates = `<script>localStorage.setItem('user', JSON.stringify({ settings: { dateFormat: 'DD/MM/YYYY' } }))</script>
  <p id="numeric"> 27/12/2026 </p><p id="ranged">Dec 21, 2026 - Dec 27, 2026</p><p id="live">Today</p>
  <single-date-picker2><p id="picker">27/12/2026</p></single-date-picker2><p id="note">Release Dec 27, 2026</p>`;
const fonts = `<p id="fa400">سلام ۱۲۳</p><p id="fa700" style="font-weight:700">سلام</p><p id="latin">Hello 123</p>`;
const html = `<!doctype html><meta charset=utf-8><style>
  @font-face{font-family:Roboto;font-weight:400;src:local("DejaVu Sans"),local("Noto Sans"),local("Liberation Sans")}
  @font-face{font-family:Roboto;font-weight:700;src:local("DejaVu Sans"),local("Noto Sans"),local("Liberation Sans")}
  body{font-family:Roboto,sans-serif}.cl-form-control{width:300px;text-align:left}</style>${Object.values({ ...text, ...kept }).join('<br>')}${dates}${fonts}`;

const profile = mkdtempSync(join(tmpdir(), 'rtl-clockify-'));
const lang = process.env.TEST_LANG ?? 'en';
const chrome = spawn(process.env.CHROME ?? 'google-chrome', [
  '--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
  '--no-first-run', `--user-data-dir=${profile}`, `--lang=${lang}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], env: { ...process.env, LANGUAGE: lang } });

let id = 0, buffer = '';
const pending = new Map();
chrome.stdio[4].setEncoding('utf8').on('data', (d) => {
  const parts = (buffer + d).split('\0');
  buffer = parts.pop();
  for (const m of parts.map((p) => JSON.parse(p))) {
    if (m.id) {
      const { ok, fail } = pending.get(m.id);
      m.error ? fail(new Error(m.error.message)) : ok(m.result);
    } else if (m.method === 'Fetch.requestPaused') {
      send('Fetch.fulfillRequest', {
        requestId: m.params.requestId, responseCode: 200,
        responseHeaders: [{ name: 'content-type', value: 'text/html' }],
        body: Buffer.from(html).toString('base64'),
      }, m.sessionId);
    }
  }
});
const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
  pending.set(++id, { ok, fail });
  chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
});
const open = async (url, intercept) => {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  if (intercept) await send('Fetch.enable', { patterns: [{ urlPattern: 'https://app.clockify.me/*' }] }, sessionId);
  await send('Page.navigate', { url }, sessionId);
  const page = {
    run: async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
      return r.result.value;
    },
    until: async (expression) => {
      for (let i = 0; i < 100; i++) {
        if (await page.run(expression).catch(() => false)) return;
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error(`Timed out: ${expression}`);
    },
    cdp: (m, p) => send(m, p, sessionId),
  };
  return page;
};
const styles = (page) => page.run(`Object.fromEntries([...document.querySelectorAll('[id]')].map(e => {
  const s = getComputedStyle(e); return [e.id, s.direction + ' ' + s.textAlign + ' ' + s.unicodeBidi] }))`);
// Where the text is really painted: which half of the field has dark pixels.
const side = async (page, sel, value) => {
  const box = await page.run(`(() => { const e = document.querySelector('${sel}'); e.value = ${JSON.stringify(value)};
    e.style.cssText = 'border:0;outline:0;background:#fff;color:#000;resize:none;overflow:hidden';
    const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } })()`);
  const { data } = await page.cdp('Page.captureScreenshot', { clip: { ...box, scale: 1 } });
  return page.run(`(async () => { const i = new Image(); i.src = 'data:image/png;base64,${data}'; await i.decode();
    const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0);
    const d = c.getImageData(0, 0, i.width, i.height).data; let l = 0, r = 0;
    for (let p = 0; p < d.length; p += 4) if (d[p] < 128) (p / 4 % i.width < i.width / 2) ? l++ : r++;
    return l > r ? 'left' : r > l ? 'right' : 'none' })()`);
};

try {
  const ext = await send('Extensions.loadUnpacked', { path: resolve(import.meta.dirname, '../extension') });
  const page = await open('https://app.clockify.me/tracker', true);
  const mode = (m) => page.until(`document.documentElement.dataset.rtlForClockify === '${m}'`);

  await mode('always');
  let s = await styles(page);
  for (const k in text) assert.match(s[k], /^rtl right/, k);
  for (const k in kept) assert.match(s[k], /^ltr/, k);
  assert.equal(await side(page, '#tracker', 'hello'), 'right');
  assert.equal(await side(page, '#start', '10:30 AM'), 'left');

  await page.run(`document.body.insertAdjacentHTML('beforeend', '<input id=late type=text>')`);
  assert.match((await styles(page)).late, /^rtl right/, 'field added later');

  const popup = await open(`chrome-extension://${ext.id}/popup.html`);
  await popup.until(`document.querySelector('[value=always]')?.checked`);
  const heading = { fa: 'جهت فیلدهای متنی', ar: 'اتجاه حقول النص', he: 'כיוון שדות הטקסט', en: 'Text field direction' };
  const reads = (l) => popup.until(`document.querySelector('legend').textContent === '${heading[l]}' && document.documentElement.lang === '${l}'`);
  const first = lang === 'en' ? 'fa' : lang; // an English Chrome still starts in Persian
  await reads(first);
  assert.equal(await popup.run(`[...document.querySelectorAll('[data-msg]')].filter(e => !e.textContent).length`), 0);
  assert.equal(await popup.run(`document.querySelector('footer a').href`), 'https://t.me/me_mohammad_me');
  if (shots) {
    await popup.run('document.fonts.ready.then(() => true)');
    await popup.cdp('Emulation.setDeviceMetricsOverride', { width: 280, height: 425, deviceScaleFactor: 2, mobile: false });
    writeFileSync(join(shots, `popup-${lang}.png`), Buffer.from((await popup.cdp('Page.captureScreenshot')).data, 'base64'));
  }

  const pick = (l) => popup.run(`(() => { const s = document.querySelector('select'); s.value = '${l}'; s.dispatchEvent(new Event('change')) })()`);
  for (const l of ['en', 'ar', 'he', 'fa', 'en']) {
    await pick(l);
    await reads(l);
    assert.equal(await popup.run('document.documentElement.dir'), l === 'en' ? 'ltr' : 'rtl');
  }
  await popup.cdp('Page.reload');
  await reads('en'); // remembered

  await popup.run(`document.querySelector('[value=auto]').click()`);
  await mode('auto');
  for (const f of ['#tracker', '#modal']) {
    assert.equal(await side(page, f, 'hello'), 'left', `auto ${f} English`);
    assert.equal(await side(page, f, 'سلام'), 'right', `auto ${f} Persian`);
  }
  s = await styles(page);
  for (const k in kept) assert.match(s[k], /^ltr \S+ (?!plaintext)/, `auto ${k}`);

  await popup.run(`document.querySelector('[value=off]').click()`);
  await mode('off');
  s = await styles(page);
  for (const k in { ...text, ...kept }) assert.match(s[k], /^ltr \S+ (?!plaintext)/, `off ${k}`);

  // Persian text is drawn with Vazirmatn, Latin text is not.
  await page.run('document.fonts.ready.then(() => true)');
  await page.cdp('DOM.enable');
  await page.cdp('CSS.enable');
  const { root } = await page.cdp('DOM.getDocument');
  const drawnWith = async (sel) => {
    const { nodeId } = await page.cdp('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
    return (await page.cdp('CSS.getPlatformFontsForNode', { nodeId })).fonts.map((f) => f.familyName).join();
  };
  assert.match(await drawnWith('#fa400'), /Vazirmatn/);
  assert.match(await drawnWith('#fa700'), /Vazirmatn/);
  assert.doesNotMatch(await drawnWith('#latin'), /Vazirmatn/);

  // Dates: on by default.
  const shows = (sel, t) => page.until(`document.querySelector('${sel}').textContent.trim() === '${t}'`);
  assert.equal(await popup.run(`document.querySelector('[name=jalali]').checked`), true);
  await shows('#numeric', '۱۴۰۵/۱۰/۰۶');
  await shows('#ranged', '۳۰ آذر ۱۴۰۵ - ۶ دی ۱۴۰۵');
  await shows('#picker', '27/12/2026');
  await shows('#note', 'Release Dec 27, 2026');
  assert.equal(await page.run(`document.querySelector('#numeric').title`), '27/12/2026');
  await shows('#live', 'امروز');
  // Clockify updates the same text node in place.
  await page.run(`live = document.querySelector('#live').firstChild; live.data = '26/12/2026'`);
  await shows('#live', '۱۴۰۵/۱۰/۰۵');
  await page.run(`live.data = '25/12/2026'`);
  await shows('#live', '۱۴۰۵/۱۰/۰۴');
  assert.equal(await page.run(`live.parentElement.title`), '25/12/2026');
  await page.run(`live.data = 'No entries'`);
  await page.until(`!live.parentElement.title`);
  await page.run(`document.body.insertAdjacentHTML('beforeend', '<div><p id=added>27/12/2026</p></div>')`);
  await shows('#added', '۱۴۰۵/۱۰/۰۶');
  await popup.run(`document.querySelector('[name=jalali]').click()`);
  await shows('#numeric', '27/12/2026');
  await shows('#added', '27/12/2026');
  assert.equal(await page.run(`document.querySelector('#numeric').hasAttribute('title')`), false);

  const again = await open('https://app.clockify.me/tracker', true);
  await again.until(`document.documentElement.dataset.rtlForClockify === 'off'`);
  console.log(`ok (${lang})`);
} finally {
  const exited = new Promise((r) => chrome.once('exit', r));
  send('Browser.close').catch(() => {});
  await exited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
