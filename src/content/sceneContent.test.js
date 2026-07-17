import test from 'node:test'
import assert from 'node:assert/strict'
import { PINYIN_BY_ID } from './pinyinContent.js'
import { isRegionUnlocked, REGIONS, REGION_BY_ID, SCENES, SCENE_BY_ID } from './sceneContent.js'

test('world registry contains five ordered regions with seven unique scenes each', () => {
  assert.equal(REGIONS.length, 5)
  assert.equal(SCENES.length, 35)
  assert.equal(new Set(REGIONS.map((region) => region.id)).size, 5)
  assert.equal(new Set(SCENES.map((scene) => scene.id)).size, 35)
  REGIONS.forEach((region, index) => {
    assert.equal(region.order, index)
    assert.equal(region.nodes.length, 7)
    assert.equal(region.revealMasks.length, 7)
    assert.equal(REGION_BY_ID[region.id], region)
    region.nodes.forEach((scene, sceneIndex) => {
      assert.equal(scene.regionId, region.id)
      assert.equal(scene.order, sceneIndex)
      assert.equal(SCENE_BY_ID[scene.id], scene)
    })
  })
})

test('every region owns seven valid curriculum focus groups', () => {
  const signatures = new Set()
  REGIONS.forEach((region) => {
    assert.equal(region.nodes.length, 7)
    region.nodes.forEach((scene) => {
      assert.ok(scene.focusIds.length >= 8, scene.id)
      assert.equal(new Set(scene.focusIds).size, scene.focusIds.length, scene.id)
      scene.focusIds.forEach((id) => assert.ok(PINYIN_BY_ID[id], `${scene.id}: ${id}`))
    })
    signatures.add(region.nodes.map((scene) => scene.focusIds.join(',')).join('|'))
  })
  assert.equal(signatures.size, REGIONS.length)
})

test('region unlocks derive from completion of the previous region only', () => {
  const adventure = { regions: Object.fromEntries(REGIONS.map((region) => [region.id, { completedNodes: 0 }])) }
  assert.equal(isRegionUnlocked(adventure, REGIONS[0].id), true)
  assert.equal(isRegionUnlocked(adventure, REGIONS[1].id), false)
  adventure.regions[REGIONS[0].id].completedNodes = 7
  assert.equal(isRegionUnlocked(adventure, REGIONS[1].id), true)
  assert.equal(isRegionUnlocked(adventure, REGIONS[2].id), false)
})
