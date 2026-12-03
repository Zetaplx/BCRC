import { brickPlan, brickTiers, recipe, supplyTarget } from './compendium.js';

const form = document.querySelector('#inputs');
const goal = form.elements.namedItem('goal');
const customGoal = document.querySelector('#custom-goal');
const targetOutput = document.querySelector('#target');
const results = document.querySelector('#results');
const inputError = document.querySelector('#input-error');
const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const format = value => numbers.format(value);
const hours = value => value === null ? 'Set rate' : `${format(value)} h`;
const row = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;

document.querySelector('#tier-rates').innerHTML = brickTiers.map(tier => `
  <fieldset>
    <legend>T${tier.tier} · ${tier.name}</legend>
    <label>Stone chunks / hour<input name="chunks${tier.tier}" type="number" min="0.01" step="any" placeholder="Enter your rate"></label>
    <label>${tier.clayName} clay lumps / hour<input name="clay${tier.tier}" type="number" min="0.01" step="any" placeholder="Enter your rate"></label>
    <label>Pebbles / stone chunk<input name="yield${tier.tier}" type="number" min="1" step="any" value="12" required></label>
  </fieldset>
`).join('');

document.querySelector('#recipes').innerHTML = brickTiers.map(tier => `
  <article class="panel recipe" id="tier-${tier.tier}">
    <h3>T${tier.tier} ${tier.name}</h3>
    <dl>
      ${row('Points per slab', format(tier.points))}
      ${row('Pebbles + clay per mix', `${recipe.pebblesPerMix} + ${recipe.clayPerMix}`)}
      ${row('Mix per unfired brick', tier.mixPerBrick)}
      ${row('Crush effort per chunk', tier.crushEffort)}
      ${row('Minutes per bake', tier.firingMinutes)}
      ${row('Ash per bake', tier.ashPerBake)}
      ${row('Mortar for double output', tier.mortarPerBake)}
      ${row('Planks per slab', tier.plank ? `${recipe.planksPerSlab} ${tier.plank}` : '0')}
    </dl>
    <a href="https://bitjita.com/items/${tier.item}">Brick recipe</a> · <a href="https://bitjita.com/cargo/${tier.cargo}">Slab entry</a>
  </article>
`).join('');

function renderPlan(tier, plan, maxSlots) {
  const { activeHours } = plan;
  return `
    <article class="panel tier tier-${tier.tier}">
      <div class="tier-heading"><h3><span>T${tier.tier}</span> ${tier.name}</h3><a href="#tier-${tier.tier}">Recipe</a></div>
      <div class="quantity"><strong>${format(plan.slabs)}</strong> <span>${plan.slabs === 1 ? 'slab' : 'slabs'}</span></div>
      <p class="reward">${format(plan.points)} supply points</p>
      <div class="kiln"><span>Firing time</span><strong>${hours(plan.kilnHours)}</strong></div>
      <div class="track" aria-hidden="true"><span style="width:${maxSlots ? plan.slotHours / maxSlots * 100 : 0}%"></span></div>
      <p class="hint">${format(plan.slotHours)} kiln-slot hours</p>
      <h4>Materials</h4>
      <dl>
        ${row('Stone chunks (est.)', format(plan.chunks))}
        ${row('Pebbles / clay lumps', `${format(plan.pebbles)} / ${format(plan.clay)}`)}
        ${row('Fired bricks', format(plan.bricks))}
        ${row('Wood logs', format(plan.bakes))}
        ${row('Binding ash', format(plan.ash))}
        ${row('Planks', tier.plank ? `${format(plan.planks)} ${tier.plank}` : '0')}
        ${plan.mortar ? row('Ancient Mortar', format(plan.mortar)) : ''}
      </dl>
      <h4>Active work</h4>
      <dl>
        ${row('Mine stone', hours(activeHours[0]))}
        ${row('Gather clay', hours(activeHours[1]))}
        ${row('Crush chunks', hours(activeHours[2]))}
        ${row('Mix, shape, carve', hours(activeHours[3]))}
        ${row('Crushing effort', format(plan.crushEffort))}
        ${row('Masonry effort', format(plan.masonryEffort))}
        ${row('Total active time', hours(plan.totalActiveHours))}
      </dl>
    </article>`;
}

function update() {
  customGoal.hidden = goal.value !== 'custom';
  form.elements.namedItem('custom').disabled = customGoal.hidden;
  const invalid = !form.checkValidity();
  inputError.hidden = !invalid;
  inputError.textContent = invalid ? 'Check the highlighted values. Rates and kiln slots must be positive.' : '';
  if (invalid) {
    results.replaceChildren();
    targetOutput.value = '—';
    return;
  }

  const fields = new FormData(form);
  const number = name => Number(fields.get(name));
  const target = supplyTarget({ gross: goal.value === 'custom' ? number('custom') : Number(goal.value), credit: number('credit'), upkeep: number('upkeep'), days: number('days') });
  const plans = brickTiers.map(tier => brickPlan(tier, {
    target,
    slots: number('slots') || 1,
    mortar: fields.has('mortar'),
    yieldPerChunk: number(`yield${tier.tier}`),
    chunksPerHour: number(`chunks${tier.tier}`),
    clayPerHour: number(`clay${tier.tier}`),
    crushPerMinute: number('crush'),
    masonryPerMinute: number('masonry'),
  }));

  targetOutput.value = format(target);
  const maxSlots = Math.max(...plans.map(plan => plan.slotHours));
  results.innerHTML = plans.map((plan, index) => renderPlan(brickTiers[index], plan, maxSlots)).join('');
}

form.addEventListener('input', update);
form.addEventListener('submit', event => event.preventDefault());
update();
