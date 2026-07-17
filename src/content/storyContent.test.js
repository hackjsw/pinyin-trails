import test from 'node:test'
import assert from 'node:assert/strict'
import { NARRATION_BY_ID } from './narrationContent.js'
import { SCENES } from './sceneContent.js'
import { COMPANION_MEMORIES, STORY_NODES } from './storyContent.js'

test('every Wind Chime Valley chapter carries a complete playable story arc', () => {
  assert.equal(STORY_NODES.length, SCENES.length)
  assert.deepEqual(STORY_NODES.map((story) => story.sceneId), SCENES.map((scene) => scene.id))

  STORY_NODES.forEach((story) => {
    assert.equal(story.lines.length, 4, `${story.sceneId} needs four opening beats`)
    assert.equal(story.choice.options.length, 2, `${story.sceneId} needs two child choices`)
    assert.equal(story.missions.length, 3, `${story.sceneId} needs one story mission per game`)
    assert.equal(story.interludes.length, 2, `${story.sceneId} needs two continuing story beats`)
    assert.equal(story.synthesis.beats.length, 3, `${story.sceneId} needs a three-part finale`)

    story.lines.forEach((line, index) => {
      assert.ok(line.speaker && line.text.length >= 18)
      assert.ok(NARRATION_BY_ID[`story-${story.sceneId}-${index}`])
    })
    story.missions.forEach((mission, index) => {
      assert.ok(mission.title && mission.text.length >= 18)
      assert.ok(NARRATION_BY_ID[`mission-${story.sceneId}-${index}`])
    })
    story.interludes.forEach((beat) => {
      assert.ok(beat.title && beat.text.length >= 18)
    })
    story.synthesis.beats.forEach((beat, index) => {
      assert.ok(beat.length >= 16)
      assert.ok(NARRATION_BY_ID[`synthesis-story-${story.sceneId}-${index}`])
    })
    story.choice.options.forEach((option) => {
      assert.ok(option.echo.length >= 18)
      assert.ok(option.payoff.length >= 18)
      assert.ok(NARRATION_BY_ID[`reward-${story.sceneId}-${option.id}`])
    })
    assert.ok(story.synthesis.success.length >= 18)
    assert.ok(story.outro.length >= 24)
  })
})

test('companion memories remain narrated parts of the regional mystery', () => {
  assert.equal(COMPANION_MEMORIES.length, 3)
  COMPANION_MEMORIES.forEach((memory) => {
    assert.ok(memory.text.length >= 24)
    assert.ok(NARRATION_BY_ID[`memory-${memory.id}`])
  })
})
