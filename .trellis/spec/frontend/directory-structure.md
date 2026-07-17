# Directory Structure

Keep the application small and ownership-driven. Do not create generic `utils`, `services`, or component-library folders without multiple concrete consumers.

```text
src/
  App.jsx                         screen coordination and persistence
  Adventure.jsx                   map, story, reward, records navigation
  Games.jsx                       gameplay router and game views
  NarrationButton.jsx             shared child-facing narration control
  gameFeedback.js                 learner-facing game feedback formatting
  content/
    narrationContent.js           stable local narration cue IDs and text
    pinyinContent.js              reviewed learning facts
    storyContent.js               Wind Chime Valley story and replay events
    sceneContent.js               seven map nodes and asset coordinates
  domain/
    pinyinRules.js                normalization, tone marks, legal syllables
    training.js                   challenge scheduling and result contract
    adventure.js                  serializable run reducer and finalization
    mastery.js                    spaced review and parent summaries
  audio/
    ambientAudio.js               BGM singleton and lifecycle
    pronunciationAudio.js         bundled pronunciation with speech fallback
  styles.css                      tokens, layouts, map masks, responsive rules
  *.test.js or **/*.test.js       tests beside the owned module
public/
  assets/narration/               bundled story, instruction, and feedback MP3
  assets/maps/                    full panorama and alpha reveal masks
  assets/characters/              companion poses
  assets/words/                   inspected word illustrations
  assets/audio/                   licensed music, pronunciation, credits
  _redirects                      Cloudflare Pages SPA fallback if routing needs it
```

`scripts/generate_narration.mjs` regenerates every bundled narration file from `narrationContent.js`; JSX must not invent an untracked narration path.

## Ownership Rules

- Content modules contain declarative reviewed data, never state transitions.
- Domain modules are pure and browser-independent wherever practical.
- React components render state and dispatch actions; they do not decide mastery, rewards, legality, or progression.
- Audio modules own browser audio objects and cleanup. Components only call their public controls.
- Asset paths live with the content record or audio catalog that consumes them, not duplicated in JSX and CSS.
- Tests target the source module that owns the invariant.

## Avoid

- Business rules embedded in click handlers.
- Runtime random selection inside render.
- A second persistent store outside the versioned progress document, except independent media preferences with their own versioned key.
- Copying a component per map node; nodes are content records consumed by shared views.
