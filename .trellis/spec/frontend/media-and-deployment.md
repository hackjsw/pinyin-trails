# Media And Deployment

## Audio Lifecycle

`src/audio/ambientAudio.js` and `src/audio/pronunciationAudio.js` own browser media objects. Components never create their own long-lived players.

- BGM and learning voice have independent enabled state and volume.
- BGM uses one player, starts only after pointer or keyboard intent, defaults near `0.18`, switches tracks without creating competing players, and pauses while the document is hidden.
- Starting a word or narration cancels stale learning playback. Disabling learning voice stops active playback.
- A known narration cue plays its bundled MP3 first. If loading fails, use the authored Chinese text with browser speech when available; unknown cues never construct untracked paths.
- `src/audio/ambientAudio.test.js` owns player/visibility behavior. `src/audio/pronunciationAudio.test.js` owns bundled-first narration and settings behavior.

## Authored Media

- `src/content/sceneContent.js` owns panorama and reveal-mask paths.
- `src/content/pinyinContent.js` owns word-image and pronunciation paths.
- `src/content/narrationContent.js` owns stable narration IDs, text, and MP3 paths.
- `src/audio/ambientAudio.js` owns the BGM catalog; `public/assets/audio/CREDITS.txt` must cover every track.

Run `npm run generate:narration` after changing any narration cue or source story line. `scripts/generate_narration.mjs` derives deterministic filenames from cue IDs. JSX passes IDs to `NarrationButton`; it does not derive URLs.

## Visual Pipeline

Primary maps, characters, and word objects are real local bitmap assets. Accepted runtime images use WebP; generated source images stay outside `public/assets`.

- Use Lucide or code-native geometry for UI tools and paths, not substitute illustrations.
- Keep the grayscale and color map composition identical. Reveal it through calibrated irregular alpha masks.
- Maintain separate reveal coordinates for desktop, portrait, and short landscape crops.
- Runtime images stay at or below `400,000` bytes. Word crops should target `180,000` bytes; alpha masks use lossless WebP where needed.
- Inspect transparency, crop, semantic accuracy, and nonblank pixels in the actual UI before accepting an asset.

`crop_panorama(source_path, output_path)` center-crops the limiting axis to `16:9`: crop width when the source is wider and height when it is taller. The crop box must remain inside the source bounds; Pillow fills out-of-bounds crop space with black pixels instead of raising an error. After processing, verify the six panoramas are `16:9`, have nonblank first and last rows, remain under budget, and recheck node and reveal-mask coordinates against any horizontally cropped atlas.

```python
# Wrong: assumes every source is tall enough and may add a black band.
target_height = round(source.width * 9 / 16)

# Correct: choose the crop axis from the source aspect ratio.
crop_width = source.width / source.height > 16 / 9
```

`scripts/process_visual_assets.py`, the catalog records, and `src/assets.test.js` form one change set. Do not copy a source PNG or a hotlinked image into runtime paths to satisfy a test.

## Cloudflare Pages

`vite.config.js` builds the static application and `wrangler.toml` declares `pages_build_output_dir = "dist"`. The npm deploy script targets the existing technical project ID `pinyin-trails`.

Before any authorized publish:

1. Pass the complete gate in [Quality](./quality.md).
2. Load the production preview directly and after refresh.
3. Verify representative HTML, JS, CSS, WebP, MP3, and mask requests.
4. Confirm `dist/` contains no external hotlinks, required secret, or machine-local path.

Remote deployment requires explicit user authorization even when the deploy script exists.
