# Builds the phone app into one page plus the files a phone needs to install it and run it offline.
# Sources: lessons.txt (the course), quiz.txt, exam.txt, cards.txt, gen.js (random drills), app.js, app.css, body.html.
# Run: python3 build.py [output folder, default ../site]   then   node check.js
import os, re, sys, json, hashlib, html
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'site')
rd = lambda f: open(os.path.join(HERE, f), encoding='utf-8').read()

# ---------- notation: \fr{a}{b} \sq{x} \cv{a}{b}{c} \cvv{a}{b} \bv{AB} \int{lo}{hi} \lim{x→a} \binom{n}{k} ^{sup} _{sub} **bold** [M1] ----------
def args(s, i, n):
    out = []
    for _ in range(n):
        assert s[i] == '{', s[max(0, i-20):i+20]
        d, j = 0, i
        while True:
            d += (s[j] == '{') - (s[j] == '}')
            if not d: break
            j += 1
        out.append(s[i+1:j]); i = j + 1
    return out, i
span = lambda c, *xs: f'<span class="{c}">' + (xs[0] if len(xs) == 1 else ''.join(f'<span>{x}</span>' for x in xs)) + '</span>'
MAC = {
 'fr': (2, lambda a, b: span('fr', a, b)), 'sq': (1, lambda x: '√' + span('pbsq', x)), 'bv': (1, lambda x: span('pbar', x)),
 'cv': (3, lambda a, b, c: span('pbcv', a, b, c)), 'cvv': (2, lambda a, b: span('pbcv', a, b)),
 'binom': (2, lambda a, b: span('pbbin', '(' + span('fr nb', a, b) + ')')),
 'int': (2, lambda lo, hi: span('pbint', '<span class="s">∫</span>' + span('pblim', hi, lo))),
 'lim': (1, lambda u: span('pbl', 'lim', u)), 'sup': (1, lambda x: f'<sup>{x}</sup>'), 'sub': (1, lambda x: f'<sub>{x}</sub>')}
def expand(s):
    while (m := re.search(r'\\(' + '|'.join(sorted(MAC, key=len, reverse=True)) + r')\{', s)):
        n, f = MAC[m.group(1)]
        a, end = args(s, m.end() - 1, n)
        s = s[:m.start()] + f(*[expand(x) for x in a]) + s[end:]
    return s
def inline(s):
    s = html.escape(s.strip(), quote=False).replace('^{', '\\sup{').replace('_{', '\\sub{').replace('\\int ', '<span class="pbint"><span class="s">∫</span></span>')
    s = expand(re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s))
    assert not re.search(r'\\[a-z]+|\*\*', s), s
    return s
rows = lambda f: [l.strip() for l in rd(f).split('\n') if l.strip()]

cards = []; topic = None
for l in rows('cards.txt'):
    if l.startswith('## '): topic, i = l[3:], 0
    elif not l.startswith('# '):
        k, f, b = l.split(' :: ')
        cards.append({'id': f'{topic}{i}', 't': topic, 'k': k, 'f': inline(f), 'b': inline(b)}); i += 1
ids = {c['id'] for c in cards}

quiz = {}
for l in rows('quiz.txt')[2:]:
    if l.startswith('# '): on = quiz[l[2:]] = {'q': []}
    elif l.startswith('! '): on['trap'] = inline(l[2:])
    else:
        p = [inline(x) for x in l[2:].split(' || ')]
        assert l.startswith('? ') and len(p) == 5 and len(set(p[1:4])) == 3, l
        on['q'].append({'q': p[0], 'a': p[1:4], 'why': p[4]})

gens = re.findall(r"\{ id: '(\w+)', t:", rd('gen.js'))
lessons, used = [], []
for l in rows('lessons.txt'):
    if l.startswith('## '): topic = l[3:]
    elif not l.startswith('#'):
        lid, name, cs, ds, text = l.split(' | ', 4)
        cs = [f'{topic}{x}' for x in cs.split(',')]; ds = [] if ds == '-' else ds.split(',')
        used += cs + ds
        assert ds or len(quiz[lid]['q']) == 3, lid
        lessons.append({'id': lid, 't': topic, 'n': inline(name), 'c': cs, 'd': ds, 'x': [inline(p) for p in text.split('//')], **quiz.pop(lid)})
assert not quiz and set(used) == ids | set(gens) and sum(x in ids for x in used) == len(ids), set(used) ^ (ids | set(gens))

exam = []
for l in rows('exam.txt')[2:]:
    if l.startswith('Q '):
        qid, t, calc, name = [x.strip() for x in l[2:].split(' | ')]
        exam.append({'id': qid, 't': t, 'calc': calc == 'calc', 'n': name, 'q': '', 's': [], 'm': 0})
    elif l.startswith('@table '):
        c = [inline(x) for x in l[7:].split('|')]
        exam[-1]['q'] = (exam[-1]['q'][:-14] if exam[-1]['q'].endswith('</table></div>') else exam[-1]['q'] + '<div class="mx"><table>') + f'<tr><th>{c[0]}</th>' + ''.join(f'<td>{x}</td>' for x in c[1:]) + '</tr></table></div>'
    elif l.startswith('- '):
        mk = re.findall(r'\[([MABR]1)\]', l); exam[-1]['m'] += len(mk)
        exam[-1]['s'].append([inline(re.sub(r'\[([MABR]1)\]', '', l[2:])) + ''.join(f' <span class="mk">{x}</span>' for x in mk), len(mk)])
    elif l.startswith('! '): exam[-1]['tip'] = inline(l[2:])
    else:
        exam[-1]['q'] += f'<p>{inline(l)}</p>'
        exam[-1]['w'] = exam[-1].get('w', 0) + sum(int(x) for x in re.findall(r'\*\*\((\d+)\)\*\*', l))
for q in exam: assert q.pop('w') == q['m'] and q['tip'], (q['id'], q['m'])
assert len({q['id'] for q in exam}) == len(exam)

J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
page = rd('body.html').replace('/*CSS*/', rd('app.css')).replace('/*JS*/', f'const CARDS = {J(cards)};\nconst EXAM = {J(exam)};\nconst LESSONS = {J(lessons)};\n'
    + rd('gen.js').split('if (typeof module')[0] + rd('app.js'))
os.makedirs(OUT, exist_ok=True)
files = {'index.html': page.encode(), 'manifest.webmanifest': rd('manifest.webmanifest').encode()}
for f in sorted(os.listdir(os.path.join(HERE, 'icons'))): files[f] = open(os.path.join(HERE, 'icons', f), 'rb').read()
h = hashlib.sha256(b''.join(k.encode() + v for k, v in sorted(files.items()))).hexdigest()[:12]
files['sw.js'] = rd('sw.js').replace('HASH', h).replace("'FILES'", json.dumps(['./', *files])).encode()
files['.nojekyll'] = b''
for k, v in files.items(): open(os.path.join(OUT, k), 'wb').write(v)
print(len(page), 'chars,', len(lessons), 'lessons,', len(cards), 'cards,', len(exam), 'exam questions,', sum(q['m'] for q in exam), 'marks, cache', 'maths-' + h)
