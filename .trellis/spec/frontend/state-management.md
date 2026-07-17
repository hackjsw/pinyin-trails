# State Management

The application is local-first and reducer-driven. Browser storage is an external trust boundary, not an internal object cache.

## Persistent Progress

The top-level progress document has an explicit version and owns:

- learner profile and settings;
- completed map nodes and permanent reveal state;
- active serializable run;
- sessions and per-item mastery;
- discoveries, companion growth, memories, and story choices.

`normalizeProgress(raw)` is the only entry from stored JSON. It must:

- return a complete default for missing or malformed input;
- clamp numeric ranges and filter unknown IDs;
- preserve a valid active run without rerolling its seed or challenge plan;
- migrate old versions exactly once and be idempotent;
- cap unbounded history arrays.

## Adventure State Machine

`createAdventureRun(progress, options)` materializes the node, story content ID, choice points, three distinct challenges, seeds, companion effects, and replay/mainline status.

`adventureReducer(run, action)` is the only run transition table. Every action checks the current stage and challenge ID; invalid or stale actions return the original run. The run remains JSON-serializable.

Suggested stages:

```text
story -> choice -> challenge -> interlude -> challenge -> interlude
      -> challenge -> synthesis -> reward
```

The synthesis challenge recombines two or three known mechanics rather than inventing another game family.

## Single Completion Event

Only `completeJourney(progress, run, completedAt)` may write a finished mainline run into progress. It atomically:

- appends normalized sessions;
- updates mastery and next-review dates;
- advances one map node only when the run can earn progress;
- records discoveries, choices, and companion growth;
- clears the active run and returns a reward summary.

The finalizer rejects an already-recorded run ID. Retry and replay sessions may update mastery and history but cannot grant the same map progress or discovery twice.

## Ephemeral State

Screen selection, open dialogs, current drag coordinates, temporary feedback, and audio element instances remain outside persistent progress. A refresh may return to the active run stage, but it need not restore a pointer halfway through a gesture.

## Scenario: Persisted Run and Completion Boundary

### 1. Scope / Trigger

This contract applies whenever a task changes the progress document, challenge payload, reducer action, replay behavior, or completion result. The concrete implementation is in `src/domain/adventure.js`, with integration in `src/App.jsx`.

### 2. Signatures

```js
normalizeProgress(value) -> Progress
adventureReducer(run, action) -> Run
completeJourney(progress, rewardRun, completedAt?) -> { progress, reward }
```

`App.dispatchAdventure(action)` is the only React integration that calls the reducer and finalizer.

### 3. Contracts

- `normalizeProgress` accepts unknown JSON and always returns `version: 1`.
- A restorable `activeRun` must reference a known scene, valid stage, exactly three valid challenges, and one three-phase synthesis.
- Each challenge must use a `GAME_IDS` value, a known pinyin target, the run's node index, and valid game-specific references (`spellingCaseId` or `wordId`).
- `complete-challenge` requires both the expected challenge ID and game ID.
- `complete-synthesis` requires the synthesis ID and `game: 'synthesis'`.
- `completeJourney` accepts only `stage: 'reward'` for the currently persisted active run ID. A completed run ID remains an idempotency key.
- The finalizer clears `activeRun`, appends at most four session records, updates mastery, and advances at most one node in one immutable result.

### 4. Validation and Error Matrix

| Condition | Required behavior |
| --- | --- |
| Missing/malformed progress | Return `emptyProgress()` shape |
| Unknown scene, game, target, word, or spelling case in active run | Drop `activeRun`; keep other normalized progress |
| Stale stage, challenge ID, or game in reducer action | Return the identical run object |
| Reward run ID differs from persisted active run | Return normalized progress with `reward: null` |
| Run ID already appears in `completedRunIds` | Clear stale active run and return `duplicate: true`; do not append sessions or advance |
| Replay completes successfully | Append learning history, increment replay count, never advance `completedNodes` |

### 5. Good / Base / Bad Cases

- Good: a materialized run survives `JSON.stringify` -> `JSON.parse` -> `normalizeProgress` without changing seeds or challenges.
- Base: absent storage returns a fresh seven-node progress document and default media settings.
- Bad: an otherwise plausible stored run containing `game: 'unknown-game'` is rejected before React can select a component.

### 6. Tests Required

`src/domain/adventure.test.js` must assert:

- malformed normalization and idempotence;
- active-run round trip;
- unknown-game rejection;
- stage, challenge ID, and game guards;
- active-run identity at finalization;
- duplicate completion and replay behavior.

### 7. Wrong vs Correct

```js
// Wrong: an arbitrary reward-shaped object can mutate progress.
completeJourney(progress, incomingRun)

// Correct: persist the reducer-owned run first; the finalizer verifies its ID.
const withActiveRun = storeActiveRun(progress, rewardRun)
completeJourney(withActiveRun, rewardRun, completedAt)
```
