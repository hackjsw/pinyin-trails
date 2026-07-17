# Technical Design

## Story Arc

The moon can no longer hear the world's words because its score split into five parts: clear beginnings, flowing endings, pitch paths, legal assembly, and meaningful speech. Each region solves one part; Star Language Terrace recombines them.

Regional companions and assistance:

- 音芽: replay and ordered action cue.
- 涟涟: mouth-shape hint for final errors.
- 铃豆: tone gesture/contour hint.
- 巧巧: removes one illegal assembly part after an error.
- 星点: replays a word/sentence in chunks.

## Visual Production

Use CPA `gpt-image-2` with the current accepted Wind Chime Valley and Yinya assets as style references. Generate full-bleed 16:9 panoramas and padded character/object sources, inspect outputs, then process accepted versions into WebP and alpha masks. No generated text is used inside images.

## Audio

Use deterministic cue IDs prefixed by region/scene. Edge TTS generates local Chinese narration and pronunciation; browser speech remains fallback only. Expand the existing local credited music catalog to five region-assigned tracks.
