# Build log

One entry per session, newest first: what exists now, what it does, how to run it and what's next. Written so it still makes sense in a month.

## 25 December 2026: Command moves on by half-year

**What exists now**
- Command and Money count money by half-year (H1 is January to June, H2 is July to December), worked out from today's date. They move on by themselves on 1 January and 1 July.
- A revenue target for each half-year, set in Setup. Your current target counts for H2 2026.
- 18 new automatic checks, 431 in all. 16 of them set the browser's clock to 31 December, to 00:30 on 1 January and to 1 July, in Lagos time.

**What it does**
- Command and Money open on the half you're in: H2 2026 until 31 December, then H1 2027. The choices are this half, the last half, this year and All time, so in January you'll see H1 2027, H2 2026, 2027 and All time.
- The target card is for the half you're in. On 1 January it shows "Set target" until you enter an H1 2027 target, instead of measuring 2027 against last year's number.
- The AI Agent's money answers use the same half-year, so in January it won't report ₦0 for "H2 2027".
- The change follows Lagos time: at 00:30 on 1 January, Command already shows H1 2027.

**How to run it**
- Nothing to do before 1 January. Your H2 2026 target keeps showing until 31 December.
- On 1 January, open Setup, enter the amount in "H1 2027 target (₦)" and press Save setup.
- To look back at H2 2026, tap "H2 2026" at the top of Command or in Money's Allocate & tax.

**What's next**
1. **A "last year" view for year-end figures.** From 1 January the year choice shows 2027, so 2026 as a whole (Money's VAT and WHT totals included) is no longer one tap away. Adding a "2026" choice is a small change.
2. **Show the demo on a phone.** The demo only opens on the computer running it.
3. **Hold late posts** (open since November): a post that falls due while the server is off goes out as soon as it restarts, even days late.
4. **Keep business records on the server too** (open since November), so a lost phone without a backup loses nothing.
5. **Confirm WhatsApp's per-reply charge** (about ₦14 a reply, from press reports) on Meta's rate card before relying on WhatsApp replies at volume.
6. **Merge pull request #6** so the main branch has everything.
7. **Before April 2027:** move the `Dockerfile` to Node.js 24.

## 25 December 2026: npm run demo

**What exists now**
- `npm run demo`: one command that opens a safe, clickable copy of Soulvee OS with a sample business: 9 clients, 8 deals, 3 invoices (one overdue), ₦4,718,000 collected, 16 pretend accounts and 7 messages in the Inbox.
- 50 new automatic checks, 413 in all, that run the demo and prove it can't touch anything real.

**What it does**
- Every button works on pretend data: marking invoices paid, replying in the Inbox, writing posts with pictures and publishing them, and asking the AI Agent, which answers from the demo's own numbers.
- A pretend Claude gives sample answers, so the demo costs ₦0 and needs no keys.
- Start over, in the amber Demo strip, puts the sample back the way it began. Ctrl+C stops the demo and deletes its temporary folder.
- It can't touch your real business: it runs at its own address (localhost:8780), never reads `.env`, keeps its data out of `data`, and loads nothing if your browser already holds records at its address.
- The server now refuses to start in demo mode next to `.env` or in `data`, and checks this before it reads `.env`.

**How to run it**
- In the `soulvee-os` folder, run `npm run demo`. The browser opens by itself; if not, open http://localhost:8780.
- Stop it with Ctrl+C.
- Details: "Show it to someone" in [OWNERS-GUIDE.md](OWNERS-GUIDE.md).

**What's next**
1. **Fix Command's default view before 1 January.** Command opens on the second half of the current year. From 1 January that's "H2 2027", which shows ₦0 until July, in your real copy and in the demo. Recommended: open on the current half (H1 from January to June). Until it's fixed, press All time.
2. **Show the demo on a phone.** The demo only opens on the computer running it. Letting a phone on the same Wi-Fi open it is a small, separate change.
3. **Hold late posts** (open since November): a post that falls due while the server is off goes out as soon as it restarts, even days late.
4. **Keep business records on the server too** (open since November), so a lost phone without a backup loses nothing.
5. **Confirm WhatsApp's per-reply charge** (about ₦14 a reply, from press reports) on Meta's rate card before relying on WhatsApp replies at volume.
6. **Merge pull request #6** so the main branch has everything.
7. **Before April 2027:** move the `Dockerfile` to Node.js 24.

## 12–13 November 2026: the ownership pass

**What exists now**
- Soulvee OS: 10 tabs, 10 directly connected platforms (plus TikTok, YouTube and Pinterest through Buffer), a CRM, a unified inbox, publishing, the weekly autopilot and an AI agent.
- New this session: your build protocol saved as `CLAUDE.md`; an owner's guide, file map, glossary and protocol audit in `docs/`; 363 automatic checks inside the project; a backup reminder on Command; and automatic checks on GitHub.

**What it does**
- Claude now reads your protocol at the start of every session, so you never paste it again.
- The owner's guide covers running, fixing, extending and backing up Soulvee OS, and what it costs in naira.
- The checks confirm every feature still works after a change, using stand-ins, so they can never spend your money or touch your accounts. 36 of them are new and guard the device lock, the access token, signed webhooks and private files.
- Command asks for a backup when you have records and haven't exported one in 7 days.
- A safety gap is closed: the server used to read `.env` even during tests, so on your computer tests could have reached your real keys. Now they can't.

**How to run it**
- Start: `npm start` in the `soulvee-os` folder, then open http://localhost:8787.
- Check it works: `npm test` (about 10 seconds) or `npm run test:browser` (everything, about 3 minutes).
- Details: [OWNERS-GUIDE.md](OWNERS-GUIDE.md).

**What's next**
1. **Hold late posts.** A post that falls due while the server is off goes out as soon as it restarts, even days late ("Tonight at Quilox" three days later). Recommended: hold anything more than 2 hours late and ask you first.
2. **Keep business records on the server too.** Records live in one browser per device, so a lost phone without a backup loses them. Storing them on the server, with sync between phone and computer, is the proper fix and a separate build. Until then, the weekly backup reminder is the safety net.
3. **Confirm WhatsApp's new charge.** Press reports say Meta charges about ₦14 per reply inside the 24-hour window since 1 October 2026. Check Meta's rate card before relying on WhatsApp replies at volume.
4. **Merge pull request #6** so the main branch has everything.
5. **Before April 2027:** move the `Dockerfile` to Node.js 24 (see the maintenance calendar in the owner's guide).

## Earlier sessions

- **12 November 2026:** connected accounts for 10 platforms (several Pages and profiles of each), a unified inbox and publishing to several accounts at once. Before that the same day: the CRM, with contacts, follow-ups, a timeline, CSV import and export, and links to deals and invoices.
- **11 November 2026:** the weekly autopilot, images from visual briefs and learning from Buffer results. Then fixes from the pull request review: AI and images locked to your devices without an access token, part payments, and each invoice keeping its own VAT rate.
- **10 November 2026:** AI rebuilt on Anthropic's official SDK with answers that stream in, the Content Studio, and publishing through Buffer and Make, Zapier or n8n webhooks.
- **7 November 2026:** a full review, with the bugs it found fixed and every tab tested in a browser.
- **6 November 2026:** Soulvee OS created as a standalone app from the Soulveetainment Control Unit artifact: Command, Skills → Revenue, Pipeline, Money, AI Agent, Learn and Setup, with records saved in the browser and backup and restore.
