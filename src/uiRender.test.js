import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { createAdventureRun, emptyProgress } from './domain/adventure.js'
import { createBossChallenge, createChallenge, GAME_FAMILIES, GAME_IDS } from './domain/training.js'

test('world, region map, playground, settings, all six engines, boss, reward, collection, and records render from real payloads', async () => {
  const vite = await createServer({ appType: 'custom', logLevel: 'silent', server: { middlewareMode: true } })
  try {
    const adventure = await vite.ssrLoadModule('/src/Adventure.jsx')
    const games = await vite.ssrLoadModule('/src/Games.jsx')
    const playground = await vite.ssrLoadModule('/src/Playground.jsx')
    const progress = emptyProgress()
    const noOp = () => {}

    const world = renderToStaticMarkup(React.createElement(adventure.WorldAtlas, {
      progress,
      onRegion: noOp,
      onPlayground: noOp,
      onCollection: noOp,
      onRecords: noOp,
      onSettings: noOp,
    }))
    assert.ok(world.includes('月亮听一听'))
    assert.equal((world.match(/class="world-region/g) || []).length, 5)
    assert.ok(world.includes('播放风铃谷语音介绍'))
    assert.ok(world.includes('打开拼读琴台'))

    const map = renderToStaticMarkup(React.createElement(adventure.AdventureMap, {
      progress,
      onStart: noOp,
      onResume: noOp,
      onWorld: noOp,
      onPlayground: noOp,
      onCollection: noOp,
      onRecords: noOp,
      onSettings: noOp,
    }))
    assert.ok(map.includes('月亮听一听'))
    assert.equal((map.match(/class="map-node/g) || []).length, 7)
    assert.ok(map.includes('播放第 1 站语音提示'))
    assert.ok(map.includes('直接开玩第 1 站'))
    const mapScrollerEnd = map.indexOf('</section></div>', map.indexOf('class="map-scroll"'))
    assert.ok(map.indexOf('class="map-copy"') > mapScrollerEnd, 'map controls must stay outside the horizontally scrolling panorama')

    const playgroundMarkup = renderToStaticMarkup(React.createElement(playground.PlaygroundScreen, {
      onBack: noOp,
    }))
    assert.ok(playgroundMarkup.includes('拼读琴台'))
    assert.ok(playgroundMarkup.includes('播放琴台语音提示'))
    assert.ok(playgroundMarkup.includes('独韵成音'))
    assert.ok(playgroundMarkup.includes('选声调'))
    assert.ok(!playgroundMarkup.includes('零声母'))

    const settings = renderToStaticMarkup(React.createElement(adventure.SettingsDialog, {
      progress,
      onSettings: noOp,
      onDifficulty: noOp,
      onNextTrack: noOp,
      onClose: noOp,
    }))
    assert.ok(settings.includes('背景音乐'))
    assert.ok(settings.includes('学习语音'))
    assert.ok(settings.includes('词语、音效和玩法提示'))

    const arcadeRun = createAdventureRun(progress, { nodeIndex: 0, seed: 321, now: '2026-07-16T12:00:00.000Z' })
    assert.equal(arcadeRun.stage, 'challenge')
    const challengeMarkup = renderToStaticMarkup(React.createElement(adventure.AdventureExperience, {
      run: arcadeRun,
      onDispatch: noOp,
      onExit: noOp,
    }))
    assert.ok(challengeMarkup.includes('释放技能'))
    assert.ok(challengeMarkup.includes('播放玩法语音提示'))

    const bossRun = createAdventureRun({
      ...progress,
      adventure: { ...progress.adventure, regions: { ...progress.adventure.regions, 'wind-chime-valley': { completedNodes: 6 } } },
    }, { nodeIndex: 6, seed: 77, now: '2026-07-16T12:00:00.000Z' })
    const bossMarkup = renderToStaticMarkup(React.createElement(adventure.AdventureExperience, {
      run: { ...bossRun, stage: 'boss' },
      onDispatch: noOp,
      onExit: noOp,
    }))
    assert.ok(bossMarkup.includes('区域主器唤醒战'))
    assert.ok(bossMarkup.includes('播放首领战语音提示'))

    const rewardMarkup = renderToStaticMarkup(React.createElement(adventure.RewardScreen, {
      run: arcadeRun,
      reward: {
        earned: true,
        regionId: 'wind-chime-valley',
        regionCompletedNodes: 1,
        stars: 3,
        maxCombo: 3,
        nextNodeIndex: 1,
        unlockedMemories: ['first-ring'],
        discovery: null,
      },
      onNextNode: noOp,
      onMap: noOp,
      onReplay: noOp,
    }))
    assert.ok(rewardMarkup.includes('播放奖励语音'))
    assert.ok(rewardMarkup.includes('获得 3 颗星'))
    assert.ok(rewardMarkup.includes('直接挑战第 2 站'))
    assert.ok(rewardMarkup.includes('播放音芽的记忆'))

    const collection = renderToStaticMarkup(React.createElement(adventure.CollectionScreen, {
      progress: { ...progress, mastery: { yue4: {} } },
      onBack: noOp,
    }))
    assert.ok(collection.includes('整体认读'))
    assert.ok(collection.includes('故事与记忆'))
    assert.ok(!collection.includes('零声母'))

    const records = renderToStaticMarkup(React.createElement(adventure.RecordsScreen, {
      progress,
      onBack: noOp,
    }))
    assert.ok(records.includes('六类核心玩法'))
    assert.ok(records.includes('累计星印'))

    assert.equal(GAME_IDS.length, 6)
    GAME_IDS.forEach((game, index) => {
      const challenge = createChallenge({
        nodeIndex: index % 7,
        game,
        difficulty: 'bridge',
        seed: 500 + index,
        sequence: index % 3,
        now: '2026-07-16T12:00:00.000Z',
      })
      const markup = renderToStaticMarkup(React.createElement(games.GameShell, {
        challenge: { ...challenge, companionId: 'yinya' },
        combo: 2,
        skillCharges: 1,
        onUseSkill: noOp,
        onComplete: noOp,
      }))
      assert.ok(markup.includes(GAME_FAMILIES[game].name), game)
      assert.ok(markup.includes('播放玩法语音提示'), game)
      assert.ok(markup.includes('播放答题反馈'), game)
      assert.ok(markup.includes('action-pictograms'), game)
      assert.ok(markup.includes('连击 x2'), game)
      if (game === 'sky-kite') {
        assert.ok(markup.includes('kite-sky-canvas'))
        assert.ok(markup.includes('viewBox="0 0 100 100"'))
      }
      if (game === 'lotus-crossing') assert.ok(markup.includes('river-crossing-grid'))
      if (game === 'type-forge') assert.ok(markup.includes('试听当前拼读'))
      if (game === 'bamboo-beat') assert.ok(markup.includes('敲竹鼓'))
      if (game === 'script-restorer') assert.ok(markup.includes('tone-hat-palette'))
      if (game === 'mist-seeker') {
        assert.ok(markup.includes('mist-cloud-grid'))
        assert.ok(markup.includes('mist-clue-banner'))
        assert.ok(markup.includes('听题目线索'))
        assert.ok(markup.includes('听示范：'))
      }
    })

    const moonWholeForge = {
      id: 'moon-type-forge',
      game: 'type-forge',
      targetId: 'yue4',
      optionIds: ['ba1', 'deng1', 'jiao3'],
      nodeIndex: 1,
      seed: 804,
      companionId: 'yinya',
      waves: [{ id: 'forge-w1', targetId: 'yue4', mode: 'whole', optionIds: ['yue4', 'yi1', 'wu1', 'yu2'] }],
    }
    const moonMarkup = renderToStaticMarkup(React.createElement(games.GameShell, {
      challenge: moonWholeForge,
      onComplete: noOp,
    }))
    assert.ok(moonMarkup.includes('找到整体认读音节'))
    assert.ok(moonMarkup.includes('yuè'))
    assert.ok(!moonMarkup.includes('>零<'))
    assert.ok(!moonMarkup.includes('零声母'))

    const boss = createBossChallenge({ regionId: 'wind-chime-valley', nodeIndex: 6, seed: 792, now: '2026-07-16T12:00:00.000Z' })
    const directBoss = renderToStaticMarkup(React.createElement(games.BossResonanceGame, {
      boss,
      companionId: 'yinya',
      combo: 3,
      skillCharges: 2,
      onUseSkill: noOp,
      onComplete: noOp,
    }))
    assert.ok(directBoss.includes('七音主铃'))
    assert.ok(directBoss.includes('第一重封印'))
  } finally {
    await vite.close()
  }
})
