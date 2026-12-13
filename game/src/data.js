// data.js — every catalogue in Lanternlight Angler: fish, spots, gear, quests.
// Pure data plus tiny lookups; no game state lives here.

// Rarity tiers drive colour, price multiplier and how hard a fish fights.
export const RARITIES = [
  { id: 'common', name: 'Common', color: '#9fb7c9', priceMul: 1, fight: 0.7 },
  { id: 'uncommon', name: 'Uncommon', color: '#7fd08c', priceMul: 1.8, fight: 1.0 },
  { id: 'rare', name: 'Rare', color: '#5db9f5', priceMul: 3.4, fight: 1.35 },
  { id: 'epic', name: 'Epic', color: '#c792ff', priceMul: 6.5, fight: 1.8 },
  { id: 'legendary', name: 'Legendary', color: '#ffc94d', priceMul: 14, fight: 2.4 },
];
export const rarityOf = (fish) => RARITIES[fish.rarity];

// 24 original species. pattern: plain | stripes | spots | bands | glow.
// zone: 0 near shore, 1 mid water, 2 far/deep — where a cast must land.
// hours: which parts of the day it bites (dawn, day, dusk, night).
export const FISH = [
  { id: 'sunminnow', name: 'Sun Minnow', rarity: 0, zone: 0, spots: [0, 1], hours: ['dawn', 'day', 'dusk'], size: [8, 16], base: 4, body: '#f2c14e', belly: '#fbe8b0', fin: '#e08a2e', pattern: 'plain', depth: 0.25, blurb: 'A coin of sunlight that learned to swim.' },
  { id: 'reedperch', name: 'Reed Perch', rarity: 0, zone: 0, spots: [0, 1, 2], hours: ['day', 'dusk'], size: [14, 28], base: 7, body: '#7fae5a', belly: '#e6efc8', fin: '#4d7a38', pattern: 'bands', depth: 0.4, blurb: 'Hides in the reeds and judges your cast.' },
  { id: 'mudcat', name: 'Mud Catfish', rarity: 0, zone: 1, spots: [0, 1], hours: ['dusk', 'night'], size: [25, 55], base: 11, body: '#6b5a4a', belly: '#cbb9a3', fin: '#4a3d31', pattern: 'plain', depth: 0.85, blurb: 'Whiskers first, questions later.' },
  { id: 'silverdart', name: 'Silver Dart', rarity: 0, zone: 1, spots: [1, 2, 3], hours: ['dawn', 'day'], size: [16, 32], base: 9, body: '#c9d6de', belly: '#f4f8fa', fin: '#8fa9b8', pattern: 'stripes', depth: 0.35, blurb: 'Fast enough to outrun its own shadow.' },
  { id: 'pondcarp', name: 'Pond Carp', rarity: 1, zone: 1, spots: [0, 2], hours: ['day', 'dusk'], size: [30, 65], base: 16, body: '#c97e3f', belly: '#f3d9ae', fin: '#9a5a26', pattern: 'spots', depth: 0.7, blurb: 'An old pond landlord with golden scales.' },
  { id: 'bluegill', name: 'Twilight Bluegill', rarity: 1, zone: 0, spots: [0, 2], hours: ['dusk', 'dawn'], size: [15, 30], base: 14, body: '#4a7fb5', belly: '#f2b879', fin: '#2e5a86', pattern: 'bands', depth: 0.45, blurb: 'Painted with the last light of the day.' },
  { id: 'rivertrout', name: 'River Trout', rarity: 1, zone: 1, spots: [1], hours: ['dawn', 'day'], size: [28, 58], base: 22, body: '#a8b8a0', belly: '#f6e8d8', fin: '#d98a6a', pattern: 'spots', depth: 0.5, blurb: 'Cold water, warm colours, strong opinions.' },
  { id: 'lanternfish', name: 'Lantern Fish', rarity: 1, zone: 2, spots: [2, 3], hours: ['night'], size: [18, 36], base: 26, body: '#3d4a7a', belly: '#8fa3d9', fin: '#ffb84d', pattern: 'glow', depth: 0.8, blurb: 'Carries its own porch light.' },
  { id: 'coralwrasse', name: 'Coral Wrasse', rarity: 1, zone: 0, spots: [3], hours: ['day'], size: [16, 34], base: 24, body: '#3fbfae', belly: '#c8f2e4', fin: '#f2795c', pattern: 'stripes', depth: 0.4, blurb: 'A reef postcard with fins.' },
  { id: 'goldenbream', name: 'Golden Bream', rarity: 2, zone: 1, spots: [0, 2], hours: ['dawn', 'day', 'dusk'], size: [32, 70], base: 38, body: '#e8b93e', belly: '#fdf0c0', fin: '#c98f1e', pattern: 'plain', depth: 0.6, blurb: 'Worth its weight in bragging.' },
  { id: 'stormpike', name: 'Storm Pike', rarity: 2, zone: 2, spots: [1, 2], hours: ['day', 'dusk', 'night'], size: [55, 110], base: 52, body: '#5a7a6a', belly: '#d8e6da', fin: '#33503f', pattern: 'spots', depth: 0.65, blurb: 'Bites hardest when the sky growls.' },
  { id: 'moonkoi', name: 'Moon Koi', rarity: 2, zone: 1, spots: [2], hours: ['night', 'dusk'], size: [35, 75], base: 60, body: '#f2ede4', belly: '#ffffff', fin: '#e88ca0', pattern: 'spots', depth: 0.5, blurb: 'A white moon that fell in the lake.' },
  { id: 'emberbass', name: 'Ember Bass', rarity: 2, zone: 2, spots: [0, 1, 3], hours: ['dusk', 'day'], size: [40, 85], base: 48, body: '#b5522e', belly: '#f5c99a', fin: '#7a3315', pattern: 'bands', depth: 0.7, blurb: 'Fights like it swallowed a campfire.' },
  { id: 'glass eel'.replace(' ', ''), name: 'Glass Eel', rarity: 2, zone: 2, spots: [1, 3], hours: ['night'], size: [45, 95], base: 55, body: '#bfe3ea', belly: '#eefafd', fin: '#7fb8c9', pattern: 'glow', depth: 0.9, blurb: 'You can see its heartbeat. It can see yours.' },
  { id: 'sakuratrout', name: 'Sakura Trout', rarity: 3, zone: 1, spots: [1, 2], hours: ['dawn', 'dusk'], size: [38, 80], base: 95, body: '#f0b8c8', belly: '#fdf0f3', fin: '#d9708f', pattern: 'spots', depth: 0.45, blurb: 'Petals, but make it a predator.' },
  { id: 'abyssangler', name: 'Abyss Angler', rarity: 3, zone: 2, spots: [2, 3], hours: ['night'], size: [50, 105], base: 120, body: '#2e3350', belly: '#6a74a8', fin: '#9be8ff', pattern: 'glow', depth: 0.95, blurb: 'The light is not for you. Reel carefully.' },
  { id: 'royalsturgeon', name: 'Royal Sturgeon', rarity: 3, zone: 2, spots: [1, 2], hours: ['day', 'dusk'], size: [90, 180], base: 150, body: '#7a7f8a', belly: '#e8e4d8', fin: '#4d5158', pattern: 'bands', depth: 0.85, blurb: 'Armoured, ancient, unimpressed.' },
  { id: 'sunsetmarlin', name: 'Sunset Marlin', rarity: 3, zone: 2, spots: [3], hours: ['dusk', 'day'], size: [110, 220], base: 170, body: '#3a6ea8', belly: '#f5a65b', fin: '#274e78', pattern: 'stripes', depth: 0.55, blurb: 'A spear thrown by the evening sea.' },
  { id: 'auroracarp', name: 'Aurora Carp', rarity: 4, zone: 2, spots: [2], hours: ['night'], size: [70, 140], base: 320, body: '#4ad9b0', belly: '#d8fff2', fin: '#b07fe8', pattern: 'glow', depth: 0.6, blurb: 'Northern lights, bottled in scales.' },
  { id: 'kingofpond', name: 'King of the Pond', rarity: 4, zone: 2, spots: [0], hours: ['dawn', 'dusk'], size: [80, 150], base: 300, body: '#e8c33e', belly: '#fff3c4', fin: '#b5522e', pattern: 'bands', depth: 0.75, blurb: 'Every pond has one. Few have seen him.' },
  { id: 'tideleviathan', name: 'Tide Leviathan', rarity: 4, zone: 2, spots: [3], hours: ['dusk', 'night', 'day'], size: [160, 300], base: 450, body: '#2e6a8a', belly: '#cfeef5', fin: '#1c4a63', pattern: 'stripes', depth: 0.8, blurb: 'The tide goes out because he is leaving.' },
  { id: 'pebbleloach', name: 'Pebble Loach', rarity: 0, zone: 0, spots: [1, 2], hours: ['day', 'night', 'dawn', 'dusk'], size: [10, 22], base: 6, body: '#9a8a72', belly: '#e2d6bc', fin: '#6e604a', pattern: 'spots', depth: 0.9, blurb: 'A stone that occasionally wiggles.' },
  { id: 'willowshad', name: 'Willow Shad', rarity: 1, zone: 1, spots: [0, 1], hours: ['dawn', 'day'], size: [20, 42], base: 18, body: '#a8c8b8', belly: '#f0f7ee', fin: '#6a9a82', pattern: 'stripes', depth: 0.4, blurb: 'Silver-green, like light through leaves.' },
  { id: 'duskgrouper', name: 'Dusk Grouper', rarity: 2, zone: 1, spots: [3], hours: ['dusk', 'night'], size: [45, 95], base: 58, body: '#8a5a7a', belly: '#e8cdd9', fin: '#5c3a50', pattern: 'spots', depth: 0.8, blurb: 'Comes out when the reef lights dim.' },
];
export const fishById = (id) => FISH.find((f) => f.id === id);

// Four spots. Palettes are [skyTop, skyBottom, farHill, nearHill, waterTop, waterDeep]
// per time of day; the renderer lerps between them as the clock moves.
export const SPOTS = [
  {
    id: 'pond', name: 'Willow Pond', unlock: 0, tag: 'Calm water, friendly fish',
    palettes: {
      dawn: ['#7a86c9', '#f7c9a0', '#6a7a9a', '#4a6a52', '#5d9db8', '#2e5f78'],
      day: ['#5db9f5', '#cdeffd', '#7ab87a', '#4a8a52', '#4fb3cf', '#1e6a8a'],
      dusk: ['#5a4a8a', '#f79a5c', '#5c4a6a', '#3a4a3f', '#4a7a9a', '#24465e'],
      night: ['#141c3d', '#33406e', '#232c4a', '#1a2b26', '#274b66', '#12293d'],
    },
  },
  {
    id: 'river', name: 'Misty River', unlock: 120, tag: 'Fast current, trout country',
    palettes: {
      dawn: ['#8a9ab8', '#f2d9b8', '#6a7f7a', '#47685a', '#6aa8a0', '#2e5f5a'],
      day: ['#6fc3e8', '#dff4f7', '#6a9a82', '#3f7a5c', '#4fb0a5', '#1e6a63'],
      dusk: ['#6a5a8a', '#f2a56b', '#544a63', '#33473d', '#4a7f85', '#23494f'],
      night: ['#182238', '#3a4763', '#26324a', '#1c2f2a', '#2b5560', '#142f38'],
    },
  },
  {
    id: 'lake', name: 'Moon Lake', unlock: 450, tag: 'Deep, still, and full of secrets',
    palettes: {
      dawn: ['#6a76b8', '#f5b8c9', '#5a6390', '#3f5a4a', '#5d8fc9', '#2a4f7d'],
      day: ['#4aa8e8', '#c4e9fb', '#6a96b8', '#447a5e', '#3f9fd4', '#1a5f8f'],
      dusk: ['#4a3d7a', '#f2795c', '#4a3f63', '#2f4238', '#3f6a94', '#1e3f5c'],
      night: ['#0d1430', '#2b3a6e', '#1c2747', '#16261f', '#23466b', '#0e2438'],
    },
  },
  {
    id: 'coast', name: 'Coral Coast', unlock: 1200, tag: 'Salt, surf and giants',
    palettes: {
      dawn: ['#7a8fd0', '#ffd9a8', '#7a8a9a', '#c9a86a', '#4fc3cf', '#1e7a8a'],
      day: ['#3fb9e8', '#d9f7fd', '#8ab8a0', '#e0bc7a', '#2fc4c9', '#14707f'],
      dusk: ['#5c4470', '#ff9a66', '#5c5266', '#a87f52', '#3a8fa8', '#1c5468'],
      night: ['#101a38', '#2f3f66', '#222c47', '#4a4030', '#245a75', '#102f42'],
    },
  },
];

// Rods: power = cast distance, control = how slowly tension climbs,
// strength = how fast you win line back while reeling.
export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, power: 0.72, control: 0.8, strength: 0.8, color: '#8a6a42', blurb: 'It bends. That is the whole feature list.' },
  { id: 'bamboo', name: 'Bamboo Rod', price: 90, power: 0.86, control: 1.0, strength: 1.0, color: '#c9a86a', blurb: 'Light, springy, honest.' },
  { id: 'carbon', name: 'Carbon Rod', price: 320, power: 1.0, control: 1.25, strength: 1.3, color: '#3a3f47', blurb: 'Far casts, calm tension.' },
  { id: 'titan', name: 'Titan Rod', price: 900, power: 1.12, control: 1.55, strength: 1.7, color: '#7a8a9a', blurb: 'Built for fish with opinions.' },
  { id: 'starfall', name: 'Starfall Rod', price: 2400, power: 1.25, control: 1.9, strength: 2.2, color: '#b07fe8', blurb: 'It hums near legendary water.' },
];

// Baits: luck shifts rarity rolls, bite speeds up the wait.
export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 0, luck: 0, bite: 1.0, blurb: 'Free. The minnows approve.' },
  { id: 'worm', name: 'Garden Worm', price: 70, luck: 0.6, bite: 1.15, blurb: 'A classic for a reason.' },
  { id: 'shrimp', name: 'Glow Shrimp', price: 260, luck: 1.3, bite: 1.3, blurb: 'Shines where the sun cannot.' },
  { id: 'lure', name: 'Prism Lure', price: 750, luck: 2.1, bite: 1.45, blurb: 'Every colour a fish ever wanted.' },
  { id: 'moonbait', name: 'Moonlight Bait', price: 2000, luck: 3.2, bite: 1.6, blurb: 'Legends check their calendars for it.' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀', biteMul: 1.0, luckMul: 1.0 },
  { id: 'cloudy', name: 'Cloudy', icon: '☁', biteMul: 1.15, luckMul: 1.1 },
  { id: 'rain', name: 'Rain', icon: '☂', biteMul: 1.35, luckMul: 1.25 },
  { id: 'windy', name: 'Windy', icon: '≋', biteMul: 0.9, luckMul: 1.15 },
];

// Achievements check a stats object; reward is coins, paid once.
export const ACHIEVEMENTS = [
  { id: 'first', name: 'First Catch', desc: 'Catch your first fish', reward: 20, test: (s) => s.caught >= 1 },
  { id: 'ten', name: 'Getting Warm', desc: 'Catch 10 fish', reward: 60, test: (s) => s.caught >= 10 },
  { id: 'fifty', name: 'Creel Master', desc: 'Catch 50 fish', reward: 250, test: (s) => s.caught >= 50 },
  { id: 'rare1', name: 'A Rare Sight', desc: 'Catch a Rare or better fish', reward: 80, test: (s) => s.bestRarity >= 2 },
  { id: 'epic1', name: 'Epic Day', desc: 'Catch an Epic or better fish', reward: 300, test: (s) => s.bestRarity >= 3 },
  { id: 'legend1', name: 'Legend Hunter', desc: 'Catch a Legendary fish', reward: 1000, test: (s) => s.bestRarity >= 4 },
  { id: 'big100', name: 'Century Fish', desc: 'Catch a fish over 100 cm', reward: 200, test: (s) => s.biggest >= 100 },
  { id: 'rich', name: 'Worth the Day', desc: 'Earn 1,000 coins from fish', reward: 150, test: (s) => s.earned >= 1000 },
  { id: 'dex12', name: 'Half a Field Guide', desc: 'Discover 12 species', reward: 200, test: (s) => s.species >= 12 },
  { id: 'dexall', name: 'Complete Field Guide', desc: 'Discover every species', reward: 1500, test: (s) => s.species >= FISH.length },
  { id: 'streak5', name: 'On a Roll', desc: 'Land 5 fish in a row', reward: 120, test: (s) => s.bestStreak >= 5 },
  { id: 'nightowl', name: 'Night Owl', desc: 'Catch 5 fish at night', reward: 120, test: (s) => s.nightCaught >= 5 },
];

export const DAY_PHASES = ['dawn', 'day', 'dusk', 'night'];
export const PHASE_LABEL = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };
