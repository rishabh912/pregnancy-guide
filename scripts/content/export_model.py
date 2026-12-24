"""Packs all-MiniLM-L6-v2 (Apache 2.0) into src/search/model/minilm.bin: 8-bit weights, one scale per row. Run once.
Usage: python3 scripts/content/export_model.py <folder with model.onnx and vocab.txt>
Source: https://chroma-onnx-models.s3.amazonaws.com/all-MiniLM-L6-v2/onnx.tar.gz"""

import sys, json, struct, shutil, numpy as np, onnx
from onnx import numpy_helper as nh

d = sys.argv[1]
g = onnx.load(d + '/model.onnx').graph
T = {i.name: nh.to_array(i) for i in g.initializer}
# MatMul weights have generated names, so find each one through the bias that is added to its result.
use = {}
for n in g.node:
    for i in n.input:
        use.setdefault(i, []).append(n)
W = {}
for n in g.node:
    if n.op_type != 'MatMul':
        continue
    w = [i for i in n.input if i in T]
    if not w:
        continue
    add = [m for m in use[n.output[0]] if m.op_type == 'Add'][0]
    b = [i for i in add.input if i in T][0]
    W[b.replace('.bias', '')] = (T[w[0]].T, T[b])
f = lambda k: next(v for n, v in T.items() if n.endswith(k))
parts = []
head = {'layers': 6, 'dim': 384, 'heads': 12, 'ff': 1536, 't': []}
off = 0


def put(name, a, q):
    global off
    a = np.asarray(a, np.float32)
    if q:
        s = np.abs(a).max(1) / 127
        s[s == 0] = 1
        b = np.clip(np.round(a / s[:, None]), -127, 127).astype(np.int8).tobytes()
        sb = s.astype(np.float32).tobytes()
        while (off + len(b)) % 4:
            b += b'\0'
    else:
        b = b''
        sb = a.tobytes()
    head['t'].append([name, list(a.shape), int(q), off, off + len(b)])
    parts.append(b + sb)
    off += len(b) + len(sb)


put('word', f('word_embeddings.weight'), 1)
put('pos', f('position_embeddings.weight')[:128], 1)
put('type', f('token_type_embeddings.weight')[:1], 0)
put('ln.w', f('embeddings.LayerNorm.weight'), 0)
put('ln.b', f('embeddings.LayerNorm.bias'), 0)
for l in range(6):
    p = f'encoder.layer.{l}.'
    for s, k in [
        ('q', 'attention.self.query'),
        ('k', 'attention.self.key'),
        ('v', 'attention.self.value'),
        ('o', 'attention.output.dense'),
        ('i', 'intermediate.dense'),
        ('f', 'output.dense'),
    ]:
        w, b = next(v for n, v in W.items() if n.endswith(p + k))
        put(f'{l}{s}.w', w, 1)
        put(f'{l}{s}.b', b, 0)
    for s, k in [('n1', 'attention.output.LayerNorm'), ('n2', 'output.LayerNorm')]:
        put(f'{l}{s}.w', f(p + k + '.weight'), 0)
        put(f'{l}{s}.b', f(p + k + '.bias'), 0)
h = json.dumps(head).encode()
h += b' ' * (-len(h) % 4)
open('src/search/model/minilm.bin', 'wb').write(struct.pack('<I', len(h)) + h + b''.join(parts))
shutil.copy(d + '/vocab.txt', 'src/search/model/vocab.txt')
print(off, len(W))
