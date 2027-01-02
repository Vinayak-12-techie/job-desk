// Draws the resume PDF: one column, real text, US Letter, Latin Modern type. Works in the browser and in Node.
const arr = v => Array.isArray(v) ? v : [], str = v => v == null ? '' : String(v);
const lat = t => str(t).replace(/₹/g, 'INR ').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/[^\x20-\x7e\xa0-\xff–—‘’“”•→]/g, '');
const MET = /\d[\d.]*[KM]?\+?\s?(?:records|requests)\/day|\d[\d.]*%\+?|\b\dx speed/;

/** The base resume with a kit's choices applied. */
export function full(k, B) {
  const t = k?.tailor; if (!B || !t) return B;
  const at = (l, i) => arr(l)[Number(i)];
  return { ...B, headline: t.headline || B.headline, summary: t.summary || B.summary,
    skills: arr(t.skills).length ? t.skills.map(i => at(B.skills, i)).filter(Boolean) : arr(B.skills),
    experience: arr(B.experience).map((e, i) => ({ ...e, bullets: arr(t.exp?.[i]).length ? t.exp[i].map(x => typeof x === 'number' ? at(e.bullets, x) : x).filter(Boolean) : arr(e.bullets) })),
    projects: arr(t.projects).length ? t.projects.filter(p => at(B.projects, p.i)).map(p => { const q = at(B.projects, p.i); return { ...q, bullets: arr(p.b).length ? p.b.map(n => at(q.bullets, n)).filter(Boolean) : arr(q.bullets) } }) : arr(B.projects) };
}
export const fileName = (me, company) => [me.name || 'Resume', company, 'Resume'].filter(Boolean).join(' ').replace(/[^\p{L}\d ]/gu, '').replace(/ +/g, '_') + '.pdf';
export const plain = R => [R.headline, R.summary, ...arr(R.skills).map(k => `${str(k.group)}: ${str(k.items)}`),
  ...arr(R.experience).flatMap(e => [`\n${[e.role, e.company, e.dates].filter(Boolean).join(', ')}`, ...arr(e.bullets).map(x => '• ' + x)]),
  ...arr(R.projects).flatMap(e => ['\n' + str(e.name), ...arr(e.bullets).map(x => '• ' + x)]),
  arr(R.achievements).length && '\nAchievements', ...arr(R.achievements).map(x => '• ' + x)].filter(Boolean).join('\n');

export function makePdf({ jsPDF, LM, me, resume: R }) {
  const bold = [...arr(R.bold)].filter(Boolean).sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).concat(MET.source);
  const re = new RegExp('(' + bold.join('|') + ')', 'i');
  const runs = (t, f, b) => lat(t).split(re).filter(Boolean).map(x => ({ t: x, f: re.test(x) && x.match(re)[0] === x ? b : f }));
  const host = u => str(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const make = k => {
    const d = new jsPDF({ unit: 'pt', format: 'letter' }), X = 576, LH = 10.96 * k; let y = 0;
    for (const f in LM) { const n = 'lm' + f.charCodeAt(0); d.addFileToVFS(n + '.ttf', LM[f]); d.addFont(n + '.ttf', n, 'normal') }
    d.setProperties({ title: lat(me.name) + ' - Resume', author: lat(me.name) });
    const set = (f, z) => { d.setFont('lm' + f.charCodeAt(0), 'normal'); d.setFontSize(z) }, wd = (t, f, z) => { set(f, z); return d.getTextWidth(t) };
    const nl = h => { y += h; if (y > 778) { d.addPage(); y = 50 } };
    const line = (rs, x, z) => { const m = []; for (const r of rs) m.length && m.at(-1).f === r.f ? m.at(-1).t += r.t : m.push({ ...r }); for (const r of m) { set(r.f, z); d.text(r.t, x, y); x += d.getTextWidth(r.t) } return x };
    const rich = (rs, x, z, h) => {
      if (!rs.length) return;
      const W = [[]]; for (const r of rs) r.t.split(/( )/).forEach(p => { if (p === ' ') W.push([]); else if (p) W.at(-1).push({ t: p, f: r.f }) });
      let cur = [], w = 0; const sp = f => wd(' ', f, z);
      for (const a of W.filter(a => a.length)) {
        const ww = a.reduce((n, r) => n + wd(r.t, r.f, z), 0), pf = cur.length && cur.at(-1).f, sf = pf === a[0].f ? pf : rs[0].f, g = cur.length ? sp(sf) : 0;
        if (cur.length && x + w + g + ww > X + .5) { line(cur, x, z); nl(h); cur = []; w = 0 } else if (cur.length) { cur.push({ t: ' ', f: sf }); w += g }
        cur.push(...a.map(r => ({ ...r }))); w += ww;
      }
      if (cur.length) line(cur, x, z);
    };
    const right = (t, f, z, x) => { t = lat(t); set(f, z); d.text(t, x - d.getTextWidth(t), y) };
    const sec = (t, x = 36, g = 19.9) => { nl(g * k); if (y > 730) { d.addPage(); y = 50 } set('C', 12); d.text(t, x, y); d.setLineWidth(.4); d.line(36, y + 4.4, X, y + 4.4) };
    const bl = t => { set('r', 8.6); d.text('•', 59.7, y - .1); rich(runs(t, 'r', 'b'), 68.7, 9, LH) };
    y = 63.2; { const n = lat(me.name), w = wd(n, 'H', 24.8); d.text(n, 306 - w / 2, y) }
    y = 76.7; if (R.headline) { const q = lat(R.headline).split(/\s*\|\s*/).flatMap((t, n) => n ? [{ t: '  |  ', f: 'r' }, { t, f: 'i' }] : [{ t, f: 'i' }]); line(q, 306 - q.reduce((n, a) => n + wd(a.t, a.f, 9), 0) / 2, 9) }
    y = 91.7; {
      const it = [[me.phone], [me.email, 'mailto:' + me.email], [host(me.linkedin), 'https://' + host(me.linkedin), 1], [host(me.github), 'https://' + host(me.github), 1]].filter(a => a[0]), S = ' | ', sw = wd(S, 'r', 9);
      let x = 306 - (it.reduce((n, a) => n + wd(lat(a[0]), 'r', 9), 0) + sw * (it.length - 1)) / 2;
      it.forEach(([t, u, l], n) => { t = lat(t); if (n) { d.text(S, x, y); x += sw } const w = d.getTextWidth(t); u ? d.textWithLink(t, x, y, { url: u }) : d.text(t, x, y); if (l) { d.setLineWidth(.4); d.line(x, y + 3.6, x + w, y + 3.6) } x += w });
    }
    let first = true; const head = (t, x, g) => { sec(t, x, first ? 28.9 : g); first = false };
    if (R.summary) { head('Summary'); nl(14.8); rich(runs(R.summary, 'r', 'b'), 46.8, 9, LH) }
    if (arr(R.skills).length) { head('Technical Skills'); R.skills.forEach((g, n) => { nl(n ? LH : 14.8); rich([{ t: lat(g.group), f: 'b' }, { t: ': ' + lat(g.items), f: 'r' }], 46.8, 9, LH) }) }
    if (arr(R.experience).length) { head('Experience'); R.experience.forEach((e, n) => { nl(n ? 13 * k : 14.9); line([{ t: lat(e.role), f: 'B' }], 46.8, 10); right(e.dates, 'R', 10, 570.6); nl(12 * k); line([{ t: lat(e.company), f: 'i' }], 46.8, 9); right(e.place, 'i', 9, 570); arr(e.bullets).forEach((b, m) => { nl(m ? LH : 11.5 * k); bl(b) }) }) }
    if (arr(R.projects).length) { head('Projects'); R.projects.forEach((p, n) => { nl(n ? 11.9 * k : 17); const [a, ...b] = str(p.name).split(' | '); rich([{ t: lat(a), f: 'b' }, ...(b.length ? [{ t: ' | ', f: 'r' }, { t: lat(b.join(' | ')), f: 'i' }] : [])], 46.8, 9, LH); arr(p.bullets).forEach(b => { nl(LH); bl(b) }) }) }
    if (arr(R.education).length) { head('Education'); R.education.forEach((e, n) => { nl(n ? 13 * k : 14.9); if (!e.school) { line([{ t: lat(e.line), f: 'i' }], 46.8, 9); right(e.dates, 'i', 9, 570); return } line([{ t: lat(e.school), f: 'B' }], 46.8, 10); right(e.place, 'R', 10, 570.6); nl(12 * k); line([{ t: lat(e.degree), f: 'i' }, ...(e.gpa ? [{ t: ' – ' + lat(e.gpa), f: 'I' }] : [])], 46.8, 9); right(e.dates, 'i', 9, 570) }) }
    if (arr(R.achievements).length) { head('Achievements', 46.8, 20.5); R.achievements.forEach((a, n) => { nl(n ? LH : 15.3); rich(runs(a, 'r', 'b'), 57.6, 9, LH) }) }
    return d;
  };
  let a; for (const k of [1, .97, .94, .91]) { a = make(k); if (a.getNumberOfPages() < 2) break }
  // jsPDF writes a non-standard font tag; this same-length fix keeps strict resume parsers happy.
  const raw = a.output().replace(/Ordering \(Identity-H\)/g, 'Ordering (Identity)  ');
  return Uint8Array.from(raw, c => c.charCodeAt(0) & 255);
}
