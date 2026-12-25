// The made-up business npm run demo loads: clients, deals, invoices, payments, follow-ups and settings, in
// the exact shape of a Soulvee OS backup file. Every date counts from the day the demo starts, so invoices
// are overdue and follow-ups are due today whenever you run it. Nobody here is a real client.
const pad = n => String(n).padStart(2, '0');

module.exports = function sampleData(now = new Date()) {
  // A date n days from now as YYYY-MM-DD, in this computer's time zone (the app counts days the same way).
  const date = n => { const d = new Date(now); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const at = (day, time = '10:00') => new Date(`${day}T${time}:00`).toISOString();
  const words = (day, opts) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', opts);
  // The wedding is on the first Saturday at least four weeks away.
  const wedding = date(28 + ((6 - now.getDay() + 7) % 7));
  const lastMonth = words(date(-30), { month: 'long' });

  const created = at(date(-40));
  const ids = { n: 0 };
  const id = p => `${p}demo${++ids.n}`;
  const PROB = { lead: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0 };

  const offer = (brand, name, model, status, tiers, pitch = '') => ({ brand, name, pitch, model, status, channels: [], firstMove: '', tiers: tiers.map(([tier, price]) => ({ name: tier, price, deliverables: [], suggested: false })), id: id('o'), createdAt: created });
  const contact = f => ({ name: '', company: '', role: '', email: '', phone: '', brands: [], stage: 'lead', source: 'Direct', tags: [], location: '', birthday: '', notes: '', optIn: false, links: [], whatsapp: '', instagram: '', telegram: '', facebook: '', x: '', tiktok: '', threads: '', linkedin: '', reddit: '', signal: '', ...f, id: id('c'), createdAt: created });
  const deal = f => ({ client: '', email: '', brand: 'dj', offerId: '', value: 0, stage: 'lead', prob: PROB[f.stage || 'lead'], source: 'Direct', nextStep: '', nextDue: '', notes: '', contactId: '', ...f, id: id('d'), createdAt: created });
  const invoice = f => ({ clientEmail: '', brand: 'dj', notes: '', status: 'sent', paidDate: '', paidNgn: 0, ...f, id: id('i'), createdAt: at(f.issueDate) });
  const entry = f => ({ fx: 1, currency: 'NGN', method: 'Bank transfer', invoiceId: '', offerId: '', ...f, ngn: f.ngn || f.amount, id: id('l'), createdAt: at(f.date) });
  const task = f => ({ priority: 'normal', done: false, notes: '', ...f, id: id('t'), createdAt: created });
  const activity = f => ({ ...f, id: id('a'), createdAt: f.date });

  const o = {
    wedding: offer('dj', 'DJ Wedding Package', 'booking', 'live', [['Standard', 1500000], ['Premium', 2800000]], 'Your wedding, a dance floor that never empties.'),
    events: offer('dj', 'Corporate & Hotel Events', 'booking', 'live', [['Full night', 3000000]]),
    ai: offer('smc', 'AI Automation Build', 'project', 'live', [['Starter', 850000], ['Growth', 2000000]], 'We connect your tools to AI so routine work runs itself.'),
    sprint: offer('smc', 'Brand Strategy Sprint', 'project', 'packaging', [['Sprint', 650000]]),
    giftbox: offer('emporium', 'Emporium Gift Box', 'product', 'idea', [['Box', 0]]),
  };

  // The phone numbers, email and Telegram handle match the demo's inbox messages, so each message opens
  // the right client.
  const c = {
    ada: contact({ name: 'Ada Obi', company: 'Obi Events', email: 'ada@obievents.example', phone: '+234 805 000 1111', whatsapp: '+2348050001111', instagram: '@ada.obi.events', brands: ['dj'], stage: 'prospect', source: 'Instagram', tags: ['Wedding', 'VIP'], location: 'Lekki, Lagos', notes: `Wedding on ${words(wedding, { weekday: 'long', day: 'numeric', month: 'long' })} at a Lekki beach house. Loves highlife.` }),
    tolu: contact({ name: 'Tolu Adeyemi', company: 'Lagoon Grand Hotel', role: 'Events Manager', email: 'tolu@lagoongrand.example', phone: '+234 803 000 2222', brands: ['dj'], stage: 'customer', source: 'Referral', tags: ['Hotel', 'Repeat'], location: 'Victoria Island, Lagos' }),
    femi: contact({ name: 'Femi Lawal', company: 'Club Nova', role: 'Entertainment Manager', phone: '+234 802 000 3333', signal: '+2348020003333', instagram: '@clubnova.lagos', brands: ['dj'], stage: 'vip', source: 'Direct', tags: ['Club', 'Residency'] }),
    kemi: contact({ name: 'Kemi Ade', phone: '+234 809 000 4444', telegram: '@kemi_ade', brands: ['dj'], stage: 'customer', source: 'Referral', tags: ['Birthday'] }),
    chinedu: contact({ name: 'Chinedu Okafor', company: 'Zenfin Payments', role: 'COO', email: 'chinedu@zenfin.example', linkedin: 'chinedu-okafor', brands: ['smc'], stage: 'lead', source: 'LinkedIn', tags: ['Fintech'] }),
    bisi: contact({ name: 'Bisi Coker', company: 'Lekki Tech Summit', role: 'Programme Lead', email: 'bisi@lekkitech.example', brands: ['smc'], stage: 'prospect', source: 'Event', tags: ['Workshop'] }),
    ngozi: contact({ name: 'Ngozi Eze', company: 'Ikoyi Royale Hotel', role: 'Finance Manager', email: 'ngozi@ikoyiroyale.example', phone: '+234 806 000 5555', brands: ['dj'], stage: 'customer', source: 'Referral', tags: ['Hotel'] }),
    seyi: contact({ name: 'Seyi Bello', company: 'Bello Brands', email: 'seyi@bellobrands.example', brands: ['smc'], stage: 'inactive', source: 'Email' }),
    amaka: contact({ name: 'Amaka Nwosu', company: 'Nwosu Stores', whatsapp: '+2348070006666', brands: ['emporium'], stage: 'lead', source: 'WhatsApp', tags: ['Wholesale'] }),
  };

  const d = {
    lagoon: deal({ client: 'Lagoon Grand Hotel', email: c.tolu.email, offerId: o.events.id, value: 3000000, stage: 'proposal', source: 'Referral', contactId: c.tolu.id, nextStep: 'Send the contract', nextDue: date(0), notes: 'Rooftop launch party, 600 guests.' }),
    ada: deal({ client: `Ada Obi — wedding, ${words(wedding, { day: 'numeric', month: 'short' })}`, email: c.ada.email, offerId: o.wedding.id, value: 2800000, stage: 'negotiation', source: 'Instagram', contactId: c.ada.id, nextStep: 'Confirm the date and 50% deposit', nextDue: date(1) }),
    summit: deal({ client: 'Lekki Tech Summit — AI workshop', brand: 'smc', email: c.bisi.email, offerId: o.ai.id, value: 850000, stage: 'qualified', source: 'Event', contactId: c.bisi.id, nextStep: 'Send the workshop outline', nextDue: date(3) }),
    zenfin: deal({ client: 'Zenfin Payments — support automation', brand: 'smc', email: c.chinedu.email, offerId: o.ai.id, value: 2000000, stage: 'lead', source: 'LinkedIn', contactId: c.chinedu.id }),
    nova: deal({ client: `Club Nova — ${lastMonth} residency`, offerId: o.events.id, value: 1200000, stage: 'won', contactId: c.femi.id }),
    kemi: deal({ client: 'Kemi Ade — 40th birthday', offerId: o.wedding.id, value: 600000, stage: 'won', source: 'Referral', contactId: c.kemi.id }),
    royale: deal({ client: 'Ikoyi Royale Hotel — annual staff party', email: c.ngozi.email, offerId: o.events.id, value: 3000000, stage: 'won', source: 'Referral', contactId: c.ngozi.id }),
    bello: deal({ client: 'Bello Brands — brand sprint', brand: 'smc', email: c.seyi.email, offerId: o.sprint.id, value: 650000, stage: 'lost', source: 'Email', contactId: c.seyi.id }),
  };

  // Paid; part-paid (₦300,000 of ₦600,000); and overdue (₦3,000,000 + 7.5% VAT − 5% WHT = ₦3,075,000).
  const i = {
    nova: invoice({ client: 'Club Nova', items: [{ desc: `${lastMonth} Friday residency (4 nights)`, amount: 1200000 }], vat: true, vatRate: 7.5, wht: 5, issueDate: date(-22), dueDate: date(-8), status: 'paid', paidDate: date(-13), paidNgn: 1230000, offerId: o.events.id, dealId: d.nova.id, number: 'INV-SMC-CLUBNOVA-005' }),
    kemi: invoice({ client: 'Kemi Ade', items: [{ desc: '40th birthday, 4-hour set', amount: 600000 }], vat: false, vatRate: 7.5, wht: 0, issueDate: date(-11), dueDate: date(10), paidNgn: 300000, offerId: o.wedding.id, dealId: d.kemi.id, number: 'INV-SMC-KEMIADE-006', notes: '50% deposit, balance on the day.' }),
    royale: invoice({ client: 'Ikoyi Royale Hotel', clientEmail: c.ngozi.email, items: [{ desc: 'Annual staff party, full night', amount: 3000000 }], vat: true, vatRate: 7.5, wht: 5, issueDate: date(-27), dueDate: date(-13), offerId: o.events.id, dealId: d.royale.id, number: 'INV-SMC-IKOYIROY-007' }),
  };

  const ledger = [
    entry({ type: 'income', brand: 'dj', amount: 1230000, date: date(-13), note: 'INV-SMC-CLUBNOVA-005 — Club Nova', invoiceId: i.nova.id, offerId: o.events.id }),
    entry({ type: 'income', brand: 'dj', amount: 300000, method: 'Moniepoint', date: date(-10), note: 'INV-SMC-KEMIADE-006 — Kemi Ade', invoiceId: i.kemi.id, offerId: o.wedding.id }),
    entry({ type: 'income', brand: 'dj', amount: 1800000, date: date(-63), note: 'Fashion week afterparty set', offerId: o.events.id }),
    entry({ type: 'income', brand: 'smc', amount: 850000, date: date(-86), note: 'AI chatbot build — Coker Foods', offerId: o.ai.id }),
    entry({ type: 'income', brand: 'digital', amount: 400, currency: 'USD', fx: 1345, ngn: 538000, method: 'PayPal', date: date(-45), note: 'Mix licensing — US client' }),
    entry({ type: 'expense', brand: 'dj', amount: 250000, date: date(-14), note: 'Sound and lighting hire' }),
    entry({ type: 'expense', brand: 'dj', amount: 120000, method: 'Moniepoint', date: date(-6), note: 'Instagram ads: wedding bookings' }),
    entry({ type: 'expense', brand: 'smc', amount: 45000, method: 'Moniepoint', date: date(-15), note: 'Claude, Buffer and Cloudinary' }),
  ];

  const tasks = [
    task({ title: 'Call Ada about the wedding deposit', contactId: c.ada.id, due: date(0), priority: 'high' }),
    task({ title: 'Chase Ikoyi Royale for the staff party invoice', contactId: c.ngozi.id, due: date(0), priority: 'high' }),
    task({ title: 'Send Bisi the workshop outline', contactId: c.bisi.id, due: date(3) }),
  ];
  const activities = [
    activity({ contactId: c.ada.id, type: 'meeting', text: 'Venue walk-through at the Lekki beach house. Wants the gold uplighting.', date: at(date(-6), '14:00') }),
    activity({ contactId: c.ada.id, type: 'call', text: 'Playlist call: highlife for the first hour, then Afrobeats.', date: at(date(-3), '10:30') }),
    activity({ contactId: c.tolu.id, type: 'email', text: 'Sent the launch party proposal: full night, ₦3M.', date: at(date(-4), '09:15') }),
    activity({ contactId: c.ngozi.id, type: 'call', text: 'Finance says the staff party invoice is with their approvals team.', date: at(date(-5), '11:00') }),
  ];

  const byId = list => Object.fromEntries(list.map(r => [r.id, r]));
  return {
    app: 'soulvee-os',
    // Nine days old, so Command shows its backup reminder.
    exportedAt: new Date(now.getTime() - 9 * 864e5).toISOString(),
    collections: {
      offers: byId(Object.values(o)),
      contacts: byId(Object.values(c)),
      deals: byId(Object.values(d)),
      invoices: byId(Object.values(i)),
      ledger: byId(ledger),
      learning: {},
      content: {},
      activities: byId(activities),
      tasks: byId(tasks),
    },
    docs: {
      'settings/main': {
        company: { name: 'Soulveetainment Media Consults', bn: 'BN 0000000', address: 'Lagos, Nigeria', phone: '+234 800 000 0000', email: 'hello@soulvee.example', payment: 'Moniepoint' },
        // The ₦25M revenue target is for the half-year the demo runs in (H1 is January to June).
        halfTargets: { [`${now.getFullYear()}-H${now.getMonth() < 6 ? 1 : 2}`]: 25000000 }, vatRate: 7.5, whtDefault: 5, fx: { USD: 1345, GBP: 0, EUR: 0 },
        alloc: [{ name: 'Tax reserve', pct: 15 }, { name: 'Operations', pct: 25 }, { name: 'Growth & reinvest', pct: 25 }, { name: 'Savings', pct: 20 }, { name: 'Owner pay', pct: 15 }],
        invoiceSeq: 8, social: { brandChannels: {} },
      },
    },
  };
};
