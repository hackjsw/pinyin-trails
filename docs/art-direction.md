# Pinyin Trails Art Direction

## Product Identity

Pinyin Trails is an original picture-book world for children crossing from kindergarten into primary school. It shares a broad Chinese ink-and-mineral-color sensibility with the reference project, but it must not reuse that project's compositions, characters, props, narrative symbols, or wording.

## Companion Character Sheet

`音芽` is a palm-sized sound spirit shaped like a floating seed bell.

- Body: one soft white teardrop body with a warm-gold bell cup at the lower edge.
- Face: two small ink-dot eyes, short curved eyebrows, and a tiny vermilion mouth.
- Signature marks: one mineral-green leaf ear on the left, one sky-blue ribbon tail, and a vermilion seal-shaped patch on the chest.
- Proportions: head and body form one simple silhouette; no oversized anime head, human limbs, wings, or clothing.
- Motion: floats by bouncing on the ribbon tail; active poses include leaning into the wind, ringing forward, listening with a cupped leaf ear, and curling around a discovered sound.
- Emotional range: curious, intent, delighted, and quietly proud. Never blank or mannequin-still.

Every generated pose must preserve the same body silhouette, leaf side, ribbon color, bell cup, and chest patch.

## Panorama Prompt Template

```text
An original full-width Chinese ink and children's picture-book panorama for Pinyin Trails. Wind Chime Valley at clear morning: layered pale cliffs, a winding stream, seven distinct journey landmarks connected by a readable path, wind-bent bamboo, small wooden sound gates, suspended seed bells, distant tiled roofs, and open breathing space around each landmark. Fine gongbi-inspired ink outlines, translucent ink wash, visible xuan-paper grain, mineral green, sky blue, vermilion, warm gold, clean natural light, inviting for ages 5-7. Rich foreground/midground/background depth, precise objects, no text, no UI, no logos, no people, no copied scenery, no dark fantasy, no plastic 3D, no anime style. Landscape 16:9 composition; all important landmarks inside the central 88% safe area.
```

## Character Prompt Template

```text
The same original Pinyin Trails companion Yinya from the character sheet: palm-sized floating white teardrop sound spirit, warm-gold bell cup, left mineral-green leaf ear, sky-blue ribbon tail, tiny ink-dot face, vermilion seal patch. [POSE AND EMOTION]. Clear gongbi-inspired outline, translucent Chinese ink and mineral pigments on xuan paper, bright readable silhouette for ages 5-7, isolated on a clean light paper background, no text, no UI, no extra limbs, no wings, no anime face, no 3D render.
```

## Runtime Palette

- Paper: `#f4f1e7`
- Ink: `#20352f`
- Vermilion: `#b94b3f`
- Mineral green: `#3f806c`
- Sky blue: `#69a9bf`
- Warm gold: `#d5a63c`
- Plum accent: `#8c5970`

The interface uses the full palette with ink as the structural color. Beige is paper, not the dominant interactive color.

## Asset Review

- Inspect the panorama at desktop, portrait crop, and short landscape crop.
- Inspect every companion pose on the panorama at its real CSS size.
- Reject unreadable objects, accidental text, extra character features, style drift, or a landmark hidden by the expected UI bands.
- Keep source generations under the Trellis task research directory; only accepted optimized WebP files enter `public/assets`.
