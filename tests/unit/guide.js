import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url));
const json = (path) => JSON.parse(read(path));

export const guide = json('src/data/guide.json');
export const passages = json('src/search/model/passages.json');
export const file = (name) => read(`src/search/model/${name}`);
export const lines = (name) =>
  read(`tests/unit/${name}`)
    .toString()
    .split('\n')
    .filter((l) => l.trim() && l[0] !== '#');
