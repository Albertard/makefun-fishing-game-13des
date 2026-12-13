// main.js — input, the day's update loop, and screenshot staging.
import { SPOTS, BAITS, SPECIES, VIEW } from './config.js';
import {
  createDay, stockLake, castLine, splash, startFight, landCatch, loseFish,
  sellBasket, buyGear, say, dayOver, makeFish,
} from './world.js';
import { draw } from './render.js';
import { makeRandom, seedFromQuery } from './random.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
let day = createDay(makeRandom(seedFromQuery()));
stockLake(day);
const keys = new Set();
let holding = false;

function beginDay() {
  const keep = day;
  day = createDay(makeRandom(seedFromQuery() + keep.casts));
  stockLake(day);
  day.phase = 'aim';
  say(day, 'Dawn. The dace are rising in the shallows.', 4);
}

function pressAction() {
  if (day.phase === 'title') { day.phase = 'aim'; say(day, 'Hold to charge, release to cast. 1/2/3 picks the spot.', 4); return; }
  if (day.phase === 'aim') { day.phase = 'charge'; day.power = 0; day.powerDir = 1; return; }
  if (day.phase === 'bite') {
    const q = day.biteWindow > 0.55 ? 'perfect' : 'good';
    startFight(day, q);
    say(day, q === 'perfect' ? 'Perfect strike! It is well hooked.' : 'Hooked! Play it gently.', 2.4);
    sfx.splash();
    return;
  }
  if (day.phase === 'caught') {
    day.phase = dayOver(day) ? 'dayend' : 'aim';
    return;
  }
  if (day.phase === 'dayend') { beginDay(); return; }
}
function releaseAction() {
  if (day.phase === 'charge') {
    castLine(day);
    sfx.cast();
    setTimeout(() => sfx.splash(), 420);
  }
}

function toggleShop() {
  if (day.phase === 'shop') { day.phase = dayOver(day) ? 'dayend' : 'aim'; return; }
  if (['aim', 'caught', 'title'].includes(day.phase)) day.phase = 'shop';
}

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (VIEW.w / rect.width);
  const y = (e.clientY - rect.top) * (VIEW.h / rect.height);
  if (day.phase === 'shop') {
    const tabs = ['sell', 'rods', 'lines', 'baits'];
    tabs.forEach((id, i) => {
      const tx = 620 + i * 148;
      if (x >= tx && x <= tx + 134 && y >= 172 && y <= 210) day.shopTab = id;
    });
    for (const b of day.shopButtons || []) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.action === 'sell') {
          const got = sellBasket(day);
          if (got) { sfx.coin(); say(day, `Sold for ${got} coins.`, 2.5); } else sfx.denied();
        } else {
          const result = buyGear(day, b.kind, b.item);
          if (result === 'poor') { sfx.denied(); say(day, 'Not enough coins yet — sell some fish.', 2.5); }
          else { sfx.buy(); say(day, `${b.item.name} ready.`, 2); }
        }
      }
    }
    return;
  }
  holding = true;
  pressAction();
});
window.addEventListener('pointerup', () => {
  if (holding) { holding = false; releaseAction(); }
});
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Space') { e.preventDefault(); holding = true; pressAction(); }
  if (e.code === 'Enter' && (day.phase === 'title' || day.phase === 'dayend')) pressAction();
  if (e.code === 'KeyL' || e.code === 'Escape') toggleShop();
  if (e.code === 'KeyB' && ['aim', 'shop'].includes(day.phase)) {
    const owned = BAITS.filter((b) => day.owned.baits.includes(b.id));
    const idx = owned.findIndex((b) => b.id === day.bait.id);
    day.bait = owned[(idx + 1) % owned.length];
    say(day, `Bait: ${day.bait.name}. ${day.bait.blurb}`, 2.4);
  }
  const spot = SPOTS.find((s) => `Digit${s.key}` === e.code);
  if (spot && ['aim', 'title'].includes(day.phase)) {
    day.spot = spot;
    stockLake(day);
    say(day, `${spot.name} — ${spot.blurb}`, 3.4);
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space') { holding = false; releaseAction(); }
});

function updateFish(dt) {
  for (const f of day.fish) {
    if (f.state === 'swim' || f.state === 'flee') {
      const speed = f.state === 'flee' ? 190 : f.speed;
      f.x += f.dir * speed * dt;
      f.y += Math.sin(day.time * 1.4 + f.phase) * 9 * dt;
      f.y += (f.homeY - f.y) * dt * 0.4;
      if (f.x > 1245) f.dir = -1;
      if (f.x < 360) f.dir = 1;
      if (f.state === 'flee' && (f.x < 340 || f.x > 1250)) f.state = 'gone';
    } else if (f.state === 'approach' && day.hook) {
      const dx = day.hook.x - f.x, dy = day.hook.y - f.y;
      const dist = Math.hypot(dx, dy);
      const speed = dist > 90 ? 105 : 42;
      if (dist > 26) {
        f.x += (dx / dist) * speed * dt;
        f.y += (dy / dist) * speed * dt;
        f.dir = dx >= 0 ? 1 : -1;
      } else {
        f.x += Math.sin(day.time * 2.2 + f.phase) * 12 * dt;
        f.dir = day.hook.x >= f.x ? 1 : -1;
      }
    }
  }
}

function update(dt) {
  day.time += dt;
  if (day.messageT > 0) day.messageT -= dt;
  if (day.shake > 0) day.shake = Math.max(0, day.shake - dt * 26);
  for (const p of day.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt;
  }
  day.particles = day.particles.filter((p) => p.life > 0);
  for (const r of day.ripples) { r.r += dt * 52; r.life -= dt * 0.8; }
  day.ripples = day.ripples.filter((r) => r.life > 0);
  updateFish(dt);

  if (day.phase === 'charge') {
    day.power += day.powerDir * dt * 0.85;
    if (day.power >= 1) { day.power = 1; day.powerDir = -1; }
    if (day.power <= 0) { day.power = 0; day.powerDir = 1; }
  }
  if (day.phase === 'cast') {
    day.castT += dt;
    if (day.castT > 0.45) {
      day.phase = 'wait';
      splash(day, day.bobber.x, VIEW.waterY, 10);
    }
  }
  if (day.phase === 'wait') {
    day.biteTimer -= dt;
    // Nibbles telegraph the real bite: the bobber dips, ripples spread.
    if (day.biteTimer < 1.4 && day.nibbles < 2 && day.rng.chance(dt * 1.6)) {
      day.nibbles += 1;
      day.bobber.sink = 1;
      day.ripples.push({ x: day.bobber.x, y: VIEW.waterY, r: 8, life: 0.9 });
      sfx.nibble();
    }
    day.bobber.sink = Math.max(0, day.bobber.sink - dt * 2.4);
    if (day.biteTimer <= 0) {
      day.phase = 'bite';
      day.biteWindow = 1.15;
      splash(day, day.bobber.x, VIEW.waterY, 16);
      sfx.bite();
    }
  }
  if (day.phase === 'bite') {
    day.biteWindow -= dt;
    if (day.biteWindow <= 0) {
      if (day.suitor) day.suitor.state = 'flee';
      day.suitor = null; day.hook = null; day.bobber = null;
      day.phase = dayOver(day) ? 'dayend' : 'aim';
      say(day, 'Too slow — it spat the hook and left.', 3);
    }
  }
  if (day.phase === 'reel') updateFight(dt);
}

function updateFight(dt) {
  const f = day.fight, fish = f.fish;
  const reeling = holding || keys.has('Space');
  const steer = (keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0)
    + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
  // Surge cycle: gather (telegraph), run (release!), rest.
  if (f.surging > 0) {
    f.surging -= dt;
    f.distance += 95 * fish.sp.fight * dt;
    if (reeling) f.tension += 58 * dt / (day.rod.strength * day.line.strength);
    if (f.surging <= 0) f.surgeT = day.rng.range(1.8, 3.4) - fish.sp.fight * 0.7;
  } else if (f.telegraph > 0) {
    f.telegraph -= dt;
    if (f.telegraph <= 0) {
      f.surging = day.rng.range(0.7, 1.25);
      f.runDir = day.rng.chance(0.5) ? 1 : -1;
      splash(day, fish.x, VIEW.waterY, 12);
      sfx.splash();
    }
  } else {
    f.surgeT -= dt;
    if (f.surgeT <= 0) f.telegraph = 0.65;
  }
  if (reeling && f.surging <= 0) {
    const inBand = f.tension > 26 && f.tension < 76;
    f.distance -= (inBand ? 118 : 74) * dt;
    f.tension += 17 * dt * (0.7 + fish.sp.fight * 0.6) / (day.rod.strength * day.line.strength);
    f.stamina -= dt * (inBand ? 0.16 : 0.09);
    if (day.rng.chance(dt * 7)) sfx.reel();
  } else if (!reeling) {
    f.tension -= 34 * dt;
    f.distance += 12 * dt;
    f.stamina -= dt * 0.02;
  }
  // Steering against the run bleeds tension; with it, feeds it.
  if (steer !== 0) {
    f.tension += (steer === f.runDir ? 13 : -19) * dt;
    fish.x += steer * 46 * dt;
  }
  f.tension = Math.max(2, f.tension);
  fish.x = 300 + f.distance;
  fish.y += ((VIEW.waterY + 120 + fish.sp.fight * 90) - fish.y) * dt * 1.6;
  fish.dir = f.surging > 0 ? f.runDir : -1;
  if (day.rng.chance(dt * 2.2)) splash(day, fish.x, VIEW.waterY, 5);
  if (f.tension >= 100) {
    day.shake = 9;
    sfx.snap();
    loseFish(day, 'The line snapped! Ease off when it runs.');
    if (dayOver(day)) day.phase = 'dayend';
    return;
  }
  if (f.distance <= 96 || f.stamina <= 0) {
    splash(day, 318, VIEW.waterY, 22);
    sfx.caught();
    landCatch(day);
  }
}

// Screenshot staging: ?shot=hook|title|bite|shop freezes a true game state.
function stageShot(name) {
  day.time = 12.4;
  if (name === 'title') { day.phase = 'title'; day.minutes = 6 * 60 + 40; stockLake(day, 11); return; }
  if (name === 'bite') {
    day.minutes = 7 * 60 + 20; day.phase = 'bite'; day.biteWindow = 0.9; day.casts = 3;
    day.bobber = { x: 760, y: VIEW.waterY, sink: 1 };
    day.hook = { x: 760, y: VIEW.waterY + 92 };
    stockLake(day, 8);
    const trout = makeFish(day, SPECIES.find((s) => s.id === 'trout'));
    Object.assign(trout, { x: 706, y: VIEW.waterY + 96, dir: 1, state: 'approach' });
    day.fish.push(trout); day.suitor = trout;
    return;
  }
  if (name === 'shop') {
    day.minutes = 17 * 60 + 10; day.phase = 'shop'; day.shopTab = 'rods'; day.casts = 14;
    day.coins = 96;
    const haul = [
      ['Ember Dace', 0.42, 6, '06:48'], ['Kilnwater Trout', 1.36, 57, '07:36'],
      ['Reed Perch', 0.88, 16, '09:12'], ['Jetty Pike', 2.74, 93, '12:04'],
      ['Pale Bream', 1.51, 24, '14:20'], ['Silt Catfish', 3.18, 95, '16:44'],
    ];
    for (const [name2, kg, value, time] of haul) {
      const entry = { name: name2, kg, value, time, spot: 'Stone Jetty', bait: 'Garden Worm', id: 'x' };
      day.log.push(entry); day.basket.push(entry);
    }
    day.journal = new Set(['dace', 'trout', 'perch', 'pike', 'bream', 'catfish']);
    stockLake(day, 8);
    return;
  }
  // hook (cover): a sturgeon on a taut line, log beside it, two already counted.
  day.minutes = 16 * 60 + 52; day.phase = 'reel'; day.casts = 11; day.coins = 74;
  day.spot = SPOTS[2]; day.bait = BAITS[0];
  const prior = [
    ['Kilnwater Trout', 1.36, 57, '07:36'], ['Jetty Pike', 2.74, 93, '12:04'],
    ['Silt Catfish', 3.18, 95, '15:58'],
  ];
  for (const [name2, kg, value, time] of prior) {
    const entry = { name: name2, kg, value, time, spot: 'Deep Kiln Pool', bait: 'Garden Worm', id: 'x' };
    day.log.push(entry); day.basket.push(entry);
  }
  day.journal = new Set(['trout', 'pike', 'catfish']);
  stockLake(day, 7);
  const sturgeon = makeFish(day, SPECIES.find((s) => s.id === 'sturgeon'));
  day.fish.push(sturgeon);
  day.fight = {
    fish: sturgeon, distance: 470, tension: 64, stamina: 0.58,
    surgeT: 2, surging: 0, telegraph: 0.4, runDir: 1, quality: 'perfect',
  };
  sturgeon.state = 'hooked';
  sturgeon.x = 770; sturgeon.y = VIEW.waterY + 150; sturgeon.dir = 1; sturgeon.kg = 8.4;
  day.hook = { x: 830, y: sturgeon.y };
  day.bobber = { x: 830, y: VIEW.waterY, sink: 0 };
  say(day, 'Perfect strike! Play it gently — release when it runs.', 9);
}

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) {
  // Species table is needed to stage named fish; import it statically via config re-export.
  stageShot(shotName);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  draw(g, day);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
