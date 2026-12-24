"""Builds src/search/model/passages.json (passages) and src/search/model/vectors.bin (their meaning, 384 signed bytes each) from guide.json.
Usage: python3 scripts/content/make_index.py <folder with model.onnx and tokenizer.json>. Needs onnxruntime and tokenizers==0.23.3."""

import sys, json, hashlib, os
from passages import passages, units

D = json.load(open('src/data/guide.json', encoding='utf8'))
P = passages(D)
U = units(P)
X = [l.rstrip('\n').split(' | ') for l in open('content/urgent_examples.txt', encoding='utf8') if l.strip() and l[0] != '#']
key = hashlib.sha256(json.dumps([P, [u[1:] for u in U], X]).encode()).hexdigest()
if (
    os.path.exists('src/search/model/passages.json')
    and json.load(open('src/search/model/passages.json', encoding='utf8'))['key'] == key
):
    print('The search index is up to date.')
    sys.exit()
if sys.argv[1] == '--check':
    sys.exit(1)
import numpy as np
from embed import Model

M = Model(sys.argv[1])
A = (M([u[1] for u in U]) + M([u[2] for u in U])) / 2
V = np.vstack([A, M([x[1] for x in X])])
V.clip(-0.5, 0.5)
q = np.clip(np.round(V * 254), -127, 127).astype(np.int8)
q.tofile('src/search/model/vectors.bin')
json.dump(
    {'key': key, 'P': P, 'U': [[u[0], u[2]] for u in U], 'X': [x[0] for x in X]},
    open('src/search/model/passages.json', 'w', encoding='utf8'),
    ensure_ascii=False,
)
print(len(P), 'passages,', len(U), 'sentences,', float(np.abs(V).max()), 'largest value')
