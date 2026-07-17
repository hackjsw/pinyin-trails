import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { createAdventureRun, emptyProgress } from './domain/adventure.js'
import { createChallenge, createJourneyChallenges, createSynthesisChallenge, GAME_FAMILIES, GAME_IDS } from './domain/training.js'

test('world, region map, settings, all twelve games, and synthesis render from real domain payloads', async () => {
  const vite = await createServer({ appType: 'custom', logLevel: 'silent', server: { middlewareMode: true } })
  try {
    const adventure = await vite.ssrLoadModule('/src/Adventure.jsx')
    const games = await vite.ssrLoadModule('/src/Games.jsx')
    const progress = emptyProgress()
    const noOp = () => {}
    const world = renderToStaticMarkup(React.createElement(adventure.WorldAtlas, {
      progress,
      onRegion: noOp,
      onCollection: noOp,
      onRecords: noOp,
      onSettings: noOp,
    }))
    assert.ok(world.includes('月亮听一听'))
    assert.equal((world.match(/class="world-region/g) || []).length, 5)
    assert.ok(world.includes('播放风铃谷语音介绍'))

    const map = renderToStaticMarkup(React.createElement(adventure.AdventureMap, {
      progress,
      onStart: noOp,
      onResume: noOp,
      onWorld: noOp,
      onCollection: noOp,
      onRecords: noOp,
      onSettings: noOp,
    }))
    assert.ok(map.includes('月亮听一听'))
    assert.equal((map.match(/class="map-node/g) || []).length, 7)
    assert.ok(map.includes('播放第 1 站语音提示'))

    const settings = renderToStaticMarkup(React.createElement(adventure.SettingsDialog, {
      progress,
      onSettings: noOp,
      onDifficulty: noOp,
      onNextTrack: noOp,
      onClose: noOp,
    }))
    assert.ok(settings.includes('背景音乐'))
    assert.ok(settings.includes('学习语音'))
    assert.ok(settings.includes('词语、故事和玩法提示'))

    const storyRun = createAdventureRun(progress, { nodeIndex: 0, seed: 321, now: '2026-07-16T12:00:00.000Z' })
    const storyMarkup = renderToStaticMarkup(React.createElement(adventure.AdventureExperience, { run: storyRun, onDispatch: noOp, onExit: noOp }))
    assert.ok(storyMarkup.includes('播放故事语音'))
    assert.equal(storyRun.story.lineCount, 4)
    assert.equal((storyMarkup.match(/class="[^"]*is-heard/g) || []).length, 1)

    const choiceMarkup = renderToStaticMarkup(React.createElement(adventure.AdventureExperience, { run: { ...storyRun, stage: 'choice' }, onDispatch: noOp, onExit: noOp }))
    assert.ok(choiceMarkup.includes('播放选择提示'))
    assert.equal((choiceMarkup.match(/aria-label="播放选项：/g) || []).length, 2)

    const interludeMarkup = renderToStaticMarkup(React.createElement(adventure.AdventureExperience, { run: { ...storyRun, stage: 'interlude', choice: 'listen' }, onDispatch: noOp, onExit: noOp }))
    assert.ok(interludeMarkup.includes('播放过场语音'))
    assert.ok(interludeMarkup.includes('门缝亮了'))

    const storyChallengeMarkup = renderToStaticMarkup(React.createElement(adventure.AdventureExperience, { run: { ...storyRun, stage: 'challenge', choice: 'listen' }, onDispatch: noOp, onExit: noOp }))
    assert.ok(storyChallengeMarkup.includes('声音任务 1/3'))
    assert.ok(storyChallengeMarkup.includes('真假回声'))

    const storySynthesisMarkup = renderToStaticMarkup(React.createElement(adventure.AdventureExperience, { run: { ...storyRun, stage: 'synthesis', choice: 'listen' }, onDispatch: noOp, onExit: noOp }))
    assert.ok(storySynthesisMarkup.includes('故事收束 1/3'))
    assert.ok(storySynthesisMarkup.includes('叫醒第一枚声光'))

    const rewardMarkup = renderToStaticMarkup(React.createElement(adventure.RewardScreen, {
      run: { ...storyRun, choice: 'listen' },
      reward: { earned: true, regionCompletedNodes: 1, unlockedMemories: ['first-ring'], discovery: null },
      onMap: noOp,
      onReplay: noOp,
    }))
    assert.ok(rewardMarkup.includes('播放奖励语音'))
    assert.ok(rewardMarkup.includes('你的选择改变了这里'))
    assert.ok(rewardMarkup.includes('播放选择结果'))
    assert.ok(rewardMarkup.includes('播放音芽的记忆'))

    const collection = renderToStaticMarkup(React.createElement(adventure.CollectionScreen, {
      progress: { ...progress, mastery: { yue4: {} } },
      onBack: noOp,
    }))
    assert.ok(collection.includes('整体认读'))
    assert.ok(!collection.includes('零声母'))

    assert.equal(GAME_IDS.length, 12)
    GAME_IDS.forEach((game, index) => {
      const challenge = createChallenge({
        nodeIndex: index % 7,
        game,
        difficulty: 'bridge',
        seed: 500 + index,
        sequence: index % 3,
        now: '2026-07-16T12:00:00.000Z',
      })
      const markup = renderToStaticMarkup(React.createElement(games.GameShell, { challenge, onComplete: noOp }))
      assert.ok(markup.includes(GAME_FAMILIES[game].name), game)
      assert.ok(markup.includes('播放玩法语音提示'), game)
      assert.ok(markup.includes('播放答题反馈'), game)
      assert.ok(markup.includes('action-pictograms'), game)
      if (game === 'tone-trace') {
        assert.ok(markup.includes('第 1 步：听词语'))
        assert.ok(markup.includes('先点「听目标词语」'))
        assert.ok(markup.includes('viewBox="0 0 100 100"'))
        assert.ok(markup.includes('preserveAspectRatio="none"'))
        assert.equal((markup.match(/aria-label="选择[一二三四]声/g) || []).length, 4)
        assert.equal((markup.match(/class="tone-route-option" disabled=""/g) || []).length, 4)
        assert.ok(!markup.includes('声调路线第'))
        assert.ok(!markup.includes('1 到 5'))
      }
      if (game === 'mouth-shape-match') assert.ok(markup.includes('mouth-shape-grid'))
      if (game === 'sound-sort') assert.ok(markup.includes('sort-homes'))
      if (game === 'syllable-beats') assert.ok(markup.includes('beat-count-options'))
      if (game === 'sentence-echo') {
        assert.ok(markup.includes('sentence-tiles'))
        assert.ok(markup.includes('播放短句片段'))
      }
    })

    const moonChallenge = {
      id: 'moon-syllable-build',
      game: 'syllable-build',
      targetId: 'yue4',
      optionIds: ['ba1', 'deng1', 'jiao3'],
      nodeIndex: 1,
      seed: 804,
      assist: false,
    }
    const moonMarkup = renderToStaticMarkup(React.createElement(games.GameShell, { challenge: moonChallenge, onComplete: noOp }))
    assert.ok(moonMarkup.includes('找到整体认读音节'))
    assert.ok(moonMarkup.includes('选择「月」的完整拼音'))
    assert.ok(moonMarkup.includes('yuè'))
    assert.ok(moonMarkup.includes('听词语'))
    assert.ok(!moonMarkup.includes('>零<'))
    assert.ok(!moonMarkup.includes('拼出图片里的「月亮」'))

    const legacyMoonInitial = { ...moonChallenge, id: 'moon-initial-search', game: 'initial-search' }
    const legacyMoonMarkup = renderToStaticMarkup(React.createElement(games.GameShell, { challenge: legacyMoonInitial, onComplete: noOp }))
    assert.ok(legacyMoonMarkup.includes('找到整体认读音节'))
    assert.ok(legacyMoonMarkup.includes('yuè'))
    assert.ok(!legacyMoonMarkup.includes('零声母'))

    const challenges = createJourneyChallenges({ nodeIndex: 0, seed: 91, now: '2026-07-16T12:00:00.000Z' })
    const synthesis = createSynthesisChallenge(challenges, 792)
    const synthesisMarkup = renderToStaticMarkup(React.createElement(games.SynthesisGame, { challenge: synthesis, onComplete: noOp }))
    assert.ok(synthesisMarkup.includes('综合挑战'))
    assert.ok(synthesisMarkup.includes('播放综合挑战语音提示'))
    assert.ok(synthesisMarkup.includes('播放答题反馈'))
  } finally {
    await vite.close()
  }
})
