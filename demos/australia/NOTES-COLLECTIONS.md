# Notes: the switch to collections

Status: switched in the repository, not yet live. `references/australia.json` is gone; the engine reads the
collections (`"collections": {}` in `foliwake.config.json`). Sheets are out, all rows are files in git.
What waits: the server's site needs the same setting before the code release, and the table of sources (below) is
not done yet. The references to borders and events in the prose are done.

## What is here

| File | What it is |
| --- | --- |
| `models/term.json` | `id`, `label`, optional `href`. Display: the label, and the link when there is one |
| `models/border.json` | One border decision: `colony` (ref), `from`, `to`, `land`, `source`, and its table row |
| `models/event.json` | `year`, `title`, `place` (ref `australia`), `source` |
| `collections/{australia,borders,events}.json` | Each reads `content/data/<name>.json` from the source `content` |
| `content/data/australia.json` | The 2 pages and 21 names of `references/australia.json`, as rows |
| `content/data/borders.json` | The 25 rows of the old `pipeline/borders.json`; key `<colony>-<from>` |
| `content/data/events.json` | 9 events, each told in `content/index.md` |
| `pipeline/geometry.json` | Drawing only: where names stand (per colony, per border) and the ruled lines |

The pipeline reads `content/data/borders.json`, the names from `content/data/australia.json`, and
`pipeline/geometry.json`. The GeoJSON files it writes are byte-identical to before (`tests/borders.test.mjs`).

Label positions and ruled lines stay in the pipeline: they are coordinates for the drawing, no text names them, and
no reader needs them as entities. A border row holds facts; `geometry.json` says how to draw them.

## The switch (done)

One commit, one code release and one publish:

1. `git rm references/australia.json`. Links `australia:<name>` and `story.js` stay as they are.
2. `tests/repository.test.mjs` reads `content/data/australia.json`; the equality test in
   `tests/collections.test.mjs` goes.
3. In the showroom: `tools/copies.mjs` copies `models/` and `collections/`, and sets `from.source` to the
   showroom's source id `australia` (the demo's is `content`), with `data/<name>.json` unchanged. A table with
   addresses of pages, here `australia.json`, cannot be read from the demo's folder there, because its pages live
   below `/australia`: `tools/copies.mjs` writes a copy with `/australia` in front of every address into the
   showroom's own `content/data/`, and its collection reads that copy from the source `home`.
4. `HOW-IT-IS-MADE.md` (rendered as a page, so not changed before the switch): the table of files names
   `content/data/borders.json`, `pipeline/geometry.json`, `models/`, `collections/`; section 11 edits rows in
   `content/data/borders.json`; the deletion step edits `content/data/australia.json`. Run `npm run guide`.

### References to borders in the prose (done)

Not part of the switch: they change the HTML of the story, and the switch keeps it as it was. Done since, with the
link form and the words below. The display of `models/border.json` got `"title": "source"`, so that the two rows
without a `source_link` (1832, 1938) still show their document on hover, and the linked ones name it too. Five
sentences also point at their row of `events` (1825, 1836, 1859, 1901, 1911). The words stay the same, but a link
is a piece of the text of its own, so the `sha256` of seven voice records changed (not `spoken`): `npm run voice --
--save` noted them, with the same recordings and times.

Each document the story names becomes a link to its row. The author's words stay; the row gives `title` and `href`.

| Chapter | Words that become the link | Reference |
| --- | --- | --- |
| 1788 | the commission of Governor Arthur Phillip | `borders:new-south-wales-1788` |
| 1825 | The commission of Governor Ralph Darling, of 16 July 1825 | `borders:new-south-wales-1825` |
| 1825 | On 3 December 1825 | `borders:van-diemens-land-1825` |
| 1829 | Captain James Stirling proclaimed | `borders:swan-river-colony-1829` |
| 1829 | Stirling's commission as governor | `borders:western-australia-1832` |
| 1836 | Letters patent of 19 February 1836 | `borders:south-australia-1836` |
| 1851 | On 1 July 1851 | `borders:victoria-1851` |
| 1851 | On 1 January 1856 | `borders:tasmania-1856` |
| 1859 | Letters patent of 6 June 1859 | `borders:queensland-1859` |
| 1859 | On 10 October 1861 | `borders:south-australia-1861` |
| 1859 | Letters patent of 13 March 1862 | `borders:queensland-1862` |
| 1863 | Letters patent of 6 July 1863 | `borders:northern-territory-sa-1863` |
| 1863 | when a law described them all | `borders:queensland-1879` |
| 1911 | On 1 January 1911 | `borders:federal-capital-territory-1911` |
| 1911 | In 1915 | `borders:jervis-bay-territory-1915` |
| 1911 | In 1938 | `borders:australian-capital-territory-1938` |

None of them is inside an `australia:` link. Before the switch, check that the voice test still sees the same text:
a link changes the HTML, not the words. A row with a `source_link` makes an outside link in the story; the others give
a `<span>` with a title.

### The table of sources (later)

Not part of the switch, for the same reason, and the order below is still open.

The 14 rows written by hand at the end of `content/index.md` become a block `australia-sources` with one field
`{ "type": "collection", "collection": "borders", "fields": ["from", "change", "source_link_text", "source_link"] }`
and the paragraph `` `borders:*` ``. Its code keeps the rows with a `change` and sorts them by `from`
(`tests/collections.test.mjs` renders it so today). The 1911 row is on `federal-capital-territory-1911` only.

Open: `borders:*` is in source order, and the rows are by colony, because the GeoJSON keeps that order. Without
scripts, the engine's own table would show all 25 rows by colony. If that is not readable enough, either a second
collection `sources` over the same file with `rows.when` on a `bool` column (if two collections may read one file),
or rows by year and a fixed colony order in the pipeline (one intended change of `colonies.geojson`).

### Still in two places after the switch

- `years:` in the settings of each chapter repeat the `from` of its borders.
- The current names in `content/data/places.geojson` (written by hand) repeat the labels; a test compares them.
