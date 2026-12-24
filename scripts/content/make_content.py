"""Turns the exported draft (content/answers.html) plus content/extra.json into src/data/guide.json."""

import json, re
from bs4 import BeautifulSoup
from articles import Book

s = BeautifulSoup(open('content/answers.html', encoding='utf8'), 'html.parser')
stage_ids = {
    'Trying to conceive': 'ttc',
    'Weeks 1 to 13': 't1',
    'Weeks 14 to 27': 't2',
    'Weeks 28 to birth': 't3',
    'Birth to six weeks after': 'post',
}
extra = json.load(open('content/extra.json', encoding='utf8'))


def inner(e):
    for t in e.find_all(True):
        t.attrs = {k: v for k, v in t.attrs.items() if k == 'href'}
    return re.sub(r'<li><p>(.*?)</p></li>', r'<li>\1</li>', str(e)).replace('\n', ' ')


answers = []
weeks = []
signs = []
stage = None
cur = None
sec = ''
for e in s.find_all(['h2', 'h3', 'p', 'ul', 'ol', 'table', 'blockquote'], recursive=False):
    if e.name == 'h2':
        stage = stage_ids.get(e.text.strip())
        sec = e.text.strip()
        cur = None
        continue
    if sec == 'Shown with every answer' and e.name == 'ul':
        signs = [li.get_text(strip=True) for li in e.find_all('li')]
    if not stage:
        continue
    if e.name == 'h3':
        cur = (
            None
            if e.text.startswith('Week by week')
            else {'id': e['id'], 'stage': stage, 'q': e.text.strip(), 'body': '', 'evidence': '', 'kind': 'answer'}
        )
        if cur:
            answers.append(cur)
        continue
    if cur is None:
        if e.name == 'table':
            for tr in e.find('tbody').find_all('tr'):
                c = tr.find_all('td')
                a = c[0].find('a')
                n = [int(x) for x in re.findall(r'\d+', c[0].text)]
                weeks.append(
                    {
                        'from': n[0],
                        'to': n[-1],
                        'url': a['href'],
                        'baby': c[1].get_text(' ', strip=True),
                        'you': c[2].get_text(' ', strip=True),
                        'note': c[3].get_text(' ', strip=True),
                    }
                )
        continue
    if e.name == 'p' and e.get_text().startswith('Evidence:'):
        h = inner(e)
        cur['evidence'] = re.sub(r'<strong>Evidence:</strong>\s*', '', h)[3:-4].strip()
    else:
        cur['body'] += inner(e)
S = extra['sources']


def src(k):
    return '<a href="%s">%s</a>' % (S[k][0], S[k][1])


for m in extra['myths']:
    answers.append(
        {
            'id': 'myth-' + m['id'],
            'stage': 'myth',
            'q': m['q'],
            'body': '<p>%s</p>' % m['a'],
            'evidence': m['kind'] + '. ' + src(m['src']) + '.',
            'kind': 'myth',
        }
    )
for y in extra['symptoms']:
    b = '<p>%s</p>' % y['normal'] + '<p><strong>What may help:</strong> %s</p>' % y['help']
    if y.get('call'):
        b += '<p><strong>Call your doctor or midwife:</strong> %s</p>' % y['call']
    answers.append(
        {
            'id': 'symptom-' + y['id'],
            'stage': 'symptom',
            'q': y['q'],
            'body': b,
            'evidence': 'US government guidance. ' + src('owhbody') + ', updated 2025.',
            'kind': 'symptom',
        }
    )
book = Book(answers, extra['checked'])
main = book.topics('content/topics.md')
topics = main + book.topics('content/more.md')
arts = book.weeks('content/weeks/*.md')
answers = topics + answers
kw = {**extra['keywords'], **{t['id']: t['kw'] for t in topics}}
ids = {a['id'] for a in answers}
safe = book.safe('content/safe.md', ids)
assert len({x['id'] for x in safe}) == len(safe)
bad = (set(kw) | set(extra['checked']) | set(extra['recheck_months'])) - ids - {'default'}
assert not bad, bad
per = lambda t, i: t.get(i, t['default'])
DATE = re.compile(r'20\d\d-[01]\d-[0-3]\d$')
for a in answers:
    a['kw'] = kw.get(a['id'], '')
    cites = [int(i) for g in re.findall(r'data-c="([\d,]+)"', a['body']) for i in g.split(',')]
    a['asof'] = min(book.src[i]['r'] for i in cites) if a['kind'] == 'topic' else per(extra['checked'], a['id'])
    a['months'] = per(extra['recheck_months'], a['id'])
    assert DATE.match(a['asof']), ('no as-of date', a['id'])
    assert cites or '<a href="http' in a['evidence'] + a['body'], ('no citation', a['id'])
    assert a['body'], a['id']
assert len(signs) == 10
ok = ids | {'urgent-signs', 'my-details', 'logs'}
for w in weeks:
    w['art'] = A = arts.pop(w['from'])
    assert len(A['topics']) == len(set(A['topics'])) >= 5 and set(A['topics']) <= {t['id'] for t in topics}, w['from']
    assert [x['h'] for x in A['secs']] == [
        'Your baby',
        'Your body',
        'This week’s checklist'.replace('’', "'"),
        'For your partner',
        'Call your doctor or midwife',
    ], w['from']
assert not arts, arts.keys()
allhtml = (
    ' '.join(x['a'] for x in safe)
    + ' '.join(a['body'] for a in answers)
    + ' '.join(w['art']['intro'] + ' '.join(x['b'] for x in w['art']['secs']) for w in weeks)
)
for l in re.findall(r'href="#(?:a-)?([\w-]+)"', allhtml):
    assert l in ok, ('dead link', l)
assert not re.search(r'\{|\[\[|\*\*|https?://[^"<]* ', re.sub('<[^>]+>', '', allhtml)), 'markup left over'
unused = {t['id'] for t in main} - {t for w in weeks for t in w['art']['topics']}
assert not unused, unused
text = lambda h: len(re.sub('<[^>]+>', ' ', h).split())
size = {t['id']: text(t['body']) for t in topics}
# A week that would be a short read gets more of the topics that matter at that stage.
FILL = {
    1: 'lifestyle food-safety nutrition medicines exercise mood partner work first-visit teeth sleep',
    2: 'nutrition medicines sleep mood partner work food-safety exercise movement digestion discharge',
    3: 'movement preeclampsia sleep swelling mood partner medicines nutrition discharge baby-gear',
}
for w in weeks:
    n = w['from']
    A = w['art']
    base = text(A['intro']) + sum(text(x['b']) for x in A['secs'])
    for t in FILL[1 if n < 13 else 2 if n < 28 else 3].split():
        if base + sum(size[x] for x in A['topics']) >= 2000:
            break
        if t not in A['topics']:
            A['topics'].append(t)
for w in weeks:
    w['words'] = text(w['art']['intro']) + sum(text(x['b']) for x in w['art']['secs']) + sum(size[t] for t in w['art']['topics'])
print(
    'words per week',
    min(w['words'] for w in weeks),
    max(w['words'] for w in weeks),
    [(w['from'], w['words']) for w in weeks if w['words'] < 1500],
)
cov = [w for x in weeks for w in range(x['from'], x['to'] + 1)]
assert cov == list(range(1, 43)), cov
json.dump(
    {
        'answers': answers,
        'weeks': weeks,
        'signs': signs,
        'src': book.src,
        'safe': safe,
        'asof': extra['checked']['default'],
        'months': extra['recheck_months']['default'],
    },
    open('src/data/guide.json', 'w', encoding='utf8'),
    ensure_ascii=False,
    indent=1,
)
print(len(answers), 'answers', len(weeks), 'week rows')
print([a['id'] for a in answers if not a['kw']])
