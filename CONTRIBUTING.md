# Contributing

Thanks for trying LeetCode Notebook.

## Development

```bash
npm run check
npm test
npm pack --dry-run
```

The smoke test does not call LeetCode. To test the live API manually:

```bash
node --input-type=module -e "import('./host/leetcode.mjs').then(async m => console.log((await m.listProblems({scope:'hot100',limit:3})).questions))"
```

## Pull requests

- Keep the page usable in light and dark themes and at narrow widths.
- Do not add a runtime dependency unless it is really needed; the plugin has none.
- Do not import Harness Client packages from `client.js`. React is supplied by the browser module table.
- Do not store the LeetCode cookie in localStorage or return it to the page.
- If you change the Markdown format, keep the parser backward compatible and update `docs/NOTES_FORMAT.md`.
- Run `npm run check && npm test` before opening a PR.

## Reporting issues

Please include:

- DSH version and operating system.
- Whether the problem is in Practice, Review, local run, official run, or AI.
- The exact error text from the page or DSH logs.
- A minimal note or code sample when the issue is reproducible.
