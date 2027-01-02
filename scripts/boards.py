"""Recent India software roles from companies' own public job feeds (Greenhouse, Lever, Ashby).

Read-only, no keys. Prints one JSON object per line, newest first, then a summary line.
Usage: python3 scripts/boards.py [days=25] [max_years=4]
"""
import concurrent.futures as cf, datetime as dt, html, json, re, sys, urllib.request

BOARDS = {
    'greenhouse': '''okta mongodb zscaler purestorage databricks sigmoid stripe rubrik payoneer inmobi zenoti highradius gitlab hackerrank
        fivetran razorpaysoftwareprivatelimited netskope gomotive gleanwork glance twilio sumologic zoominfo harnessinc groww elastic druva
        datadog 6sense yugabyte singlestore samsara roku newrelic coinbase toast project44 observeai agoda fourkites airbnb celigo''',
    'lever': 'paytm meesho gohighlevel hevodata zeta saviynt mindtickle entrata acceldata fampay cred coupa outreach',
    'ashby': 'tekion airwallex openai snowflake atlan redis demandbase zapier sardine notion',
}
NAMES = {'razorpaysoftwareprivatelimited': 'Razorpay', 'gohighlevel': 'HighLevel', 'gomotive': 'Motive', 'gleanwork': 'Glean', 'harnessinc': 'Harness',
         'hevodata': 'Hevo Data', 'purestorage': 'Pure Storage', 'sumologic': 'Sumo Logic', 'newrelic': 'New Relic', 'mongodb': 'MongoDB', 'highradius': 'HighRadius',
         'inmobi': 'InMobi', 'cred': 'CRED', 'fampay': 'FamPay', 'gitlab': 'GitLab', 'hackerrank': 'HackerRank', 'zoominfo': 'ZoomInfo', 'observeai': 'Observe.AI', 'openai': 'OpenAI'}
INDIA = re.compile(r'\b(india|bengaluru|bangalore|gurugram|gurgaon|noida|hyderabad|pune|mumbai|delhi)\b', re.I)
ROLE = re.compile(r'software|backend|back.end|developer|\bsde\b|full.?stack|member of technical', re.I)
AVOID = re.compile(r'\b(staff|principal|lead|manager|director|architect|head|intern|qa|test|sdet|support|sales|android|ios|front.?end|data scientist|vp)\b', re.I)
YEARS = re.compile(r'(\d{1,2})\s*\+?\s*(?:(?:-|–|—|to)\s*(\d{1,2})\s*\+?)?\s*(?:years|yrs)', re.I)
STACK = ['Java', 'Spring Boot', 'Kafka', '.NET', 'C#', 'Angular', 'React', 'PostgreSQL', 'SQL Server', 'AWS', 'Azure', 'Go', 'Golang', 'Python', 'C++']


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'job-desk/1.0'}), timeout=25) as r:
        return json.load(r)


def text(s):
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html.unescape(html.unescape(s or '')))).strip()


def read(kind, slug):
    if kind == 'greenhouse':
        for j in get(f'https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true')['jobs']:
            yield j['title'], (j.get('location') or {}).get('name') or '', (j.get('first_published') or '')[:10], j['absolute_url'], text(j.get('content'))
    elif kind == 'lever':
        for j in get(f'https://api.lever.co/v0/postings/{slug}?mode=json'):
            c = j.get('categories') or {}
            yield (j['text'], ', '.join(c.get('allLocations') or [c.get('location') or '']), dt.datetime.fromtimestamp(j['createdAt'] / 1000, dt.timezone.utc).strftime('%Y-%m-%d'),
                   j['hostedUrl'], text(' '.join([j.get('descriptionPlain') or ''] + [x['text'] + ' ' + x['content'] for x in j.get('lists', [])])))
    else:
        for j in get(f'https://api.ashbyhq.com/posting-api/job-board/{slug}')['jobs']:
            yield j['title'], j.get('location') or '', (j.get('publishedAt') or '')[:10], j['jobUrl'], text(j.get('descriptionPlain'))


def wanted(job, since, most):
    """A dict for a role worth a look, else None."""
    title, city, posted, url, body = job
    if posted < since or not INDIA.search(city) or not ROLE.search(title) or AVOID.search(title) or not url.startswith('https://'):
        return None
    asked = [int(a) for a, _ in YEARS.findall(body) if int(a) <= 15]
    if asked and max(asked) > most or not asked and re.search(r'\b(senior|sr|iii|3)\b', title, re.I):
        return None
    hits = [s for s in STACK if re.search(r'(?<![\w+#.])' + re.escape(s) + r'(?![\w+#])', body + ' ' + title)]
    near = YEARS.search(body)
    return {'title': title, 'city': city, 'posted': posted, 'years': max(asked) if asked else None, 'stack': hits, 'url': url,
            'text': body[max(0, near.start() - 250):near.end() + 350] if near else body[:600]}


def main(days=25, most=4):
    since = (dt.datetime.now(dt.timezone(dt.timedelta(hours=5.5))).date() - dt.timedelta(days=days)).isoformat()
    todo = [(k, s) for k, v in BOARDS.items() for s in v.split()]

    def one(b):
        try:
            return b, list(read(*b)), None
        except Exception as e:  # one broken feed must not stop the others
            return b, [], type(e).__name__

    out, failed, seen = [], [], 0
    with cf.ThreadPoolExecutor(8) as pool:
        for (kind, slug), jobs, err in pool.map(one, todo):
            seen += len(jobs)
            if err:
                failed.append(f'{slug}: {err}')
            out += [{'company': NAMES.get(slug, slug.capitalize()), **w} for w in (wanted(j, since, most) for j in jobs) if w]
    for j in sorted(out, key=lambda j: j['posted'], reverse=True):
        print(json.dumps(j, ensure_ascii=False))
    print(json.dumps({'boards': len(todo), 'jobs_read': seen, 'kept': len(out), 'failed': failed}))


if __name__ == '__main__':
    main(*map(int, sys.argv[1:3]))
