# Component Guidelines

React is the view layer. The pure domain modules decide what a run contains and which transition follows an action.

## Component Contracts

- `App` coordinates screens, persistence, settings, and the single journey-completion path.
- `Adventure` renders the current map, story stage, challenge stage, reward, collection, and records views from serializable state.
- `Games` selects a game view by `challenge.game`; each game receives a complete challenge and emits one normalized result through `onComplete`.
- Keep transient interaction state local: drag position, current tile, temporary feedback, and focus state do not belong in persisted progress.
- Prevent duplicate completion at both the component boundary and the domain finalizer. A game must call `onComplete` once.

Example result boundary:

```js
onComplete({
  challengeId,
  game,
  correct,
  attempts,
  mistakes,
  durationMs,
  itemResults,
})
```

## Layout and Interaction

- The first screen is the operable adventure map, not onboarding or marketing copy.
- Fixed boards, tone tracks, syllable slots, status bars, and toolbars need explicit responsive dimensions so feedback cannot shift the layout.
- A multi-phase child interaction must name the action available now. Do not add a phase that only asks the learner to repeat a mechanical gesture after the learning decision is already complete.
- Sequential interactions enable only the next valid control. For example, a listening challenge keeps answer routes disabled until pronunciation is requested, then replaces the chosen route with its result animation instead of leaving unrelated controls active.
- SVG paths and overlaid points or animated objects must use one `100 x 100` coordinate system: render the path with `viewBox="0 0 100 100"` and derive percentage positions from the same source coordinates.
- Cards have at most `8px` radius. Do not nest cards or wrap whole page sections in floating cards.
- Use `lucide-react` icons for familiar tools. Icon-only controls require `aria-label` and a visible focus state; unfamiliar icons also need a tooltip.
- Use semantic buttons for actions and native range/checkbox controls for volume and binary settings.
- Chinese body text uses `letter-spacing: 0` and must wrap without clipping or horizontal page overflow.

## Accessibility

- Every game must be operable by pointer and keyboard; drag interactions require a tap/click alternative.
- Announce answer feedback with a stable `aria-live` region that does not resize the game board.
- Honor both the saved reduced-motion setting and `prefers-reduced-motion`.
- Do not encode correctness only by color. Pair color with shape, icon, text, or motion.
- Browser-check geometric interactions with screenshots at desktop, portrait, and short-landscape sizes. Capture the moving object on the path and verify its start, intermediate, and end positions use the same geometry as the visible line.

## Scenario: Pre-Reader Child Flow

### 1. Scope / Trigger

This contract applies to every child-facing map action, story line, story choice, interlude, game prompt, answer feedback, synthesis phase, and reward. Collection, records, and settings are parent-facing and may remain text-led.

### 2. Signatures

```jsx
<NarrationButton cue="game-initial-search" text={fallbackText} auto />
speakNarration(cueId, fallbackText) -> boolean
```

### 3. Contracts

- A child can discover and complete the next action without reading the visible instruction.
- Visible text remains for adults and assistive technology, but a familiar circular speaker control exposes the same action in audio.
- Stage-entry narration uses a stable local cue. Browser `SpeechSynthesis` is fallback only and cannot be the sole path.
- Story choices separate audition from selection: the speaker button plays the option and never dispatches `choose-story`; the adjacent arrow button selects it.
- Game headers show the ordered ear -> eye -> pointer pictograms. Answer content such as `b`, `ao`, or `bā` remains visible learning material.
- Wrong and correct answers use both a state icon and bundled `feedback-retry` / `feedback-correct` audio. Replaying target pronunciation must not be cancelled by an unrelated feedback narration effect.
- The existing `pronunciationEnabled` and `pronunciationVolume` settings control target words, story narration, instructions, and feedback together under the parent-facing label `学习语音`.

### 4. Validation and Error Matrix

| Condition | Required behavior |
| --- | --- |
| Known narration cue | Play `/assets/narration/<cue>.mp3` at learning-voice volume |
| Bundled file fails and browser speech exists | Cancel stale playback and speak the fallback Chinese text |
| Cue is unknown | Use fallback text through browser speech; never construct an untracked file path |
| Learning voice disabled | Stop active word/narration audio and return without playback |
| Child auditions a story option | Stay on the choice stage until the separate selection button is pressed |

### 5. Good / Base / Bad Cases

- Good: entering a game automatically requests its local instruction MP3; the child sees ear -> eye -> pointer and can replay the prompt from the large speaker.
- Base: an adult can still read every story and instruction with learning voice disabled.
- Bad: adding a new child-facing text prompt with no cue, relying only on device TTS, or making an option speaker also submit the choice.

### 6. Tests Required

- `src/audio/pronunciationAudio.test.js` asserts bundled narration wins over browser speech and respects enabled/volume settings.
- `src/assets.test.js` asserts every narration cue has a unique ID, local MP3, and bounded file size.
- `src/uiRender.test.js` asserts speaker controls exist on map, story, choice, interlude, all eight games, synthesis, and reward; each story option has a separate audition control.
- Browser checks confirm actual `/assets/narration/*.mp3` requests, audition without navigation, automatic retry/correct feedback, and no overflow at desktop, portrait, and short landscape.

### 7. Wrong vs Correct

```jsx
// Wrong: short text is still unreadable to a pre-reader.
<h1>找到开头的声母</h1>

// Correct: local audio and pictograms make text optional.
<NarrationButton cue="game-initial-search" text="找到开头的声母" auto />
<ActionPictograms />
```

## Scenario: Story-Integrated Chapter Flow

### 1. Scope / Trigger

This contract applies whenever a Wind Chime Valley story record, child choice, normal challenge, synthesis phase, interlude, reward, or its narration cue changes.

### 2. Signatures

```js
{
  lines: StoryLine[4],
  choice: { options: Array<{ id, label, echo, payoff }> },
  missions: StoryBeat[3],
  interludes: StoryBeat[2],
  synthesis: { title, beats: string[3], success },
  outro,
}

<GameShell challenge={{ ...challenge, storyMission }} />
<SynthesisGame challenge={{ ...synthesis, storyFinale }} />
```

### 3. Contracts

- Every mainline node has four opening dialogue beats, one two-option child choice, three story missions, two interludes, a three-beat synthesis finale, and one forward-looking outro.
- The three normal games are actions inside the chapter. `AdventureExperience` derives `storyMission` from the current scene and challenge index; no second story state is persisted in the challenge payload.
- Each synthesis phase exposes the current finale beat and its own stable `synthesis-story-<scene>-<index>` narration cue.
- A choice changes both the first interlude through `echo` and the reward through `payoff`. The main reward narration and choice payoff narration remain separate so each audio file stays short enough for a child to follow.
- Story enrichment must not add another blocking stage between games. Children hear the mission automatically and continue through the existing answer controls.
- Journey stage changes, synthesis phase changes, and reward entry reset window scroll to the top. In short landscape, story body copy may be visually condensed, but the story title and narration control remain visible and all lower controls remain vertically reachable.

### 4. Validation and Error Matrix

| Condition | Required behavior |
| --- | --- |
| Story lacks 4 lines, 3 missions, 2 interludes, or 3 finale beats | `storyContent.test.js` fails with the scene ID |
| Story mission cue is missing | Narration catalog/asset tests fail before deployment |
| Persisted run was created before story copy expanded | Keep its materialized learning plan; derive current mission copy by scene and challenge index |
| Reward has a valid selected option | Show its payoff with a separate replayable speaker button |
| Short-landscape transition starts while the previous screen was scrolled | New stage starts at `window.scrollY === 0` |
| Story or payoff makes a panel taller than the viewport | Keep vertical scrolling; never introduce horizontal page overflow or clip the top of the content |

### 5. Good / Base / Bad Cases

- Good: the first node introduces the missing-bell mystery, turns all three game families into recovery actions, advances the clue between games, and pays off the chosen approach at the reward.
- Base: a replay still uses one commission opening, then receives the same story-integrated mission and synthesis framing without advancing the mainline.
- Bad: adding more opening paragraphs while leaving all games generic, auto-playing two long reward narrations at once, or entering a new stage at the previous screen's scroll position.

### 6. Tests Required

- `src/content/storyContent.test.js` validates chapter cardinality, minimum meaningful copy, payoff fields, and all story narration cue IDs.
- `src/uiRender.test.js` renders a story mission, synthesis finale, reward payoff, and memory speaker from real domain payloads.
- Browser acceptance completes one node and observes opening 1/4 through 4/4, both interludes, mission 1/3 through 3/3, finale 1/3 through 3/3, and the selected payoff.
- Desktop, `390x844`, and `844x390` checks assert no horizontal overflow; short landscape also asserts each stage starts at the top and can scroll to all actions.

### 7. Wrong vs Correct

```jsx
// Wrong: learning and story are separate experiences.
<GameShell challenge={challenge} />

// Correct: the same challenge carries a derived, non-persisted story frame.
<GameShell challenge={{ ...challenge, storyMission }} />
```

## Avoid

- Calling `localStorage`, `Math.random`, or `pinyin-pro` from a view.
- Showing a correct path or target before the learner acts.
- Large instruction panels. Prompts should be short, in-world, and adjacent to the current action.
- Shared decorative CSS classes that set host layout properties such as `position`, `display`, width, or height.
