# Adding a demo

How a demo that was built as a repository of its own becomes a folder of this one. `demos/kitchen-notes/` is the
example to compare with.

## 1. Names

| Name | Rule | Kitchen Notes | Australia | Every Opening |
| --- | --- | --- | --- | --- |
| Folder, also the address | `demos/<demo>/` is served at `/<demo>` | `kitchen-notes` | `australia` | `chess` |
| Code name | starts every block's name; names the template and the table of pages | `kitchen` | `australia` | `chess` |
| Page ids | `id: <code name>-…` in the front matter | `kitchen-index` | `australia-index` | `chess-index` |

## 2. The folder

```text
demos/<demo>/
├── content/                      index.md, nav.md, footer.md, how-this-is-made.md, the other pages, their files
├── components/<code name>-*/     the blocks
├── templates/<code name>/        one template: the look
├── models/, collections/          what a table's rows hold, and which file each collection reads
├── content/data/<code name>.json the table of pages: every page, with its address as a site at "/"
├── tests/                        *.test.mjs, run by `npm test`
├── foliwake.config.json, site.yaml, package.json
├── template.json                 what a reader's copy leaves out, and a note for the reader
├── HOW-IT-IS-MADE.md             14 sections as in Kitchen Notes, unless the demo teaches something else
├── AGENTS.md, README.md, DATA-LICENSE
└── pipeline/, drawings/ …        what only this demo needs
```

- **No `path:` in a page.** The address comes from `mappings`, because it differs between the two places.
- **Links between pages** are written `[text](<code name>:page)`, never as an address. Pictures and data files are
  linked with a path relative to the page. The collection `<code name>` reads the table of pages,
  `content/data/<code name>.json`, from the source `content`, with the model `link` (`id`, `label`, `href`): copy the
  three files from Kitchen Notes. `foliwake.config.json` has `"collections": {}`.
- **Other collections** may have any name that no other demo uses for a different file: `npm run copies` refuses two.
  Their tables are content, in `content/`. A picture that a collection shows comes with the code, in
  `collections/<collection>/`.
- **A block imports** only `@foliwake/block-kit` and files of blocks with the same code name.
- **`package.json`** has the scripts `check` and `test`, and `"pages"`: the number of pages the link checker must find.
- **`content/how-this-is-made.md`** is written from `HOW-IT-IS-MADE.md` by `npm run guide`, which adds the list of the
  sections and their anchors. A demo that explains itself better in a few words has a `PAGE.md`: then the page is written
  from it, and the guide is read on GitHub, as in Every Opening. A test of the demo compares them. Kitchen Notes is the
  exception: its page is a short tutorial, written by hand, and `tools/copies.mjs` names it in `WITH_TUTORIAL`.
- **`DATA-LICENSE`** holds the full text of CC0 1.0 for our own texts and drawings, below one sentence that names what
  it covers. Copy it from Kitchen Notes and change that sentence. Then list every third-party item that it does not
  cover, with its source and licence: data (OpenStreetMap, Natural Earth, Lichess), pictures and fonts. They keep their
  own licences, and where a licence asks for a credit, the page shows it. The code is Apache-2.0.
- **`template.json`** is for `foliwake create <folder> --template <demo>`, which copies this folder for a reader.
  Without the file, the demo cannot be copied that way; `{}` is enough. The file itself is not copied.

  ```json
  {
    "leaveOut": ["content/showroom.md", "voice/records"],
    "note": "The recorded voice is not free to reuse. HOW-IT-IS-MADE.md, section 6, says how to record your own."
  }
  ```

  - `leaveOut` lists files and folders that a copy does not get: what its licence does not allow, or what only the
    showroom needs. Each of them must exist.
  - A link to such a file must be a paragraph of its own; it is left out too. A link inside a sentence makes the command
    refuse the demo.
  - A link to a file of the media catalog, `[…](asset:…)`, is **not** left out, and the site of a copy does not have the
    file: until its author adds one, `foliwake dev` warns and a preview refuses the page. So either the guide makes that
    file, as in Every Opening, or only `content/showroom.md` has the link, as in Australia.
  - `note` is one line of at most 300 characters. The command prints it.
  - In the `foliwake.config.json` of the demo, a rule of `mappings` may have only `match` and `path`. One more form is
    taken: `{ "match": "showroom.md", "ignore": true }`, for one Markdown file that `leaveOut` leaves out
    (`content/showroom.md`). The copy gets neither the file nor the rule. It needs create-foliwake 0.17.0 or newer.
  - A demo with `"collections": {}` (structured content) needs create-foliwake 0.18.0 or newer.
- **No `.github/`** in the folder: this repository has one set of checks.
- **No large file in Git**, now or in its history: check with `git rev-list --objects --all`. Large data and recordings
  go into the media catalog of the site, with names that begin with the demo's folder:
  `foliwake asset add <file> --as <demo>/<name>`, and the page links `[…](asset:<demo>/<name>)`. PUBLISH.md, step 6,
  lists every name; a test compares. The operator adds the files before the merge. What a build leaves in the folder is
  named in a `.gitignore` of the demo. Where the names cannot be looked up, the link checker says "Not checked".
- **The shared files** (`styles/styles.css`, `scripts/components.js`, `components/guide-contents/`, `tools/crawl.mjs`,
  `tools/guide.mjs`, `tools/media-links.mjs`, `access.yaml`, `jsconfig.json`, `.gitignore`, `LICENSE`) are written into
  the folder by step 4. Kitchen Notes does not get the two that make a guide. A different version in the demo is overwritten: put what the demo needs into its template, and
  what it ignores into a second `.gitignore` in a folder below.

## 3. Bring it in

Work on a clean tree. This keeps the history of the demo:

```sh
git subtree add --prefix demos/<demo> ../demo-<name> main
git rm -r demos/<demo>/.github
```

Every commit of that history comes along, large files too. If a large file was ever committed there, copy the files
instead and name the source commit in the commit message.

Then change, in the demo: section 4 of its guide and its README, which begin with `npx foliwake@0.28.0 create my-<demo>
--template <demo>` (see Kitchen Notes), and every mention of its old repository.

## 4. Connect it

1. **`foliwake.config.json`**: copy the source `kitchen-notes` and replace the name in every line. Then look at `files`,
   beside `sources`. It is one setting for the whole site:
   - `{}` lets pages link GeoJSON and MP3 files beside them. Australia needs that. Files of the media catalog need no
     setting to be linked.
   - `"allow"` adds further kinds and keeps those. Every Opening needs `{ "allow": ["indexed"] }`, for the file beside
     the page in section 5 of its guide; write that in place of `{}`, and it serves Australia too. A test compares the
     setting with what each demo asks for.
   - A demo with data files needs an engine that knows `files`, and `indexed` needs `cf965e75` or later: an older engine
     refuses the whole configuration. A page must read a `.fwix` file in parts, at most 2 MiB at a time.
   - `"limits"` raises the size of a kind. The live page of Every Opening reads a file of 2 GB, and without it 100 MB
     are allowed. A file over 64 MiB also needs the engine of PUBLISH.md, step 1.
   - The site on the server needs the same setting (PUBLISH.md, step 4).
   - A demo can show larger data here than in its own folder. Then `content/showroom.md` is its first page here, and
     `index.md` the one of the demo. The showroom ignores `index.md` in its `mappings`, and a copy of the demo leaves
     `showroom.md` out (`template.json`). The demo's own `mappings` ignore `showroom.md`, so `foliwake page check` in
     the demo's folder does not read the data of the showroom. The two need different ids, because a sync compares
     ignored pages too. Every Opening and Australia do this, and a test checks that the two pages differ in the id and
     in what belongs to files of the media catalog only. With a `PAGE.md`, `npm run guide` also writes
     `content/showroom-how-this-is-made.md` with the link of `showroom.md`, and it needs the same rules as `showroom.md`.
2. **`content/frame/<demo>.md`**: copy `content/frame/kitchen-notes.md`; a new `id`, `path`, title and three links.
3. **`content/data/demo.json`**: two rows, `<demo>` and `<demo>-guide`.
4. **`content/index.md`**: its entry (section 5), and a picture of the demo's first page, a PNG of 1440 × 1260 pixels.
   The picture is not a file of this repository. Attach it to the pull request; the operator puts it into the site's
   media catalog as `screenshots/<demo>` before the merge (PUBLISH.md, "A screenshot of the home page"). The order is
   Every Opening, Australia, Kitchen Notes, with `---` between two entries. The first entry gets the whole width, the
   next two share a row; the styles see to it.
5. **`package.json`** at the top: raise `pages` by the number of pages of the demo.
6. Run `npm run copies`. It copies the demo's `models/` and `collections/` to the top, and its table of pages, with
   `/<demo>` in front of every address, to `content/data/`.

## 5. The entry for the home page

The home page lists only what is here. An entry looks like this:

```md
:::showroom-demo

![What the picture shows, for people who cannot see it.](asset:screenshots/quakes)

## Quakes

[Open Quakes](demo:quakes)

- **What you see** …
- **What to try** …
- **What it shows** …
- **The guide** [How Quakes is made](demo:quakes-guide)
- **Data and licence** …, from …, under …. Our own texts are CC0 1.0, the code is Apache-2.0.
- **What it does not show** …

:::
```

All six lines are required, in this order. The page folds the last two away until a reader opens them. Say nothing about
speed, size or use that was not measured.

## 6. Check

```sh
npm run check:all
```

It must end without an error. It checks the copies, the names, the sources and the home page entry. Then, for the
showroom and for every demo as a site at "/", it runs the tests, starts the site and follows every link. `FOLIWAKE`
names another command than `foliwake`, and `PORT` another port than 3000. The showroom needs the engine of PUBLISH.md,
step 1: an older one shows an error in place of `/chess`, and the check fails. `LINKS=no` leaves the running sites out.

Also look at it: the first page and the guide at 390 and 1440 pixels, light and dark, in both places. Then make a
copy with the command of its guide, and follow the guide there. Before the change is on GitHub, the command can read it
from this computer:

```sh
mkdir /tmp/showroom
git archive --format=tar.gz --prefix=showroom/ -o /tmp/showroom/showroom.tar.gz HEAD
python3 -m http.server 8011 --bind 127.0.0.1 --directory /tmp/showroom    # leave it running
```

```sh
FOLIWAKE_SHOWROOM_ARCHIVE=http://127.0.0.1:8011/showroom.tar.gz \
  npx foliwake@0.28.0 create my-kitchen --template kitchen-notes
```
