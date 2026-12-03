// The calculator and the compendium recipe entries share this catalog.
export const brickTiers = [
  { tier: 2, name: 'Simple', clayName: 'Simple', item: 2030002, cargo: 2401, points: 325, mixPerBrick: 1, mixEffort: 65, shapeEffort: 130, crushEffort: 65, slabEffort: 130, firingMinutes: 15, ashPerBake: 0, mortarPerBake: 3, plank: null },
  { tier: 3, name: 'Sturdy', clayName: 'Infused', item: 3030002, cargo: 2402, points: 845, mixPerBrick: 2, mixEffort: 85, shapeEffort: 170, crushEffort: 85, slabEffort: 170, firingMinutes: 30, ashPerBake: 1, mortarPerBake: 4, plank: 'Simple' },
  { tier: 4, name: 'Fine', clayName: 'Fine', item: 4030002, cargo: 2403, points: 1100, mixPerBrick: 2, mixEffort: 110, shapeEffort: 220, crushEffort: 110, slabEffort: 220, firingMinutes: 60, ashPerBake: 2, mortarPerBake: 5, plank: 'Sturdy' },
];

export const recipe = { bricksPerSlab: 10, pebblesPerMix: 5, clayPerMix: 2, planksPerSlab: 2 };

export function supplyTarget({ gross, credit, upkeep, days }) {
  const reserve = Math.ceil(upkeep * days * 24 - 1e-9);
  return Math.max(0, gross + reserve - credit);
}

export function brickPlan(tier, { target, slots, mortar, yieldPerChunk, chunksPerHour, clayPerHour, crushPerMinute, masonryPerMinute }) {
  const slabs = Math.ceil(target / tier.points);
  const bricks = slabs * recipe.bricksPerSlab;
  const bakes = Math.ceil(bricks / (mortar ? 2 : 1));
  const mixes = bakes * tier.mixPerBrick;
  const pebbles = mixes * recipe.pebblesPerMix;
  const clay = mixes * recipe.clayPerMix;
  const chunks = Math.ceil(pebbles / yieldPerChunk);
  const crushEffort = chunks * tier.crushEffort;
  const masonryEffort = mixes * tier.mixEffort + bakes * tier.shapeEffort + slabs * tier.slabEffort;
  const activeHours = [
    hoursAtRate(chunks, chunksPerHour),
    hoursAtRate(clay, clayPerHour),
    hoursAtRate(crushEffort, crushPerMinute * 60),
    hoursAtRate(masonryEffort, masonryPerMinute * 60),
  ];

  return {
    slabs, bricks, bakes, pebbles, clay, chunks, crushEffort, masonryEffort, activeHours,
    points: slabs * tier.points,
    ash: bakes * tier.ashPerBake,
    mortar: mortar ? bakes * tier.mortarPerBake : 0,
    planks: tier.plank ? slabs * recipe.planksPerSlab : 0,
    slotHours: bakes * tier.firingMinutes / 60,
    kilnHours: Math.ceil(bakes / slots) * tier.firingMinutes / 60,
    totalActiveHours: activeHours.includes(null) ? null : activeHours.reduce((total, hours) => total + hours, 0),
  };
}

function hoursAtRate(amount, rate) {
  if (amount === 0) return 0;
  return rate > 0 ? amount / rate : null;
}
