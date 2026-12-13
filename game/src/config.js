// config.js — the lake's species, spots, gear and prices in one table.
export const VIEW = { w: 1280, h: 720, waterY: 300, floorY: 688 };

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depth: [340, 470], cast: [430, 760],
    blurb: 'Warm shallows. Small fish, quick bites, dawn is best.' },
  { id: 'jetty', name: 'Stone Jetty', key: '2', depth: [400, 580], cast: [560, 980],
    blurb: 'Rocky drop-off. Mixed fish all day, snags if you rush.' },
  { id: 'kiln', name: 'Deep Kiln Pool', key: '3', depth: [500, 660], cast: [720, 1180],
    blurb: 'Cold deep pool by the old kiln. Slow, heavy, valuable.' },
];

// body: [back, belly, fin], shape tweaks how render.js draws the species.
export const SPECIES = [
  { id: 'dace', name: 'Ember Dace', spots: ['reeds', 'jetty'], hours: [6, 11],
    kg: [0.1, 0.5], price: 14, fight: 0.25, size: 34, body: ['#c96f2e', '#f6d9a8', '#8a3d16'],
    pattern: 'stripe', bait: 'crumb', note: 'Flashes copper at first light.' },
  { id: 'perch', name: 'Reed Perch', spots: ['reeds', 'jetty'], hours: [6, 18],
    kg: [0.3, 1.1], price: 18, fight: 0.4, size: 46, body: ['#5d7d35', '#e8e3b0', '#c2552b'],
    pattern: 'bars', bait: 'worm', note: 'Striped bully of the reed beds.' },
  { id: 'bream', name: 'Pale Bream', spots: ['reeds', 'jetty'], hours: [9, 17],
    kg: [0.6, 2.0], price: 16, fight: 0.35, size: 58, body: ['#8fa3a8', '#e9e4cf', '#5d7076'],
    pattern: 'scales', bait: 'crumb', note: 'Deep-bodied and unhurried.' },
  { id: 'trout', name: 'Kilnwater Trout', spots: ['jetty', 'kiln'], hours: [6, 10],
    kg: [0.5, 1.8], price: 42, fight: 0.65, size: 62, body: ['#7a5a3a', '#f2d7ae', '#a83e2a'],
    pattern: 'spots', bait: 'fly', note: 'Spotted, strong, gone by midday.' },
  { id: 'pike', name: 'Jetty Pike', spots: ['jetty'], hours: [10, 19],
    kg: [1.2, 4.5], price: 34, fight: 0.85, size: 92, body: ['#4c6b3c', '#cfd6a4', '#2f4a26'],
    pattern: 'dapple', bait: 'lure', note: 'A green arrow under the stones.' },
  { id: 'catfish', name: 'Silt Catfish', spots: ['kiln', 'jetty'], hours: [15, 19],
    kg: [1.5, 6.0], price: 30, fight: 0.8, size: 96, body: ['#4a4a58', '#9a94a4', '#2c2c38'],
    pattern: 'plain', bait: 'worm', note: 'Whiskers first, opinions after.' },
  { id: 'sturgeon', name: 'Old Kiln Sturgeon', spots: ['kiln'], hours: [6, 19],
    kg: [4.0, 14.0], price: 65, fight: 1.0, size: 128, body: ['#5a6068', '#c9c2ae', '#33383f'],
    pattern: 'plates', bait: 'worm', note: 'Armoured elder of the deep pool.' },
  { id: 'koi', name: 'Lantern Koi', spots: ['reeds', 'kiln'], hours: [17, 19],
    kg: [0.8, 2.4], price: 90, fight: 0.55, size: 66, body: ['#e8e2d4', '#fff6e0', '#d4552b'],
    pattern: 'patches', bait: 'crumb', note: 'Only rises when the light goes amber.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, blurb: 'Honest and universal.' },
  { id: 'crumb', name: 'Kiln Crumb', cost: 6, blurb: 'Dace, bream and koi love it.' },
  { id: 'fly', name: 'Ash Fly', cost: 10, blurb: 'Trout cannot leave it alone.' },
  { id: 'lure', name: 'Copper Lure', cost: 14, blurb: 'Pike strike it out of spite.' },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', cost: 0, reach: 0.82, strength: 0.8,
    blurb: 'Bends like a reed, forgives like one too.' },
  { id: 'graphite', name: 'Graphite Rod', cost: 60, reach: 1.0, strength: 1.05,
    blurb: 'Longer casts, steadier tension.' },
  { id: 'kilnash', name: 'Kiln-Ash Rod', cost: 150, reach: 1.12, strength: 1.35,
    blurb: 'Cured over the kiln. Built for the sturgeon.' },
];

export const LINES = [
  { id: 'twine', name: 'Hemp Twine', cost: 0, strength: 0.75, blurb: 'Snaps if you bully it.' },
  { id: 'braid', name: 'Braided Line', cost: 45, strength: 1.1, blurb: 'Thin, strong, honest.' },
  { id: 'silk', name: 'River Silk', cost: 110, strength: 1.45, blurb: 'Nearly unbreakable, nearly invisible.' },
];

export const DAY = { startHour: 6, endHour: 19, minutesPerCast: 24 };
