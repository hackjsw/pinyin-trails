import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AMBIENT_TRACKS } from './audio/ambientAudio.js'
import { NARRATION_CUES } from './content/narrationContent.js'
import { PINYIN_ITEMS, WORD_ITEMS } from './content/pinyinContent.js'
import { REGIONS, SCENES, WORLD_FINAL_MASK, WORLD_MAP_ASSET, WORLD_REVEAL_MASKS } from './content/sceneContent.js'
import { COMPANIONS } from './content/storyContent.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function assetPath(url) {
  return path.join(ROOT, 'public', url.replace(/^\//, ''))
}

test('all authored image, pronunciation, and narration references exist within budgets', () => {
  const imageUrls = new Set([
    ...PINYIN_ITEMS.map((item) => item.image),
    ...WORD_ITEMS.map((item) => item.image),
    WORLD_MAP_ASSET,
    ...WORLD_REVEAL_MASKS,
    WORLD_FINAL_MASK,
    ...REGIONS.flatMap((region) => [region.mapAsset, ...region.revealMasks, region.finalMask]),
    ...COMPANIONS.flatMap((companion) => [companion.guideImage, companion.listenImage]),
  ])
  imageUrls.forEach((url) => {
    const target = assetPath(url)
    assert.ok(existsSync(target), `missing image: ${url}`)
    assert.ok(statSync(target).size > 4_000, `image is unexpectedly small: ${url}`)
    const budget = url.includes('/words/') ? 180_000 : 400_000
    assert.ok(statSync(target).size <= budget, `image exceeds runtime budget: ${url}`)
  })
  PINYIN_ITEMS.forEach((item) => {
    const target = assetPath(item.audio)
    assert.ok(existsSync(target), `missing pronunciation: ${item.audio}`)
    assert.ok(statSync(target).size >= 7_000 && statSync(target).size <= 30_000, `pronunciation size is suspicious: ${item.audio}`)
  })
  assert.equal(new Set(NARRATION_CUES.map((cue) => cue.id)).size, NARRATION_CUES.length)
  assert.ok(NARRATION_CUES.length >= 800)
  NARRATION_CUES.forEach((cue) => {
    const target = assetPath(cue.audio)
    assert.ok(existsSync(target), `missing narration: ${cue.audio}`)
    assert.ok(statSync(target).size >= 4_000 && statSync(target).size <= 150_000, `narration size is suspicious: ${cue.audio}`)
  })
})

test('map, story, and music catalogs are complete and locally credited', () => {
  assert.equal(REGIONS.length, 5)
  assert.equal(SCENES.length, 35)
  assert.equal(new Set(REGIONS.map((region) => region.mapAsset)).size, 5)
  assert.equal(WORLD_REVEAL_MASKS.length, 5)
  REGIONS.forEach((region) => {
    assert.equal(region.revealMasks.length, 7)
    assert.equal(new Set(region.revealMasks).size, 7)
  })
  assert.equal(COMPANIONS.length, 5)
  assert.equal(AMBIENT_TRACKS.length, 5)
  assert.deepEqual(REGIONS.map((region) => region.bgmTrackId), AMBIENT_TRACKS.map((track) => track.id))
  AMBIENT_TRACKS.forEach((track) => {
    const target = assetPath(track.src)
    assert.ok(existsSync(target), `missing BGM: ${track.src}`)
    assert.ok(statSync(target).size > 500_000 && statSync(target).size < 900_000, `BGM size is suspicious: ${track.src}`)
  })
  const credits = readFileSync(path.join(ROOT, 'public', 'assets', 'audio', 'CREDITS.txt'), 'utf8')
  AMBIENT_TRACKS.forEach((track) => assert.ok(credits.includes(path.basename(track.src))))
  assert.ok(credits.includes('CC0 1.0 Universal'))
})
