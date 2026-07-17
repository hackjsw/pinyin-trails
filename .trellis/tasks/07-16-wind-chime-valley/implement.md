# Implementation Plan

## 1. Project Foundation

- [x] Create the Vite React JavaScript project, ESLint config, Node test script, Cloudflare Pages config, and local asset directories.
- [x] Install React, Lucide, `pinyin-pro`, Vite, and lint dependencies.
- [x] Verify a minimal `npm test`, `npm run lint`, and `npm run build` path.

Validation: dependency install succeeds; Vite builds `dist/`; no server runtime is present.

## 2. Domain and Content First

- [x] Author the first-region pinyin catalog and validators.
- [x] Implement tone placement, normalization, legal syllables, and the structured content cross-check.
- [x] Implement deterministic family rotation, adaptive item ranking, and challenge/result contracts.
- [x] Implement mastery updates, review dates, seven-day summaries, and bounded chart data.
- [x] Implement default/normalize progress, materialized run creation, reducer transitions, replay/retry/resume, and duplicate-safe completion.
- [x] Add unit tests for every acceptance-critical invariant before connecting React.

Validation: `npm test`; fixed seeds and timestamps produce stable deep-equal results; malformed progress cannot crash.

## 3. Original Art and Audio Assets

- [x] Write `docs/art-direction.md` with the independent character sheet and prompt template.
- [x] Generate and review an original Wind Chime Valley panorama, active companion poses, and representative word/story imagery.
- [x] Optimize accepted images to WebP and generate seven irregular alpha reveal masks.
- [x] Create or acquire three clearly licensed local instrumental BGM tracks and write `public/assets/audio/CREDITS.txt`.
- [x] Add core pronunciation files where practical and preserve an explicit speech fallback.
- [x] Test every referenced asset path and size budget.

Validation: no copied reference asset or hotlink; primary assets render in their actual crops; runtime image files normally stay below 400 KB.

## 4. Application Shell and Restoration Map

- [x] Implement `App` coordination, versioned storage, settings, first-gesture audio unlock, and screen transitions.
- [x] Implement the first-screen panorama map, seven nodes, companion motion, calibrated crop coordinates, partial reveal masks, and final reveal.
- [x] Implement story, choices, interludes, reward, replay variants, collection, companion memories, and parent records.
- [x] Add reduced-motion behavior and independent BGM/pronunciation controls.
- [x] Make the child-facing map, story, choices, interludes, games, synthesis, feedback, and reward operable without reading through bundled narration and icon-led actions.
- [x] Expand all seven nodes into four-beat chapters and carry the story through three game missions, two interludes, three synthesis beats, and an audible choice payoff.

Validation: fresh load starts on the map; refresh resumes an active run; completing a node reveals one area and enables the next.

## 5. Eight Games and Synthesis

- [x] Build initial search with shuffled confusion targets.
- [x] Build final matching with a distinct matching/placement interaction.
- [x] Build tone tracing as a listen -> four-route decision -> automatic paper-kite flight -> marked-syllable decision, with only the next valid controls enabled.
- [x] Build syllable assembly with legal initial/final/tone parts.
- [x] Build listening stones with replayable pronunciation and dynamic distractors.
- [x] Build picture search with scene hotspots and semantic mapping.
- [x] Build spelling repair with explicit orthography corrections.
- [x] Build word formation with ordered syllable/character assembly.
- [x] Build synthesis as short phases reusing known game-family rules.
- [x] Guarantee a single completion callback and stable feedback geometry in every game.

Validation: all game families are completable by pointer and keyboard/tap alternative; the saved challenge ID guards stale events.

## 6. Visual and Responsive Finish

- [x] Apply the ink/picture-book design system, paper texture, multi-accent palette, restrained cards, Lucide tools, and stable fixed-format layouts.
- [x] Calibrate map and dialog layouts for desktop, `390x844`, and `844x390` (Chrome viewport checks bracketed the DPR-rounded mobile dimensions at 843/845 px).
- [x] Check all Chinese labels for wrapping and eliminate horizontal page overflow.
- [x] Verify the records chart using a synthetic 50-session day.

Validation: real-browser screenshots and interaction checks at all three viewports; canvas/image pixel checks confirm nonblank primary art.

## 7. Final Quality Gate

- [x] Run `npm test` (2026-07-17: 34/34 passing).
- [x] Run `npm run lint` (2026-07-17: clean).
- [x] Run `npm run build` (2026-07-17: Vite production build emitted `dist/`).
- [x] Run CodeGraph sync and inspect the completion/persistence call path (reducer stage/challenge guards, persisted active-run identity, completed-run idempotency key, and top-level storage effect verified).
- [x] Exercise first node -> node two, refresh resume, replay, node seven final restoration, all eight game families, audio controls, and reduced motion in Chrome.
- [x] Check the production preview with the Cloudflare-compatible `dist/` output (HTML, WebP, mask, character, word image, BGM, and pronunciation requests returned HTTP 200 with correct MIME types).
- [x] Update Trellis specs with source-backed persistence/completion and runtime asset/Cloudflare contracts.

Browser verification completed on 2026-07-17. Desktop, portrait, and short-landscape checks found no page-level horizontal overflow; short-landscape dialogs and game boards remain vertically scrollable with all controls reachable. Chrome's 0.8 device scale cannot represent exactly 844 CSS pixels, so both adjacent widths (843 and 845) were checked. The browser run completed all seven nodes plus one replay, confirmed `7/7`, loaded the full-color final state with reduced motion, observed the local BGM request after a user gesture, and reported no page console warnings or errors.

Follow-up browser verification on the saved `yue4` challenge confirmed that whole-syllable recognition replaces the former zero-initial part rack, the complete `yuè` choice succeeds, learner-facing `零` / `零声母` labels are absent, and the console remains clean.

Tone-trace follow-up verification on 2026-07-17 removed the redundant five-point tapping phase. A fresh first-node run confirmed that all four named routes are disabled before pronunciation, unlock together after `听目标词语`, the correct route animates a paper kite on the authored tone path, and the marked-syllable choices appear automatically afterward. Desktop, portrait, and short-landscape screenshots showed no horizontal overflow or overlapping controls; the browser console remained clean.

Cloudflare Pages deployment `ccf84c8d` published the follow-up at `https://ccf84c8d.pinyin-trails.pages.dev/`. The canonical `https://pinyin-trails.pages.dev/` served `/assets/index-nXcNtMs9.js` and `/assets/index-Chu4UObf.css`; the same listen -> route -> automatic flight -> `bā` flow completed online with no console warnings or errors.

Pre-reader follow-up verification on 2026-07-17 added 93 bundled narration cues (about 3.85 MB total) for map prompts, all seven stories, story choices, interludes, eight game families, synthesis, feedback, replay, and rewards. Chrome, which exposed no `SpeechSynthesis` API in the acceptance environment, requested the local game/story/choice/retry/correct MP3 files successfully. Story option audition remained on the choice stage; desktop, `390x844`, and `844x390` had no horizontal overflow or overlapping controls, and the console remained clean.

Cloudflare Pages deployment `0ce03027` published the pre-reader fix at `https://0ce03027.pinyin-trails.pages.dev/`. The canonical domain served `/assets/index-CzVq9pEm.js` and `/assets/index-iTAFIr45.css`; both canonical synthesis and a fresh immutable story run requested bundled narration MP3 files, with no console warnings or errors.

Story-depth follow-up verification on 2026-07-17 expanded the catalog to 165 bundled cues and added executable chapter-shape tests. A real first-node run exercised four opening lines, a child choice, all three story-framed games, both interludes, all three synthesis beats, and the selected reward payoff. Desktop, `390x843` (Chrome's nearest representable height), and `843x390` checks found no horizontal overflow. Short-landscape stage, synthesis, and reward transitions now reset to the top; all lower actions remain vertically reachable. `npm test` passed 36/36, with lint and the Vite production build clean.

Cloudflare Pages deployment `e80cc363` published the story-depth follow-up at `https://e80cc363.pinyin-trails.pages.dev/`. The canonical `https://pinyin-trails.pages.dev/` served `/assets/index-CkW-JXw1.js` and `/assets/index-BYQyjNKJ.css`; representative opening, mission, synthesis, and choice-payoff MP3 requests returned `200 audio/mpeg`. The canonical browser session displayed the new synthesis story frame and reported no console warnings or errors.

Rollback points: domain/content tests before UI, runnable map before game expansion, and full local quality gate before any deployment command. Do not publish remotely in this task.
