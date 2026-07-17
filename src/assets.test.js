import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AMBIENT_TRACKS } from './audio/ambientAudio.js'
import { NARRATION_CUES } from './content/narrationContent.js'
import { PINYIN_ITEMS, WORD_ITEMS } from './content/pinyinContent.js'
import { MAP_ASSET, MAP_REVEAL_MASKS, SCENES } from './content/sceneContent.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function assetPath(url) {
  return path.join(ROOT, 'public', url.replace(/^\//, ''))
}

test('all authored image, pronunciation, and narration references exist within budgets', () => {
  const imageUrls = new Set([
    ...PINYIN_ITEMS.map((item) => item.image),
    ...WORD_ITEMS.map((item) => item.image),
    MAP_ASSET,
    ...MAP_REVEAL_MASKS,
    '/assets/maps/reveal-final.webp',
    '/assets/characters/yinya-guide.webp',
    '/assets/characters/yinya-listen.webp',
  ])
  imageUrls.forEach((url) => {
    const target = assetPath(url)
    assert.ok(existsSync(target), `missing image: ${url}`)
    assert.ok(statSync(target).size > 4_000, `image is unexpectedly small: ${url}`)
    assert.ok(statSync(target).size <= 400_000, `image exceeds runtime budget: ${url}`)
  })
  PINYIN_ITEMS.forEach((item) => {
    const target = assetPath(item.audio)
    assert.ok(existsSync(target), `missing pronunciation: ${item.audio}`)
    assert.ok(statSync(target).size >= 7_000 && statSync(target).size <= 30_000, `pronunciation size is suspicious: ${item.audio}`)
  })
  assert.equal(new Set(NARRATION_CUES.map((cue) => cue.id)).size, NARRATION_CUES.length)
  assert.ok(NARRATION_CUES.length >= 160)
  NARRATION_CUES.forEach((cue) => {
    const target = assetPath(cue.audio)
    assert.ok(existsSync(target), `missing narration: ${cue.audio}`)
    assert.ok(statSync(target).size >= 4_000 && statSync(target).size <= 120_000, `narration size is suspicious: ${cue.audio}`)
  })
})

test('map, story, and music catalogs are complete and locally credited', () => {
  assert.equal(SCENES.length, 7)
  assert.equal(MAP_REVEAL_MASKS.length, 7)
  AMBIENT_TRACKS.forEach((track) => {
    const target = assetPath(track.src)
    assert.ok(existsSync(target), `missing BGM: ${track.src}`)
    assert.ok(statSync(target).size > 500_000 && statSync(target).size < 900_000, `BGM size is suspicious: ${track.src}`)
  })
  const credits = readFileSync(path.join(ROOT, 'public', 'assets', 'audio', 'CREDITS.txt'), 'utf8')
  AMBIENT_TRACKS.forEach((track) => assert.ok(credits.includes(path.basename(track.src))))
  assert.ok(credits.includes('CC0 1.0 Universal'))
})
