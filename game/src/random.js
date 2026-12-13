// random.js — small seeded generator so a day can be replayed exactly.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    range(lo, hi) { return lo + this.next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    chance(p) { return this.next() < p; },
  };
}
export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const raw = Number(q.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? raw : 20261213;
}
