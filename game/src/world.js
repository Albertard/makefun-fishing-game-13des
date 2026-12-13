// world.js — one fishing day: state, fish, bites, the fight, the shop.
import { SPOTS, SPECIES, BAITS, RODS, LINES, DAY, VIEW } from './config.js';

export function createDay(rng) {
  return {
    rng, phase: 'title', // title aim charge cast wait bite reel caught shop dayend
    minutes: DAY.startHour * 60, casts: 0,
    spot: SPOTS[0], bait: BAITS[0], rod: RODS[0], line: LINES[0],
    coins: 25, basket: [], log: [], journal: new Set(),
    owned: { rods: ['bamboo'], lines: ['twine'], baits: ['worm'] },
    power: 0, powerDir: 1, aimX: 620,
    hook: null, bobber: null, fish: [], particles: [], ripples: [],
    biteTimer: 0, nibbles: 0, message: '', messageT: 0,
    fight: null, lastCatch: null, shopTab: 'sell', time: 0, shake: 0,
    bestKg: 0, earned: 0,
  };
}

export function hourOf(day) { return day.minutes / 60; }
export function clockText(day) {
  const h = Math.floor(day.minutes / 60), m = Math.floor(day.minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function basketValue(day) {
  return day.basket.reduce((sum, c) => sum + c.value, 0);
}

function speciesWeight(day, sp) {
  if (!sp.spots.includes(day.spot.id)) return 0;
  const h = hourOf(day);
  let w = 1;
  if (h < sp.hours[0] || h > sp.hours[1]) w *= 0.12;      // wrong hour: rare
  if (sp.bait === day.bait.id) w *= 2.6;                  // right bait sings
  if (day.spot.id === 'kiln') w *= 0.8 + sp.fight;        // deep pool favours the heavy
  return w;
}

export function rollSpecies(day) {
  const table = SPECIES.map((sp) => [sp, speciesWeight(day, sp)]).filter(([, w]) => w > 0);
  let total = table.reduce((s, [, w]) => s + w, 0);
  let roll = day.rng.next() * total;
  for (const [sp, w] of table) { roll -= w; if (roll <= 0) return sp; }
  return table[table.length - 1][0];
}

export function makeFish(day, species) {
  const sp = species || rollSpecies(day);
  const kg = day.rng.range(sp.kg[0], sp.kg[1]);
  const depth = day.rng.range(day.spot.depth[0], day.spot.depth[1]);
  return {
    sp, kg, value: Math.max(1, Math.round(kg * sp.price)),
    x: day.rng.range(420, 1220), y: depth, homeY: depth,
    dir: day.rng.chance(0.5) ? 1 : -1, speed: day.rng.range(14, 34),
    phase: day.rng.range(0, Math.PI * 2), state: 'swim', interest: 0,
  };
}

export function stockLake(day, count = 9) {
  day.fish = [];
  for (let i = 0; i < count; i++) day.fish.push(makeFish(day));
}

export function say(day, text, seconds = 3) {
  day.message = text; day.messageT = seconds;
}

export function castLine(day) {
  const [lo, hi] = day.spot.cast;
  const reach = lo + (hi - lo) * day.power * day.rod.reach;
  const x = Math.min(1230, reach);
  day.bobber = { x, y: VIEW.waterY, sink: 0 };
  day.hook = { x, y: VIEW.waterY + 46 + day.power * 60 };
  day.phase = 'cast';
  day.castT = 0;
  day.casts += 1;
  day.minutes += DAY.minutesPerCast;
  // The cast stirs the spot: fresh fish drift in, one may take interest.
  stockLake(day, 9);
  const suitor = makeFish(day);
  suitor.x = x + day.rng.range(140, 260) * (day.rng.chance(0.5) ? 1 : -1);
  suitor.y = day.hook.y + day.rng.range(-14, 30);
  suitor.state = 'approach';
  day.fish.push(suitor);
  day.suitor = suitor;
  day.biteTimer = day.rng.range(2.2, 5.5) / (speciesWeight(day, suitor.sp) > 2 ? 1.6 : 1);
  day.nibbles = 0;
  splash(day, x, VIEW.waterY, 14);
}

export function splash(day, x, y, n) {
  for (let i = 0; i < n; i++) {
    day.particles.push({
      x, y, vx: day.rng.range(-70, 70), vy: day.rng.range(-190, -40),
      life: day.rng.range(0.3, 0.7), r: day.rng.range(1.5, 3.5),
    });
  }
  day.ripples.push({ x, y, r: 6, life: 1 });
}

export function startFight(day, hookQuality) {
  const f = day.suitor;
  f.state = 'hooked';
  day.fight = {
    fish: f, distance: Math.max(120, f.x - 300), tension: 34,
    stamina: (0.55 + f.sp.fight) * (hookQuality === 'perfect' ? 0.8 : 1),
    surgeT: day.rng.range(1.6, 3.0), surging: 0, telegraph: 0,
    runDir: day.rng.chance(0.5) ? 1 : -1, quality: hookQuality,
  };
  day.phase = 'reel';
}

export function landCatch(day) {
  const f = day.fight.fish;
  const entry = {
    name: f.sp.name, kg: f.kg, value: f.value, spot: day.spot.name,
    time: clockText(day), bait: day.bait.name, id: f.sp.id,
  };
  day.basket.push(entry);
  day.log.push(entry);
  day.journal.add(f.sp.id);
  day.bestKg = Math.max(day.bestKg, f.kg);
  day.lastCatch = entry;
  day.fight = null; day.hook = null; day.bobber = null; day.suitor = null;
  day.phase = 'caught';
}

export function loseFish(day, reason) {
  if (day.fight) day.fight.fish.state = 'flee';
  day.fight = null; day.hook = null; day.bobber = null; day.suitor = null;
  day.phase = 'aim';
  say(day, reason, 3.5);
}

export function sellBasket(day) {
  const total = basketValue(day);
  if (!total) return 0;
  day.coins += total; day.earned += total; day.basket = [];
  return total;
}

export function buyGear(day, kind, item) {
  const owned = day.owned[kind];
  if (owned.includes(item.id)) { equip(day, kind, item); return 'equipped'; }
  if (day.coins < item.cost) return 'poor';
  day.coins -= item.cost; owned.push(item.id);
  equip(day, kind, item);
  return 'bought';
}
function equip(day, kind, item) {
  if (kind === 'rods') day.rod = item;
  if (kind === 'lines') day.line = item;
  if (kind === 'baits') day.bait = item;
}

export function dayOver(day) { return day.minutes >= DAY.endHour * 60; }
export { SPOTS, SPECIES, BAITS, RODS, LINES };
