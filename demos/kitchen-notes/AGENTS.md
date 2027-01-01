# Instructions for an AI agent

Read `HOW-IT-IS-MADE.md` first: it explains every file. This file lists the steps with the result to expect.
Stop and report when a result is different.

## Acceptance check (no account, needs Docker)

| Command | Expected |
| --- | --- |
| `npm test` | `pass 13`, `fail 0` |
| `npm run check` | `0 errors, 0 warnings` |
| `foliwake dev --port 3000` (keep it running) | `content OK, no diagnostics` |
| `node tools/crawl.mjs http://127.0.0.1:3000 12` | `12 pages, 45 addresses, 0 problems` |

## Change a recipe

1. Edit `content/<name>.md`. Keep the order of the parts: title, sentence, picture, time, `---`, ingredients, the line
   that starts with `**Contains**`, `---`, method, tip.
2. Write an ingredient as `Name: amount`. An amount starts with a number (`250 g`, `1/2 tsp`) or is plain text.
3. When the minutes change, change them in `content/index.md` too. `npm test` compares them.

## Add a page

1. Create `content/<name>.md` with a new `id` that starts with `kitchen-`. Do not write a `path`.
2. Add a row for `<name>` to `content/data/kitchen.json`: its `id`, `label` and `href` (`/<name>`).
3. Link to it as `[text](kitchen:<name>)`. Never write an address such as `/flatbread`: it breaks in the showroom.
4. Raise the expected number of pages: `pages` in `package.json`, here, and in `HOW-IT-IS-MADE.md`. Raise the number
   in "Publish 14 pages" in `content/how-this-is-made.md` too: it counts the header and the footer, and a test checks it. In the showroom's
   repository, raise `pages` in the top `package.json` too.

## Publish on a local server

Follow sections 9 and 10 of `HOW-IT-IS-MADE.md`. Without a terminal, the commands that ask need `--yes`,
and `foliwake publish` needs `--yes --with-code` when the preview has new code.
`foliwake preview` sends the files of `content/` as they are, but the code of the last commit: commit code first.

## Code rules

- At most 120 columns, one statement per line, small named functions. Comments give a reason, not a description.
- A block's name starts with `kitchen-`, and it imports only `@foliwake/block-kit` and files of `kitchen-*` blocks.
- A page must be readable when its scripts do not run.
- Scripts, styles, fonts and pictures come from this repository only.

## Do not

- In the showroom's repository, do not edit the shared files here (`styles/styles.css`, `scripts/components.js`,
  `tools/crawl.mjs`, `tools/media-links.mjs`, `access.yaml`, `jsconfig.json`, `.gitignore`, `LICENSE`). Edit the ones at the top and run `npm run copies` there. The same command
  copies the blocks of this folder to the top.
- Do not copy `HOW-IT-IS-MADE.md` into `content/how-this-is-made.md`. The page is a short tutorial for a first visit:
  eight steps, one idea in each, and no tests, versions or limits.
- Do not publish, roll back or delete on a server unless the person who asked you said so.
- Do not commit keys, tokens or the folder `.foliwake/`.
