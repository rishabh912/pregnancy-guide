"""Cuts the guide into passages (what is shown) and units (what is compared by meaning)."""

import re, html
from bs4 import BeautifulSoup


def text(h):
    return (
        re.sub(
            r'\s+([,.;:?!)])', r'\1', re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'<sup.*?</sup>', '', h))))
        )
        .replace('( ', '(')
        .strip()
    )


def sentences(t):
    return [s for s in re.split(r'(?<=[.!?])\s+(?=[A-Z“])', t) if len(s.split()) > 3]


# An opening line such as "Call right away, day or night, for" must stay with the list under it, or a warning reads like a plain fact.
def opens(t, nxt):
    return len(t.split()) <= 6 or t.endswith(':') or (nxt is not None and nxt.name in ('ul', 'ol') and not t.endswith('.'))


def blocks(h):
    out = []
    lead = None
    kids = [c for c in BeautifulSoup(h, 'html.parser').children if getattr(c, 'name', None)]
    for c, nxt in zip(kids, kids[1:] + [None]):
        s = str(c)
        t = text(s)
        if c.name == 'p' and opens(t, nxt):
            if lead:
                out.append(lead)
            lead = s
            continue
        out.append((lead or '') + s)
        lead = None
    if lead:
        out.append(lead)
    return out


def passages(D):
    P = []
    for a in D['answers']:
        for i, b in enumerate(blocks(a['body'])):
            P.append({'p': 'a-' + a['id'], 't': a['q'], 'k': a['kind'], 'i': i, 'h': b})
    for x in D['safe']:
        P.append(
            {
                'p': 'safe-' + x['id'],
                't': x['n'] + ': is it safe in pregnancy?',
                'k': 'answer',
                'i': 0,
                'h': '<p>' + x['a'] + '</p>',
                'kw': x['kw'],
            }
        )
    for w in D['weeks']:
        n = 'Week %d' % w['from'] if w['from'] == w['to'] else 'Weeks %d and %d' % (w['from'], w['to'])
        for i, b in enumerate(blocks(w['art']['intro'])):
            P.append({'p': 'week-%d' % w['from'], 't': n, 'k': 'week', 'w': [w['from'], w['to']], 's': '', 'i': i, 'h': b})
        for x in w['art']['secs']:
            for b in blocks(x['b']):
                i += 1
                P.append(
                    {'p': 'week-%d' % w['from'], 't': n, 'k': 'week', 'w': [w['from'], w['to']], 's': x['h'], 'i': i, 'h': b}
                )
    for p in P:
        if '<li>' in p['h'] and (
            p.get('s') == 'Call your doctor or midwife'
            or re.match(r'(Call|Get emergency|Get care|Get help|Go to)\b', text(p['h']))
        ):
            p['warn'] = 1
    return P


def units(P):
    U = []
    for n, p in enumerate(P):
        pre = p['t'] + (', ' + p['s'].lower() if p.get('s') else '')
        pre += '' if pre.endswith('?') else ':'
        soup = BeautifulSoup(p['h'], 'html.parser')
        lead = ''
        got = []
        for c in soup.children:
            if c.name in ('ul', 'ol'):
                got += [(lead + ' ' + text(str(li))).strip() for li in c.find_all('li')]
            elif c.name == 'table':
                got += [' '.join(text(str(td)) for td in tr.find_all(['td', 'th'])) for tr in c.find_all('tr')]
            else:
                t = text(str(c))
                ss = sentences(t)
                got += ss
                lead = t if len(t.split()) <= 14 else ''
        full = text(p['h'])
        if len(got) != 1:
            got.append(full)
        if p['i'] == 0 and p['k'] == 'answer':
            got.append(p['t'])
        if p.get('kw'):
            got.append(p['t'] + ' ' + p['kw'])
        for g in dict.fromkeys(got):
            U.append((n, pre + ' ' + g if not g.startswith(p['t']) else g, g))
    return U
