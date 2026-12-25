#!/usr/bin/env node
// npm run demo: a safe, clickable copy of Soulvee OS with a sample business, pretend accounts and pretend
// messages, for trying the app or showing it to someone. It starts the stand-ins the tests use (a pretend
// Claude, Buffer, image service and social platforms) and a separate Soulvee OS server that never reads
// .env and keeps its data in a temporary folder, deleted when the demo stops. Your own copy (port 8787),
// its data folder and your real accounts are never touched.
//   npm run demo                    start it and open the browser
//   npm run demo -- --port 8781     use another address (the sample loads per address)
//   npm run demo -- --no-open       start it without opening the browser
// Press Ctrl+C to stop it.
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const shared = require('../test/stand-ins/env');
const sampleData = require('./sample-data');

const APP = path.join(__dirname, '..');
const args = process.argv.slice(2);
const option = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const PORT = Number(option('--port') || process.env.DEMO_PORT || 8780);
const ADDRESS = `http://localhost:${PORT}`; // what you open; the browser keeps each address's records apart
const BASE = `http://127.0.0.1:${PORT}`; // what this script calls
const PLATFORMS = shared.local(shared.PORTS.platforms);
const TELEGRAM_TOKEN = '123456789:NOT-A-REAL-TOKEN_soulvee-os-tests-only';

const kids = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = (...lines) => console.log(lines.join('\n'));
const quit = message => { say('', message, ''); process.exit(1); };

// Whether something already answers on a port.
const answers = port => new Promise(resolve => {
  const socket = net.connect(port, '127.0.0.1');
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});

function checkFirst() {
  if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) quit(`"${option('--port') || process.env.DEMO_PORT}" isn't a port the demo can use. Pick a number from 1024 to 65535, for example: npm run demo -- --port 8781`);
  if (PORT === 8787) quit('8787 is the address of your real Soulvee OS, so the demo stays off it. Use another port, for example: npm run demo -- --port 8781');
  if (Object.values(shared.PORTS).includes(PORT)) quit(`Port ${PORT} is used by the demo's pretend services. Use another port, for example: npm run demo -- --port 8781`);
  try { require.resolve('@anthropic-ai/sdk', { paths: [APP] }); }
  catch { quit('The demo needs the app\'s libraries. Run this once, then try again:\n  npm install'); }
}

async function checkPorts() {
  if (await answers(PORT)) quit(`Something is already using port ${PORT}, maybe another demo. Stop it, or use another port:\n  npm run demo -- --port ${PORT + 1}`);
  for (const port of Object.values(shared.PORTS)) {
    if (await answers(port)) quit(`Port ${port} is in use, probably by the tests (npm run test:browser) or another demo. Let them finish, then try again.`);
  }
}

// A temporary folder for the demo server's data and the logs, deleted when the demo stops.
function makeFolder() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'soulvee-demo-'));
  fs.writeFileSync(path.join(dir, 'demo-sample.json'), JSON.stringify(sampleData(new Date())));
  return dir;
}

function start(file, argv, env, log) {
  const out = fs.openSync(log, 'a');
  const kid = spawn(process.execPath, [file, ...argv], { cwd: APP, env, stdio: ['ignore', out, out], windowsHide: true });
  fs.closeSync(out);
  kid.done = new Promise(resolve => kid.once('exit', resolve));
  kids.push(kid);
  return kid;
}

const tail = file => { try { return fs.readFileSync(file, 'utf8').trim().split('\n').slice(-12).join('\n'); } catch { return '(no log)'; } };

async function startAll(dir) {
  const env = shared.cleanEnv();
  const standInLog = path.join(dir, 'stand-ins.log');
  const serverLog = path.join(dir, 'server.log');
  for (const [file, argv] of shared.standIns({ demo: true })) start(file, argv, env, standInLog);
  const server = start(path.join(APP, 'server.js'), [], {
    ...env,
    ...shared.SERVER_ENV,
    PORT: String(PORT),
    HOST: '127.0.0.1', // this computer only
    SOULVEE_DATA_DIR: dir,
    SOULVEE_DEMO: '1',
    SOULVEE_ENV_FILE: 'none',
    // Quicker checks than normal, so scheduled posts and messages show up within seconds.
    SOULVEE_SCHEDULER_MS: '5000', SOULVEE_INBOX_MS: '10000', SOULVEE_SLOW_POLL_MS: '10000', SOULVEE_MEDIA_POLL_MS: '200',
  }, serverLog);
  const ports = [PORT, ...Object.values(shared.PORTS)];
  for (let i = 0; i < 100; i++) {
    if (kids.some(k => k.exitCode !== null)) break;
    if ((await Promise.all(ports.map(answers))).every(Boolean)) return;
    await sleep(200);
  }
  const why = server.exitCode !== null ? tail(serverLog) : tail(standInLog);
  throw new Error(`The demo didn't start. The last lines of its log:\n${why}`);
}

async function api(method, route, body) {
  const res = await fetch(BASE + route, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${route}: ${(json.error && json.error.message) || res.status}`);
  return json;
}

// Signs in the way a browser would: Soulvee OS, then the platform's (pretend) sign-in page, then back.
async function signIn(provider) {
  const { url } = await api('POST', `/api/accounts/oauth/${provider}`);
  const auth = await fetch(url, { redirect: 'manual' });
  const back = String(auth.headers.get('location') || '').replace('//localhost:', '//127.0.0.1:');
  const done = await fetch(back, { redirect: 'manual' });
  const final = String(done.headers.get('location') || '');
  if (!final.includes('connected=')) throw new Error(`${provider} sign-in didn't finish: ${decodeURIComponent(final)}`);
}

const pushToPlatform = (kind, body) => fetch(`${PLATFORMS}/__push/${kind}`, { method: 'POST', body: JSON.stringify(body) });
// A WhatsApp message arrives the way Meta delivers one: a webhook signed with the app secret.
function whatsapp(from, name, text) {
  const body = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: 'waba1', changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', metadata: { display_phone_number: '2348030000000', phone_number_id: '106540352242922' }, contacts: [{ profile: { name }, wa_id: from }], messages: [{ from, id: 'wamid.' + crypto.randomUUID(), timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: { body: text } }] } }] }] });
  const signature = 'sha256=' + crypto.createHmac('sha256', shared.SERVER_ENV.META_APP_SECRET).update(body).digest('hex');
  return fetch(BASE + '/webhooks/meta', { method: 'POST', headers: { 'content-type': 'application/json', 'x-hub-signature-256': signature }, body });
}

// The pretend accounts: what Accounts → Connect or Sign in would bring in, one of each platform.
async function connectAccounts() {
  await api('POST', '/api/accounts/connect/telegram', { token: TELEGRAM_TOKEN, chats: '@soulveemusic, @soulveeplus' });
  for (const provider of ['meta', 'threads', 'x', 'linkedin', 'gmail']) await signIn(provider);
  await api('POST', '/api/accounts/connect/whatsapp', { token: 'WA-TOKEN-' + 'x'.repeat(30), phoneNumberId: '106540352242922', appSecret: 'wa-app-secret' });
  await api('POST', '/api/accounts/connect/reddit', { clientId: 'rdclient', clientSecret: 'rdsecret', username: 'u/djsoulvee', password: 'right-password', subreddit: 'r/afrobeats' });
  await api('POST', '/api/accounts/connect/signal', { url: `${PLATFORMS}/signal`, number: '+234 803 111 0000' });
  const { accounts } = await api('GET', '/api/accounts');
  // Each account belongs to a brand, as you'd set it in Accounts, so publishing ticks the right ones.
  const brandOf = a => {
    const name = `${a.name} ${a.handle || ''}`;
    if (/Emporium/i.test(name)) return ['emporium'];
    if (/Soulveetainment|SMC/i.test(name) || a.provider === 'linkedin') return ['smc'];
    return ['dj'];
  };
  for (const a of accounts) await api('PATCH', '/api/accounts/' + a.id, { brands: brandOf(a) });
  return accounts.length;
}

// Messages waiting in the Inbox, several from clients already in the sample CRM.
async function sendMessages() {
  await api('POST', '/api/inbox/sync'); // each account's first check counts what's already there as read
  await pushToPlatform('telegram', { fromId: 4242, first: 'Kemi', last: 'Ade', username: 'kemi_ade', text: 'Hi! Can we add one more hour on the day? Guests are asking 🙏' });
  await pushToPlatform('messenger', { convo: 't_100', page: 'p1', participant: { id: 'psid-9', name: 'Bayo Events' }, text: 'Hello DJ Soulvee, how much for a 4-hour set next month?' });
  await pushToPlatform('instagram', { convo: 'ig_200', page: 'p1', ig: 'ig1', participant: { id: 'igsid-5', username: 'lola.weds' }, text: 'Love your mixes! Are you taking wedding bookings for next year?' });
  await pushToPlatform('gmail', { from: 'Ada Obi <ada@obievents.example>', subject: 'Wedding playlist', body: 'Here is our must-play list for the wedding. Can we lock in the deposit this week?' });
  await pushToPlatform('signal', { from: '+2348020003333', name: 'Femi Lawal', text: 'Are we still on for Friday at Club Nova?' });
  await whatsapp('2348060005555', 'Ngozi Eze', 'Good morning! Our finance team approved the staff party invoice. Payment goes out on Friday.');
  await whatsapp('2348070006666', 'Amaka Nwosu', 'Hello, do you have the gift boxes for wholesale? I need 50 by the end of the month.');
  const { unread } = await api('POST', '/api/inbox/sync');
  return unread;
}

function openBrowser(url) {
  const [cmd, argv] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  const child = spawn(cmd, argv, { stdio: 'ignore', detached: true, windowsHide: true });
  child.on('error', () => say(`  (Couldn't open a browser by itself: open ${url} yourself.)`));
  child.unref();
}

// Stops the stand-ins and the server, then deletes the temporary folder.
let stopping = null;
function stop(dir, code) {
  stopping = stopping || (async () => {
    kids.forEach(k => { if (k.exitCode === null) k.kill(); });
    await Promise.race([Promise.all(kids.map(k => k.done)), sleep(5000)]);
    kids.forEach(k => { if (k.exitCode === null && k.signalCode === null) k.kill('SIGKILL'); });
    try {
      // The retries are for Windows, which can hold on to a file for a moment after a program stops.
      if (dir) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      if (code === 0) say('', 'Demo stopped. Its temporary folder is deleted.');
    } catch {
      say('', `Demo stopped, but its temporary folder couldn't be deleted. It's safe to delete it yourself: ${dir}`);
    }
    process.exit(code);
  })();
  return stopping;
}

(async () => {
  checkFirst();
  await checkPorts();
  say('', 'Starting the Soulvee OS demo…');
  const dir = makeFolder();
  process.on('SIGINT', () => stop(dir, 0));
  process.on('SIGTERM', () => stop(dir, 0));
  // The tests start the demo with a message channel. "stop" stops it, because Windows has no Ctrl+C signal
  // to send, and so does the channel closing, so a test that crashes can't leave the demo running.
  process.on('message', m => { if (m === 'stop') stop(dir, 0); });
  process.on('disconnect', () => stop(dir, 0));
  try {
    await startAll(dir);
    const count = await connectAccounts();
    const unread = await sendMessages();
    const sample = sampleData(new Date()).collections;
    const n = name => Object.keys(sample[name]).length;
    say('',
      `  The Soulvee OS demo is running:  ${ADDRESS}`,
      '',
      `  • A sample business: ${n('contacts')} clients, ${n('deals')} deals, ${n('invoices')} invoices (one overdue) and ${n('ledger')} payments and costs.`,
      `  • ${count} pretend accounts, and ${unread} unread messages in the Inbox.`,
      '  • AI answers come from a pretend Claude, so nothing costs money.',
      '  • Posts and replies go to pretend platforms. Nothing is posted or sent for real.',
      `  • Separate from your real copy: it never reads .env, and its data lives in a temporary folder:`,
      `    ${dir}`,
      '',
      '  Press Ctrl+C to stop the demo.');
    if (!args.includes('--no-open')) openBrowser(ADDRESS);
    // If part of the demo stops by itself (not because you pressed Ctrl+C), say so and clean up.
    kids.forEach(k => k.done.then(() => setTimeout(() => {
      if (stopping) return;
      say('', 'Part of the demo stopped unexpectedly. The last lines of its log:', tail(path.join(dir, 'server.log')));
      stop(dir, 1);
    }, 500)));
  } catch (e) {
    say('', e.message);
    await stop(dir, 1);
  }
})();
