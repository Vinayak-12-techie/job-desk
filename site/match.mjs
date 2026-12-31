// Decides which roles suit a person. Plain code: no AI, no tokens. Used by the daily worker and the page.
export const MAX_AGE = 25;

const SAME = [
  [/\b(gurgaon|gurugram)\b/g, 'gurugram'], [/\b(bangalore|bengaluru)\b/g, 'bengaluru'], [/\bbombay\b/g, 'mumbai'], [/\bnew delhi\b/g, 'delhi'],
  [/\bback end\b/g, 'backend'], [/\bfull stack\b/g, 'fullstack'], [/\bfront end\b/g, 'frontend'],
  [/\b(sde|swe)(?=\s*\d|\s*i{1,3}\b|\b)/g, 'software development engineer '], [/\bsr\b/g, 'senior'], [/\bjr\b/g, 'junior'],
  [/\biii\b/g, '3'], [/\bii\b/g, '2'], [/\bi\b/g, '1'],
];
export const norm = t => {
  let s = String(t ?? '').toLowerCase().replace(/[^\p{L}\p{N}+#.]+/gu, ' ').replace(/\.(?=\s|$)/g, ' ');
  for (const [a, b] of SAME) s = s.replace(a, b);
  return s.replace(/\s+/g, ' ').trim();
};
/** One role = one key, however the company, title or city is written. */
export const keyOf = (company, title, city) => [
  norm(company).replace(/\b(pvt|private|ltd|limited|inc|llp|india|technologies|technology|software|solutions)\b/g, '').replace(/\s+/g, ' ').trim() || norm(company),
  norm(String(title ?? '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')).replace(/\b(remote|hybrid|onsite|urgent|hiring)\b/g, '').replace(/\s+/g, ' ').trim(),
  norm(String(city ?? '').split(/[,;|/(]/)[0]),
].join('|');

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole-word search that keeps Java apart from JavaScript and copes with C++, C# and .NET. */
export const has = (word, text) => !!word && new RegExp('(^|[^a-z0-9+#])' + esc(String(word).trim()) + '(?![a-z0-9+#])', 'i').test(text);
export const list = v => (Array.isArray(v) ? v : String(v ?? '').split(/[,\n]/)).map(x => String(x).trim()).filter(Boolean);

/** Years asked for: the highest minimum in the text, because "5+ years, 2+ in Java" needs 5. */
export function yearsIn(text) {
  let min = null, max = null;
  const t = String(text ?? '');
  const re = /(\d{1,2})(?:\.\d)?\s*(?:years?|yrs?)?\s*\+?\s*(?:(?:-|–|—|to)\s*(\d{1,2})(?:\.\d)?\s*\+?)?\s*(years?|yrs?|months?)/gi;
  for (const m of t.matchAll(re)) {
    const near = t.slice(Math.max(0, m.index - 60), m.index) + ' ' + t.slice(m.index + m[0].length, m.index + m[0].length + 90);
    if (!/experience|\bexp\b|hands.on|proficien|working (?:with|as|in|on)|development|engineering/i.test(near)) continue;
    if (/^\s*(ago|old|of age)/i.test(t.slice(m.index + m[0].length))) continue;
    const k = /^m/i.test(m[3]) ? 1 / 12 : 1, a = m[1] * k, b = m[2] ? m[2] * k : null;
    if (a > 15 || (b != null && b < a)) continue;
    if (min == null || a > min) { min = a; max = b }
  }
  return { min, max };
}
const DAY = 864e5;
export const ageOf = (posted, now = Date.now()) => posted ? Math.floor((now - Date.parse(posted + 'T00:00:00+05:30')) / DAY) : null;
export const yearsSince = (since, now = Date.now()) => /^\d{4}-\d\d/.test(since || '') ? Math.round((now - Date.parse(since.slice(0, 7) + '-01')) / DAY / 365.25 * 10) / 10 : null;

const TECH = ['Java', 'Spring Boot', 'Spring', 'Kafka', 'Kubernetes', 'Docker', 'AWS', 'GCP', 'Azure', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'Cassandra', 'DynamoDB', 'RabbitMQ', 'gRPC', 'GraphQL', 'Microservices', 'Hibernate', 'React', 'Angular', 'Vue', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'Django', 'Flask', 'FastAPI', 'Golang', 'Rust', 'Kotlin', 'Scala', 'Ruby', 'PHP', 'C++', 'C#', '.NET', 'Terraform', 'Jenkins', 'Spark', 'Flink', 'Airflow', 'Snowflake', 'Swift', 'Flutter', 'Android', 'iOS', 'Selenium', 'Power BI', 'Tableau', 'SQL', 'PyTorch', 'TensorFlow', 'LLM'];
/** "Apache Kafka" on a resume also counts when a post just says "Kafka". */
const known = words => { const out = new Set(); for (const w of words) { const t = TECH.filter(k => has(k, w)); t.length ? t.forEach(k => out.add(k)) : out.add(w) } return [...out] };
const SENIOR = /\b(senior|staff|lead|principal|architect|manager|director|head|vp|president|distinguished)\b/;
const JUNIOR = /\b(intern|internship|trainee|apprentice|apprenticeship|fresher|freshers|graduate)\b/;

/** p = {years,titles,must,skills,cities,avoid,skip,maxAge}. Returns null when the role does not suit. */
export function match(job, p, now = Date.now()) {
  const age = ageOf(job.posted, now);
  if (age == null || age > (Number(p.maxAge) || MAX_AGE)) return null;
  const title = norm(job.title), text = `${job.title}\n${job.text || ''}`, co = norm(job.company);
  if (list(p.skip).some(s => has(norm(s), co))) return null;
  if (!list(p.titles).some(t => has(norm(t), title))) return null;
  if (list(p.avoid).some(t => has(norm(t), title))) return null;
  const loc = norm(job.city), cities = list(p.cities).map(norm);
  const remote = cities.includes('remote') && /\b(remote|work from home|anywhere)\b/.test(loc) && (/\b(india|apac|asia)\b/.test(loc) || /^(remote|work from home|anywhere)$/.test(loc));
  if (cities.length && loc !== 'india' && !remote && !cities.some(c => c !== 'remote' && has(c, loc))) return null;
  const must = list(p.must);
  if (must.length && !must.some(s => has(s, text))) return null;

  const { min, max } = yearsIn(text), y = Number(p.years) || 0, wanted = list(p.titles).map(norm).join(' ');
  const s = title.match(SENIOR)?.[0], j = JUNIOR.test(title);
  if (s && !has(s, wanted) && !(s === 'senior' && min != null && min <= y)) return null;
  if (j && y >= 1 && !JUNIOR.test(wanted)) return null;
  if (min != null && min > y + 1) return null;
  if (max != null && max + 1 < y) return null;

  const mine = known([...must, ...list(p.skills)]);
  const hits = mine.filter(k => has(k, text));
  const miss = TECH.filter(k => has(k, text) && !mine.some(m => has(k, m) || has(m, k)));
  const reach = min != null && min > y, over = max != null && max < y;
  const exp = min == null ? '' : min < 1 && max && max <= 3 ? `${Math.round(min * 12)} to ${Math.round(max * 12)} months` : max != null ? `${min}–${max} years` : `${min}+ years`;
  const tier = reach ? 'reach' : min != null && !over && hits.length >= 3 ? 'strong' : 'good';
  const gap = [reach && `They ask for ${exp} and you have ${y}`, over && `They cap experience at ${max} years and you have ${y}`, min == null && 'The post does not state the years of experience', miss.length && `Also asks for ${miss.slice(0, 5).join(', ')}`].filter(Boolean).join('. ');
  return { tier, exp, fit: hits.length ? `Matches ${hits.slice(0, 7).join(', ')}` : 'The title and city match', gap, score: { strong: 100, good: 50, reach: 0 }[tier] + hits.length * 5 - miss.length * 2 - age };
}

/** Best matches a person does not have yet. `known` holds every key they ever had, skipped and closed ones included. */
export function pick(pool, p, known, now = Date.now(), cap = 15) {
  const seen = new Set(known), out = [];
  for (const j of pool) {
    const k = j.key || keyOf(j.company, j.title, j.city);
    if (seen.has(k)) continue;
    const m = match(j, p, now);
    if (m) { seen.add(k); out.push({ key: k, j, m }) }
  }
  out.sort((a, b) => b.m.score - a.m.score);
  let r = 0;
  return out.filter(o => o.m.tier !== 'reach' || r++ < 3).slice(0, cap).map(({ key, j, m }) => ({
    key,
    data: { company: j.company, title: j.title, city: j.city, url: j.url, posted: j.posted, source: j.source, src: j.src || '', text: String(j.text || '').slice(0, 7000), exp: m.exp, tier: m.tier, fit: m.fit, gap: m.gap, stage: 'New', foundOn: today(now) },
  }));
}
export const today = (now = Date.now()) => new Date(Number(now) + 5.5 * 36e5).toISOString().slice(0, 10);
export const prefsOf = (pr, now = Date.now()) => ({ ...(pr?.prefs || {}), years: yearsSince(pr?.prefs?.since, now) ?? 0 });

/** An address the job post itself gives for applications. Never guessed. */
export function hiringEmail(text) {
  const t = String(text ?? '');
  for (const m of t.matchAll(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi)) {
    const near = t.slice(Math.max(0, m.index - 160), m.index + m[0].length + 80);
    if (/accommodat|accessib|disabilit|privacy|fraud|scam|grievance|unsubscribe|complaint|investor/i.test(near + m[0])) continue;
    if (/resume|\bcv\b|apply|application|profile|write to|reach out/i.test(near)) return m[0];
  }
  return '';
}
const count = (words, t) => words.filter(w => has(w, t)).length;
const order = (items, words, say) => items.map((x, i) => [i, count(words, say(x))]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(x => x[0]);

/** A kit made without AI: the person's own wording, put in the order that suits the role. */
export function basicKit(job, base) {
  const text = `${job.title}\n${job.text || ''}`;
  const skills = base.skills || [], ex = base.experience || [], pr = base.projects || [];
  const words = known(skills.flatMap(s => list(s.items))).filter(w => has(w, text));
  const top = words.slice(0, 3).join(', ') || list(skills[0]?.items).slice(0, 3).join(', ');
  const now = ex[0] ? `I currently work as ${ex[0].role} at ${ex[0].company}. ` : '';
  const to = hiringEmail(job.text);
  return {
    by: 'rules',
    tailor: {
      headline: base.headline || '', summary: base.summary || '',
      skills: order(skills, words, s => s.items),
      exp: Object.fromEntries(ex.map((e, i) => [i, order(e.bullets || [], words, b => b)])),
      projects: order(pr, words, p => p.name + ' ' + (p.bullets || []).join(' ')).map(i => ({ i, b: order(pr[i].bullets || [], words, b => b) })),
    },
    email: { to, note: to ? 'This address is printed in the job post.' : '', subject: `Application for ${job.title}`, body: `Hello,\n\nI would like to apply for the ${job.title} role at ${job.company}. ${now}The role asks for ${top}, which I work with.\n\nMy resume is attached. I would be glad to talk if it looks like a match.` },
    connect: `Hi [Name], I saw the ${String(job.title).slice(0, 60)} role at ${String(job.company).slice(0, 40)}. Could I ask you one quick question about the team?`,
    referral: `Hi [Name], I am applying for the ${job.title} role at ${job.company}. My background covers ${top}. Would you be open to referring me? I can send my resume and the job link.`,
    answers: [], missing: [],
  };
}
