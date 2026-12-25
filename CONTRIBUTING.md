# Contributing to regularcv

Use a fictional CV for reports, screenshots and tests. A small import example or a correction to one step is enough to start; do not upload a real résumé, email address, download link or private document.

## Find a bounded change

Check existing issues and pull requests. If someone is already working on the same screen or importer, agree on a separate part before editing. Explain the input, expected result and observed result, including browser, operating system and selected interface language.

The builder interface supports English, Russian, Simplified Chinese and Hindi. Preserve that parity when changing visible UI text, and keep the documented boundary that CV content and some sample/download content remain English. Use the committed locale and design sources rather than hand-editing generated output.

## Run checks

From the repository root, with Node.js 22 or later and npm:

```sh
npm ci
npm test
npm run typecheck
npm run build
```

These scripts are declared in [package.json](package.json), described in the [development guide](README.md#local-development) and used by [CI](.github/workflows/ci.yml). If a check modifies generated files, inspect the diff and follow the documented source/sync process.

For a UI change, record keyboard/focus behavior and the mobile layouts you checked. For import or download changes, distinguish a local test from a real email or export journey. Keep credentials in the documented local configuration, outside the commit.

## Submit the result

Include the problem, changes, exact checks and any step you could not run. Preserve [LICENSE](LICENSE) and required third-party notices. For a sensitive issue, use [SECURITY.md](SECURITY.md).

Review the work respectfully: describe the behavior, evidence and next useful change, not the person who wrote it. Keep private conversations out of public threads.
