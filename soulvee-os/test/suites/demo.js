// The demo (npm run demo), used the way you'd use it, plus the promises that keep it safe: it won't start
// where it could touch real things, never passes on your keys, keeps its data in a temporary folder that it
// deletes, stays off 8787 and never replaces records you already have in the browser. This suite starts the
// demo itself, with a pretend .env, pretend keys and a pretend data folder set, to prove none are used.
// Run it with: node test/run.js demo
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const shared = require('../stand-ins/env');

const OUT = process.argv[2];
const APP = path.join(__dirname, '..', '..');
const DEMO = 'http://localhost:8780'; // the address you open
const DIRECT = 'http://127.0.0.1:8780'; // the same server, for calls from this script
const PLATFORMS = shared.local(shared.PORTS.platforms);
const STORE = 'soulvee-os:v1';
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok: !!ok }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  — ' + extra : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 6000) => { for (let t = 0; t < ms; t += 150) { if (await fn()) return true; await sleep(150); } return false; };
const answers = (port, host = '127.0.0.1') => new Promise(resolve => {
  const socket = net.connect(port, host);
  socket.setTimeout(2000, () => { socket.destroy(); resolve(false); });
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});
const getJSON = url => fetch(url).then(r => r.json());

function watchErrors(page, errs) {
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/fonts\.(googleapis|gstatic)\.com|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ERR_TUNNEL|net::ERR_/i.test(t)) return; // blocked font CDN
    errs.push('console: ' + t);
  });
}
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The form control inside <label><span>Text</span>…</label>, matched on the exact label text.
const F = (scope, text) => scope.locator('label').filter({ has: scope.locator('span', { hasText: new RegExp('^' + esc(text) + '$') }) }).locator('input, select, textarea').first();
const card = (page, text, tag = 'p.font-semibold') => page.locator('div.rounded-2xl', { has: page.locator(tag, { hasText: text }) }).last();
const dialog = page => page.locator('div[role=dialog]');
const tab = (page, name) => page.locator('nav button', { hasText: name }).click();
const toastSeen = (page, text, ms = 6000) => until(async () => (await page.locator('div.fixed.bottom-5').allInnerTexts()).some(t => t.includes(text)), ms);
const banner = page => page.getByRole('status', { name: 'Demo', exact: true });
const invoice = (page, number) => page.evaluate(([key, n]) => {
  const s = JSON.parse(localStorage.getItem(key) || '{}');
  return Object.values((s.collections || {}).invoices || {}).find(i => i.number === n) || null;
}, [STORE, number]);

// What the demo must never use: a .env with keys, a data folder with accounts, and keys, a token, a port
// and an open address in its environment. All are pretend, and none may reach the demo.
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'soulvee-demo-test-'));
const FAKE_ENV = path.join(scratch, '.env');
fs.writeFileSync(FAKE_ENV, 'ANTHROPIC_API_KEY=sk-ant-DOTENV-never-use\nBUFFER_API_KEY=buf-DOTENV-never-use\n');
const REAL_DIR = path.join(scratch, 'real-data');
fs.mkdirSync(REAL_DIR);
fs.writeFileSync(path.join(REAL_DIR, 'accounts.json'), JSON.stringify({ accounts: [{ id: 'real', name: 'My real Page' }] }));
const RISKY = { ANTHROPIC_API_KEY: 'sk-ant-REAL-never-use', BUFFER_API_KEY: 'buf-REAL-never-use', SOULVEE_ACCESS_TOKEN: 'real-token-never-use', SOULVEE_ENV_FILE: FAKE_ENV, SOULVEE_DATA_DIR: REAL_DIR, PORT: '8787', HOST: '0.0.0.0' };

// The data folder next to the app, if this computer has one, must look the same afterwards.
const APP_DATA = path.join(APP, 'data');
const snapshot = dir => {
  if (!fs.existsSync(dir)) return 'absent';
  return fs.readdirSync(dir).sort().map(f => { const st = fs.statSync(path.join(dir, f)); return `${f}:${st.size}:${st.mtimeMs}`; }).join('|');
};
const before = { app: snapshot(APP_DATA), real: snapshot(REAL_DIR) };

// Starts npm run demo's launcher. If this test crashes, the launcher's message channel closes and it stops too.
const live = new Set();
function startDemo(args = []) {
  const kid = spawn(process.execPath, [path.join(APP, 'demo', 'run.js'), '--no-open', ...args], { cwd: APP, env: { ...process.env, ...RISKY }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  kid.output = '';
  kid.stdout.on('data', c => { kid.output += c; });
  kid.stderr.on('data', c => { kid.output += c; });
  kid.done = new Promise(resolve => kid.once('exit', code => { live.delete(kid); resolve(code); }));
  live.add(kid);
  return kid;
}
const ready = kid => until(() => /Press Ctrl\+C to stop the demo/.test(kid.output) || kid.exitCode !== null, 60000);
const folderOf = kid => ((kid.output.match(/temporary folder:\s*\n\s*(\S[^\n]*)/) || [])[1] || '').trim();
const finished = kid => Promise.race([kid.done, sleep(15000).then(() => 'still running')]);
process.on('exit', () => live.forEach(k => k.kill()));

// Starts the server in demo mode by hand, the wrong way. It must refuse; if it starts, it's stopped at once.
function wrongStart(env) {
  return new Promise(resolve => {
    const kid = spawn(process.execPath, [path.join(APP, 'server.js')], { cwd: APP, env: { ...process.env, PORT: '8780', SOULVEE_DEMO: '1', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    const take = c => { out += c; if (out.includes('running on')) kid.kill('SIGKILL'); };
    kid.stdout.on('data', take);
    kid.stderr.on('data', take);
    const timer = setTimeout(() => kid.kill('SIGKILL'), 10000);
    kid.once('exit', code => { clearTimeout(timer); resolve({ code, out }); });
  });
}

(async () => {
  /* ============ 1. It won't start where it could touch real things ============ */
  const at8787 = await answers(8787); // your own copy may be open while the tests run; either way it's left alone
  const refused = startDemo(['--port', '8787']);
  check('The demo refuses port 8787, the address of your real copy', (await finished(refused)) === 1 && refused.output.includes('8787 is the address of your real Soulvee OS'), refused.output.trim().slice(-200));
  const nearEnv = await wrongStart({ SOULVEE_ENV_FILE: FAKE_ENV, SOULVEE_DATA_DIR: path.join(scratch, 'elsewhere') });
  check('Demo mode refuses to start when it would read a .env file', nearEnv.code === 1 && nearEnv.out.includes('Demo mode needs SOULVEE_ENV_FILE=none'), nearEnv.out.trim().slice(-200));
  const inData = await wrongStart({ SOULVEE_ENV_FILE: 'none' });
  check('Demo mode refuses to start in the real data folder', inData.code === 1 && inData.out.includes('a data folder of its own'), inData.out.trim().slice(-200));
  check('Nothing was left on the demo address', !(await answers(8780)));

  /* ============ 2. npm run demo starts everything, with pretend keys only ============ */
  const demo = startDemo();
  await ready(demo);
  check('The demo starts and says where to open it', /The Soulvee OS demo is running:\s+http:\/\/localhost:8780/.test(demo.output), demo.output.trim().slice(-400));
  check('It connects 16 pretend accounts and leaves 7 unread messages', demo.output.includes('16 pretend accounts, and 7 unread messages'));
  const folder = folderOf(demo);
  const isNew = folder && path.basename(folder).startsWith('soulvee-demo-') && ![REAL_DIR, APP_DATA].map(d => path.resolve(d)).includes(path.resolve(folder));
  check('Its data goes in a new temporary folder, not your data folder', isNew && fs.existsSync(path.join(folder, 'demo-sample.json')), folder);
  const health = await getJSON(DIRECT + '/api/health');
  check('The server says it is a demo', !!(health.demo && health.demo.run));
  check('Your copy on 8787 is left alone', (await answers(8787)) === at8787);
  const lan = Object.values(os.networkInterfaces()).flat().find(a => a && a.family === 'IPv4' && !a.internal);
  if (lan) check("Other devices on the network can't reach the demo", !(await answers(8780, lan.address)));
  check('The pretend accounts are there', (await getJSON(DIRECT + '/api/accounts')).accounts.length === 16);

  /* ============ 3. Using it in the browser ============ */
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  watchErrors(page, errs);
  page.on('dialog', d => d.accept());
  await page.goto(DEMO + '/', { waitUntil: 'load' });
  check('The Demo banner shows', await until(async () => (await banner(page).count()) > 0 && (await banner(page).innerText()).includes('Nothing is posted, sent or charged for real')));
  check('The sample business loads by itself', await until(async () => (await page.locator('main').innerText()).includes('Last backup 9 days ago')));
  const half = (d => `H${d.getMonth() < 6 ? 1 : 2} ${d.getFullYear()}`)(new Date());
  const opening = await page.locator('main').innerText();
  check('Command opens on the half-year the demo runs in, with its ₦25M target', opening.includes(`Collected by brand · ${half}`) && opening.includes(`${half} revenue target`) && opening.includes('of ₦25,000,000 collected'));
  await page.locator('main button', { hasText: /^All time$/ }).click();
  const command = await page.locator('main').innerText();
  check('Command shows the sample numbers', command.includes('₦4.72M') && command.includes('₦3.38M') && command.includes('₦4.01M'), command.slice(0, 300).replace(/\n/g, ' | '));
  await page.screenshot({ path: OUT + '/demo.png' });
  await tab(page, 'CRM');
  const crm = await page.locator('main').innerText();
  check('CRM has the sample clients', crm.includes('Ada Obi') && crm.includes('Ngozi Eze') && crm.includes('Kemi Ade'));

  // Inbox: messages are linked to the clients they came from, and a drafted reply goes to the pretend Telegram.
  await tab(page, 'Inbox');
  check('The Inbox shows 7 unread messages', /Inbox\s*7/.test(await page.locator('nav').innerText()));
  for (const [who, how] of [['Ngozi Eze', 'WhatsApp'], ['Ada Obi', 'Gmail'], ['Kemi Ade', 'Telegram']]) {
    await page.locator('main button', { hasText: who }).first().click();
    check(`${who}'s ${how} message is linked to their contact`, await until(async () => (await page.getByRole('button', { name: 'Contact: ' + who }).count()) > 0));
  }
  await page.getByRole('button', { name: '✦ Draft reply' }).click();
  check('The pretend Claude drafts a reply that fits the message', await until(async () => (await page.getByLabel('Reply').inputValue()).includes('extra hour'), 10000));
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  check('The reply goes to the pretend Telegram', await until(async () => (await getJSON(PLATFORMS + '/__log')).some(c => c.path.endsWith('/sendMessage') && c.body.chat_id === '4242' && String(c.body.text).includes('extra hour'))));

  // AI Agent: answers from the demo's own numbers, and says it's the demo.
  await tab(page, 'AI Agent');
  await page.locator('form textarea').fill('How is the business doing?');
  await page.locator('form textarea').press('Enter');
  check('The AI Agent answers from the demo numbers', await until(async () => { const t = await page.locator('main').innerText(); return t.includes('INV-SMC-IKOYIROY-007') && t.includes('₦3,075,000') && t.includes('This is the demo'); }, 20000));
  check('…for the half-year it runs in, against that half’s target', (await page.locator('main').innerText()).includes(`of your ₦25,000,000 ${half} target`));

  // Content: five posts with pictures, then one published to the pretend Instagram.
  await tab(page, 'Content');
  await page.getByLabel('Make an image for each post').first().check();
  await F(page, 'Goal or topic').fill('Fill the last wedding dates');
  await page.getByRole('button', { name: 'Generate posts' }).click();
  check('Content Studio writes five posts and makes their pictures', await toastSeen(page, '5 images added', 30000));
  const titles = await page.locator('div.rounded-2xl p.font-semibold').allInnerTexts();
  check('The five posts are all different', ['Last wedding dates', 'Wedding teaser reel', 'Behind the decks', 'Corporate party slots', 'Friday mix is up'].every(t => titles.includes(t)) && !titles.some(t => /\(\d+\)$/.test(t)));
  const post = card(page, /^Last wedding dates$/);
  await post.getByRole('button', { name: 'Approve' }).click();
  await post.getByRole('button', { name: 'Publish…' }).click();
  await dialog(page).waitFor();
  const now = dialog(page).getByLabel('Now', { exact: true });
  if (await now.count()) await now.check();
  await dialog(page).getByRole('button', { name: /^Post now to \d+ accounts?$/ }).click();
  check('Publishing confirms', await toastSeen(page, 'Posted to', 10000));
  const log = await getJSON(PLATFORMS + '/__log');
  check('The pretend Instagram got the post and its picture', log.some(c => /\/ig1\/media_publish$/.test(c.path)) && log.some(c => /\/ig1\/media$/.test(c.path) && /^http:\/\/127\.0\.0\.1:8794\//.test(c.body.image_url)));

  // Money, then Start over.
  await tab(page, 'Money');
  await card(page, /^INV-SMC-KEMIADE-006$/, 'p').getByRole('button', { name: 'Mark paid' }).click();
  await dialog(page).getByRole('button', { name: 'Mark paid' }).click();
  check('An invoice can be marked paid', await toastSeen(page, 'marked paid'));
  check('…and is saved as paid', ((await invoice(page, 'INV-SMC-KEMIADE-006')) || {}).status === 'paid');
  await banner(page).getByRole('button', { name: 'Start over' }).click();
  check('Start over puts the sample business back', await toastSeen(page, 'The sample business is back to the start', 8000) && await until(async () => { const i = await invoice(page, 'INV-SMC-KEMIADE-006'); return i && i.status !== 'paid' && i.paidNgn === 300000; }));
  await card(page, /^INV-SMC-KEMIADE-006$/, 'p').getByRole('button', { name: 'Mark paid' }).click();
  await dialog(page).getByRole('button', { name: 'Mark paid' }).click();
  await toastSeen(page, 'marked paid'); // changed again, so the next demo has something to reset

  // On a phone the banner is one short line and nothing runs off the screen.
  await page.setViewportSize({ width: 390, height: 844 });
  await tab(page, 'Command');
  await page.waitForTimeout(300);
  check('On a phone the banner is short', await banner(page).getByText('Sample business. Nothing is sent for real.').isVisible() && !(await banner(page).getByText('Nothing is posted, sent or charged for real.').isVisible()));
  check('On a phone nothing runs off the screen', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.screenshot({ path: OUT + '/demo-phone.png' });

  /* ============ 4. Records you already have at the demo's address are never replaced ============ */
  const realCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const real = await realCtx.newPage();
  watchErrors(real, errs);
  await real.goto(DEMO + '/api/health');
  const mine = JSON.stringify({ collections: { contacts: { c1: { id: 'c1', name: 'Real Client Ltd', email: 'owner@realclient.example', createdAt: new Date().toISOString() } } }, docs: {} });
  await real.evaluate(([key, value]) => localStorage.setItem(key, value), [STORE, mine]);
  await real.goto(DEMO + '/', { waitUntil: 'load' });
  check('With your own records there, the banner says the sample was not loaded', await until(async () => (await banner(real).count()) > 0 && /wasn.t loaded and nothing was changed/.test(await banner(real).innerText())));
  check('…and names another address to use', (await banner(real).innerText()).includes('npm run demo -- --port 8781'));
  check('…and offers no Start over', (await banner(real).getByRole('button', { name: 'Start over' }).count()) === 0);
  check('Your records are exactly as they were', (await real.evaluate(key => localStorage.getItem(key), STORE)) === mine);
  check("The demo can't reset your records", await real.evaluate(() => window.SoulveeOS.demoReset().then(() => false, e => /Only the demo/.test(e.message))));
  await tab(real, 'CRM');
  const realCrm = await real.locator('main').innerText();
  check('CRM shows your client and no sample ones', realCrm.includes('Real Client Ltd') && !realCrm.includes('Ada Obi'));
  await real.screenshot({ path: OUT + '/demo-not-loaded.png' });

  /* ============ 5. Keys: the pretend services only ever saw pretend ones ============ */
  const asked = await getJSON(shared.local(shared.PORTS.claude) + '/__requests');
  check('The pretend Claude answered the AI requests', asked.length >= 4, `${asked.length} requests`);
  check('Every AI request carried the pretend key, never yours', asked.length > 0 && asked.every(r => r.key === 'sk-ant-test-key'), [...new Set(asked.map(r => r.key))].join(', '));
  check('No key, token or address of yours reached a pretend service', !/never-use/.test(JSON.stringify(asked) + JSON.stringify(await getJSON(PLATFORMS + '/__log'))));

  /* ============ 6. Ctrl+C stops everything and deletes the temporary folder ============ */
  const firstRun = health.demo && health.demo.run;
  if (process.platform === 'win32') demo.send('stop'); // Windows can't send Ctrl+C to a program
  else demo.kill('SIGINT'); // what Ctrl+C sends
  const code = await finished(demo);
  check('Ctrl+C stops the demo cleanly', code === 0 && demo.output.includes('Demo stopped. Its temporary folder is deleted.'), `exit ${code}`);
  check('Its temporary folder is deleted', !fs.existsSync(folder));
  const ports = [8780, ...Object.values(shared.PORTS)];
  check('Nothing is left running', (await Promise.all(ports.map(p => answers(p)))).every(a => !a));

  /* ============ 7. The next demo starts fresh, and still leaves your records alone ============ */
  const again = startDemo();
  await ready(again);
  const health2 = await getJSON(DIRECT + '/api/health');
  check('A new demo has a new name', !!(health2.demo && health2.demo.run) && health2.demo.run !== firstRun);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload({ waitUntil: 'load' });
  check('The next demo starts from the sample again', await until(async () => { const i = await invoice(page, 'INV-SMC-KEMIADE-006'); return i && i.status !== 'paid' && i.paidNgn === 300000; }));
  await real.reload({ waitUntil: 'load' });
  check('…and your records at its address are still untouched', await until(async () => (await banner(real).count()) > 0 && /wasn.t loaded/.test(await banner(real).innerText())) && (await real.evaluate(key => localStorage.getItem(key), STORE)) === mine);
  check('No errors on the pages', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close();
  // The stop message works on every computer, so it's checked here too.
  again.send('stop');
  check('The stop message the tests use on Windows also stops it cleanly', (await finished(again)) === 0 && !fs.existsSync(folderOf(again)));

  /* ============ 8. The real data folders were never touched ============ */
  check('The data folder next to the app is untouched', snapshot(APP_DATA) === before.app);
  check('The data folder named in the environment is untouched', snapshot(REAL_DIR) === before.real);

  fs.rmSync(scratch, { recursive: true, force: true });
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
