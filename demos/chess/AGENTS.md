# Instructions for an AI agent

Read `HOW-IT-IS-MADE.md` first: it explains every file. This file lists the steps with the result to expect.
Stop and report when a result is different.

## Acceptance check (no account)

Needs Docker, Python 3.12 or newer, `zstd`, and the downloads of section 4 of the guide.

| Command | Expected |
| --- | --- |
| `shasum -a 256 content/data/openings-2013-01.fwix` after section 4 | `c369cd36db4494d5d22b4dd0632b9d28a556f057544f7f4b61d3f23e4cc565a8` |
| `npm test` | `pass 72`, `fail 0`; without `FOLIWAKE_ENGINE` 8 of them are skipped |
| `npm run test:pipeline` | `Ran 17 tests`, `OK`; without `FOLIWAKE_ENGINE` 5 of them are skipped |
| `npm run check` | `0 errors, 0 warnings` |
| Link the file in the folder for now and run `npm run guide` (guide, section 5), then `foliwake dev --port 3000` (keep it running) | `content OK, no diagnostics` |
| `node tools/crawl.mjs http://127.0.0.1:3000 2` | `2 pages, 10 addresses, 0 problems` |
| `/#moves=e4.c5` in a browser | "Sicilian Defence", "11,434 games of January 2013" |

As committed, the page links the file by its name in the media catalog of a site, `asset:chess/openings-2013-01`. In a
folder that is not linked to a site, and in every `foliwake dev` that runs in Docker, that name cannot be looked up: dev
warns `CONTENT_ASSET_UNCHECKED`, the link checker says `Not checked: links to files of the media catalog, 1 on /` and
the same for `/how-this-is-made`, and finds 9 addresses. The board says that the file of games is not here. Do not commit
the links of section 5.

## Change the month

1. Follow section 10 of the guide: build, `foliwake asset add … --as chess/openings-YYYY-MM`, preview, publish. The only
   line to change is the link in `content/index.md`. Then run `npm run guide`, which takes it over into
   `content/how-this-is-made.md`.
2. Keep the form of the name, `chess/openings-YYYY-MM`: the page reads the month from it.
3. Do not write a number of games into a text or a script of the page. The page takes it from the file.
4. `content/showroom.md` and `content/showroom-how-this-is-made.md` are not part of this site, and nothing here links
   them: in the showroom they take the place of `index.md` and `how-this-is-made.md`, with a larger month. In the
   showroom's repository, change the other text of `index.md` and `showroom.md` together; `npm test` at the top compares
   them. A copy made with `foliwake create` does not have these two files.

## Add an opening

Add a line `- [Name](openings:<ECO>): 1. e4 e5 2. …` to the list in `content/index.md`, and the same row to
`content/data/openings.json`: `id` is the ECO code, then `name` and `moves` as in the list. Use a code only when you
are sure of it. `npm test` plays the line and compares the list with the table; `foliwake page check` refuses a code
that has no row. In the showroom's repository, change `content/showroom.md` the same way and run `npm run copies` at
the top.

## Publish on a local server

Follow sections 6, 7 and 9 of the guide, with the `foliwake` command 0.28.0 or newer. Without a terminal, the commands
that ask need `--yes`, and `foliwake publish` needs `--yes --with-code` when the preview has new code.
`foliwake preview` sends the files of `content/` as they are, but the code of the last commit: commit code first.

## Code rules

- At most 120 columns, one statement per line, small named functions. Comments give a reason, not a description.
- A block's name starts with `chess-`, and it imports only `@foliwake/block-kit` and files of `chess-*` blocks.
- Do not edit `components/chess-explorer/vendor/`: change `tools/vendor.mjs` and run it. `polyglot-keys.js` and
  `tests/fixtures/zobrist.json` are written by `pipeline/make_fixtures.py`.
- The record has two implementations, `pipeline/opening_record.py` and `components/chess-explorer/opening-record.js`.
  Change both, and the cases in `tests/fixtures/record-v2.json`.
- A failure of the file is a state of the page with words of its own, never an empty list.
- Scripts, styles and data come from the site itself only.

## Do not

- Do not commit a `.fwix` file or a download. Git keeps them forever.
- In the showroom's repository, do not edit the shared files here (`styles/styles.css`, `scripts/components.js`,
  `components/guide-contents/`, `tools/crawl.mjs`, `tools/guide.mjs`, `tools/media-links.mjs`, `access.yaml`,
  `jsconfig.json`, `.gitignore`, `LICENSE`). Edit the ones at the top and run `npm run copies` there. The same command
  copies the block of this folder to the top.
- Do not edit `content/how-this-is-made.md` or `content/showroom-how-this-is-made.md`: edit `PAGE.md` and run
  `npm run guide`. `HOW-IT-IS-MADE.md` is the guide for developers, and it is read on GitHub only.
- Do not publish, roll back or delete on a server unless the person who asked you said so.
- Do not commit keys, tokens or the folder `.foliwake/`.
