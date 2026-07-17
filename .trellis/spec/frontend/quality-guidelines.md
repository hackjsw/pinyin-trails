# Quality Guidelines

Quality effort follows the highest-risk contracts: pinyin facts, persistence, deterministic scheduling, progression finalization, asset references, audio lifecycle, and fixed-format responsive layouts.

## Required Commands

```powershell
npm test
npm run lint
npm run build
```

All three must pass before completion. Do not suppress lint failures or weaken assertions to obtain a green run.

## Unit Tests

Cover at minimum:

- pinyin normalization, legal syllables, tone placement, and content references;
- progress defaulting, migration, idempotence, caps, and active-run preservation;
- deterministic run creation and three-journey game-family coverage;
- reducer stage guards, retry, replay, and duplicate completion;
- mastery scheduling with fixed time;
- audio preference normalization and catalog asset existence;
- map node and mask references.

Prefer behavior assertions over snapshots. A test must fail if the feature it claims to protect is removed.

## Browser Verification

Use a real browser at desktop, `390x844`, and `844x390`. Verify:

- no horizontal page overflow, clipped text, or overlapping controls;
- map nodes and reveal centers align with the panorama crop;
- story choices and bottom actions remain visible;
- all eight game families can be completed by pointer and keyboard/tap alternative;
- every child-facing stage exposes a speaker control and an icon-led next action;
- every node exposes four opening beats, three in-game story missions, two interludes, three synthesis story beats, and a choice payoff at reward;
- entering a story/game and answering wrong/correct produces observed `/assets/narration/*.mp3` requests rather than relying only on browser speech;
- auditioning a story choice does not dispatch the choice or advance the stage;
- reduced motion keeps state changes understandable;
- refresh resumes a materialized active run;
- BGM begins after gesture and remains independent from pronunciation;
- the seven-day chart stays inside its panel with 50 sessions on one day.
- stage and synthesis transitions reset to the top in short landscape, while all content remains vertically reachable.

Charts normalize values against the visible peak and place bars in a fixed-height, overflow-hidden plotting area with `max-height: 100%` on data marks.

## CSS Ownership

Shared visual classes may set colors, textures, and stacking context, but the host component owns `position`, display mode, and dimensions. This prevents equal-specificity cascade changes from collapsing full-screen scenes.

## Asset Checks

- No missing runtime paths or external hotlinks.
- No final temporary art blocks or blank primary images.
- Runtime image budgets are enforced in tests.
- Audio credits cover every shipped music track.
