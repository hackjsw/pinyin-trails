# Technical Design

## Architecture

The application is a static React SPA. Content and pure domain functions form the source of truth; `App` coordinates persistence and screen selection; view modules render a serializable adventure run; audio modules own browser media lifecycles.

```text
content records -> pinyin/training/adventure/mastery pure functions
               -> App coordination and one persistence boundary
               -> Adventure and Games views
               -> localStorage + local bitmap/audio assets
               -> Vite dist -> Cloudflare Pages
```

No server, router library, or external state store is needed for the first region.

## Module Boundaries

- `src/content/pinyinContent.js`: reviewed pinyin facts and examples.
- `src/content/storyContent.js`: original story segments, choices, replay events, companion memories.
- `src/content/sceneContent.js`: seven nodes, map coordinates, reveal centers, discoveries, assets.
- `src/domain/pinyinRules.js`: normalization, tone placement, syllable legality, content validation.
- `src/domain/training.js`: deterministic challenge planning, eight-family rotation, unified results.
- `src/domain/adventure.js`: progress normalization, run creation, reducer, completion finalization.
- `src/domain/mastery.js`: pure mastery scheduling and parent summaries.
- `src/audio/ambientAudio.js`: one BGM player, track switching, fades, visibility lifecycle.
- `src/audio/pronunciationAudio.js`: local pronunciation catalog and speech fallback.
- `src/Adventure.jsx`: map, story, synthesis/reward, collection, and records screens.
- `src/Games.jsx`: game router and the eight interaction views.
- `src/App.jsx`: loading/saving, screen coordination, settings, and complete-journey integration.

## Core Data Models

### Pinyin item

```js
{
  id: 'qiao2',
  hanzi: '桥',
  word: '小桥',
  numbered: 'qiao2',
  marked: 'qiáo',
  initial: 'q',
  final: 'iao',
  tone: 2,
  grade: 'bridge',
  whole: false,
  confusions: ['jiao3', 'qiu2'],
  image: '/assets/words/bridge.webp',
  audio: '/assets/pronunciation/qiao2.ogg'
}
```

Runtime answers come from this record. `pinyin-pro` checks the authored catalog during tests but does not generate answers during play.

### Scene node

```js
{
  id: 'echo-gate',
  order: 0,
  title: '回声门',
  point: { desktop: [18, 61], portrait: [27, 64], landscape: [16, 58] },
  reveal: { desktop: [18, 58], portrait: [26, 60], landscape: [17, 56] },
  storyId: 'valley-01',
  discoveryId: 'clear-bell',
  focus: ['b', 'p', 'm', 'f']
}
```

Coordinates are percentages of the same panorama and are calibrated separately for crop modes.

### Challenge and result

```js
{
  id,
  game,
  seed,
  itemIds,
  variant,
  difficulty,
  assist
}

{
  challengeId,
  game,
  correct,
  attempts,
  mistakes,
  durationMs,
  itemResults: [{ itemId, correctFirstTry, attempts, durationMs }]
}
```

Games do not calculate map rewards or mutate mastery.

### Persisted progress

```js
{
  version: 1,
  profile: { difficulty: 'bridge' },
  settings: { reducedMotion, bgmEnabled, bgmVolume, pronunciationEnabled, pronunciationVolume },
  adventure: {
    completedNodes,
    activeRun,
    completedRunIds,
    choices,
    discoveries,
    companion: { level, memories, assistedItems },
    replayCounts
  },
  mastery: { [itemId]: { attempts, correct, streak, recentMistakes, lastSeenAt, nextReviewAt } },
  sessions: []
}
```

`normalizeProgress` filters IDs against current catalogs, clamps settings, caps sessions, and is idempotent.

## State Machine

```text
map
  -> story-intro
  -> story-choice
  -> game (0)
  -> interlude
  -> game (1)
  -> interlude
  -> game (2)
  -> synthesis (2-3 short phases using known families)
  -> reward
  -> map
```

`createAdventureRun` materializes all content IDs, challenge seeds, family order, story variant, and companion assist. The reducer accepts only actions valid for the current `stage` and expected challenge ID. A saved run can be restored without calling the planner again.

Mainline completion calls `completeJourney` once. The run ID is added to `completedRunIds` in the same immutable update that advances the node. Retry keeps the same run and challenge plan. Replay sets `canEarnProgress: false`, selects deterministic alternate story content, and may still update mastery and memories.

## Game Rotation

The seven node base plans are authored as deterministic three-family sets, while item selection inside each family is adaptive:

| Node | Families |
| --- | --- |
| 1 | initial search, final matching, tone tracing |
| 2 | syllable assembly, listening stones, picture search |
| 3 | spelling repair, word formation, initial search |
| 4 | final matching, tone tracing, syllable assembly |
| 5 | listening stones, picture search, spelling repair |
| 6 | word formation, initial search, tone tracing |
| 7 | syllable assembly, final matching, word formation |

Every rolling three-node window covers all eight. Adaptive scoring ranks candidate items by due status, recent mistakes, confusion relevance, and unseen status, then uses the saved seed to break ties.

## Story Integration

`storyContent.js` owns one complete chapter shape per scene: four dialogue lines, two choice options with immediate `echo` and later `payoff`, three normal-game missions, two interludes, a three-beat synthesis finale, and an outro. These records are declarative and are not copied into persisted runs.

`AdventureExperience` derives a transient `storyMission` for the current challenge and `storyFinale` for synthesis. `GameFrame` and `SynthesisGame` render and narrate that context inside their existing interaction surfaces, so richer story does not create extra blocking stages or alter completion rules. Stage changes and synthesis phase changes reset the page scroll to the top; `RewardScreen` does the same on entry so short-landscape users do not land below the chapter title.

The reward auto-plays the chapter outro. The selected option's payoff and any companion memory use separate replayable narration buttons, preventing simultaneous audio and keeping each bundled MP3 within 120 KB.

## Map Restoration

The map view stacks:

1. the panorama rendered grayscale;
2. one color panorama layer per completed node, each clipped by a local irregular alpha WebP mask positioned from calibrated reveal coordinates;
3. a full color panorama layer for the final center-out animation;
4. map nodes and the active companion.

Completed reveal layers remain mounted. The final state removes masking only after node seven. `prefers-reduced-motion` skips animated mask expansion but preserves color.

## Audio

`ambientAudio` owns a single `Audio` element, unlock flag, active track, fade timer, and visibility listener. It never conflates pronunciation settings. Track files are local and credited.

`pronunciationAudio` maps reviewed item IDs to local audio when present. It cancels stale playback before starting another item and falls back to `speechSynthesis` only when the bundled file cannot load.

`narrationContent` owns stable local cues for pre-reader story, instruction, choice, and feedback audio. `NarrationButton` is the shared child-facing control; `pronunciationAudio` plays the bundled cue first and uses browser speech only as a fallback. The same enabled/volume setting owns both target pronunciation and learning narration.

## Cloudflare Pages

Vite emits `dist/`; `wrangler.toml` declares the project and `pages_build_output_dir = "dist"`. The app uses no required environment variables or server endpoint. Remote deployment is deliberately outside this implementation task.

## Trade-offs

- JavaScript plus runtime validation is chosen because storage and content are runtime boundaries; a TypeScript migration would not remove those checks.
- One static region reduces content breadth while keeping all core systems real and extensible.
- Authored family rotation guarantees coverage; adaptive logic operates within the family plan, avoiding an opaque scheduler that could violate coverage.
- Local-first persistence intentionally does not support multiple children or cross-device sync.

## Rollback Shape

Application code and generated assets are additive in this new repository. If an asset or audio integration fails validation, retain the pure domain/UI implementation and replace only the affected catalog entry; do not weaken content or path checks. Remote Cloudflare state is not touched.
