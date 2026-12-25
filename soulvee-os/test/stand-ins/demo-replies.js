// The pretend Claude's answers in npm run demo: a sample answer for each kind of request the app makes, so
// every AI button does something sensible with no key and no cost. Posts and offers are written ahead of
// time; the AI Agent's answer is built from the demo's own numbers, which the app hands over through its
// numbers tool, just as it does for the real Claude.
const shared = require('../../public/shared.js');

const text = content => (typeof content === 'string' ? content : (content || []).map(b => (b.type === 'text' ? b.text : '')).join('\n'));
const say = t => ({ blocks: [{ type: 'text', text: t }], stop_reason: 'end_turn' });
const ngn = n => '₦' + Math.round(Number(n) || 0).toLocaleString('en-US');

// Sample posts in each brand's voice. EFR shares DJ Soulvee's voice and Digital Products SMC's, as in the app.
const POSTS = {
  dj: [
    { title: 'Last wedding dates', caption: 'Wedding season is nearly booked: two Saturdays left in the next six weeks. Message us to hold your date before it goes.', hashtags: ['lagosweddings', 'djsoulvee', 'weddingdj'], format: 'text', visual: '', script: '', time: '19:00' },
    { title: 'Wedding teaser reel', caption: 'POV: the bride hears her song and the whole room stands up. Book DJ Soulvee for your wedding.', hashtags: ['weddingdj', 'afrobeats', 'lagos'], format: 'reel', visual: 'Gold-lit dance floor, the couple’s first dance from behind, guests in silhouette', script: '0–2s: hook on the first note · 2–8s: the room stands · 8–12s: book-now card', time: '18:00' },
    { title: 'Behind the decks', caption: 'Friday at Club Nova: the set opened with highlife and closed with amapiano at 4am. Who was there?', hashtags: ['clubnova', 'lagosnightlife'], format: 'image', visual: 'DJ booth from behind, hands on the mixer, violet lights', script: '', time: '12:00' },
    { title: 'Corporate party slots', caption: 'Planning a company party? A full night with DJ Soulvee, sound and lights included. Hotels and offices: ask for the corporate package.', hashtags: ['corporateevents', 'lagos'], format: 'text', visual: '', script: '', time: '10:00' },
    { title: 'Friday mix is up', caption: 'New 30-minute mix: amapiano into afrobeats, recorded live at Club Nova. Link in bio. Tag who you are playing it for.', hashtags: ['amapiano', 'afrobeats', 'djsoulvee'], format: 'reel', visual: 'Crowd with hands up under violet lights, the DJ in the foreground', script: '0–2s: the drop · 2–8s: the crowd · 8–12s: full mix, link in bio', time: '17:00' },
    { title: 'Birthday bookings', caption: '"The dance floor never emptied." Thank you for trusting us with your 40th. Booking birthdays and private parties now.', hashtags: ['lagosparties', 'djsoulvee'], format: 'image', visual: 'Birthday party mid-dance: balloons, the cake and the crowd', script: '', time: '13:00' },
  ],
  smc: [
    { title: 'Hours back every week', caption: 'Your team answers the same 20 questions every day. We build an AI assistant that answers them in your voice, so your people do the work only people can do. Book a free 20-minute audit.', hashtags: ['aiautomation', 'lagosbusiness'], format: 'text', visual: '', script: '', time: '09:00' },
    { title: 'Hotel check-in, automated', caption: 'A Lagos hotel cut check-in questions by half with one WhatsApp assistant. Here is how it works, in 60 seconds.', hashtags: ['hospitalitytech', 'whatsappbusiness'], format: 'reel', visual: 'Screen recording of a WhatsApp chat answering a guest', script: '0–3s: the problem · 3–40s: the chat at work · 40–60s: the result and a book-a-call card', time: '12:00' },
    { title: 'Three questions before you buy AI', caption: 'Before you pay for any AI tool, ask: what job does it remove, who checks its work, and what does it cost each month in naira? Save this for your next vendor call.', hashtags: ['ai', 'smallbusiness'], format: 'carousel', visual: 'Three clean slides, one question each, blue and white', script: '', time: '17:00' },
    { title: 'Invoices that chase themselves', caption: 'Still sending payment reminders by hand? We set up invoices that remind your clients for you, politely and on time. Ask us how.', hashtags: ['smallbusiness', 'automation'], format: 'text', visual: '', script: '', time: '11:00' },
    { title: 'Free AI audit', caption: 'This month we are running free 20-minute AI audits for Lagos restaurants and hotels. We find three jobs AI can take off your team. Book yours: link in bio.', hashtags: ['lagosrestaurants', 'aiautomation'], format: 'image', visual: 'Clean graphic: "Free AI audit" in bold, a calendar icon, brand colours', script: '', time: '08:30' },
  ],
  emporium: [
    { title: 'Gift boxes are back', caption: 'The zodiac gift boxes are back: curated, wrapped and delivered anywhere in Lagos. Order this week to get yours in time.', hashtags: ['giftsinlagos', 'zodiac', 'soulveesemporium'], format: 'image', visual: 'Gold and teal gift box, star-sign card on top, soft light', script: '', time: '11:00' },
    { title: 'Which sign are you?', caption: 'Tell us your star sign in the comments and we will tell you which box was made for you.', hashtags: ['zodiac', 'soulveesemporium'], format: 'story', visual: 'The twelve signs in a grid', script: '', time: '20:00' },
    { title: 'Wholesale for stores', caption: 'Running a store? Stock the Emporium gift boxes this season. Wholesale from 20 boxes, delivered in Lagos.', hashtags: ['wholesale', 'lagosbusiness'], format: 'text', visual: '', script: '', time: '10:00' },
    { title: 'Behind the wrapping', caption: 'Every box is packed by hand in Lagos: tissue, ribbon and a card for the star sign. Watch one come together.', hashtags: ['handmade', 'soulveesemporium'], format: 'reel', visual: 'Hands wrapping a gift box, close-up, warm light', script: '0–3s: the empty box · 3–10s: filling and wrapping · 10–12s: the finished box', time: '18:00' },
    { title: 'Corporate gifting', caption: 'Thank your team or your best clients with a box made for their star sign. Corporate orders from 10 boxes, with your logo on the card.', hashtags: ['corporategifts', 'lagos'], format: 'text', visual: '', script: '', time: '09:00' },
  ],
};
// Which platforms suit each format, so a reel isn't planned for X or a text post for TikTok.
const SUITS = { text: ['facebook', 'x', 'telegram', 'linkedin', 'threads', 'reddit'], reel: ['instagram', 'tiktok', 'youtube', 'facebook'], image: ['instagram', 'facebook', 'pinterest', 'x', 'telegram'], carousel: ['instagram', 'linkedin', 'facebook'], story: ['instagram', 'facebook'] };

// When none of a post's platforms was asked for, it's reshaped for the first one that was.
const NATURAL = { instagram: 'image', tiktok: 'reel', youtube: 'reel', pinterest: 'image' };

// A content plan for the brand, platforms, number of posts and days the app asked for.
function posts(prompt) {
  const brand = shared.BRANDS.find(b => b.name === (prompt.match(/content lead for (.+?)\./) || [])[1]) || shared.brandOf('smc');
  const pool = POSTS[{ efr: 'dj', digital: 'smc' }[brand.id] || brand.id] || POSTS.smc;
  const names = ((prompt.match(/Platforms to cover: ([^\n]+?)\.(?:\n|$)/) || [])[1] || 'Instagram').split(', ');
  const wanted = names.map(n => (shared.PLATFORMS.find(p => p.name === n) || {}).id).filter(Boolean);
  const m = prompt.match(/Write (\d+) distinct posts spread from day (\d+) to day (\d+)/) || [];
  const count = Math.min(Math.max(Number(m[1]) || 3, 1), 14);
  const first = Number(m[2]) || 0;
  const last = Number(m[3]) || first + 6;
  return {
    posts: Array.from({ length: count }, (_, i) => {
      const p = pool[i % pool.length];
      const fit = wanted.filter(w => (SUITS[p.format] || []).includes(w));
      const shape = fit.length ? {} : { format: NATURAL[wanted[0]] || 'text', visual: p.visual || 'Bold brand photo with the headline in large type' };
      return { ...p, ...shape, title: i < pool.length ? p.title : `${p.title} (${Math.floor(i / pool.length) + 1})`, platforms: fit.length ? fit : wanted.slice(0, 1), day: first + Math.round(((last - first) * i) / Math.max(count - 1, 1)) };
    }),
  };
}

// An offer packaged from the skill the person typed.
function offer(prompt) {
  const skill = ((prompt.match(/Skill: ([^\n]+)/) || [])[1] || 'Your skill').trim();
  return {
    name: `${skill}, done for you`,
    pitch: `We take ${skill} off your plate from start to finish. You get the result without hiring a team.`,
    model: 'project',
    tiers: [
      { name: 'Starter', price: 250000, deliverables: ['A one-hour planning call', 'One finished piece of work'] },
      { name: 'Growth', price: 650000, deliverables: ['Everything in Starter', 'Three pieces of work over a month'] },
      { name: 'Premium', price: 1500000, deliverables: ['Everything in Growth', 'A month of support on WhatsApp'] },
    ],
    channels: ['Instagram', 'LinkedIn', 'Referrals from past clients'],
    firstMove: 'Message three past clients this week with the Starter package.',
  };
}

// The AI Agent first asks the app for the numbers, then answers from them.
function agent(body) {
  const last = body.messages[body.messages.length - 1];
  const result = Array.isArray(last.content) && last.content.find(b => b.type === 'tool_result');
  // January to June, H2 hasn't started yet, so look at all time instead.
  const period = new Date().getMonth() >= 6 ? 'h2' : 'all';
  if (!result) return { blocks: [{ type: 'tool_use', name: 'get_revenue_snapshot', input: { period } }], stop_reason: 'tool_use' };
  const s = (() => { try { return JSON.parse(text(result.content)); } catch { return null; } })();
  if (!s) return say('I couldn’t read the numbers just now. Try asking again.');
  const target = period === 'h2' && s.h2Target > 0 ? ` (${Math.round((s.h2Income / s.h2Target) * 100)}% of your ${ngn(s.h2Target)} H2 target)` : '';
  const late = (s.overdue || [])[0];
  return say([
    `Here is ${s.period === 'All time' ? 'the business so far' : s.period + ' so far'}:`,
    `• Collected: ${ngn(s.income)}${target}.`,
    `• Outstanding: ${ngn(s.outstanding)} on ${s.openInvoices} open invoice${s.openInvoices === 1 ? '' : 's'}${s.overdueCount ? `, ${s.overdueCount} overdue` : ''}.`,
    `• Weighted pipeline: ${ngn(s.weighted)} across ${s.openDeals} open deal${s.openDeals === 1 ? '' : 's'}.`,
    '',
    late ? `Chase ${late.client} first: ${late.number} for ${ngn(late.balance)} was due on ${new Date(late.due).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.` : 'Nothing is overdue, so spend today on the deals closest to winning.',
    '',
    'This is the demo, so a pretend Claude wrote this from the demo’s numbers. With your Anthropic key, the real Claude answers any question in its own words.',
  ].join('\n'));
}

// Everything else is plain text: emails, summaries, inbox replies, captions, lessons and the AI test.
function plain(prompt) {
  if (/Reply with one word/.test(prompt)) return say('ready');
  if (/follow-up email/.test(prompt)) {
    const to = ((prompt.match(/from Soulvee to (.+?) about/) || [])[1] || 'there').split(' — ')[0];
    const sign = (prompt.match(/with "([^"]+)" on the line below/) || [])[1] || 'Soulveetainment Media Consults';
    return say(`Hi ${to},\n\nThank you for your time last week. Do you have any questions about the proposal? Our calendar is filling up, so I'd love to lock in your date.\n\nHappy to jump on a short call this week if that helps.\n\nBest,\nSoulvee\n${sign}`);
  }
  if (/CRM assistant/.test(prompt)) return say('Where things stand: an active relationship with an open deal and a follow-up due.\nWhat matters to them: the date, the sound and lights, and a clear price.\nNext step: call this week to confirm the details and take the deposit.');
  if (/Draft Soulvee's next reply/.test(prompt)) {
    const theirs = prompt.split('Conversation, oldest first:').pop().split('\n').filter(l => l.trim() && !l.startsWith('Soulvee: '));
    const last = theirs[theirs.length - 1] || '';
    const first = last.split(': ')[0].split(' ')[0];
    const hi = /^[A-Z][a-z]+$/.test(first) ? `Hi ${first}! ` : 'Hi! ';
    const asked = last.toLowerCase();
    if (/hour/.test(asked)) return say(`${hi}Yes, we can add an extra hour for ₦150,000. Shall I update your invoice?`);
    if (/approved|payment/.test(asked)) return say(`${hi}Thank you for the update. I'll look out for the payment and send your receipt as soon as it lands.`);
    if (/wholesale|boxes/.test(asked)) return say(`${hi}Yes, wholesale starts at 20 boxes. I'll send you the price list and delivery dates today.`);
    if (/deposit|playlist/.test(asked)) return say(`${hi}Thank you, the list looks great. I'll send the deposit invoice today so we can lock in the date.`);
    if (/friday|still on/.test(asked)) return say(`${hi}Yes, we're on. I'll be there by 10pm for the sound check.`);
    return say(`${hi}Thank you for reaching out. Could you share the date, the venue and the number of guests? I'll send our packages and prices straight away.`);
  }
  if (/Rewrite this social media caption/.test(prompt)) {
    const original = prompt.split(/Caption:\s*\n/).pop().trim();
    const limit = Number((prompt.match(/under (\d+) characters/) || [])[1]) || 2200;
    const [, body, tags] = original.match(/^([\s\S]*?)((?:\s+#\w+)*)\s*$/);
    const text = body.trim();
    const ask = /\b(dm|message|book|link in bio|call|order)\b/i.test(text) ? '' : `${/[.!?]$/.test(text) ? '' : '.'} Send us a message to book.`;
    return say(`Don't miss this: ${text}${ask}${tags.trim() ? '\n\n' + tags.trim() : ''}`.slice(0, limit));
  }
  if (/practical tutor/.test(prompt)) return say('Lesson: start with one job you repeat every week. Write down each step, then ask which steps a tool could do for you. Try it on one task and note how long it took before and after.\n\nExercise: pick one weekly task today and list its steps.');
  return say('This is the demo, so a pretend Claude wrote this answer. With your Anthropic key, the real Claude writes it for you.');
}

module.exports = body => {
  const schema = body.output_config && body.output_config.format && body.output_config.format.schema;
  const prompt = text(body.messages[0] && body.messages[0].content);
  if (schema && schema.properties && schema.properties.posts) return say(JSON.stringify(posts(prompt)));
  if (schema && (schema.required || []).includes('tiers')) return say(JSON.stringify(offer(prompt)));
  if (body.tools && body.tools.length) return agent(body);
  return plain(prompt);
};
