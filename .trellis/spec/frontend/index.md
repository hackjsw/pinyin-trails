# Frontend Development Guidelines

This directory defines the executable engineering contract for the first Pinyin Trails vertical slice. `START_PROMPT.md` is the product source of truth; these guides translate it into module ownership, state contracts, and quality gates.

## Guides

| Guide | Owns |
| --- | --- |
| [Directory Structure](./directory-structure.md) | Source and asset ownership |
| [Components](./component-guidelines.md) | React view contracts and accessibility |
| [Hooks](./hook-guidelines.md) | Browser lifecycle and effect rules |
| [State Management](./state-management.md) | Reducers, persistence, completion events |
| [Runtime Contracts](./type-safety.md) | JavaScript data validation and IDs |
| [Pinyin Domain](./pinyin-domain.md) | Content facts, rules, scheduling, mastery |
| [Assets and Cloudflare](./assets-and-cloudflare.md) | Bitmap/audio pipeline and Pages deployment |
| [Quality](./quality-guidelines.md) | Automated and browser verification |

## Pre-Development Checklist

Read all of the following before changing application code:

1. `directory-structure.md`
2. `state-management.md`
3. `type-safety.md`
4. `pinyin-domain.md`
5. The topic-specific component, hook, asset, or quality guide for the files being changed

Also read `.trellis/spec/guides/index.md` and the applicable thinking guide before adding shared constants or cross-layer payloads.

## Quality Check

- Trace each changed line to a task acceptance criterion.
- Run `npm test`, `npm run lint`, and `npm run build`.
- For visible changes, test desktop, `390x844`, and `844x390` in a real browser.
- For audio changes, exercise first-gesture unlock, both independent controls, persistence, and page visibility.
- For persistence changes, test malformed data, old data, refresh resume, replay, and duplicate completion.
