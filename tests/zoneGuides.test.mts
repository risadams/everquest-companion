// The zone guides are hand-curated data; these pin the properties the view and its persisted ticks rely on.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ZONE_GUIDES, guideStepKeys } from '../src/shared/zoneGuides.ts'
import { zoneShortName } from '../src/shared/zones.ts'

test('step keys are unique within and across guides (a tick must name one step)', () => {
  const all = ZONE_GUIDES.flatMap((g) => guideStepKeys(g))
  assert.equal(new Set(all).size, all.length)
})

test('every guide short resolves to its own zone row, so its map can open', () => {
  for (const g of ZONE_GUIDES) assert.equal(zoneShortName(g.title), g.short)
})

test('guide copy carries no em or en dash', () => {
  assert.ok(!/[–—]/.test(JSON.stringify(ZONE_GUIDES)))
})

test('Nektropos Castle answers to Nek Castle', () => {
  assert.equal(zoneShortName('Nek Castle'), 'nektropos')
})

test('the neighbours of Nektropos Castle resolve to their maps', () => {
  assert.equal(zoneShortName('Lake Nerius'), 'lakenerius')
  assert.equal(zoneShortName('Nektropos Undercrofts'), 'nektrunder')
  assert.equal(zoneShortName('The Nektropos Undercroft'), 'nektrunder')
})
