"""Reference sentence vectors, made with the original model in onnxruntime."""

import numpy as np, onnxruntime as ort
from tokenizers import Tokenizer


class Model:
    def __init__(s, d):
        s.t = Tokenizer.from_file(d + '/tokenizer.json')
        s.t.no_padding()
        s.t.no_truncation()
        o = ort.SessionOptions()
        o.log_severity_level = 3
        s.m = ort.InferenceSession(d + '/model.onnx', o, providers=['CPUExecutionProvider'])

    def ids(s, t):
        i = s.t.encode(t).ids
        return i if len(i) <= 96 else i[:95] + [102]

    def __call__(s, texts, bs=64):
        out = np.zeros((len(texts), 384), np.float32)
        order = sorted(range(len(texts)), key=lambda i: len(texts[i]))
        for b in range(0, len(order), bs):
            ix = order[b : b + bs]
            e = [s.ids(texts[i]) for i in ix]
            L = max(map(len, e))
            ids = np.zeros((len(e), L), np.int64)
            m = ids.copy()
            for r, x in enumerate(e):
                ids[r, : len(x)] = x
                m[r, : len(x)] = 1
            h = s.m.run(None, {'input_ids': ids, 'attention_mask': m, 'token_type_ids': ids * 0})[0]
            v = (h * m[..., None]).sum(1)
            out[ix] = v / np.linalg.norm(v, axis=1, keepdims=True)
        return out
