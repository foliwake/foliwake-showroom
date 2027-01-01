# Foliwake showroom

Small sites made with [Foliwake](https://foliwake.org), to open, read and copy:
**[showroom.foliwake.org](https://showroom.foliwake.org)**

| Demo | What it is | How it is made |
| --- | --- | --- |
| [Every Opening](https://showroom.foliwake.org/chess) | How to publish a file that is too big for Git: a chess board that reads small pieces of one file of 2 GB | [Guide](demos/chess/HOW-IT-IS-MADE.md) |
| [Australia](https://showroom.foliwake.org/australia) | A story with a map that follows the years, and a voice that reads it | [Guide](demos/australia/HOW-IT-IS-MADE.md) |
| [Kitchen Notes](https://showroom.foliwake.org/kitchen-notes) | Ten recipes on one time scale | [First steps](https://showroom.foliwake.org/kitchen-notes/how-this-is-made), [guide](demos/kitchen-notes/HOW-IT-IS-MADE.md) |
| [Halfpenny Coffee](https://cafe.showroom.foliwake.org/) | The site of a café that does not exist, made of eight plain blocks. A repository of its own, [foliwake/foliwake-cafe](https://github.com/foliwake/foliwake-cafe): copy it with `git clone` or `npx degit foliwake/foliwake-cafe my-cafe`, not with `--template` | [Guide](https://github.com/foliwake/foliwake-cafe/blob/main/HOW-IT-IS-MADE.md) |

No demo has a database or an API behind it: pages and data are prepared files in an S3-compatible bucket, published
together. Foliwake is an early beta, and commands still change between versions.

## Copy a demo

Each demo is a complete site. You need Node.js 22.22 or newer, Git and Docker. For Kitchen Notes, the simplest one:

```sh
npx foliwake@0.28.0 create my-kitchen --template kitchen-notes
cd my-kitchen

npm install -g foliwake@0.28.0
foliwake dev --watch        # http://127.0.0.1:3000/
```

The first command downloads the demo into a new folder, checks it and makes the first commit. `--template` takes the
name of a folder in `demos/`: `kitchen-notes`, `australia` or `chess`.

Then its guide shows how to change it, publish it on a server of your own, and take one step back.

Something does not work, or is hard to understand? Please
[open an issue](https://github.com/foliwake/foliwake-showroom/issues).

## What is in this repository

The site is one Foliwake site, and each demo is a section of it. Halfpenny Coffee is not here: it is a repository and
a site of its own, and the home page only links to it.

| Path | What it is |
| --- | --- |
| `demos/<demo>/` | One demo: pages, blocks, look, guide, tests |
| `content/index.md` | The home page |
| `content/frame/` | The header of the home page, the same as on foliwake.org, the footer, and one header for each demo with the way back |
| `components/showroom-demo/`, `templates/home/`, `collections/demo.json` | The code of the home page |
| `content/data/demo.json` | The table of the demos and their guides, which the home page links |
| `components/guide-contents/` | The contents beside a guide. Written here and copied into every demo except Kitchen Notes, whose page "How this is made" is a short tutorial |
| The other files in `components/`, `templates/`, `models/`, `collections/`, `content/data/` | Copies from the demos |
| `styles/`, `scripts/`, `access.yaml` | The frame that all demos share |
| `foliwake.config.json` | The sources: which folder fills which section, and the addresses of its pages |
| `tools/` | The copies, the checks, the link checker, publishing |
| [ADDING-A-DEMO.md](ADDING-A-DEMO.md) | How a demo becomes a section |
| [PUBLISH.md](PUBLISH.md) | How the site is published |

Run the whole site, or every check, in this folder:

```sh
foliwake dev --port 3000    # restart it after a change of a page
npm run check:all           # the showroom, and each demo as a site of its own
```

The file of 2 GB behind Every Opening and the recorded voice of Australia are not in Git. They are in the media catalog
of the site, and the pages name them, as in `asset:chess/openings-2017-01`. In a checkout that is not linked to the
site, and wherever `foliwake dev` runs in Docker, as it does with the `foliwake` command from npm, nobody can be asked
about the names: the board has no numbers, Australia has no voice, `foliwake dev` warns, and the link checker says "Not
checked". With the engine on your computer and the folder linked to the site, all of it is there. The file of 2 GB is
too large to be fetched by itself: `foliwake asset fetch --item chess/openings-2017-01` once (it also writes the file
into the folder you are in: do not commit it).

Each demo in its own folder works without the showroom's files: Every Opening uses a month of 31 MB that its guide
builds, and the story of Australia has no voice there.

### The screenshots of the home page

The four screenshots of the home page are in the media catalog of the site, not in Git: the page names them, as in
`asset:screenshots/chess`. In a checkout that is not linked to the site, `foliwake dev` shows a placeholder with the
name instead, and a warning. Every picture of a demo is a file in the demo's own folder, so a copy of a demo has all
of its pictures.

### Why some files exist twice

The engine takes the code of a site from `components/`, `templates/`, `models/` and `collections/` at the root of a
repository. It skips symbolic links and cannot take blocks from several folders. So a demo's code is written in
`demos/<demo>/` and copied to the root, and the shared frame is copied into each demo. Edit the source, run
`npm run copies`, and commit the copies with the change. `npm run check:all` fails when a copy differs.

Some files change on the way. A collection here reads its table from the source of the demo's name, not from
`content`. A table with addresses of pages, such as the table of Kitchen Notes, is copied into `content/data/` here,
with `/flatbread` as `/kitchen-notes/flatbread`, and its collection reads that copy from the source `home`. Two demos
may have a model of the same name only if it is the same file: the home page's collection `demo` uses `models/link.json`
of the demos too.

## Licences

- **Code:** Apache-2.0 ([LICENSE](LICENSE)).
- **Our own texts and drawings** (recipes, guides, drawings): CC0 1.0 ([DATA-LICENSE](DATA-LICENSE)).
- **The Foliwake wordmark** in the header of the home page (`content/images/foliwake-logo.png`) is a trademark and not
  under CC0: do not use it for a site of your own. The demos do not contain it, so a copy of a demo is free of it.
- **The recorded voice of Australia** was made with ElevenLabs and is not for reuse.
- **Everything from third parties keeps its own licence:** data and pictures, such as OpenStreetMap, Natural Earth or
  Lichess, and the fonts in `templates/home/fonts/` (SIL Open Font License 1.1, beside the files), and the GitHub mark
  in `templates/home/icons/` (MIT, beside the file). CC0 does not cover them. Each demo names its own in its
  `DATA-LICENSE`.
