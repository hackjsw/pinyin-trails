# Hook and Effect Guidelines

Use React hooks for component lifecycle and ephemeral UI, not as a substitute for the domain reducer.

## Rules

- Create or restore the serializable adventure run before rendering it. Never reshuffle content in a render, effect, or remount.
- Use lazy `useState` initialization for one-time browser reads, followed by `normalizeProgress`.
- Persist the normalized progress document from one top-level effect. Child views do not write storage.
- Every effect that binds an event, timeout, animation frame, or audio resource returns cleanup.
- Keep effect dependencies complete. If a lifecycle is intentionally singleton-based, put it behind the audio module rather than suppressing lint rules.
- Prefer derived values over mirrored state. Use `useMemo` only for an expensive or identity-sensitive derivation, not every expression.
- Extract a custom hook only when a browser lifecycle or state pattern is reused and its inputs/cleanup form a clear contract.

## Browser Lifecycles

- BGM starts only after pointer or keyboard intent and pauses when `document.hidden` is true.
- Speech/audio callbacks must ignore stale playback after the active challenge changes.
- Resize behavior should be CSS-first. JavaScript viewport listeners require a concrete interaction need and cleanup.

## Avoid

- Effects that derive domain state already expressible by the reducer.
- Timers used as the only way to progress a learning task.
- State updates after unmount or after a newer audio request supersedes the old one.
