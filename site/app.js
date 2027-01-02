import config from './config.js';
import { pick, prefsOf, basicKit, keyOf, match, today, list } from './match.mjs';
import { makePdf, full, plain, fileName } from './resume.mjs';
import { openStore } from './store.js';
import { line, toast, quip, confetti, glide, spicy, setSpicy } from './fun.js';

const $ = i => document.getElementById(i), main = $('main');
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const a in p) { if (a === 'cls') e.className = p[a]; else if (a === 'on') e.onclick = p[a]; else if (a in e) e[a] = p[a]; else e.setAttribute(a, p[a]) } e.append(...k.flat().filter(x => x != null && x !== false)); return e };
const arr = v => Array.isArray(v) ? v : [], str = v => v == null ? '' : String(v), https = u => /^https:\/\//.test(u || '');
const nice = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const later = d => today(Date.now() + d * 864e5);
const STAGES = ['New', 'Shortlist', 'Applied', 'Interview', 'Offer', 'Rejected', 'Closed'], RANK = { strong: 0, good: 1, reach: 2 };
const TIER = { strong: 'Strong fit', good: 'Good fit', reach: 'Reach' };

const store = openStore(config);
let me = null, jobs = [], run = null, tab = 'New', open = null, view = 'desk', query = '', busy = '', note = '', drafts = {}, errs = {}, adding = false, board = [], person = '', lens = '', seg = 'Overview', joke = '', fresh = true, opened = null;

const say = (t, n = '') => { $('today').textContent = t; $('note').textContent = n };
const ago = (d, to = today()) => d ? Math.round((Date.parse(to) - Date.parse(d)) / 864e5) : null, howLong = n => n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
const button = (textContent, on, cls = '') => el('button', { type: 'button', textContent, cls, on });
const field = (label, id, o = {}, hint) => el('label', {}, label, hint && el('small', { textContent: hint }), el(o.tag || 'input', { id, ...o }));
const copy = (t, b) => navigator.clipboard.writeText(t).then(() => { quip('copy', .6); const o = b.textContent; b.textContent = 'Copied'; setTimeout(() => b.textContent = o, 1500) }).catch(() => { b.textContent = 'Select the text to copy' });

/* ---------- sign in ---------- */
function auth() {
  ['tabs', 'people', 'top', 'joke', 'score'].forEach(i => $(i).replaceChildren()); $('run').textContent = '';
  const code = new URLSearchParams(location.hash.slice(1)).get('invite'); let up = !!code;
  const draw = () => {
    say('Job application desk', up ? 'Create your account, add your resume, and see the roles that suit you.' : 'Recent roles that suit you, with the resume, email and answers ready.');
    const msg = el('p', { cls: 'hint', role: 'status' }), go = el('button', { cls: 'go', textContent: up ? 'Create account' : 'Sign in' });
    const f = el('form', { cls: 'panel auth' }, el('h2', { textContent: up ? 'Create account' : 'Sign in' }),
      up && field('Invite code', 'code', { required: true, value: code || '', autocomplete: 'off' }),
      field('Email', 'email', { type: 'email', required: true, autocomplete: 'email' }),
      field('Password', 'pass', { type: 'password', required: true, minLength: 10, autocomplete: up ? 'new-password' : 'current-password' }, up && 'At least 10 characters'),
      up && el('p', { cls: 'hint', textContent: `Your resume and details are stored in this site’s database, and the person who runs the site can see them there. ${config.contact ? `Questions: ${config.contact}. ` : ''}${config.ai ? 'Resume text without your phone and email goes to Google Gemini to prepare drafts, and Google may use text sent on its free plan to improve its products.' : 'They also use Claude, an AI by Anthropic, to read your resume, find roles and prepare drafts.'} You can delete your account and data at any time under My details.` }),
      el('div', { cls: 'row' }, go, button(up ? 'I have an account' : 'I have an invite code', () => { up = !up; draw() }, 'link')), msg);
    f.onsubmit = async e => {
      e.preventDefault(); go.disabled = true; msg.textContent = 'One moment…';
      const er = up ? await store.signUp($('email').value.trim(), $('pass').value, $('code').value.trim()) : await store.signIn($('email').value.trim(), $('pass').value);
      if (er) { msg.textContent = er; go.disabled = false } else { if (code) history.replaceState(null, '', location.pathname); await load() }
    };
    main.replaceChildren(f);
  };
  draw();
}

/* ---------- my details ---------- */
const ABOUT = [['name', 'Full name'], ['email', 'Email'], ['phone', 'Phone'], ['linkedin', 'LinkedIn link'], ['github', 'GitHub link']];
const FORM = [['current', 'Current company and role'], ['edu', 'Degree, college, year, score'], ['ctc', 'Current CTC'], ['ectc', 'Expected CTC'], ['notice', 'Notice period'], ['reason', 'Reason for changing jobs']];
const WANT = [
  ['titles', 'Job titles', 'Separate with commas', 'software engineer, software development engineer, backend, java developer'],
  ['must', 'Main skill', 'A role must mention at least one of these', ''],
  ['skills', 'Other skills', 'Used to rank roles', ''],
  ['cities', 'Cities', 'Add “Remote” for remote roles in India', ''],
  ['avoid', 'Skip titles that contain', '', 'frontend, android, ios, qa, test, sales, support, data scientist'],
  ['skip', 'Skip companies', 'Your current employer, for example', 'TCS, Tata Consultancy, Infosys, Wipro, Cognizant, Capgemini, HCL, Tech Mahindra, Accenture, LTIMindtree, Mphasis, Randstad, Adecco, TeamLease, Quess'],
];
async function pdfText(file) {
  const L = await import('./vendor/pdf.min.mjs'); L.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
  const d = await L.getDocument({ data: await file.arrayBuffer() }).promise, out = [];
  for (let i = 1; i <= Math.min(d.numPages, 6); i++) { const c = await (await d.getPage(i)).getTextContent(); out.push(c.items.map(x => x.str + (x.hasEOL ? '\n' : '')).join('')) }
  return out.join('\n');
}
function details() {
  const d = me.data || {}, p = me.prefs || {}, first = !me.base;
  let base = me.base, stale = false;
  const msg = el('p', { cls: 'hint', role: 'status' }), state = el('p', { cls: 'hint', role: 'status', textContent: base ? 'Your resume is saved. Upload a new one to replace it.' : d.resume ? 'Your resume is saved and will be read in the next search.' : '' });
  const text = field('Resume text', 'r_text', { tag: 'textarea', rows: 7, value: d.resume || '', oninput: () => stale = true }, 'Filled from your PDF. You can also paste it here.');
  const file = el('input', { type: 'file', id: 'r_file', accept: 'application/pdf,.pdf' });
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    if (f.size > 5e6) { state.textContent = 'That file is over 5 MB. Upload a smaller PDF.'; return }
    state.textContent = 'Reading your PDF…';
    try {
      const t = (await pdfText(f)).trim(); if (t.length < 200) throw 0;
      $('r_text').value = t; stale = true; const g = (k, re) => { const m = t.match(re)?.[0]; if (m && !$('d_' + k).value) $('d_' + k).value = m };
      g('email', /[\w.+-]+@[\w-]+\.[\w.]+/); g('phone', /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/); g('linkedin', /linkedin\.com\/in\/[\w-]+/i); g('github', /github\.com\/[\w-]+/i);
      state.textContent = 'Your PDF has been read. Fill in the rest and save.';
    } catch { state.textContent = 'No text could be read from that PDF. It may be a scan. Paste your resume text below instead.' }
  };
  const json = el('textarea', { id: 'r_json', rows: 12, spellcheck: false, value: base ? JSON.stringify(base, null, 1) : '' });
  const go = el('button', { cls: 'go', textContent: first && config.ai ? 'Save and find roles' : 'Save details' });
  const f = el('form', { cls: 'panel' }, el('h2', { textContent: 'My details' }), el('p', { cls: 'hint', textContent: 'Fill this once. Resumes, emails and answers are built only from what is here. Leave out passwords and ID numbers.' }),
    el('h3', { textContent: 'Resume' }), el('label', {}, 'Upload your resume (PDF)', file), state, text,
    base && el('div', { cls: 'row' }, button('Preview resume PDF', () => savePdf(null))),
    base && el('details', {}, el('summary', { textContent: 'Correct how your resume was read' }), json),
    el('h3', { textContent: 'About you' }), el('div', { cls: 'grid' }, ABOUT.map(([k, l]) => field(l, 'd_' + k, { value: d[k] || '', required: k === 'name' || k === 'email' })), field('Working since', 'p_since', { type: 'month', value: p.since || '' }, 'Leave empty if this is your first job')),
    el('h3', { textContent: 'What to look for' }), el('div', { cls: 'grid' }, WANT.map(([k, l, h, def]) => field(l, 'p_' + k, { value: p[k] ? list(p[k]).join(', ') : first ? def : '', required: ['titles', 'must', 'cities'].includes(k) }, h))),
    el('h3', { textContent: 'Form answers' }), el('p', { cls: 'hint', textContent: 'Optional. They show up ready to copy next to each role, and are never sent to the AI.' }), el('div', { cls: 'grid' }, FORM.map(([k, l]) => field(l, 'd_' + k, { value: d[k] || '' }))),
    el('div', { cls: 'row' }, go, (me.base || d.resume) && button('Back to roles', () => { view = 'desk'; draw() })), msg);
  f.onsubmit = async e => {
    e.preventDefault(); go.disabled = true;
    const v = i => $(i).value.trim(), data = { ...d, resume: v('r_text') };
    [...ABOUT, ...FORM].forEach(([k]) => data[k] = v('d_' + k));
    const prefs = { since: v('p_since'), ...Object.fromEntries(WANT.map(([k]) => [k, list(v('p_' + k))])) };
    try {
      if (stale || (!base && !d.resume)) {
        if (data.resume.length < 200) throw new Error('Add your resume first: upload a PDF or paste the text.');
        if (config.ai) msg.textContent = 'Reading your resume. This can take half a minute…'; base = config.ai ? (await store.ai({ action: 'resume', text: data.resume })).base : null;
      } else if (json.value.trim() !== JSON.stringify(base, null, 1)) { try { base = JSON.parse(json.value); if (!Array.isArray(base.experience)) throw 0 } catch { throw new Error('The corrected resume is not valid. Check for a missing quote or comma.') } }
      msg.textContent = 'Saving…'; await store.saveMe({ data, prefs, base }); me = { ...me, data, prefs, base }; stale = false;
      if (!base) { view = 'desk'; note = 'Saved. Your resume is read in the next search, at 7 AM or 6 PM, and your first roles arrive with it.'; draw(); scrollTo(0, 0); return }
      msg.textContent = 'Looking for roles…'; const n = await find(); view = 'desk'; note = n ? `Saved. ${n} new ${n === 1 ? 'role' : 'roles'} found.` : 'Saved. No new roles match right now. The next search runs at 7 AM or 6 PM, whichever comes first.'; draw(); scrollTo(0, 0);
    } catch (x) { msg.textContent = x.message || 'That did not save. Try again.'; go.disabled = false }
  };
  const tg = config.telegramBot && el('section', { cls: 'panel' }, el('h2', { textContent: 'Telegram messages' }), ...(me.telegram_chat ? [el('p', { textContent: 'Telegram is connected. New roles and tailored resumes arrive there each morning and evening.' })] : (() => {
    const s = el('p', { cls: 'hint', role: 'status' });
    return [el('p', { textContent: 'Get new roles and tailored resumes on Telegram. Open the bot, press Start, come back and check.' }), el('div', { cls: 'row' },
      el('a', { cls: 'btn go', target: '_blank', rel: 'noopener', href: `https://t.me/${config.telegramBot}?start=${me.telegram_code}`, textContent: 'Open Telegram' }),
      button('Check connection', async e => { e.target.disabled = true; try { await store.ai({ action: 'telegram' }); me.telegram_chat = 'ok'; details() } catch (x) { s.textContent = x.message; e.target.disabled = false } })), s];
  })()));
  const sh = el('input', { type: 'checkbox', id: 'share', checked: !!me.share }), shs = el('p', { cls: 'hint', role: 'status' });
  sh.onchange = async () => { try { await store.saveMe({ share: sh.checked }); me.share = sh.checked; shs.textContent = sh.checked ? 'Your friends can now see your roles and progress.' : 'Only you can see your roles now.' } catch { sh.checked = !sh.checked; shs.textContent = 'That did not save. Try again.' } };
  const fr = el('section', { cls: 'panel' }, el('h2', { textContent: 'Friends' }), el('label', { cls: 'check' }, sh, 'Show my roles and progress to my friends'), el('p', { cls: 'hint', textContent: 'They get a tab with your name, and your new roles are posted in the Telegram group if there is one. They never see your resume, contact details, CTC, notes or emails.' }), shs);
  if (me.is_owner && config.telegramBot) { const s = el('p', { cls: 'hint', role: 'status', textContent: me.telegram_group ? 'The Telegram group is connected.' : '' }); fr.append(el('h3', { textContent: 'Telegram group' }), el('p', { cls: 'hint', textContent: 'Make a group with your friends in Telegram. Then add the bot from here, choose the group, and check.' }), el('div', { cls: 'row' }, el('a', { cls: 'btn', target: '_blank', rel: 'noopener', href: `https://t.me/${config.telegramBot}?startgroup=${me.telegram_code}`, textContent: 'Add bot to group' }), button('Check group', async e => { e.target.disabled = true; try { await store.ai({ action: 'group' }); me.telegram_group = 'ok'; s.textContent = 'The Telegram group is connected.' } catch (x) { s.textContent = x.message } e.target.disabled = false })), s) }
  const acc = el('section', { cls: 'panel' }, el('h2', { textContent: 'Account' }));
  if (me.is_owner) { const s = el('p', { role: 'status' }); acc.append(el('p', { cls: 'hint', textContent: 'Each invite link works for one friend. They get their own private desk.' }), el('div', { cls: 'row' }, button('Create invite link', async e => { try { const u = `${location.origin}${location.pathname}#invite=${await store.invite()}`; s.textContent = u; copy(u, e.target) } catch (x) { s.textContent = x.message } })), s) }
  let sure = false;
  acc.append(el('div', { cls: 'row' }, button('Download my data', () => download('my-dashboard.json', new Blob([JSON.stringify({ profile: { data: me.data, prefs: me.prefs, base: me.base }, jobs }, null, 1)], { type: 'application/json' }))),
    el('label', { cls: 'btn' }, 'Import data', el('input', { type: 'file', accept: '.json', hidden: true, onchange: e => bring(e.target.files[0]) })), button('Sign out', async () => { await store.signOut(); location.hash = ''; location.reload() }),
    button('Delete account', async e => { if (!sure) { sure = true; e.target.textContent = 'Delete everything for good?'; return } try { await store.remove(); location.reload() } catch { e.target.textContent = 'That did not work. Try again.' } })), el('p', { id: 'imp', cls: 'hint', role: 'status' }));
  main.replaceChildren(f, ...[tg, fr, acc].filter(Boolean)); bar();
}
async function bring(f) {
  try {
    const d = JSON.parse(await f.text()), had = new Set(jobs.map(j => j.key));
    if (d.profile) { const v = { data: { ...d.profile.data, ...Object.fromEntries(Object.entries(me.data || {}).filter(x => x[1])) }, prefs: me.prefs?.titles ? me.prefs : d.profile.prefs || {}, base: me.base || d.profile.base || null }; await store.saveMe(v); me = { ...me, ...v } }
    const rows = arr(d.jobs).filter(j => j.company && j.title).map(({ id, key, ...data }) => ({ key: key || keyOf(data.company, data.title, data.city), data })).filter(r => !had.has(r.key) && had.add(r.key));
    if (rows.length) await store.add(rows); jobs = await store.jobs(); details(); $('imp').textContent = `Imported ${rows.length} ${rows.length === 1 ? 'role' : 'roles'}.`;
  } catch { $('imp').textContent = 'That file could not be imported. Use a file made with Download my data.' }
}

/* ---------- roles ---------- */
async function find() {
  const p = prefsOf(me), rows = pick(await store.pool(), p, jobs.map(j => j.key));
  if (rows.length) { await store.add(rows); jobs = await store.jobs() }
  return rows.length;
}
async function save(j, p, smooth) { const old = { ...j }, go = () => { Object.assign(j, p); draw() }; smooth ? glide(go, j.id) : go(); try { await store.patch(j.id, p); delete errs[j.id] } catch { Object.assign(j, old); errs[j.id] = 'That change did not save. Try again.'; draw() } }
/** Moves a role to a stage, remembers when a reply came, and offers Undo. */
function move(j, s) {
  if (s === j.stage) return;
  const old = Object.fromEntries(['stage', 'appliedOn', 'followUp', 'repliedOn', 'gotInterview'].map(k => [k, j[k] ?? ''])), id = j.id;
  const p = { stage: s }, reply = ['Interview', 'Offer', 'Rejected'].includes(s);
  if ((s === 'Applied' || reply) && !j.appliedOn) p.appliedOn = today();
  if (s === 'Applied' && !j.followUp) p.followUp = later(7);
  if (reply && !j.repliedOn) p.repliedOn = today();
  if (s === 'Interview' || s === 'Offer') p.gotInterview = true;
  if (reply || s === 'Closed') p.followUp = '';
  save(j, p, true);
  const l = { Applied: 'applied', Interview: 'interview', Offer: 'offer', Rejected: 'rejected', Closed: 'skip' }[s];
  toast(l ? line(l) : `Moved to ${s}.`, () => { const now = jobs.find(x => x.id === id); if (now) save(now, old, true) }, l);
  if (s === 'Applied') confetti(40); if (s === 'Interview') confetti(110); if (s === 'Offer') confetti(260);
}
async function pack(j) {
  if (!me.base) { errs[j.id] = 'Your resume has not been read yet. That happens in the next search, at 7 AM or 6 PM.'; draw(); return }
  busy = j.id; delete errs[j.id]; draw(); const basic = basicKit(j, me.base); let kit = basic;
  if (config.ai) try { kit = (await store.ai({ action: 'kit', id: j.id, basic })).kit } catch (x) { errs[j.id] = `${x.message} This kit was made without AI, from your own wording.` }
  delete drafts[j.id]; const er = errs[j.id]; busy = ''; await save(j, { kit, kitOn: today() }); if (er) { errs[j.id] = er; draw() } else quip('kit');
}
const script = s => new Promise((ok, no) => { if (document.querySelector(`script[src="${s}"]`)?.done) return ok(); const e = el('script', { src: s }); e.onload = () => { e.done = true; ok() }; e.onerror = no; document.head.append(e) });
const download = (name, blob) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) };
async function savePdf(j) {
  try { await Promise.all([script('vendor/jspdf.umd.min.js'), script('fonts.js')]);
    download(fileName(me.data, j?.company), new Blob([makePdf({ jsPDF: jspdf.jsPDF, LM, me: me.data, resume: j ? full(j.kit, me.base) : me.base })], { type: 'application/pdf' })); quip('pdf');
  } catch { if (j) { errs[j.id] = 'The PDF could not be made. Reload the page and try again.'; draw() } }
}
const piece = (h, t, ...more) => { if (!t) return null; const b = button('Copy', () => copy(t, b)); b.setAttribute('aria-label', 'Copy ' + h); return el('div', { cls: 'piece' }, el('div', { cls: 'top' }, el('h4', { textContent: h }), ...more, b), el('p', { textContent: t })) };
const sign = () => `\n\nRegards,\n${[me.data.name, me.data.phone].filter(Boolean).join('\n')}`;
/** Opens Hunter in the person's own account, for the company's domain. */
function finder(j) {
  const own = d => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(d || '') && !/(gmail|yahoo|outlook|hotmail)\./i.test(d) ? d.toLowerCase() : '';
  const d = own(j.kit.domain) || own(str(j.kit.email?.to).split('@')[1]), c = d && button('Copy domain', () => copy(d, c), 'link');
  return el('details', {}, el('summary', { textContent: 'Find an HR or recruiter email' }), el('div', { cls: 'mail' },
    el('div', { cls: 'row' }, el('a', { cls: 'btn', target: '_blank', rel: 'noopener', href: d ? 'https://hunter.io/search/' + d : 'https://hunter.io/domain-search', textContent: d ? `Search ${d} on Hunter` : 'Open Hunter' }), c),
    el('p', { cls: 'hint', textContent: 'Uses your own free Hunter account (50 searches a month). Filter by HR. Prefer addresses like careers@ or hr@, then one recruiter. Pick one marked Valid that shows where it was published, and paste it in To. Skip guessed ones: they bounce, and bounces push your later emails to spam.' })));
}
function mail(j) {
  const k = j.kit.email || {}; if (k.skip) return piece('Email', str(k.note) || 'This company does not take applications by email.');
  const sig = str(k.body).includes(me.data.name) ? '' : sign(), v = drafts[j.id] ??= { to: str(k.to), subject: str(k.subject), body: str(k.body) + sig };
  const inp = (l, key, o) => { const n = field(l, 'm_' + key, { ...o, value: v[key] }); n.querySelector('input,textarea').oninput = e => v[key] = e.target.value; return n };
  const m = el('p', { cls: 'hint', role: 'status', textContent: [k.note, k.src && https(k.src) ? 'Source: ' + k.src : ''].filter(Boolean).join(' ') });
  const c = button('Copy', () => copy(`Subject: ${v.subject}\n\n${v.body}`, c));
  return el('div', { cls: 'piece mail' }, el('h4', { textContent: 'Email' }), inp('To', 'to', { type: 'email', placeholder: 'No address in the post. Add one if you have it.' }), finder(j), inp('Subject', 'subject'), inp('Message', 'body', { tag: 'textarea', rows: 9 }),
    el('div', { cls: 'row' }, button('Download PDF and open Gmail', async () => {
      const again = jobs.find(o => o.id !== j.id && o.mailedTo && o.mailedTo === v.to.trim().toLowerCase() && Date.now() - Date.parse(o.mailedOn) < 14 * 864e5);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.to.trim())) { m.textContent = 'Add one email address first.'; return }
      if (again && !m.dataset.ok) { m.dataset.ok = 1; m.textContent = `You wrote to this address for ${again.company} in the last two weeks. Press again to continue anyway.`; return }
      const w = window.open('https://mail.google.com/mail/?' + new URLSearchParams({ view: 'cm', fs: 1, to: v.to.trim(), su: v.subject, body: v.body }), '_blank'); if (w) w.opener = null;
      await savePdf(j); m.textContent = 'Attach the downloaded PDF in Gmail, then send.'; store.patch(j.id, { mailedTo: v.to.trim().toLowerCase(), mailedOn: today() }).catch(() => { }); Object.assign(j, { mailedTo: v.to.trim().toLowerCase(), mailedOn: today() });
    }, 'go'), c), m);
}
const known = k => [...new Set(k.map(x => str(x).split(/[,(|]/)[0].replace(/\b(pvt|private|ltd|limited|llp|inc)\b\.?/gi, '').trim()).filter(x => x.length > 2))];
/** LinkedIn searches the person opens in their own account. Nothing about these people is collected here. */
function people(j) {
  const co = str(j.company).replace(/\(.*?\)/g, '').trim(), schools = known(arr(me.base?.education).map(e => e.school)).slice(0, 1), past = known(arr(me.base?.experience).map(e => str(e.company).split(' by ')[0])).slice(0, 2);
  const find = (kw, second) => 'https://www.linkedin.com/search/results/people/?' + new URLSearchParams({ keywords: [co, ...kw].join(' '), ...(second ? { network: '["S"]' } : {}) });
  const c = j.kit?.contact, rows = [
    c?.url && /^https:\/\/([a-z]+\.)?linkedin\.com\//.test(c.url) && [`${str(c.name) || 'The person'} who posted this job`, c.url, 'They are already waiting for candidates. Mention their post.'],
    ...schools.map(x => [`From ${x}`, find([x]), 'Best chance of a reply. Open with your shared college.']),
    ...past.map(x => [`Worked at ${x}`, find([x]), 'Open with the company you have in common.']),
    ['Friends of your connections', find(['software engineer'], true), 'Ask your common connection to introduce you.'],
    ['Engineers in a similar role', find([str(j.title).replace(/\(.*?\)/g, '').split(/[,|]/)[0].trim()]), 'Pick someone 1 to 4 years ahead of you who posted or commented recently.'],
    ['Recruiters', find(['technical recruiter']), 'Ask about the role, not for a referral.']].filter(Boolean);
  return el('div', { cls: 'piece mail' }, el('h4', { textContent: 'People to ask for a referral' }), el('p', { cls: 'hint', textContent: 'Each link opens a LinkedIn search in your own account. Start at the top and write to 3 to 5 people, one at a time.' }),
    ...rows.map(([t, u, h]) => el('div', { cls: 'ask' }, el('a', { cls: 'btn', href: u, target: '_blank', rel: 'noopener', textContent: t }), el('span', { cls: 'hint', textContent: h }))));
}
function detail(j) {
  const b = el('div', { cls: 'body' }), k = j.kit, live = j.stage === 'New' || j.stage === 'Shortlist';
  if (errs[j.id]) b.append(el('p', { cls: 'warn', role: 'alert', textContent: errs[j.id] }));
  if (j.check) b.append(el('p', { cls: 'warn', textContent: j.check }));
  const s = el('select', { cls: 'stage', 'aria-label': 'Stage' }, STAGES.map(x => el('option', { value: x, textContent: x, selected: x === j.stage }))); s.onchange = () => move(j, s.value);
  const sent = j.stage === 'Applied';
  b.append(el('div', { cls: 'row' }, https(j.url) && el('a', { cls: k && live ? 'btn go' : 'btn', href: j.url, target: '_blank', rel: 'noopener', textContent: 'Open application' }),
    live && el('button', { type: 'button', cls: k ? '' : 'go', disabled: !!busy, textContent: busy === j.id ? 'Preparing kit…' : k ? 'Rebuild kit' : 'Prepare kit', on: () => pack(j) }),
    live && button('Mark applied', () => move(j, 'Applied')), live && button('Skip', () => move(j, 'Closed')),
    sent && button('Got an interview', () => move(j, 'Interview'), 'go'), sent && button('Rejected', () => move(j, 'Rejected')), sent && j.followUp && button('Followed up', () => { save(j, { followUp: later(7) }); toast(line('follow'), null, 'follow') }), s));
  const parts = { Overview: [el('div', { cls: 'two' }, [['Why it fits', j.fit], ['Gaps', j.gap], ['What they ask for', j.needs]].filter(x => x[1]).map(([h, t]) => el('div', {}, el('h4', { textContent: h }), el('p', { textContent: t })))),
    k && arr(k.missing).length && el('p', { cls: 'warn', textContent: 'Not shown in your resume: ' + k.missing.join('; ') })] };
  if (sent) parts['Follow-up'] = [piece('Follow-up message', `Hi [Name], I applied for the ${j.title} role at ${j.company}${j.appliedOn ? ` on ${nice(j.appliedOn)}` : ''}. I am still very interested. Is there any update on my application, or anything else you need from me?`), people(j)];
  if (k) {
    const R = full(k, me.base), f = [...ABOUT, ...FORM].filter(([i]) => me.data[i]);
    if (R) parts.Resume = [piece('Tailored resume', plain(R), button('Download PDF', () => savePdf(j), 'go'))];
    parts.Referral = [people(j), piece('Connection note (under 200 characters)', str(k.connect)), piece('Referral message, after they accept', str(k.referral))];
    if (sent) parts['Follow-up'].pop();
    parts.Email = [mail(j)];
    parts.Answers = [...[...arr(k.answers), ...arr(me.data.answers)].filter(a => a?.a).map(a => piece(str(a.q), str(a.a))), f.length && piece('Standard form answers', f.map(([i, l]) => `${l}: ${me.data[i]}`).join('\n'))];
  }
  const now = parts[seg] ? seg : 'Overview', keys = Object.keys(parts);
  if (keys.length > 1) b.append(el('div', { cls: 'seg', role: 'group', 'aria-label': 'Parts of this role' }, keys.map(x => el('button', { type: 'button', textContent: x, 'aria-pressed': String(x === now), on: () => { seg = x; draw(); document.querySelector('.seg [aria-pressed=true]')?.focus({ preventScroll: true }) } }))));
  b.append(el('div', { cls: 'part' }, parts[now]));
  const n = el('textarea', { rows: 2, value: j.notes || '', placeholder: 'Referral contact, recruiter name, interview date' }); n.onblur = () => { if (n.value !== (j.notes || '')) { j.notes = n.value; store.patch(j.id, { notes: n.value }).catch(() => { errs[j.id] = 'Your note did not save. Try again.'; draw() }) } };
  if (now === 'Overview') b.append(el('label', {}, 'Notes', n)); return b;
}
function addForm() {
  const m = el('p', { cls: 'hint', role: 'status' }), go = el('button', { cls: 'go', textContent: 'Add role' });
  const f = el('form', { cls: 'panel' }, el('h2', { textContent: 'Add a role from anywhere' }), el('p', { cls: 'hint', textContent: 'Paste a post from LinkedIn, Naukri, Instahyre or a careers page.' }),
    field('Job link', 'a_url', { type: 'url', placeholder: 'https://' }), !config.ai && el('div', { cls: 'grid' }, field('Company', 'a_company', { required: true }), field('Job title', 'a_title', { required: true }), field('City', 'a_city')), field('Job description', 'a_text', { tag: 'textarea', rows: 7, required: true }), el('div', { cls: 'row' }, go, button('Cancel', () => { adding = false; draw() })), m);
  f.onsubmit = async e => {
    e.preventDefault(); go.disabled = true; m.textContent = 'Reading the description…'; const text = $('a_text').value.trim(), url = $('a_url').value.trim();
    try {
      const { job } = config.ai ? await store.ai({ action: 'job', text }) : { job: { company: $('a_company').value.trim(), title: $('a_title').value.trim(), city: $('a_city').value.trim() } }, j = { company: job.company || 'Unknown company', title: job.title || 'Role', city: job.city || '' }, key = keyOf(j.company, j.title, j.city);
      const old = jobs.find(x => x.key === key || (url && x.url === url)); if (old) { adding = false; tab = old.stage; open = old.id; note = 'You already have this role.'; draw(); return }
      const p = prefsOf(me), fit = match({ ...j, text, posted: today() }, { ...p, titles: [j.title], cities: [], skip: [], avoid: [], must: [] }) || { tier: 'reach', exp: '', fit: '', gap: 'The years asked for look far from yours' };
      await store.add([{ key, data: { ...j, url: https(url) ? url : '', posted: /^\d{4}-\d\d-\d\d$/.test(job.posted) ? job.posted : '', text: text.slice(0, 7000), source: 'Added by hand', stage: 'New', foundOn: today(), exp: fit.exp, tier: fit.tier, fit: fit.fit, gap: fit.gap } }]);
      jobs = await store.jobs(); adding = false; tab = 'New'; open = jobs.find(x => x.key === key)?.id; draw();
    } catch (x) { m.textContent = `${x.message} Your text is still here.`; go.disabled = false }
  };
  return f;
}
const first = n => str(n).trim().split(/\s+/).find(w => w.length > 2) || str(n) || 'Me';
const friend = () => board.find(b => b.user_id === person);
/** Short lists of what to do next. Each one filters the page. */
const LENS = {
  ready: ['Ready to send', j => j.kit && ['New', 'Shortlist'].includes(j.stage)],
  due: ['Follow up today', j => j.stage === 'Applied' && j.followUp && j.followUp <= today()],
  quiet: ['No reply in 14 days', j => j.stage === 'Applied' && ago(j.appliedOn) >= 14],
};
function bar() {
  const f = view === 'desk' && friend(), all = f ? f.jobs : jobs, of = s => all.filter(j => j.stage === s), n = s => of(s).length, c = k => jobs.filter(LENS[k][1]).length;
  const go = fn => () => { fn(); note = ''; open = null; adding = false; fresh = true; glide(draw) };
  $('people').replaceChildren(...(board.length ? [['', first(me.data.name) + ' (me)'], ...board.map(b => [b.user_id, first(b.person)])].map(([id, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': String(view === 'desk' && person === id), on: go(() => { if (id && id !== person) quip('friend'); person = id; view = 'desk'; lens = ''; tab = id && !friend().jobs.some(j => j.stage === 'New') ? 'Applied' : 'New' }) })) : []));
  const sp = el('input', { type: 'checkbox', checked: spicy() }); sp.onchange = () => { setSpicy(sp.checked); joke = line('hero'); draw() };
  $('top').replaceChildren(el('label', { cls: 'check' }, sp, '18+ jokes'), button(view === 'desk' ? 'My details' : 'Back to roles', () => { view = view === 'desk' ? 'me' : 'desk'; note = ''; fresh = true; draw() }));
  const s = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`, r = c('ready'), d = c('due');
  say(f ? `${first(f.person)} has applied to ${s(f.jobs.filter(j => j.appliedOn).length, 'role')}` : view !== 'desk' ? 'My details' : r && d ? `${s(r, 'role')} ready to send, ${d} to follow up` : r ? `${s(r, 'role')} ready to send` : d ? `${s(d, 'role')} to follow up today` : n('New') ? `${s(n('New'), 'new role')} to look at` : 'You are all caught up', note);
  joke ||= line('hero'); $('joke').replaceChildren(...(f || view !== 'desk' ? [] : [el('button', { type: 'button', cls: 'joke', title: 'Show another', textContent: joke, lang: spicy() ? 'hi-Latn' : 'en', on: () => { joke = line('hero'); bar(); document.querySelector('.joke').classList.add('flip'); confetti(10, 60 + Math.random() * 200, $('joke').getBoundingClientRect().top) } })]));
  $('run').textContent = `Each dot is a role. Mint dots are strong fits. ${run ? `Last search ${new Date(run.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.` : 'The first search has not run yet.'}`;
  $('tabs').replaceChildren(...STAGES.filter(x => !(f && x === 'Rejected')).map(x => { const l = of(x).sort((a, b) => (RANK[b.tier] ?? 1) - (RANK[a.tier] ?? 1)), more = l.length - 30;
    return el('button', { type: 'button', cls: 'col', 'aria-pressed': String(view === 'desk' && !lens && !query && x === tab), 'aria-label': `${x}, ${l.length}`, on: go(() => { tab = x; view = 'desk'; lens = ''; query = '' }) },
      el('span', { cls: 'dots' + (fresh ? ' in' : '') }, l.slice(0, 30).map((j, i) => { const e = el('i', { cls: j.tier || 'good', 'data-dot': j.id }); e.style.animationDelay = i * 18 + 'ms'; return e }), more > 0 && el('small', { textContent: '+' + more })), el('b', { textContent: l.length }), el('span', { textContent: x })) }));
}
const hue = t => [...str(t)].reduce((n, x) => (n * 31 + x.charCodeAt(0)) >>> 0, 7) % 5;
const site = t => /indeed/i.test(t) ? 'Indeed' : /jobfound/i.test(t) ? 'Jobfound' : /linkedin/i.test(t) ? 'LinkedIn' : str(t) || 'Other';
/** Who applied most this week, and which sources get replies. */
function score() {
  if (view !== 'desk') return $('score').replaceChildren();
  const week = l => l.filter(j => j.appliedOn && ago(j.appliedOn) < 7).length, race = [[first(me.data.name), week(jobs)], ...board.map(b => [first(b.person), week(b.jobs)])].sort((a, b) => b[1] - a[1]), top = Math.max(1, ...race.map(x => x[1]));
  const sent = jobs.filter(j => j.appliedOn), back = sent.filter(j => j.repliedOn), by = {};
  for (const j of sent) { const o = by[site(j.source)] ??= { n: 0, r: 0 }; o.n++; if (j.repliedOn) o.r++ }
  const fill = (v, of, cls) => { const e = el('i', { cls }); e.style.width = Math.max(v ? 4 : 0, v / of * 100) + '%'; return e };
  const rows = Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 6), big = Math.max(1, ...rows.map(x => x[1].n));
  $('score').replaceChildren(board.length ? el('div', { cls: 'panel' }, el('h2', { textContent: 'Applied in the last 7 days' }), race.map(([t, v], i) => el('div', { cls: 'line' }, el('span', { textContent: t }), el('span', { cls: 'track' }, fill(v, top, i ? '' : 'lead')), el('b', { textContent: v })))) : '',
    sent.length ? el('div', { cls: 'panel' }, el('h2', { textContent: back.length ? `${back.length} of ${sent.length} applications got a reply` : `${sent.length} sent, no replies marked yet` }),
      rows.map(([t, o]) => el('div', { cls: 'line' }, el('span', { textContent: t }), el('span', { cls: 'track' }, fill(o.n, big, ''), fill(o.r, big, 'hit')), el('b', { textContent: `${o.r} of ${o.n}` }))),
      el('p', { cls: 'hint', textContent: 'Mark each reply as Interview or Rejected. The bright part of a bar shows replies, so you can see which source works for you.' })) : '');
}
function draw() {
  if (view !== 'desk') { score(); return details() }
  bar(); score();
  const f = friend(), q = query.toLowerCase(), rows = (f ? f.jobs : jobs).filter(j => q ? `${j.company} ${j.title} ${j.city}`.toLowerCase().includes(q) : lens && !f ? LENS[lens][1](j) : j.stage === tab)
    .sort((a, b) => (tab === 'Applied' && !q ? str(b.appliedOn).localeCompare(str(a.appliedOn)) : 0) || !!b.kit - !!a.kit || (RANK[a.tier] ?? 1) - (RANK[b.tier] ?? 1) || str(b.posted).localeCompare(str(a.posted)));
  const listEl = el('section', { 'aria-label': 'Roles', cls: 'list' + (fresh ? ' in' : '') }, rows.length ? rows.map((j, i) => { const a = ago(j.posted), on = open === j.id, card = el('article', { cls: 'job' + (on ? ' on' : ''), id: 'j_' + j.id, 'data-job': j.id },
    el('button', { type: 'button', cls: 'head', 'aria-expanded': String(on), on: () => { open = on ? null : j.id; seg = 'Overview'; opened = open; if (open) quip('open', .35); draw(); $('j_' + j.id)?.querySelector('.head').focus({ preventScroll: true }) } }, el('span', { cls: 'mono m' + hue(j.company), 'aria-hidden': 'true', textContent: (str(j.company).match(/[\p{L}\d]/u)?.[0] || '?').toUpperCase() }),
      el('span', { cls: 'names' }, el('h3', { textContent: j.title }), el('span', { cls: 'co', textContent: j.company }), el('span', { cls: 'meta', textContent: [j.city, j.exp, a == null ? 'No posting date' : `Posted ${howLong(a)}`, (q || lens) && j.stage, j.appliedOn && `Applied ${howLong(ago(j.appliedOn))}`].filter(Boolean).join(' · ') })),
      el('span', { cls: 'tags' }, j.kit && ['New', 'Shortlist'].includes(j.stage) && el('span', { cls: 'tag kit', textContent: 'Kit ready' }), TIER[j.tier] && el('span', { cls: 'tag ' + j.tier, textContent: TIER[j.tier] }))),
    on && (f ? el('div', { cls: 'body' }, el('p', { cls: 'hint', textContent: `This is ${first(f.person)}’s role. Only ${first(f.person)} can change it.` }), https(j.url) && el('div', { cls: 'row' }, el('a', { cls: 'btn', href: j.url, target: '_blank', rel: 'noopener', textContent: 'Open job post' }))) : detail(j)));
    card.style.animationDelay = Math.min(i, 10) * 35 + 'ms'; if (on && opened === j.id) card.classList.add('open-now'); return card })
    : el('div', { cls: 'empty' }, el('h2', { textContent: q ? 'No role matches that search' : !f && tab === 'New' && !lens ? line('dry') : `No roles in ${lens ? LENS[lens][0].toLowerCase() : tab}` }), !q && !f && !lens && tab === 'New' && el('p', { textContent: 'The next search runs at 7 AM or 6 PM, whichever comes first. You can widen your titles or cities under My details.' })));
  const s = el('input', { type: 'search', id: 'q', placeholder: 'Search company, role or city', 'aria-label': 'Search roles', value: query }), foc = document.activeElement?.id === 'q' ? document.activeElement.selectionStart : null;
  s.oninput = () => { query = s.value; fresh = false; draw() };
  const chips = f ? [] : Object.entries(LENS).map(([k, [t, test]]) => [k, t, jobs.filter(test).length]).filter(x => x[2] || x[0] === lens);
  main.replaceChildren(el('div', { cls: 'tools' }, s, !f && button('Add a role', () => { adding = !adding; draw() })), ...(chips.length ? [el('div', { cls: 'chips', role: 'group', 'aria-label': 'What to do next' }, chips.map(([k, t, n]) => el('button', { type: 'button', cls: 'chip ' + k, 'aria-pressed': String(lens === k), on: () => { lens = lens === k ? '' : k; query = ''; open = null; fresh = true; glide(draw) } }, el('b', { textContent: n }), t)))] : []), ...(adding ? [addForm()] : []), listEl);
  if (foc != null) { s.focus(); s.setSelectionRange(foc, foc) }
  fresh = false; opened = null;
}
async function load() {
  say('Loading your roles…');
  try { [me, jobs, run, board] = await Promise.all([store.me(), store.jobs(), store.run(), store.board().catch(() => [])]) } catch { say('Your roles could not be loaded. Check your connection and reload.'); return }
  me.data ??= {}; me.prefs ??= {};
  const j = jobs.find(x => x.id === location.hash.slice(1)); if (j) { person = ''; tab = j.stage; open = j.id; if (j.kit) seg = 'Referral' }
  if (!me.data.resume && !me.base || !me.prefs.titles?.length) { view = 'me'; note = 'Welcome. Add your resume and what you are looking for.' }
  draw(); if (j) $('j_' + j.id)?.scrollIntoView();
}
$('foot').textContent = 'Drafts can be wrong. Read each one before you send it, and confirm the role is still open on the company’s own site.';
addEventListener('hashchange', () => { const j = me && jobs.find(x => x.id === location.hash.slice(1)); if (j) { view = 'desk'; person = ''; lens = ''; query = ''; tab = j.stage; open = j.id; draw(); $('j_' + j.id)?.scrollIntoView() } });
document.addEventListener('visibilitychange', async () => { if (!document.hidden && me && view === 'desk' && !busy && !adding && !main.contains(document.activeElement)) try { [jobs, board] = await Promise.all([store.jobs(), store.board()]); draw() } catch { } });
if (!store.ready) { say('This site is not set up yet. Add the Supabase values to config.js, or open the demo.'); main.replaceChildren(el('p', { cls: 'empty' }, el('a', { cls: 'btn go', href: '?demo', textContent: 'Open the demo' }))) }
else if (await store.session()) await load(); else auth();
