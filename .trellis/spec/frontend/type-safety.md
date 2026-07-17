# Runtime Contracts in JavaScript

The project uses ESM JavaScript. Runtime validation is required at data and persistence boundaries because TypeScript annotations would not validate stored JSON or authored content.

## Data Rules

- Use stable string IDs for content, nodes, challenges, sessions, discoveries, and runs.
- Keep content records complete: `hanzi`, `word`, `numbered`, `marked`, `initial`, `final`, `tone`, `grade`, `confusions`, `image`, and pronunciation metadata.
- Use object maps or sets for ID membership; never compare user-visible labels as identifiers.
- Constructors return complete objects. Avoid spreading partially trusted storage objects into active state.
- Numeric values from storage and controls are parsed, clamped, and defaulted at their boundary.
- Add concise JSDoc typedefs only for shared payloads whose shape is otherwise hard to discover, especially challenge results and progress.

## Content Validation

`validatePinyinContent()` runs in tests and checks:

- unique IDs and valid references;
- agreement between numbered and marked forms;
- legal initial/final/tone combinations;
- explicit context for polyphonic characters;
- asset path existence and allowed extensions;
- confusion targets that exist in the content catalog.

Use `pinyin-pro` as a development-time cross-check for authored facts. Its output does not replace reviewed answers at runtime.

## Avoid

- `as`-style assumptions expressed through comments without validation.
- Optional chaining that silently hides a required missing content record.
- Stringly typed action payloads without reducer stage and ID guards.
- Generating authoritative answers from a Chinese word during gameplay.
