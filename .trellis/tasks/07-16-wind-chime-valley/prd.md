# Wind Chime Valley Vertical Slice

## Goal

Build the first complete, playable region of **Shengyun Shanhai / Pinyin Trails**, a pinyin adventure for children transitioning from kindergarten to primary school. A child should restore the color and sound of Wind Chime Valley by completing short, mechanically varied pinyin challenges inside a continuing story.

The product is independent. The reference project contributes only proven structural ideas such as short-session rotation, a restoring panorama, deterministic local progress, and a Chinese ink picture-book mood. Its brand, story, wording, characters, questions, images, music, and concrete level data must not appear here.

## Confirmed Product Intent

- Primary audience: ages roughly 5-7 preparing for or beginning Grade 1; controls and copy must work before fluent reading.
- Product name: Chinese display name `声韵山海`; English name `Pinyin Trails`. Do not use `方寸专注` anywhere in the product.
- Deployment target: a static Vite build on Cloudflare Pages.
- First screen: an immediately operable Wind Chime Valley adventure map, not a landing page or tutorial wall.
- Default difficulty: `幼小衔接`, with gentler `启蒙` and stronger `巩固` settings available without resetting progress.
- No energy, dates, sign-in, payment, ranking, or waiting gate may block the mainline.

## Requirements

### Region and Story

- Ship one original full-panorama Wind Chime Valley map with seven sequential nodes.
- The grayscale map and color restoration must preserve the same composition.
- Each completed node permanently reveals an irregular ink-wash area centered on that node, approximately one seventh of the panorama.
- Node seven triggers a center-out full restoration; reduced-motion mode must show the final state without a large animation.
- Tell one short regional arc with an opening problem, recurring guide, revealed clue, turn, and conclusion.
- Make each node feel like a complete picture-book chapter: four opening beats, three story-framed learning missions, two continuing interludes, a three-beat synthesis finale, and a forward hook or conclusion.
- Each node includes one short choice. Choices alter later dialogue, discovery, or companion memory but never remove learning content.
- Pay each choice off both during the journey and at the reward; the child must hear how their action changed the place.
- Include one original growing companion, `小音灵`, with three memory entries and a persistent assistance effect.
- Replaying a completed node uses a commission, memory, or rare-event variant rather than repeating the exact mainline text.

### Learning and Gameplay

- Implement eight genuinely different pinyin game families: initial search, final matching, tone tracing, syllable assembly, listening stones, picture search, spelling repair, and word formation.
- A normal node selects three distinct game families. Every rolling three-node mainline window covers all eight families, and adjacent nodes never have identical sets.
- After the three games, run a synthesis sequence that recombines two or three learned mechanics rather than introducing a ninth rule.
- Scheduling prioritizes due review, recent mistakes, and confusion groups while remaining deterministic for a saved run.
- Repeated content changes mechanic, distractors, layout, or story context.
- Difficulty changes content and assistance, not only countdown length.
- Do not reveal the correct path or target before the learner acts.
- Keep a first node completable in under 15 minutes during acceptance testing and allow node two immediately afterward.

### Pinyin Content

- Provide reviewed structured content for first-stage initials, basic finals, simple syllables, words, and short transfer prompts.
- Each content item stores Chinese, word context, numbered and marked pinyin, initial, final, tone, grade, confusion IDs, image, and pronunciation metadata.
- Use `pinyin-pro` only for development-time cross-checking; reviewed structured content is authoritative at runtime.
- Explicitly support and test tone placement, neutral tone, whole-syllable forms, `ü`, `j/q/x`, zero-initial `y/w`, `iu/ui`, and apostrophes.
- Polyphonic characters appear only with unambiguous word context.

### Progress, Mastery, and Records

- Persist a versioned progress document in `localStorage` and normalize missing, old, or malformed input.
- Persist an active materialized run so refresh does not reroll story, games, questions, or seeds.
- Only one journey-completion event may advance the map, mastery, discoveries, companion, and history.
- Mainline, retry, replay, and resume transitions must be explicit and covered by tests.
- Track accuracy, first-response correctness, response time, streak, recent mistakes, confusion IDs, and next review time.
- Include a collection view and a parent record view with seven-day activity, skill status, confused sounds, and calm review advice.
- A day with 50 records must not push chart bars outside their plotting panel.

### Art, Layout, and Sound

- Use original bitmap assets generated from a written character sheet and art prompt template: a full panorama, the companion in active poses, and representative word/story objects.
- Visual direction: clear Chinese ink and children's picture-book linework with paper texture, ink black, vermilion, mineral green, sky blue, and warm gold. Avoid a one-hue blue-gray, beige, or purple interface.
- Primary visual assets must be local optimized WebP files; runtime scene images should normally stay under 400 KB.
- Use Lucide icons for tools and give icon-only controls accessible names and tooltips where needed.
- Keep boards, tracks, slots, status areas, and bottom actions dimensionally stable.
- Provide three original or clearly licensed local instrumental BGM tracks and record credits/license. BGM unlocks after user intent, starts near `0.18`, fades, and pauses while hidden.
- BGM and pronunciation have separate enable and volume controls. Core prompts use bundled pronunciation when available, with browser speech only as a fallback.
- Support desktop, `390x844`, and `844x390` with no overlap, clipping, or horizontal page scroll.

### Platform and Quality

- Use Vite, React, JavaScript, native CSS, `lucide-react`, and `pinyin-pro`.
- Keep content, pure domain rules, state transitions, views, and audio modules separate.
- Configure `wrangler.toml` for Cloudflare Pages output at `dist/`. Do not perform a remote deploy without explicit authorization.
- `npm test`, `npm run lint`, and `npm run build` must pass.
- Verify visible and audio behavior in a real browser after implementation.

## Acceptance Criteria

- [x] A new visitor lands on the interactive Wind Chime Valley map with no missing primary art.
- [x] The child can complete node one, see only its irregular color area restored, and start node two immediately.
- [x] All seven nodes can progress continuously; node seven produces the full-color restoration state.
- [x] All eight pinyin game families are operable and mechanically distinct; any three consecutive node plans cover all eight.
- [x] Each node has three distinct games plus a synthesis sequence.
- [x] Story choices persist and affect later copy/discoveries; replay uses alternate content.
- [x] Every node carries story through all three games and synthesis, and the selected approach receives an audible reward payoff.
- [x] The companion grows, exposes three memories, and applies one persistent assistance rule.
- [x] Reviewed content and domain tests cover tone placement, legal syllables, `ü`, `j/q/x`, `y/w`, `iu/ui`, neutral tone, apostrophes, and reference integrity.
- [x] Refresh restores mainline progress, the active run, mastery, discoveries, companion state, choices, and audio settings.
- [x] Duplicate completion cannot grant progress twice; replay cannot advance the mainline.
- [x] BGM is audible after the first gesture and remains independent from pronunciation controls.
- [x] Parent records remain bounded with 50 sessions on one day.
- [x] Desktop, `390x844`, and `844x390` show no overlapping controls, clipped essential content, or horizontal overflow.
- [x] Cloudflare Pages configuration builds a static `dist/` artifact.
- [x] `npm test`, `npm run lint`, and `npm run build` all pass.
- [x] Product UI and assets contain no `方寸专注` brand, copied reference prose, copied story, copied questions, copied images, or copied music.

## Out of Scope

- The other four world regions and their 28 nodes.
- Accounts, backend APIs, analytics, cross-device sync, rankings, payment, and social systems.
- Remote Cloudflare deployment or custom-domain changes in this task.
- A full production pronunciation catalog beyond the first-region core prompts.

## Open Questions

None block implementation. Product naming, audience, platform, scope, and independence from the reference project are confirmed.
