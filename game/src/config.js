// Verdant Hollow — game configuration: crops, seasons, economy and layout.
// All tuning lives here so the rules can be read in one place.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// Four beds of six plots: the garden the screenshots are built around.
export const BED_ROWS = 4;
export const BED_COLS = 6;
export const PLOT_COUNT = BED_ROWS * BED_COLS;

// One in-game year is four seasons of seven days. The win line is set at the
// end of Autumn (day 21); Winter is a bonus season to keep playing in.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', star: 'sunpetal', sky: ['#bfe8ff', '#e8f7d9'], leaf: '#7ec850' },
  { id: 'summer', name: 'Summer', star: 'moonmelon', sky: ['#8fd4ff', '#fff3c4'], leaf: '#4faf3c' },
  { id: 'autumn', name: 'Autumn', star: 'pumpkin', sky: ['#ffd9a0', '#ffe9c9'], leaf: '#e08a2e' },
  { id: 'winter', name: 'Winter', star: 'starberry', sky: ['#cfdff2', '#f2f6fb'], leaf: '#7fae8a' },
];

// Crops: name, what it looks like, days of watered growth, seed cost, sale
// price, and which season pays double for it (its star season).
export const CROPS = {
  sunpetal:  { name: 'Sunpetal',     color: '#ffcf3f', stem: '#3f9e4d', days: 2, cost: 3,  sell: 8,  star: 'spring', blurb: 'Fast and cheerful' },
  carrot:    { name: 'Cloud Carrot', color: '#ff8c42', stem: '#5da24a', days: 2, cost: 4,  sell: 9,  star: null,     blurb: 'Humble, always pays' },
  moonmelon: { name: 'Moonmelon',    color: '#3fc9b8', stem: '#2f7d5b', days: 3, cost: 6,  sell: 16, star: 'summer', blurb: 'Cool and heavy' },
  pepper:    { name: 'Ember Pepper', color: '#e8483f', stem: '#3d8b40', days: 4, cost: 8,  sell: 22, star: null,     blurb: 'Slow burn, hot price' },
  starberry: { name: 'Starberry',    color: '#9b6dd6', stem: '#4a7d3a', days: 5, cost: 10, sell: 30, star: 'winter', blurb: 'Winter jewel' },
  pumpkin:   { name: 'Golden Pumpkin', color: '#ff9f1c', stem: '#4d7d33', days: 6, cost: 12, sell: 40, star: 'autumn', blurb: 'The festival prize' },
};
export const CROP_ORDER = ['sunpetal', 'carrot', 'moonmelon', 'pepper', 'starberry', 'pumpkin'];

// Growth stages shown on the plot: 0 seed mound, 1 sprout, 2 growing,
// 3 mature, 4 ready to harvest (sparkles). A crop needs `days` watered
// nights to reach ready; stage = floor(progress * 4).
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];

// Tools the player switches between.
export const TOOLS = {
  seeds: { name: 'Seeds', key: '1' },
  water: { name: 'Watering Can', key: '2' },
  harvest: { name: 'Harvest', key: '3' },
  clear: { name: 'Clear Bed', key: '4' },
};

export const START_COINS = 40;
export const WIN_COINS = 300;
export const WIN_DAY = 21; // end of Autumn
export const CAN_MAX = 10; // watering-can capacity; refill free at the pond
export const WATER_PER_PLOT = 1;

// Goals shown as a checklist on screen (the arc layer: what winning means).
export const GOALS = [
  { id: 'harvest12', text: 'Harvest 12 crops', target: 12 },
  { id: 'earn150', text: 'Earn 150 coins', target: 150 },
  { id: 'pumpkin', text: 'Grow a Golden Pumpkin', target: 1 },
];

// Layout: garden on the left, panels on the right, message strip at the bottom.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 58 },
  garden: { x: 24, y: 74, w: 832, h: 566 },
  panel: { x: 872, y: 74, w: 384, h: 666 },
  strip: { x: 24, y: 748, w: 1232, h: 40 },
};

// Bed geometry inside the garden rect: 4 rows x 6 cols with paths between.
// Rows end at y=546, leaving the path below (y 560..640) for the gardener.
export const BED = { x: 44, y: 100, plotW: 124, plotH: 104, gapX: 10, gapY: 10 };
