# Assets, Audio, and Cloudflare Pages

The game ships local runtime assets. Do not hotlink product images or audio.

## Bitmap Pipeline

- Establish one character sheet and one art prompt template before generating scene assets.
- Use generated raster images for the panorama, companion, story figures, and word objects. SVG is reserved for UI icons supplied by Lucide and code-native geometry such as a tone path.
- Review assets in their actual crop and scale. Keep source generations outside `public/assets`; only accepted, optimized files ship.
- Runtime scene images should be WebP and normally stay below 400 KB. Transparent objects and alpha masks use lossless WebP where visual edges require it.
- The Wind Chime Valley map uses one complete panorama composition. The grayscale base and color layer stay spatially identical.
- Each node reveal uses a calibrated irregular alpha mask. Mobile portrait and short landscape may override reveal centers without changing the panorama.
- The seventh node triggers a center-out full-color reveal; reduced motion renders the same final state without the large animation.

## Audio

- BGM and pronunciation are independent systems with independent enabled state and volume.
- BGM waits for the first user gesture, defaults near `0.18`, fades between states, pauses while hidden, and uses one player.
- Bundle three to five calm, clearly licensed instrumental tracks and record source, author, license, modifications, and file mapping in `public/assets/audio/CREDITS.txt`.
- Bundled pronunciation is preferred for core questions. Browser speech is a development fallback and must be labeled internally as such.
- Child-facing narration uses stable entries from `src/content/narrationContent.js` and bundled MP3 files under `public/assets/narration/`. Browser speech is fallback only because some supported browsers expose no `SpeechSynthesis` API or installed Chinese voice.
- Chapter narration includes opening lines, three game missions, two interludes, three synthesis beats, the main reward, each choice payoff, replay events, and companion memories. Long rewards are split into a main auto-play cue and a manually replayable payoff cue rather than exceeding the per-file budget.
- Run `npm run generate:narration` after changing a narration cue or source story line; generated paths are deterministic from cue IDs.
- Asset tests verify every referenced audio path and a practical file-size range.

## Cloudflare Pages

`wrangler.toml` owns the Pages project name and `pages_build_output_dir = "dist"`. Vite assets use root-relative or imported local paths that survive a Pages production build.

The repository may include a `deploy` script, but implementation tasks do not run remote deployment without explicit user authorization. A deployment-ready change proves:

- `npm run build` succeeds;
- the production preview loads directly and after refresh;
- all representative WebP/audio requests return successfully;
- no secret or machine-local path enters `dist/`.

## Scenario: Runtime Asset Pipeline

### 1. Scope / Trigger

This contract applies when adding or changing a panorama, mask, character pose, word image, BGM track, pronunciation file, or its content reference.

### 2. Signatures

```powershell
python scripts/process_visual_assets.py
python scripts/generate_bgm.py
node scripts/generate_pronunciation.mjs
npm run generate:narration
npm test
```

The visual processor reads accepted source generations from `.trellis/tasks/07-16-wind-chime-valley/research/assets-source/` and writes deployment assets under `public/assets/`.

### 3. Contracts

- `src/content/sceneContent.js` owns map and reveal-mask URLs.
- `src/content/pinyinContent.js` owns word-image and pronunciation URLs.
- `src/audio/ambientAudio.js` owns the three-track BGM catalog.
- `src/content/narrationContent.js` owns story, instruction, and feedback cue IDs, text, and MP3 paths.
- Runtime visual files use `.webp`; the panorama is at most 400,000 bytes, word images at most 180,000 bytes, and masks preserve alpha.
- Each pronunciation path is a local MP3 generated from its reviewed word context.
- Each narration path is a local MP3 generated from its authored cue text; JSX passes the stable cue ID to `NarrationButton` and never derives a file URL. The first-region catalog contains at least 160 cues and each file remains at most 120,000 bytes.
- BGM files are local 48-second MP3 tracks; `public/assets/audio/CREDITS.txt` names every catalog file and license basis.
- Generated source PNG files never enter `public/assets` or `dist`.

### 4. Validation and Error Matrix

| Condition | Required behavior |
| --- | --- |
| Referenced image/audio path is missing | `src/assets.test.js` fails with the exact URL |
| Runtime image exceeds 400,000 bytes | Asset test fails; lower WebP quality or crop source, never weaken the assertion |
| Character or mask loses alpha | Re-run `process_visual_assets.py`; inspect `getchannel('A').getextrema()` for `0..255` |
| BGM lacks credit entry | Asset test fails even when the MP3 exists |
| Bundled pronunciation playback fails | `pronunciationAudio.js` may use `SpeechSynthesis`; content answer remains the authored record |
| Bundled narration playback fails | Use the authored cue/fallback text with `SpeechSynthesis` when available; never block the UI |
| Browser exposes no `SpeechSynthesis` | Bundled narration and pronunciation remain fully playable through `Audio` |
| Cloudflare build output references a machine path | Build/deployment check fails; use root-relative catalog URLs |

### 5. Good / Base / Bad Cases

- Good: accepted source art is cropped, background-cleaned, resized, and compressed by the reproducible processor, then every reference passes `src/assets.test.js`.
- Base: a content item may reuse a semantically correct existing word illustration, but its path must still be explicit in the authored record.
- Bad: copying a source PNG into `public/assets`, hotlinking an image, or creating a blank stand-in to satisfy path checks.

### 6. Tests Required

`src/assets.test.js` must assert:

- all content, word, map, mask, and character paths exist;
- every narration cue ID is unique and its MP3 exists within the narration size budget;
- runtime image budgets;
- every pronunciation file exists in the expected size range;
- all BGM tracks exist, meet the size range, and appear in credits;
- seven scenes map to seven reveal masks.

`src/audio/ambientAudio.test.js` must also assert first-gesture unlock, one-player track switching, and hidden-page pause behavior.

### 7. Wrong vs Correct

```js
// Wrong: duplicate a path in JSX and bypass the catalog/test boundary.
<img src="/assets/words/bridge.webp" />

// Correct: render the reviewed content record owned by pinyinContent.js.
const item = PINYIN_BY_ID[challenge.targetId]
<img src={item.image} alt={item.word} />
```
