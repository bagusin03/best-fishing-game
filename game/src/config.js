// Dawnwater Ledger — every tuning table in one place: spots, baits, gear and the twelve species.
// A species cares where it is (spot), when it feeds (time band), how deep it cruises (depth 0..1)
// and which bait it trusts, so choosing a cast is a decision, not a dice roll.

export const VIEW = { width: 1280, height: 720, waterY: 268, pierX: 238 };
export const STEP = 1 / 60;
export const GOAL_COINS = 850;      // repair the pier before the end of day 3
export const DAYS = 3;
export const DAY_START = 6;         // 06:00
export const DAY_END = 20.5;        // last light 20:30
export const CAST_MINUTES = 45;     // each cast moves the clock

export const TIME_BANDS = [
  { id: 'dawn', label: 'Dawn', from: 6, to: 9 },
  { id: 'day', label: 'Midday', from: 9, to: 16 },
  { id: 'dusk', label: 'Dusk', from: 16, to: 19 },
  { id: 'night', label: 'Lantern light', from: 19, to: 20.5 },
];

export function timeBand(hour) {
  for (const band of TIME_BANDS) if (hour >= band.from && hour < band.to) return band;
  return TIME_BANDS[TIME_BANDS.length - 1];
}

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    blurb: 'Warm shallows. Small fish, quick bites, the odd golden surprise.',
    depth: 0.45, travelMinutes: 0,
    sky: ['#ffd9a0', '#ff9e7d', '#7ec8c0'], water: ['#3fa7a0', '#14666e', '#083b4a'],
    hill: '#2e6b63', hillFar: '#7fb3a4',
  },
  {
    id: 'deep', name: 'Stone Deep', key: '2',
    blurb: 'Cold and deep under the cliffs. Slow bites, heavy fish.',
    depth: 0.95, travelMinutes: 50,
    sky: ['#bfe3ff', '#7fb6e8', '#4a7fb5'], water: ['#2e7fb8', '#14507e', '#072f52'],
    hill: '#33506e', hillFar: '#7d9bb8',
  },
  {
    id: 'pier', name: 'Lantern Pier', key: '3',
    blurb: 'Old pier posts and lantern glow. Night feeders gather here.',
    depth: 0.7, travelMinutes: 35,
    sky: ['#ffb37a', '#c65d7b', '#3d3a6e'], water: ['#4a6fa5', '#274a7c', '#12294d'],
    hill: '#3a3560', hillFar: '#8a6f9e',
  },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', cost: 0, blurb: 'Free. Shallow fish love it.', depth: 0.25 },
  { id: 'worm', name: 'Garden Worm', cost: 2, blurb: 'The honest all-rounder.', depth: 0.55 },
  { id: 'minnow', name: 'Silver Minnow', cost: 6, blurb: 'Predators cannot leave it alone.', depth: 0.75 },
  { id: 'glow', name: 'Glow Grub', cost: 9, blurb: 'Shines in deep and dark water.', depth: 0.95 },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', levels: ['Bamboo Rod', 'Cane Rod', 'Carbon Rod', 'Dawnwater Rod'],
    prices: [0, 60, 160, 340], blurb: 'Longer casts, gentler tension.' },
  { id: 'reel', name: 'Reel', levels: ['Wooden Spool', 'Brass Reel', 'Smooth Reel', 'Ledger Reel'],
    prices: [0, 55, 150, 320], blurb: 'Reels faster, drains stamina quicker.' },
  { id: 'line', name: 'Line', levels: ['Twine', 'Braided Line', 'Silk Line', 'Moonthread'],
    prices: [0, 45, 130, 300], blurb: 'Holds more tension before it snaps.' },
  { id: 'luck', name: 'Charm', levels: ['Pebble', 'Shell Charm', 'Copper Bell', 'First-Light Charm'],
    prices: [0, 70, 180, 380], blurb: 'Rare fish notice you sooner.' },
];

// pattern: stripes | spots | bands | plain | scales. shape: body height/length ratio.
export const SPECIES = [
  { id: 'sunperch', name: 'Sun Perch', spots: ['reeds', 'pier'], times: ['dawn', 'day'], depth: 0.3,
    bait: 'crumb', weight: [0.2, 0.9], value: 14, strength: 0.35, rarity: 10,
    body: '#f2b544', belly: '#ffe3a3', fin: '#e07b39', pattern: 'stripes', shape: 0.52 },
  { id: 'reeddace', name: 'Reed Dace', spots: ['reeds'], times: ['dawn', 'day', 'dusk'], depth: 0.4,
    bait: 'worm', weight: [0.3, 1.2], value: 16, strength: 0.45, rarity: 9,
    body: '#8fc97f', belly: '#e8f3c8', fin: '#4e8f5a', pattern: 'spots', shape: 0.38 },
  { id: 'bluegill', name: 'Bluegill Cousin', spots: ['reeds', 'pier'], times: ['day'], depth: 0.45,
    bait: 'worm', weight: [0.4, 1.4], value: 20, strength: 0.55, rarity: 8,
    body: '#4a90c2', belly: '#cfe8f7', fin: '#2c5f8a', pattern: 'bands', shape: 0.58 },
  { id: 'emberkoi', name: 'Ember Koi', spots: ['reeds', 'pier'], times: ['dawn', 'dusk'], depth: 0.5,
    bait: 'crumb', weight: [1.2, 4.6], value: 46, strength: 0.9, rarity: 3.2,
    body: '#f2762e', belly: '#fff1d6', fin: '#c23b22', pattern: 'spots', shape: 0.44 },
  { id: 'stonebass', name: 'Stone Bass', spots: ['deep', 'pier'], times: ['day', 'dusk'], depth: 0.7,
    bait: 'minnow', weight: [1.0, 4.2], value: 34, strength: 1.0, rarity: 6,
    body: '#5d7a68', belly: '#d9e6d2', fin: '#33473c', pattern: 'scales', shape: 0.46 },
  { id: 'clifftrout', name: 'Cliff Trout', spots: ['deep'], times: ['dawn', 'day'], depth: 0.65,
    bait: 'worm', weight: [0.8, 3.4], value: 38, strength: 1.1, rarity: 5,
    body: '#b08968', belly: '#f3e2c7', fin: '#7f5539', pattern: 'spots', shape: 0.36 },
  { id: 'nightpike', name: 'Night Pike', spots: ['pier', 'deep'], times: ['dusk', 'night'], depth: 0.6,
    bait: 'minnow', weight: [1.6, 6.5], value: 42, strength: 1.35, rarity: 4,
    body: '#3f6d4e', belly: '#cfe3b8', fin: '#24402e', pattern: 'stripes', shape: 0.3 },
  { id: 'lanterneel', name: 'Lantern Eel', spots: ['pier'], times: ['night'], depth: 0.85,
    bait: 'glow', weight: [0.9, 3.8], value: 58, strength: 1.2, rarity: 3,
    body: '#7a5fa8', belly: '#e3d7ff', fin: '#4a3577', pattern: 'bands', shape: 0.22 },
  { id: 'deepcat', name: 'Deep Catfish', spots: ['deep'], times: ['dusk', 'night'], depth: 0.95,
    bait: 'glow', weight: [2.5, 9.5], value: 40, strength: 1.6, rarity: 3.4,
    body: '#4b5568', belly: '#aeb8c6', fin: '#2b3242', pattern: 'plain', shape: 0.4 },
  { id: 'mooncarp', name: 'Moon Carp', spots: ['reeds', 'deep', 'pier'], times: ['night', 'dawn'], depth: 0.8,
    bait: 'glow', weight: [2.0, 7.5], value: 52, strength: 1.45, rarity: 2.4,
    body: '#cfd8e6', belly: '#ffffff', fin: '#8fa3c4', pattern: 'scales', shape: 0.48 },
  { id: 'coppersturgeon', name: 'Copper Sturgeon', spots: ['deep'], times: ['day', 'dusk'], depth: 0.9,
    bait: 'minnow', weight: [4, 14], value: 48, strength: 1.9, rarity: 1.6,
    body: '#a9714b', belly: '#ecd3ae', fin: '#6e4525', pattern: 'bands', shape: 0.34 },
  { id: 'firstlight', name: 'First-Light Leviathan', spots: ['deep', 'pier'], times: ['dawn'], depth: 0.85,
    bait: 'glow', weight: [6, 18], value: 85, strength: 2.3, rarity: 0.7,
    body: '#e8b64c', belly: '#fff6da', fin: '#b3541e', pattern: 'scales', shape: 0.42 },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const spotById = (id) => SPOTS.find((s) => s.id === id);
export const baitById = (id) => BAITS.find((b) => b.id === id);
