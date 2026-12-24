/** Like Map.groupBy, which older phones don't have. */
export function groupBy(list, keyOf) {
  const groups = new Map();
  for (const x of list) {
    const key = keyOf(x);
    if (groups.has(key)) groups.get(key).push(x);
    else groups.set(key, [x]);
  }
  return [...groups];
}
