# Pinyin Domain and Training

Pinyin correctness is core domain logic. `src/content/pinyinContent.js` is the reviewed fact source; `src/domain/pinyinRules.js` owns normalization and legality.

## Orthography

Tests and implementations must explicitly cover:

- `u:` and `v` input normalization to `u` with diaeresis where appropriate;
- `j/q/x` written forms that omit the two dots while retaining the correct final identity;
- zero-initial `y/w` spellings;
- tone placement for multi-letter finals, including `iu` and `ui`;
- neutral tone, apostrophes, and whole-syllable recognition forms;
- polyphonic characters only in an unambiguous word or sentence context.

Feedback names the standard answer and one useful distinguishing cue. It never labels a child's accent or speech as defective.

## Scenario: Whole and Zero-Initial Item Routing

### 1. Scope / Trigger

This contract applies whenever a game schedules or renders an item whose `whole` flag is true or whose authored `initial` is empty. These are valid domain facts, but `零` / `零声母` is not a learner-facing choice for the 5-7 audience.

### 2. Signatures

```js
canAssemblePinyinParts(item) -> boolean
createChallenge({ game, ... }) -> Challenge
```

### 3. Contracts

- `canAssemblePinyinParts(item)` returns true only when `item.initial` is non-empty and `item.whole !== true`.
- `syllable-build` targets and distractors must all satisfy `canAssemblePinyinParts`.
- `initial-search` targets and distractors must have a non-empty authored initial.
- A persisted legacy challenge containing `yue4`, another whole-syllable item, or a zero-initial `y/w` spelling remains playable: the view presents complete marked syllables instead of a fake `零` initial.
- Collection metadata labels these records `整体认读` or `完整音节`; it never displays `零声母`.

### 4. Validation and Error Matrix

| Item / condition | Required behavior |
| --- | --- |
| `yue4`: `whole: true`, empty initial | Render whole-syllable recognition choices including `yuè` |
| `wan1`: non-whole, empty initial | Render complete-syllable choices; do not split into a zero initial |
| `xue2`: non-whole, initial `x` | Allow normal `x + üe + tone` assembly |
| Whole or zero-initial distractor in an old payload | Filter it out of part racks and initial buttons |

### 5. Good / Base / Bad Cases

- Good: `月亮` asks the learner to choose the complete `yuè` and explains that `月` is an overall-recognition syllable.
- Base: an ordinary `bai2` challenge still assembles `b + ai + 2 声`.
- Bad: rendering `零`, `零声母`, or `∅` as if it were one of the taught consonant initials.

### 6. Tests Required

- `src/domain/pinyinRules.test.js` asserts whole and empty-initial items cannot enter part assembly.
- `src/domain/training.test.js` samples every scene and asserts assembly and initial-search targets/options satisfy their eligibility rules.
- `src/uiRender.test.js` renders legacy `yue4` assembly and initial-search payloads, asserts `yuè` remains playable, and rejects learner-facing zero-initial labels.

### 7. Wrong vs Correct

```js
// Wrong: expose a linguistic placeholder as a child's answer.
const initial = item.initial || '零声母'

// Correct: route the item to a complete-form recognition interaction.
const useParts = canAssemblePinyinParts(item)
```

## Challenge Rotation

The catalog has exactly eight game families. A normal journey uses three distinct families. The scheduler is deterministic for a saved seed and must satisfy:

- any three consecutive mainline journeys cover all eight families;
- adjacent journeys do not have the same three-family set;
- due reviews, recent errors, and confusion groups receive higher priority;
- repeat content changes mechanic, distractors, layout, or story context;
- difficulty changes content or rules, not only a shorter timer.

## Results and Mastery

All games emit one result shape. `itemResults` identifies each attempted content item and whether the first response was correct. Mastery records accuracy, response time, streak, recent mistakes, confusion IDs, last seen, and next review.

Mastery updates are pure and time is injected into the function. Tests use fixed timestamps. Parent summaries derive from mastery and recent sessions; they do not mutate it.

## Completion Tests

- A correct answer advances the current game but not the map node.
- Three game results enter the synthesis stage.
- The synthesis result permits one final journey completion.
- Stale or duplicate completion events cannot advance progress twice.
- Replay updates review history without advancing the seven-node mainline.
