# Instructions for an AI agent

Read `HOW-IT-IS-MADE.md` first: it explains every file. This file lists the steps with the result to expect.
Stop and report when a result is different.

## Acceptance check (no account, needs Docker)

| Command | Expected |
| --- | --- |
| `npm run borders && git status --short` | two files written, then nothing: the same input gives the same files |
| `npm test` | `pass 34`, `fail 0` |
| `npm run check` | `0 errors, 0 warnings` |
| `foliwake dev --port 3000` (keep it running) | `content OK, no diagnostics` |
| `node tools/crawl.mjs http://127.0.0.1:3000 2` | `2 pages, 16 addresses, 0 problems` |
| `npm run walk -- http://127.0.0.1:3000/` (needs Chrome) | `0 problems` |

## Correct a border

1. Find a public source for the new date or limit: the document itself, or an archive or museum that describes it.
2. Change the rows in `content/data/borders.json`: the old shape ends (`to`) in the year in which the new one begins
   (`from`). A row's `id` is its colony and its `from`: rename it with `from`, and move its entry in
   `pipeline/geometry.json` (`borderLabels`) if it has one, and every reference to it in `content/index.md`
   (`[words](borders:<id>)`; a key that no row has is an error). Put the document into `source`. Never edit
   `content/data/colonies.geojson` or `lines.geojson` by hand.
3. Run `npm run borders`.
4. Change every sentence that tells the same fact: in `content/index.md`, in the chapter and in the table at the end.
   The table must equal the rows with a `change` (`npm test` compares them), so change `change`, `source_link_text`
   and `source_link` of the row too. Change the `years` in the settings of that chapter too, and the row in
   `content/data/events.json` if one tells the same fact.
5. Run `npm test`. It names the chapters that must be recorded again (next section). Commit everything together.

The story names its documents and events as references to rows: `[the words](borders:<id>)` and
`[the words](events:<id>)`. Keep the author's words in the link form; the row adds the hover text and the link to the
source (guide, section 7). Do not add references to `australia:` names inside them: links do not nest. The map's
script reads only `australia:` references.

A name of a colony or a town is in one file, `content/data/australia.json`: the engine shows it in the text (the
collection `australia`), and the pipeline writes it on the map. `content/data/places.geojson` repeats the names of
today; `npm test` compares them.

## Change a sentence of a chapter

The chapters are recorded. The recordings are in the media catalog of the showroom's site, `australia/voice/<chapter>`;
`voice/records/<chapter>.json` says which text each one reads. `npm test` names each chapter whose recording is older
than its text. Nothing else warns, neither `foliwake dev` nor the server.

1. Change `content/index.md`, never `content/showroom.md`: `npm run voice -- --save` writes that page from it.
2. `npm run voice` prints what is to be read. Give the person the text of that chapter and its number of characters.
3. A new recording costs money and needs an account: never call a speech service by yourself.
4. When the new file is in `voice/recordings/`, run `npm run voice -- --save`, then `--measure` if whisper.cpp is there
   (guide, section 6), and `npm test`. Commit the text and the record together. Never run `--save` to silence the
   test while the old recording is in `voice/recordings/`: it notes that file for the new text.
5. `--save` prints the `foliwake asset add` command that sends the file. It changes the server: leave it to the person,
   unless they asked you to run it. The file must be there before the page is synced.

## Write about people

- Aboriginal and Torres Strait Islander peoples are nations with their own Country. Keep the sentence that none of these
  lines follows their borders, and say that the borders are approximate.
- Do not draw their nations on this map, and do not add pictures of their art, ceremonies or people, without the
  permission of their communities. A free licence of a photograph is not that permission.

## Publish on a local server

Follow sections 9 to 11 of `HOW-IT-IS-MADE.md`. Without a terminal, the commands that ask need `--yes`,
and `foliwake publish` needs `--yes --with-code` when the preview has new code.
`foliwake preview` sends the files of `content/` as they are, but the code of the last commit: commit code first.

## Code rules

- At most 120 columns, one statement per line, small named functions. Comments give a reason, not a description.
- A block's name starts with `australia-`, and it imports only `@foliwake/block-kit` and files of `australia-*` blocks.
- The story must be readable when its scripts do not run.
- Scripts, styles, fonts, pictures and data come from this repository only.

## Do not

- In the showroom's repository, do not edit the shared files here (`styles/styles.css`, `scripts/components.js`,
  `components/guide-contents/`, `tools/crawl.mjs`, `tools/guide.mjs`, `access.yaml`, `jsconfig.json`, `.gitignore`,
  `LICENSE`). Edit the ones at the top and run
  `npm run copies` there. The same command copies the block of this folder to the top.
- Do not edit `content/how-this-is-made.md`: edit `HOW-IT-IS-MADE.md` and run `npm run guide`.
- Do not publish, roll back or delete on a server unless the person who asked you said so.
- Do not commit keys, tokens or the folder `.foliwake/`.
