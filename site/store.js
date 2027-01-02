// The page's only door to the database. The demo keeps everything in memory.
const fail = (e, t) => { if (e) throw new Error(t || e.message) };
const flat = r => ({ ...r.data, id: r.id, key: r.key });

export function openStore(c) {
  if (new URLSearchParams(location.search).has('demo')) return demo();
  if (!c.supabaseUrl || !c.supabaseKey) return { ready: false };
  const sb = supabase.createClient(c.supabaseUrl, c.supabaseKey); let uid;
  const pages = async q => { const out = []; for (let i = 0; ; i += 1000) { const { data, error } = await q().range(i, i + 999); fail(error); out.push(...data); if (data.length < 1000) return out } };
  return {
    ready: true,
    session: async () => { const { data } = await sb.auth.getSession(); uid = data.session?.user.id; return uid },
    signIn: async (email, password) => { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (error) return /invalid/i.test(error.message) ? 'That email and password do not match.' : 'Sign-in did not work. Try again.'; uid = data.user.id },
    signUp: async (email, password, invite) => {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { invite } } });
      if (error) return /database error|invite/i.test(error.message) ? 'That invite code is not valid, was already used, or all 4 places on this site are taken.' : /registered/i.test(error.message) ? 'That email already has an account. Sign in instead.' : error.message;
      if (!data.session) return 'Your account needs confirming. Open the link in the email you were sent, then sign in.';
      uid = data.user.id;
    },
    signOut: () => sb.auth.signOut(),
    me: async () => { const { data, error } = await sb.from('profiles').select('*').eq('user_id', uid).single(); fail(error); return data },
    saveMe: async v => { const { error } = await sb.from('profiles').update(v).eq('user_id', uid); fail(error, 'That did not save. Try again.') },
    jobs: async () => (await pages(() => sb.from('user_jobs').select('id,key,data').order('id'))).map(flat),
    add: async rows => { const { error } = await sb.from('user_jobs').upsert(rows, { onConflict: 'user_id,key', ignoreDuplicates: true }); fail(error, 'The roles could not be saved. Try again.') },
    patch: async (id, p) => { const { error } = await sb.rpc('patch_job', { p_id: id, p }); fail(error) },
    pool: async () => (await pages(() => sb.from('pool').select('key,data').order('key'))).map(r => ({ ...r.data, key: r.key })),
    board: async () => { const { data, error } = await sb.rpc('board'); fail(error); return data },
    run: async () => (await sb.from('runs').select('at,info').order('id', { ascending: false }).limit(1)).data?.[0] || null,
    invite: async () => { const { data, error } = await sb.rpc('new_invite'); fail(error); return data },
    remove: async () => { const { error } = await sb.rpc('delete_account'); fail(error); await sb.auth.signOut({ scope: 'local' }) },
    ai: async body => {
      const { data, error } = await sb.functions.invoke('ai', { body });
      if (error) { let m; try { m = (await error.context.json()).error } catch { } throw new Error(m || 'The AI could not be reached.') }
      return data;
    },
  };
}

function demo() {
  const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const me = { is_owner: true, telegram_code: 'demo', data: { name: 'Asha Rao', email: 'asha@example.com', phone: '+91 90000 00000', notice: '30 days' }, prefs: { since: '2024-06', titles: ['software engineer', 'backend'], must: ['Java'], skills: ['Spring Boot', 'Kafka', 'Redis', 'PostgreSQL'], cities: ['Bengaluru', 'Gurugram', 'Remote'], avoid: ['frontend'], skip: [] },
    base: { headline: 'Java Backend Engineer | Spring Boot | Kafka', summary: 'Backend engineer who builds order and payment services in Java. Works on high-traffic APIs and event pipelines.', skills: [{ group: 'Languages', items: 'Java, SQL' }, { group: 'Backend', items: 'Spring Boot, Kafka, Redis, PostgreSQL' }], experience: [{ role: 'Software Engineer', company: 'Example Retail', place: 'Bengaluru', dates: 'Jun 2024 – Present', bullets: ['Built the order service in Spring Boot, handling 2M requests/day.', 'Moved stock updates to Kafka and cut delays by 60%.', 'Added Redis caching to the catalogue API.'] }], projects: [], education: [{ school: 'Example Institute of Technology', place: 'Pune', degree: 'B.Tech in Information Technology', gpa: '', dates: '2020 – 2024' }], achievements: [], bold: [] } };
  const pool = [['Northwind Pay', 'Software Engineer 2, Payments', 'Bengaluru', 2, 'You need 2-4 years of experience with Java, Spring Boot, Kafka and PostgreSQL. Send your resume to careers@northwind.example to apply.'], ['Bluebird Logistics', 'Backend Engineer', 'Gurugram', 6, '1-3 years of experience in Java, Spring Boot, Redis and AWS.'], ['Peak Health', 'Software Engineer, Platform', 'Remote India', 11, 'Java and Kubernetes. We value clear writing.'], ['Harbour Bank', 'Software Engineer', 'Bengaluru', 40, '2+ years of experience with Java. This one is too old to show.']].map(([company, title, city, d, text]) => ({ company, title, city, posted: day(d), text, url: 'https://example.com/', source: 'Demo' }));
  let rows = [], n = 0; const pickOnce = import('./match.mjs').then(m => { rows = m.pick(pool, m.prefsOf(me), []).map(r => ({ ...r, id: 'd' + ++n }));
    const kit = m.basicKit(rows[0].data, me.base); rows[0].data.kit = kit;
    [['Lanternfish', 'Backend Engineer', 'Applied', 'strong', 'Indeed', 9], ['Cobalt Rail', 'Software Engineer 2', 'Applied', 'good', 'Jobfound', 16], ['Marigold Bank', 'Java Developer', 'Applied', 'good', 'Indeed', 2], ['Fernway', 'Software Engineer', 'Applied', 'reach', 'LinkedIn', 1], ['Copper Kettle', 'Backend Engineer', 'Interview', 'strong', 'Jobfound', 12], ['Halfmoon Labs', 'Software Engineer', 'Rejected', 'good', 'Indeed', 15], ['Tidepool', 'SDE 1', 'Shortlist', 'strong', 'Freehire', 0], ['Quillwork', 'Software Engineer', 'Closed', 'reach', 'Indeed', 0], ['Basalt', 'Java Developer', 'Closed', 'good', 'Indeed', 0]].forEach(([company, title, stage, tier, source, d]) => rows.push({ id: 'd' + ++n, key: company, data: { company, title, city: 'Bengaluru', exp: '2+ years', stage, tier, source, url: 'https://example.com/', posted: day(d + 3), fit: 'Matches Java, Spring Boot, Kafka', ...(d ? { appliedOn: day(d), followUp: stage === 'Applied' ? day(d - 7) : '' } : {}), ...(['Interview', 'Rejected'].includes(stage) ? { repliedOn: day(3) } : {}), ...(stage === 'Shortlist' ? { kit } : {}) } })) });
  const ok = async () => { };
  return { ready: true, session: async () => 'demo', signIn: ok, signUp: ok, signOut: ok, me: async () => me, saveMe: async v => { Object.assign(me, v) }, jobs: async () => { await pickOnce; return rows.map(flat) }, add: async r => { rows.push(...r.map(x => ({ ...x, id: 'd' + ++n }))) }, patch: async (id, p) => { const r = rows.find(x => x.id === id); r.data = { ...r.data, ...p } }, pool: async () => pool, board: async () => [{ user_id: 'x', person: 'Ravi Menon', jobs: [{ id: 'x1', company: 'Harbour Bank', title: 'Data Engineer', city: 'Pune', url: 'https://example.com/', stage: 'Applied', tier: 'good', posted: day(4), appliedOn: day(1) }] }], run: async () => ({ at: new Date().toISOString() }), invite: async () => 'demo', remove: ok, ai: async () => { throw new Error('The demo has no AI.') } };
}
