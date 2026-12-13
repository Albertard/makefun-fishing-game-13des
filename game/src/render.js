// render.js — paints Kilnwater: sky by the hour, water, dock, fish, HUD.
import { VIEW, SPOTS, SPECIES, BAITS, RODS, LINES } from './config.js';
import { clockText, basketValue, hourOf } from './world.js';

const W = VIEW.w, H = VIEW.h, WY = VIEW.waterY;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`;
}
// Sky keyframes: dawn, morning, noon, afternoon, dusk.
const SKY = [
  [6, [58, 74, 120], [244, 164, 96]], [8, [110, 168, 214], [250, 222, 168]],
  [12, [86, 170, 226], [214, 240, 248]], [16, [96, 156, 208], [248, 216, 160]],
  [19, [52, 54, 102], [240, 120, 70]],
];
function skyAt(hour) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, t0, b0] = SKY[i], [h1, t1, b1] = SKY[i + 1];
    if (hour >= h0 && hour <= h1) {
      const t = (hour - h0) / (h1 - h0);
      return [mix(t0, t1, t), mix(b0, b1, t)];
    }
  }
  return [mix(SKY[4][1], SKY[4][1], 0), mix(SKY[4][2], SKY[4][2], 0)];
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r); g.closePath();
}
function panel(g, x, y, w, h, alpha = 0.82) {
  g.fillStyle = `rgba(10,32,44,${alpha})`;
  roundRect(g, x, y, w, h, 12); g.fill();
  g.strokeStyle = 'rgba(255,214,150,0.35)'; g.lineWidth = 1.5; g.stroke();
}
function text(g, str, x, y, size, color, align = 'left', weight = '600') {
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  g.fillText(str, x, y);
}

export function drawFish(g, f, t) {
  const s = f.sp.size * (0.72 + Math.min(1, f.kg / 5) * 0.38);
  const wiggle = Math.sin(t * 6 + f.phase) * 0.14;
  g.save();
  g.translate(f.x, f.y);
  g.scale(f.dir, 1);
  g.rotate(wiggle * 0.35);
  const [back, belly, fin] = f.sp.body;
  // Tail, sweeping with the swim cycle.
  g.fillStyle = fin;
  g.beginPath();
  g.moveTo(-s * 0.42, 0);
  g.lineTo(-s * 0.70, -s * 0.24 + Math.sin(t * 8 + f.phase) * s * 0.08);
  g.lineTo(-s * 0.64, 0);
  g.lineTo(-s * 0.70, s * 0.24 + Math.sin(t * 8 + f.phase) * s * 0.08);
  g.closePath(); g.fill();
  // Body: back over belly.
  const grad = g.createLinearGradient(0, -s * 0.3, 0, s * 0.3);
  grad.addColorStop(0, back); grad.addColorStop(0.55, back); grad.addColorStop(1, belly);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(s * 0.52, 0);
  g.quadraticCurveTo(s * 0.18, -s * 0.27, -s * 0.30, -s * 0.13);
  g.quadraticCurveTo(-s * 0.48, 0, -s * 0.30, s * 0.16);
  g.quadraticCurveTo(s * 0.18, s * 0.27, s * 0.52, 0);
  g.fill();
  // Dorsal fin.
  g.fillStyle = fin;
  g.beginPath();
  g.moveTo(s * 0.12, -s * 0.21); g.lineTo(-s * 0.06, -s * 0.36); g.lineTo(-s * 0.24, -s * 0.14);
  g.closePath(); g.fill();
  // Species pattern.
  g.save(); g.clip();
  if (f.sp.pattern === 'bars') {
    g.fillStyle = 'rgba(30,46,24,0.55)';
    for (let i = 0; i < 5; i++) g.fillRect(s * (0.28 - i * 0.16), -s * 0.34, s * 0.07, s * 0.68);
  } else if (f.sp.pattern === 'spots' || f.sp.pattern === 'dapple') {
    g.fillStyle = f.sp.pattern === 'spots' ? 'rgba(40,26,16,0.7)' : 'rgba(220,230,180,0.5)';
    for (let i = 0; i < 14; i++) {
      const px = s * (0.36 - (i % 7) * 0.12), py = Math.sin(i * 2.7) * s * 0.16;
      g.beginPath(); g.arc(px, py, s * 0.035, 0, 7); g.fill();
    }
  } else if (f.sp.pattern === 'stripe') {
    g.fillStyle = 'rgba(255,240,200,0.75)';
    g.fillRect(-s * 0.5, -s * 0.045, s, s * 0.09);
  } else if (f.sp.pattern === 'patches') {
    g.fillStyle = fin;
    g.beginPath(); g.ellipse(s * 0.18, -s * 0.1, s * 0.2, s * 0.14, 0.4, 0, 7); g.fill();
    g.beginPath(); g.ellipse(-s * 0.2, s * 0.08, s * 0.16, s * 0.12, -0.3, 0, 7); g.fill();
  } else if (f.sp.pattern === 'plates') {
    g.fillStyle = 'rgba(230,224,200,0.8)';
    for (let i = 0; i < 6; i++) {
      g.beginPath(); g.arc(s * (0.3 - i * 0.14), -s * 0.2, s * 0.045, 0, 7); g.fill();
    }
  } else if (f.sp.pattern === 'scales') {
    g.strokeStyle = 'rgba(70,90,96,0.45)'; g.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      g.beginPath(); g.arc(s * (0.3 - i * 0.15), 0, s * 0.17, -1.1, 1.1); g.stroke();
    }
  }
  g.restore();
  // Gill, eye, mouth; whiskers for the catfish.
  g.strokeStyle = 'rgba(20,30,34,0.5)'; g.lineWidth = 2;
  g.beginPath(); g.arc(s * 0.30, 0, s * 0.18, -1.2, 1.2); g.stroke();
  g.fillStyle = '#10181c';
  g.beginPath(); g.arc(s * 0.38, -s * 0.07, Math.max(2.4, s * 0.045), 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath(); g.arc(s * 0.395, -s * 0.09, Math.max(1, s * 0.018), 0, 7); g.fill();
  if (f.sp.id === 'catfish') {
    g.strokeStyle = 'rgba(220,214,200,0.8)'; g.lineWidth = 1.8;
    for (const dy of [-0.06, 0.05]) {
      g.beginPath(); g.moveTo(s * 0.5, s * dy);
      g.quadraticCurveTo(s * 0.72, s * (dy * 2.4), s * 0.86, s * (dy * 3.4)); g.stroke();
    }
  }
  g.restore();
}

function drawScenery(g, day, t) {
  const hour = hourOf(day);
  const [top, horizon] = skyAt(hour);
  const sky = g.createLinearGradient(0, 0, 0, WY);
  sky.addColorStop(0, top); sky.addColorStop(1, horizon);
  g.fillStyle = sky; g.fillRect(0, 0, W, WY);
  // Sun travelling its arc; amber and low at both ends of the day.
  const sunT = (hour - 6) / 13;
  const sunX = lerp(180, 1120, sunT), sunY = WY - 36 - Math.sin(sunT * Math.PI) * 190;
  const glow = g.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,226,160,0.95)'); glow.addColorStop(1, 'rgba(255,226,160,0)');
  g.fillStyle = glow; g.fillRect(sunX - 160, sunY - 160, 320, 320);
  g.fillStyle = '#ffedb8';
  g.beginPath(); g.arc(sunX, sunY, 27, 0, 7); g.fill();
  // Clouds drifting.
  g.fillStyle = 'rgba(255,250,240,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 44 + (i % 3) * 42;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      g.beginPath(); g.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, 7); g.fill();
    }
  }
  // Kiln hills and the old brick kiln on the far shore.
  g.fillStyle = 'rgba(52,84,74,0.85)';
  g.beginPath(); g.moveTo(0, WY);
  for (let x = 0; x <= W; x += 80) g.lineTo(x, WY - 58 - Math.sin(x * 0.006 + 2) * 34 - Math.sin(x * 0.017) * 12);
  g.lineTo(W, WY); g.closePath(); g.fill();
  g.fillStyle = 'rgba(38,66,58,0.95)';
  g.beginPath(); g.moveTo(0, WY);
  for (let x = 0; x <= W; x += 64) g.lineTo(x, WY - 26 - Math.sin(x * 0.009) * 18);
  g.lineTo(W, WY); g.closePath(); g.fill();
  // Pine silhouettes.
  g.fillStyle = '#24463a';
  for (let i = 0; i < 22; i++) {
    const px = 330 + i * 44 + Math.sin(i * 7.3) * 12;
    const ph = 34 + ((i * 37) % 30);
    g.beginPath();
    g.moveTo(px, WY - 18 - ph); g.lineTo(px - 11, WY - 14); g.lineTo(px + 11, WY - 14);
    g.closePath(); g.fill();
  }
  // The kiln: brick cone with a warm mouth.
  g.fillStyle = '#8a4a34';
  g.beginPath();
  g.moveTo(1052, WY - 8); g.lineTo(1078, WY - 96); g.lineTo(1106, WY - 96); g.lineTo(1136, WY - 8);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 5; i++) g.fillRect(1058 + i * 3, WY - 24 - i * 15, 72 - i * 6, 3);
  g.fillStyle = '#2c1a12';
  g.beginPath(); g.ellipse(1094, WY - 20, 13, 17, 0, Math.PI, 0); g.fill();
  g.fillStyle = 'rgba(255,150,60,0.85)';
  g.beginPath(); g.ellipse(1094, WY - 14, 7, 9, 0, Math.PI, 0); g.fill();
}

function drawWater(g, day, t) {
  const hour = hourOf(day);
  const deep = hour < 8 || hour > 17 ? [16, 58, 74] : [18, 92, 110];
  const grad = g.createLinearGradient(0, WY, 0, H);
  grad.addColorStop(0, mix(deep, [120, 190, 196], 0.45));
  grad.addColorStop(0.35, mix(deep, [60, 140, 150], 0.25));
  grad.addColorStop(1, mix(deep, [4, 24, 36], 0.55));
  g.fillStyle = grad; g.fillRect(0, WY, W, H - WY);
  // Sun path glitter.
  const sunT = (hour - 6) / 13, sunX = lerp(180, 1120, sunT);
  g.fillStyle = 'rgba(255,226,160,0.20)';
  for (let i = 0; i < 46; i++) {
    const gy = WY + 8 + i * 8.4;
    const spread = 26 + i * 3.2;
    const gx = sunX + Math.sin(i * 12.9 + t * 1.7) * spread;
    g.fillRect(gx - 14 - (i % 5) * 5, gy, 28 + (i % 5) * 10, 2.4);
  }
  // Light rays slanting down.
  g.fillStyle = 'rgba(200,240,230,0.055)';
  for (let i = 0; i < 7; i++) {
    const rx = 380 + i * 130 + Math.sin(t * 0.4 + i) * 16;
    g.beginPath();
    g.moveTo(rx, WY); g.lineTo(rx + 44, WY); g.lineTo(rx + 150, H); g.lineTo(rx + 60, H);
    g.closePath(); g.fill();
  }
  // Lake floor: silt, stones, weed.
  g.fillStyle = '#274b42';
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) g.lineTo(x, VIEW.floorY - Math.sin(x * 0.011 + 1) * 14);
  g.lineTo(W, H); g.closePath(); g.fill();
  g.fillStyle = 'rgba(190,200,180,0.35)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173) % W, sy = VIEW.floorY + 6 + ((i * 53) % 22);
    g.beginPath(); g.ellipse(sx, sy, 9 + (i % 4) * 5, 4.5, 0, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(70,150,105,0.75)'; g.lineWidth = 3.4; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const wx = 350 + ((i * 211) % 900);
    const wh = 44 + ((i * 67) % 70);
    g.beginPath(); g.moveTo(wx, VIEW.floorY + 8);
    g.quadraticCurveTo(wx + Math.sin(t * 1.3 + i) * 12, VIEW.floorY - wh * 0.6,
      wx + Math.sin(t * 1.3 + i + 0.8) * 20, VIEW.floorY - wh);
    g.stroke();
  }
  // Surface wave line.
  g.strokeStyle = 'rgba(235,250,248,0.8)'; g.lineWidth = 2.6;
  g.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WY + Math.sin(x * 0.045 + t * 2.4) * 2.4 + Math.sin(x * 0.013 - t * 1.4) * 2;
    if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
}

function drawDockAndAngler(g, day, t) {
  // Wooden dock from the left bank.
  g.fillStyle = '#5d4230';
  g.fillRect(0, WY + 6, 318, 15);
  g.fillStyle = '#6f5040';
  for (let x = 4; x < 314; x += 42) g.fillRect(x, WY + 6, 38, 15);
  g.strokeStyle = 'rgba(30,18,10,0.6)'; g.lineWidth = 1.4;
  for (let x = 4; x < 314; x += 42) { g.beginPath(); g.moveTo(x, WY + 6); g.lineTo(x, WY + 21); g.stroke(); }
  g.fillStyle = '#4a3424';
  for (const px of [36, 150, 282]) g.fillRect(px, WY + 18, 13, 120);
  // Basket and lantern on the planks.
  g.fillStyle = '#a87c48';
  g.beginPath(); g.moveTo(56, WY + 6); g.lineTo(66, WY - 26); g.lineTo(108, WY - 26); g.lineTo(116, WY + 6);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(80,52,24,0.8)'; g.lineWidth = 2;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(60 + i * 3, WY - 4 - i * 7); g.lineTo(114 - i * 2, WY - 4 - i * 7); g.stroke(); }
  if (day.basket.length) {
    const peek = { sp: { size: 52, body: ['#7a8a94', '#e8e2cc', '#4c5a62'], pattern: 'scales', id: 'peek' },
      kg: 1, x: 88, y: WY - 30, dir: 1, phase: 1 };
    drawFish(g, peek, t);
  }
  const lampGlow = hourOf(day) > 16.5 || hourOf(day) < 7.5;
  if (lampGlow) {
    const glow = g.createRadialGradient(140, WY - 22, 4, 140, WY - 22, 74);
    glow.addColorStop(0, 'rgba(255,190,90,0.75)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = glow; g.fillRect(60, WY - 100, 160, 160);
  }
  g.fillStyle = '#2c2c34'; g.fillRect(132, WY - 36, 16, 30);
  g.fillStyle = lampGlow ? '#ffd98a' : '#9fb4b8'; g.fillRect(135, WY - 32, 10, 20);
  // Angler: coat, hat, boots; lean follows the fight.
  const lean = day.phase === 'reel' ? -0.10 - (day.fight.tension / 100) * 0.10 : 0.03;
  g.save();
  g.translate(238, WY + 6); g.rotate(lean);
  g.fillStyle = '#33414e'; // legs
  g.fillRect(-13, -52, 11, 52); g.fillRect(4, -52, 11, 52);
  g.fillStyle = '#1e262e'; g.fillRect(-16, -8, 17, 8); g.fillRect(2, -8, 18, 8); // boots
  g.fillStyle = '#b4552d'; // rust coat
  g.beginPath();
  g.moveTo(-19, -48); g.quadraticCurveTo(-23, -96, -8, -108);
  g.lineTo(14, -108); g.quadraticCurveTo(24, -84, 19, -48);
  g.closePath(); g.fill();
  g.fillStyle = '#93431f'; g.fillRect(-19, -58, 38, 7); // belt
  g.fillStyle = '#e8b98d'; // head
  g.beginPath(); g.arc(3, -122, 14, 0, 7); g.fill();
  g.fillStyle = '#5d4230'; // beard
  g.beginPath(); g.ellipse(10, -112, 9, 11, 0.3, 0, 7); g.fill();
  g.fillStyle = '#c9973f'; // straw hat
  g.beginPath(); g.ellipse(3, -133, 27, 7, -0.06, 0, 7); g.fill();
  g.beginPath(); g.ellipse(3, -138, 15, 10, 0, Math.PI, 0); g.fill();
  g.restore();
  // Arms to the rod grip.
  const grip = rodGrip(day), tip = rodTip(day, t);
  g.strokeStyle = '#a34c26'; g.lineWidth = 11; g.lineCap = 'round';
  g.beginPath(); g.moveTo(246, WY - 92); g.lineTo(grip.x, grip.y); g.stroke();
  g.strokeStyle = '#8a3f1f';
  g.beginPath(); g.moveTo(240, WY - 78); g.lineTo(grip.x - 16, grip.y + 14); g.stroke();
  // Rod, bent by tension.
  const bend = day.phase === 'reel' ? day.fight.tension * 0.55 : day.phase === 'charge' ? day.power * 26 : 6;
  g.strokeStyle = '#3a2a1c'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(grip.x - 26, grip.y + 18);
  g.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - bend, tip.x, tip.y);
  g.stroke();
  g.strokeStyle = '#c9973f'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(grip.x - 26, grip.y + 18); g.lineTo(grip.x + 6, grip.y - 4); g.stroke();
  // Reel drum.
  g.fillStyle = '#22262c';
  g.beginPath(); g.arc(grip.x - 4, grip.y + 16, 9, 0, 7); g.fill();
  g.strokeStyle = '#c9ced4'; g.lineWidth = 2;
  g.beginPath(); g.arc(grip.x - 4, grip.y + 16, 5.5, 0, 7); g.stroke();
  return tip;
}
function rodGrip() { return { x: 282, y: WY - 84 }; }
function rodTip(day, t) {
  const sway = Math.sin(t * 1.6) * 3;
  if (day.phase === 'charge') return { x: 330 + day.power * 60, y: WY - 210 + day.power * 70 };
  if (day.phase === 'reel') return { x: 452, y: WY - 168 + day.fight.tension * 0.5 };
  return { x: 448 + sway, y: WY - 196 };
}

function drawLineAndHook(g, day, tip, t) {
  if (day.phase === 'title' || day.phase === 'aim' || day.phase === 'charge') {
    // Idle lure dangling, or the aim arc while charging.
    const lure = { x: tip.x + 8, y: tip.y + 66 + Math.sin(t * 2) * 4 };
    g.strokeStyle = 'rgba(240,248,250,0.85)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(lure.x, lure.y); g.stroke();
    g.fillStyle = '#d4552b';
    g.beginPath(); g.ellipse(lure.x, lure.y + 5, 4, 8, 0.3, 0, 7); g.fill();
    if (day.phase === 'charge' || day.phase === 'aim') {
      const [lo, hi] = day.spot.cast;
      const tx = Math.min(1230, lo + (hi - lo) * (day.phase === 'charge' ? day.power : 0.45) * day.rod.reach);
      g.strokeStyle = 'rgba(255,230,170,0.75)'; g.lineWidth = 2.4; g.setLineDash([7, 8]);
      g.beginPath(); g.moveTo(tip.x, tip.y);
      g.quadraticCurveTo((tip.x + tx) / 2, tip.y - 150, tx, WY);
      g.stroke(); g.setLineDash([]);
      g.strokeStyle = 'rgba(255,230,170,0.9)';
      g.beginPath(); g.ellipse(tx, WY + 3, 30, 7, 0, 0, 7); g.stroke();
      text(g, day.spot.name, tx, WY - 26, 17, '#ffe6aa', 'center', '700');
    }
    return;
  }
  if (!day.bobber && !day.fight) return;
  const target = day.fight
    ? { x: day.fight.fish.x + day.fight.fish.dir * day.fight.fish.sp.size * 0.4, y: day.fight.fish.y }
    : day.hook;
  const tension = day.fight ? day.fight.tension : 12;
  g.strokeStyle = tension > 82 ? '#ff5a3c' : tension > 62 ? '#ffb03c' : 'rgba(240,248,250,0.92)';
  g.lineWidth = day.fight ? 2.4 : 1.7;
  g.beginPath(); g.moveTo(tip.x, tip.y);
  const sag = day.fight ? Math.max(0, 46 - tension * 0.55) : 30;
  g.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  g.stroke();
  if (day.bobber && !day.fight) {
    const dip = day.phase === 'bite' ? 13 : day.bobber.sink * 7;
    const by = WY + Math.sin(t * 3.2) * 2.6 + dip;
    g.fillStyle = '#e8e2d4';
    g.beginPath(); g.arc(day.bobber.x, by, 9, 0, Math.PI); g.fill();
    g.fillStyle = '#d43c2b';
    g.beginPath(); g.arc(day.bobber.x, by, 9, Math.PI, 0); g.fill();
    g.strokeStyle = '#2c2c34'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(day.bobber.x, by - 8); g.lineTo(day.bobber.x, by - 22); g.stroke();
    // Bait on the hook below.
    g.fillStyle = '#e8b98d';
    g.beginPath(); g.ellipse(day.hook.x, day.hook.y + 6, 5, 9, 0.4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(220,230,235,0.9)'; g.lineWidth = 2;
    g.beginPath(); g.arc(day.hook.x + 3, day.hook.y + 12, 6, Math.PI * 0.4, Math.PI * 1.7); g.stroke();
  }
  if (day.phase === 'bite') {
    const pulse = 1 + Math.sin(t * 14) * 0.12;
    g.save(); g.translate(day.bobber.x, WY - 58); g.scale(pulse, pulse);
    g.fillStyle = '#ffd23c';
    g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill();
    text(g, '!', 0, 1, 30, '#5d2c10', 'center', '800');
    g.restore();
    g.fillStyle='rgba(10,32,44,0.78)'; roundRect(g, day.bobber.x-150, WY-118, 300, 40, 10); g.fill();
    text(g, 'STRIKE!  Space / Click', day.bobber.x, WY - 98, 21, '#ffe6aa', 'center', '800');
  }
}

function drawHud(g, day) {
  panel(g, 16, 14, 430, 76);
  text(g, 'DAWN AT KILNWATER', 34, 36, 21, '#ffe6aa', 'left', '800');
  text(g, `${clockText(day)}   ·   ${day.spot.name}   ·   Cast ${day.casts}`, 34, 64, 17, '#cfe8e4');
  panel(g, 876, 14, 388, 76);
  text(g, `Basket  ${day.basket.length} fish  ·  ${basketValue(day)} coins`, 894, 36, 19, '#ffe6aa', 'left', '700');
  text(g, `Purse ${day.coins}   ·   Journal ${day.journal.size}/${SPECIES.length} species`, 894, 64, 17, '#cfe8e4');
  // Day progress arc of hours.
  g.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(g, 470, 26, 340, 10, 5); g.fill();
  const frac = (day.minutes - 360) / (13 * 60);
  g.fillStyle = '#ffb03c';
  roundRect(g, 470, 26, 340 * Math.min(1, Math.max(0, frac)), 10, 5); g.fill();
  text(g, '06:00', 470, 52, 13, '#e8f2f0', 'left');
  text(g, '19:00', 810, 52, 13, '#e8f2f0', 'right');
  // Gear strip.
  panel(g, 16, H - 52, 760, 40, 0.72);
  text(g, `Rod: ${day.rod.name}    Line: ${day.line.name}    Bait: ${day.bait.name} (B)    Spot 1/2/3    Log & Shop (L)`,
    32, H - 32, 16, '#dcefe9');
  if (day.messageT > 0 && day.message) {
    panel(g, 340, day.phase === 'reel' ? 212 : 104, 600, 44, 0.85);
    text(g, day.message, 640, day.phase === 'reel' ? 234 : 126, 19, '#ffe6aa', 'center', '700');
  }
}

function drawPower(g, day) {
  panel(g, 430, H - 118, 420, 52);
  text(g, day.phase === 'charge' ? 'Release to cast!' : 'Hold Space / mouse to charge the cast',
    640, H - 104, 17, '#ffe6aa', 'center', '700');
  g.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(g, 452, H - 92, 376, 14, 7); g.fill();
  const grad = g.createLinearGradient(452, 0, 828, 0);
  grad.addColorStop(0, '#7fc46a'); grad.addColorStop(0.7, '#ffb03c'); grad.addColorStop(1, '#ff5a3c');
  g.fillStyle = grad;
  roundRect(g, 452, H - 92, 376 * day.power, 14, 7); g.fill();
}

function drawFight(g, day) {
  const f = day.fight;
  panel(g, 400, 96, 480, 104);
  text(g, `${f.fish.sp.name} on the line!`, 640, 120, 23, '#ffe6aa', 'center', '800');
  // Tension meter with its safe green band.
  g.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(g, 436, 140, 408, 18, 9); g.fill();
  g.fillStyle = 'rgba(110,200,110,0.55)';
  g.fillRect(436 + 408 * 0.28, 140, 408 * 0.44, 18);
  g.fillStyle = f.tension > 82 ? '#ff5a3c' : f.tension > 62 ? '#ffb03c' : '#8fd46a';
  roundRect(g, 436, 140, 408 * Math.min(1, f.tension / 100), 18, 9); g.fill();
  text(g, 'LINE TENSION', 436, 172, 13, '#cfe8e4', 'left', '700');
  text(g, f.surging > 0 ? 'IT RUNS — RELEASE!' : f.telegraph > 0 ? 'It gathers itself…' : 'Hold to reel · A/D steer against its run',
    844, 172, 15, f.surging > 0 ? '#ff8a6a' : '#ffe6aa', 'right', '700');
  // Distance + stamina.
  text(g, `Distance ${Math.max(0, Math.round((f.distance - 90) / 21))} m`, 436, 190, 14, '#cfe8e4');
  g.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(g, 620, 184, 224, 10, 5); g.fill();
  g.fillStyle = '#6ab8d4';
  roundRect(g, 620, 184, 224 * Math.max(0, Math.min(1, f.stamina)), 10, 5); g.fill();
}

function drawLogPanel(g, day, x, y, w, h, title) {
  panel(g, x, y, w, h, 0.9);
  text(g, title, x + 20, y + 28, 21, '#ffe6aa', 'left', '800');
  const rows = day.log.slice(-7);
  if (!rows.length) text(g, 'No catches yet today.', x + 20, y + 64, 16, '#cfe8e4');
  rows.forEach((c, i) => {
    const ry = y + 62 + i * 30;
    text(g, `${c.time}  ${c.name}`, x + 20, ry, 16, '#eef6f2');
    text(g, `${c.kg.toFixed(2)} kg · ${c.value}c`, x + w - 20, ry, 16, '#ffd98a', 'right', '700');
  });
  const ly = y + h - 30;
  g.strokeStyle = 'rgba(255,214,150,0.4)';
  g.beginPath(); g.moveTo(x + 18, ly - 18); g.lineTo(x + w - 18, ly - 18); g.stroke();
  text(g, `Day's worth: basket ${basketValue(day)}c + purse ${day.coins}c = ${basketValue(day) + day.coins}c`,
    x + 20, ly, 17, '#ffe6aa', 'left', '800');
}

function drawShop(g, day) {
  g.fillStyle = 'rgba(6,22,32,0.55)'; g.fillRect(0, 0, W, H);
  drawLogPanel(g, day, 56, 120, 500, 430, "Today's catch log");
  panel(g, 596, 120, 628, 430, 0.92);
  text(g, 'The Kilnwater Stall', 620, 148, 25, '#ffe6aa', 'left', '800');
  text(g, `Purse ${day.coins} coins`, 1200, 148, 19, '#ffd98a', 'right', '800');
  const tabs = [['sell', 'Sell'], ['rods', 'Rods'], ['lines', 'Lines'], ['baits', 'Baits']];
  tabs.forEach(([id, label], i) => {
    const tx = 620 + i * 148;
    g.fillStyle = day.shopTab === id ? '#b4552d' : 'rgba(255,255,255,0.12)';
    roundRect(g, tx, 172, 134, 38, 9); g.fill();
    text(g, label, tx + 67, 191, 18, '#fff4e0', 'center', '800');
  });
  day.shopButtons = [];
  if (day.shopTab === 'sell') {
    text(g, day.basket.length
      ? `${day.basket.length} fish in the basket, worth ${basketValue(day)} coins.`
      : 'The basket is empty. The lake is waiting.', 620, 252, 19, '#eef6f2');
    day.log.slice(-5).forEach((c, i) => {
      text(g, `· ${c.name} — ${c.kg.toFixed(2)} kg`, 640, 292 + i * 30, 17, '#cfe8e4');
      text(g, `${c.value}c`, 1180, 292 + i * 30, 17, '#ffd98a', 'right', '700');
    });
    g.fillStyle = day.basket.length ? '#4c8a3c' : 'rgba(255,255,255,0.14)';
    roundRect(g, 620, 462, 300, 54, 12); g.fill();
    text(g, `Sell all for ${basketValue(day)}c`, 770, 489, 20, '#ffffff', 'center', '800');
    day.shopButtons.push({ x: 620, y: 462, w: 300, h: 54, action: 'sell' });
  } else {
    const items = day.shopTab === 'rods' ? RODS : day.shopTab === 'lines' ? LINES : BAITS;
    items.forEach((item, i) => {
      const iy = 232 + i * 92;
      const owned = day.owned[day.shopTab].includes(item.id);
      const equipped = (day.shopTab === 'rods' && day.rod.id === item.id)
        || (day.shopTab === 'lines' && day.line.id === item.id)
        || (day.shopTab === 'baits' && day.bait.id === item.id);
      g.fillStyle = equipped ? 'rgba(180,85,45,0.35)' : 'rgba(255,255,255,0.07)';
      roundRect(g, 620, iy, 580, 80, 10); g.fill();
      text(g, item.name, 640, iy + 24, 20, '#ffe6aa', 'left', '800');
      text(g, item.blurb, 640, iy + 52, 15, '#cfe8e4');
      const label = equipped ? 'IN USE' : owned ? 'Equip' : `${item.cost}c`;
      g.fillStyle = equipped ? 'rgba(255,255,255,0.16)' : day.coins >= item.cost || owned ? '#4c8a3c' : '#7a4a3a';
      roundRect(g, 1064, iy + 16, 116, 48, 10); g.fill();
      text(g, label, 1122, iy + 40, 18, '#ffffff', 'center', '800');
      day.shopButtons.push({ x: 1064, y: iy + 16, w: 116, h: 48, action: 'buy', kind: day.shopTab, item });
    });
  }
  text(g, 'Click a tab · L or Esc to return to the water', 910, 578, 16, '#cfe8e4', 'center');
}

function drawTitle(g, day) {
  panel(g, 330, 92, 620, 300, 0.88);
  text(g, 'DAWN AT', 640, 142, 30, '#ffd98a', 'center', '700');
  text(g, 'KILNWATER', 640, 192, 64, '#ffe6aa', 'center', '800');
  text(g, 'One lake, one day, eight species. Read the water:', 640, 240, 18, '#eef6f2', 'center');
  text(g, 'spots and hours matter, bait talks, and a hooked fish', 640, 266, 18, '#eef6f2', 'center');
  text(g, 'must be played — never dragged.', 640, 292, 18, '#eef6f2', 'center');
  g.fillStyle = '#b4552d';
  roundRect(g, 500, 318, 280, 52, 13); g.fill();
  text(g, 'Begin the day', 640, 344, 22, '#ffffff', 'center', '800');
}

function drawCaught(g, day, t) {
  const c = day.lastCatch;
  panel(g, 400, 120, 480, 250, 0.92);
  text(g, 'CAUGHT!', 640, 152, 26, '#ffd23c', 'center', '800');
  const sp = SPECIES.find((s) => s.id === c.id);
  drawFish(g, { sp, kg: c.kg, x: 640, y: 212, dir: 1, phase: 0 }, t);
  text(g, c.name, 640, 272, 30, '#ffe6aa', 'center', '800');
  text(g, `${c.kg.toFixed(2)} kg · worth ${c.value} coins · ${c.spot}`, 640, 306, 18, '#eef6f2', 'center');
  text(g, `Basket now ${day.basket.length} fish (${basketValue(day)}c) — Space to cast again, L to sell`,
    640, 338, 16, '#cfe8e4', 'center');
}

function drawDayEnd(g, day) {
  g.fillStyle = 'rgba(6,22,32,0.55)'; g.fillRect(0, 0, W, H);
  panel(g, 330, 110, 620, 430, 0.94);
  text(g, 'Dusk on Kilnwater', 640, 152, 36, '#ffe6aa', 'center', '800');
  const rows = [
    ['Fish caught', `${day.log.length}`],
    ['Species in journal', `${day.journal.size} / ${SPECIES.length}`],
    ['Heaviest fish', day.bestKg ? `${day.bestKg.toFixed(2)} kg` : '—'],
    ['Sold at the stall', `${day.earned} coins`],
    ['Basket still unsold', `${basketValue(day)} coins`],
    ["The day was worth", `${day.coins + basketValue(day)} coins`],
  ];
  rows.forEach(([k, v], i) => {
    text(g, k, 400, 212 + i * 42, 20, '#cfe8e4');
    text(g, v, 880, 212 + i * 42, 20, '#ffd98a', 'right', '800');
  });
  const verdict = day.journal.size >= 6 ? 'The kiln-keeper nods: a true angler.'
    : day.log.length >= 8 ? 'A full basket and a fine day.'
    : day.log.length >= 3 ? 'Supper is sorted. The lake keeps its secrets.'
    : 'The fish tell stories about you now.';
  text(g, verdict, 640, 478, 19, '#ffe6aa', 'center', '700');
  text(g, 'Press Enter for a new dawn', 640, 512, 17, '#cfe8e4', 'center');
}

export function draw(g, day) {
  const t = day.time;
  g.save();
  if (day.shake > 0) g.translate((Math.random() - 0.5) * day.shake, (Math.random() - 0.5) * day.shake);
  drawScenery(g, day, t);
  drawWater(g, day, t);
  // Fish under the surface, dimmer with depth.
  for (const f of day.fish) {
    if (f.state === 'gone') continue;
    g.save();
    g.globalAlpha = f.state === 'hooked' ? 1 : 0.88;
    drawFish(g, f, t);
    g.restore();
  }
  // Ripples and splash particles.
  for (const r of day.ripples) {
    g.strokeStyle = `rgba(235,250,248,${0.55 * r.life})`; g.lineWidth = 2;
    g.beginPath(); g.ellipse(r.x, r.y + 2, r.r, r.r * 0.22, 0, 0, 7); g.stroke();
  }
  g.fillStyle = 'rgba(240,252,252,0.9)';
  for (const p of day.particles) {
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
  }
  const tip = drawDockAndAngler(g, day, t);
  drawLineAndHook(g, day, tip, t);
  drawHud(g, day);
  if (day.phase === 'aim' || day.phase === 'charge') {
    drawPower(g, day);
    // Spot card: the three waters and which one is fished now.
    panel(g, 872, 104, 392, 118, 0.8);
    text(g, 'Choose your water', 892, 126, 17, '#ffe6aa', 'left', '800');
    SPOTS.forEach((spot, i) => {
      const active = day.spot.id === spot.id;
      text(g, `${spot.key}  ${spot.name}${active ? '  ●' : ''}`, 892, 154 + i * 26,
        16, active ? '#ffd98a' : '#cfe8e4', 'left', active ? '800' : '600');
    });
  }
  if (day.phase === 'wait') {
    panel(g, 470, H - 104, 340, 42, 0.8);
    text(g, 'Watch the bobber…', 640, H - 83, 18, '#ffe6aa', 'center', '700');
  }
  if (day.phase === 'reel') {
    drawFight(g, day);
    drawLogPanel(g, day, 872, 404, 392, 252, "Today's catch log");
  }
  if (day.phase === 'title') drawTitle(g, day);
  if (day.phase === 'caught') drawCaught(g, day, t);
  if (day.phase === 'shop') drawShop(g, day);
  if (day.phase === 'dayend') drawDayEnd(g, day);
  g.restore();
}
