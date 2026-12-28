---
id: australia-how-this-is-made
title: How this is made
description: From an empty folder to the story on a server of your own, then one border corrected, published and taken back.
template: australia
authoring: blocks-v3
---

# How Six colonies, one country is made

Follow this guide from an empty folder, and you end with the same story on a server on your own computer. You correct a border and the sentence about it, publish both together, and take both back with one command.

---

:::section-metadata

style: contents

:::

:::guide-contents

Contents

:::

- [1. What you get](#what-you-get)
- [2. What is in this folder](#what-is-in-this-folder)
- [3. Versions](#versions)
- [4. Build the sample](#build-the-sample)
- [5. Run it locally](#run-it-locally)
- [6. The data](#the-data)
- [7. The Foliwake configuration](#the-foliwake-configuration)
- [8. The page](#the-page)
- [9. Preview](#preview)
- [10. Production](#production)
- [11. Update the data](#update-the-data)
- [12. Make it yours](#make-it-yours)
- [13. Limits](#limits)
- [14. Costs](#costs)

---

## 1. What you get {#what-you-get}

- One story of ten chapters, and this guide: 2 pages.
- A map beside the story. It always stands at the year that the text tells, and a slider shows any other year. You can look closer and move it.
- One chapter at a time, whole, with its picture on the map. On a phone the picture stands at the end of the text.
- A voice that tells the whole story like a film: the sentence being read is marked, and the page, the years and the borders follow. Nothing plays, and nothing of it is loaded, before you press "Play the story".
- The borders as GeoJSON files, built from one table that names the document behind each border.

What it does not do: it loads no map tiles and no map library. It shows no borders of Aboriginal and Torres Strait Islander nations, because that needs other sources and the consent of their communities.

## 2. What is in this folder {#what-is-in-this-folder}

| Path | What it is |
| --- | --- |
| `content/` | The pages, their pictures, and in `content/data/` the files that the map loads. Authors work here. |
| `content/showroom.md` | The story with the links to the recorded voice. Only the showroom has the recordings, so your copy does not have this file. `npm run voice -- --save` writes it from `content/index.md` |
| `content/data/borders.json` | The table of the borders: years, parts, documents. Authors work here too. |
| `content/data/australia.json` | The table of names: the pages with their addresses, and the names of the map |
| `content/data/events.json` | The table of events that the story tells |
| `models/`, `collections/` | What the fields of each table are, and which file each collection reads: code |
| `pipeline/geometry.json` | Where the map writes the names, and the ruled lines: drawing only |
| `pipeline/*.mjs` | The scripts that build the files in `content/data/` from the table |
| `voice/` | What the voice reads: the rules for years, dates and degrees, and a script that says what to record. `voice/records/` notes which text each recording reads |
| `pipeline/outlines/` | The outlines of today's states, from Natural Earth: the input of the scripts |
| `components/australia-map/` | The block of the map: its fields, styles and scripts |
| `templates/australia/` | The look of every page of this demo, and its typeface |
| `components/guide-contents/`, `tools/guide.mjs` | The contents beside this guide, and the script that writes this page from `HOW-IT-IS-MADE.md` |
| `styles/styles.css` | The frame that all demos of the showroom share: header, footer, plain defaults |
| `scripts/components.js` | The loader that starts the blocks, as `foliwake create` wrote it |
| `tools/`, `tests/` | A link checker, and checks of the borders, the story, the voice and the folder |
| `tests/browser/` | A walk through the story in a real browser, at six sizes of the window |
| `foliwake.config.json` | Where the code and the pages are, for work on your own computer |
| `site.yaml`, `access.yaml` | Settings that travel with the code |

## 3. Versions {#versions}

This guide was followed on 16 December 2026 with Node.js 22.23, the `foliwake` command 0.16.0, and the server image
`ghcr.io/foliwake/foliwake:main` at commit `03c04c0`. The steps with recordings (section 6) were run on 28 December 2026
with two chapters, the command 0.28.0 and a server at commit `9fd4073`, started without Docker. If `foliwake dev` says
`unknown key "files"`, your image of the server is too old: `docker pull ghcr.io/foliwake/foliwake:main`. You need
Node.js 22.22 or newer, Git, and Docker 23 or newer with Compose 2.24 or newer. The project has no dependencies, so
there is no lockfile and nothing to install for it.

```sh
npm install -g foliwake@0.28.0
foliwake --version
```

Foliwake is an early beta: commands can change between versions.

## 4. Build the sample {#build-the-sample}

It needs no account. One command downloads this demo into a new folder, without the recordings of the voice, checks it, and makes the first commit of a repository of its own, because a Foliwake server takes code from commits:

```sh
npx foliwake@0.28.0 create my-australia --template australia
cd my-australia
```

The name of the folder is also the name of your site in section 9: at most 12 lowercase letters, digits and hyphens. If you choose another one, use it wherever `my-australia` stands below.

The recordings are not free to reuse (`DATA-LICENSE`). They are not in the repository but in the Media of the showroom's
site, and your copy does not link them. The story works without them, and no button for a voice is shown. Section 6 says
how to add your own.

Build the borders. The input is in the folder, so this needs no network:

```sh
npm run borders         # writes colonies.geojson (275 KB) and lines.geojson (1 KB)
git status --short      # prints nothing: the same input gives the same files
```

Now check the folder and look at the pages:

```sh
npm test                # 52 tests pass
npm run check           # 0 errors: the server runs the same checks on the code
foliwake dev --watch    # leave it running; it starts the engine in Docker
```

The first time, `foliwake dev` downloads the engine: a Docker image of about 240 MB. In a second terminal, in the same folder:

```sh
node tools/crawl.mjs http://127.0.0.1:3000 2
```

It follows every link and must end with `2 pages, 17 addresses, 0 problems`.

## 5. Run it locally {#run-it-locally}

Open `http://127.0.0.1:3000/`. The map shows the states of today. Scroll to "1859–1862: Queensland moves west" and go on slowly: "1861" turns red in the text, and South Australia grows to the west; then "1862", and Queensland does. The space bar goes from one year to the next. Press the underlined word "Tasmania" in the chapter before: the map goes to 1856, the first year of that name.

Change a sentence in `content/index.md` and save: the page in the browser follows. A mistake in a page is shown in the browser with its file and line. Stop the command with Ctrl+C.

With Chrome installed, you can let it walk through the whole story:

```sh
npm run walk -- http://127.0.0.1:3000/
```

At every position one chapter must be in sight, the map must stand at the year that is marked in it, and no picture may cover a border, a name or a button. It must end with `0 problems`.

## 6. The data {#the-data}

**The source.** The outlines come from [Natural Earth](https://www.naturalearthdata.com) 5.1.1, 1:10m states and provinces, which is in the public domain. `DATA-LICENSE` lists the licence of every picture and file.

**Step 1, rarely needed: the outlines.** `sh pipeline/outlines.sh` downloads Natural Earth (14 MB), checks its SHA-256, and takes today's states and the countries around Australia out of it. It leaves out details smaller than about 2 km and islands smaller than about 12 km². A border that two states share is simplified once, so they still fit together. The results are `pipeline/outlines/states.json` (54 KB) and `content/data/neighbours.geojson` (33 KB), and both are in the repository.

**Step 2: the borders.** `npm run borders` reads the table `content/data/borders.json`. One row of it:

```json
{
  "id": "south-australia-1836", "colony": "south-australia", "from": 1836, "to": 1861,
  "land": "SA east of 132",
  "source": "Letters patent, 19 February 1836, proclaimed on 28 December 1836",
  "change": "South Australia: 132° to 141° E, south of 26° S",
  "source_link_text": "Letters patent", "source_link": "https://www.foundingdocs.gov.au/item-did-2.html"
}
```

It says: from 1836 up to 1861, South Australia was the part of today's state that lies east of 132° E. A row's `id` is
its colony and its `from`. Where the name of a colony stands on the map, and the lines ruled across it, are drawing
only: they are in `pipeline/geometry.json`. `pipeline/regions.mjs` cuts the states along such lines and joins the parts.
The result is `content/data/colonies.geojson`, one shape for each row.

**What is approximate.** Where a border was a river or a range, today's border stands in for it. The map shows each year as it ended. `npm test` checks that from 1829 on the colonies of every year cover the whole continent, without gaps and overlaps. It cannot check that a date is right: for that, each row names its document, and the page links them.

`content/data/places.geojson`, the towns, is written by hand.

**How the files get to the site.** There is no separate upload. In section 9, `foliwake connect` sends the code of your
last commit, and `foliwake preview` sends everything in `content/`: the pages, the pictures and the borders. Only the
recordings of a voice go another way: into the Media of your site, its store of named files, with a command of their own
(below). All of it ends in the storage of your server: in this guide its own disk, a Docker volume; an S3-compatible
bucket, when a server is installed with one. The commands are the same.

**The voice.** The text of the page is the transcript: what is spoken is what is written, and only the way of saying it is settled elsewhere. `voice/spoken.mjs` holds these rules: "141° E" is "one hundred and forty-one degrees east", "26 January 1788" is "the twenty-sixth of January seventeen eighty-eight". Pictures and the lines about them are not read.

To add a voice of your own, read the text yourself or use a speech service. The recordings go to your server, so make
the site first (section 9, up to `foliwake connect`):

1. `npm run voice` prints the text for each chapter, its number of characters and the file to write, for example
   `voice/recordings/queensland.mp3`. Git ignores this folder.
2. Record the chapters. You need not do all of them: a chapter without a recording is passed over.
3. Make the files small. Speech needs one channel and 48 kbit/s, about 350 KB for a minute:

   ```sh
   mkdir -p voice/recordings
   ffmpeg -i queensland-original.mp3 -map_metadata -1 -ac 1 -b:a 48k voice/recordings/queensland.mp3
   ```

4. `npm run voice -- --save` puts a link to each recording into its chapter in `content/index.md`,
   `[Listen to this chapter](asset:australia/voice/queensland)`, and writes a small record,
   `voice/records/queensland.json`: a hash of the text that was read, and the SHA-256 of the recording. For each new
   file it prints the command that sends it:

   ```sh
   foliwake asset add voice/recordings/queensland.mp3 --as australia/voice/queensland
   ```

   Run these commands. `foliwake preview` refuses the page while it links a name that Media does not have
   (`CONTENT_ASSET_UNKNOWN`).
5. Optional: `npm run voice -- --measure` finds out when each sentence begins and notes it in the record and in the
   chapter (`voice-starts`). It needs [whisper.cpp](https://github.com/ggml-org/whisper.cpp) with its model
   `large-v3-turbo`, and nothing leaves your computer. Without it the page estimates the times from the length of the
   sentences, so the mark in the text and the years can be some seconds early or late.

   ```sh
   WHISPER_MODEL=~/models/ggml-large-v3-turbo.bin npm run voice -- --measure
   ```

6. Commit `content/index.md` and `voice/records/`.

Listen to it in the preview. The `foliwake dev` of the npm command runs in Docker, without your sign-in, so there a link
to Media leads nowhere: the terminal says `CONTENT_ASSET_UNCHECKED`, the words "Listen to this chapter" stand in the
text, and there is no button for the voice.

When the text of a chapter changes later, `npm test` fails and names the chapter; nothing else warns. `npm run voice`
prints the new text and marks that chapter. Then record it again, and run `--save` and `--measure` again. Both refuse a
changed text as long as the recording is the old one. `--save` now prints the command with `--update`: the name gets a
second version. Live pages keep the version they were published with until you preview and publish the story again, so
the new text and the new recording go live together.

To take a recording out, delete its file and its record, and run `--save`.

Why the recordings are not in Git: ten of them are 3.4 MB, Git keeps every one that was ever committed, and a server
takes at most 512 KiB of history from a folder without a repository address (section 13).
`foliwake asset fetch --item australia/voice/queensland` brings one back from the server. Keep the originals in a safe
place.

## 7. The Foliwake configuration {#the-foliwake-configuration}

`foliwake.config.json` names the folder of the pages and gives each file its address:

```json
"files": {},
"mappings": [
  { "match": "index.md", "path": "/" },
  { "match": "{page}.md", "path": "/{page}" }
]
```

`"files": {}` allows GeoJSON files beside the pages. Without it, a link to such a file is an error. A link to Media does
not need it.

The files themselves do not say where they are published. That is why the same files can be a site of their own and a section of the showroom.

In `site.yaml`:

- `delivery.csp: strict` makes live pages load scripts, styles, images and data from their own host only.
- `chrome` names the two pages that every page shows as its header and footer.
- `head` sets the icon, the colour of the browser's bar and the name in link previews.

`access.yaml` opens every page to everyone, for delivery services that ask.

**Links** go through the table of names, the collection `australia`, because an address such as `/how-this-is-made` is
wrong inside the showroom. `"collections": {}` in `foliwake.config.json` turns collections on. `models/term.json` says
what a row has: an `id`, a `label` and maybe an `href`; `collections/australia.json` says that the rows are in
`content/data/australia.json`. A row with an address is a link to a page. A row without one is a name on the map, and
the map's script makes it a button:

```md
[Queensland](australia:queensland) was proclaimed on 10 December 1859.
```

**References to rows.** The story points at two more tables in the same way. Each document that a chapter names
is a link to its row in `borders`, and a few sentences point at their row in `events`:

```md
[Letters patent of 6 June 1859](borders:queensland-1859) made the north-east a colony, …
[It was proclaimed on 10 December 1859](events:queensland-1859).
```

The words stay the author's; the row adds the rest. The `display` in `models/border.json` puts the row's `source`
on hover and makes the words a link to its `source_link`; a row without a link gives the words and the hover only.
`models/event.json` puts the year on hover. Written as inline code in place of a link, a reference shows the row's
own label instead of the author's words: for a border, its `source`.

A key that no row has is an error: `foliwake page check` names the reference, and a preview leaves the page out. So
when a row's `id` changes, its references in `content/index.md` change with it. The map's script makes only the
`australia` names buttons; references to borders and events stay links and words.

The table of documents at the end of the page is still written by hand, because a block cannot read a collection
yet. `npm test` checks that it equals the rows of `borders` that have a `change`.

**In the showroom** the same pages live below `/australia`. The showroom reads this folder with rules of its own, in the
`foliwake.config.json` at the top of its repository, and with `content/showroom.md`, the story with the voice, as the
first page. Its copy of the table of names has `/australia` in front of every address.

## 8. The page {#the-page}

What happens when a reader opens the story:

1. The server answers with finished HTML made from `content/index.md`. The text, the pictures, the table of documents and links to the data files and the recordings are in it.
2. The browser loads `styles/styles.css`, then `templates/australia/australia.css`, then the styles of the map.
3. `scripts/components.js` finds the map's block and loads its script. If that fails, the page stays a column of text and pictures.
4. `components/australia-map/australia-map.js` loads the four data files through the links in the block (`files.js`). It finds them by name, because a published file has another address.
5. `drawing.js` draws everything once as one SVG, with the names and the ruled lines over it. `projection.js` turns degrees into pixels, and `zoom.js` lets the reader look closer.
6. `story.js` reads the chapters: their sentences, years, places and pictures. `cards.js` shows one of them at a time, in one place. `reading.js` answers what is being read: the chapter, the sentence and so the year. Everything else follows this answer: the drawing switches areas on and off, `pictures.js` lays the picture on the map, `marks.js` marks the year in the text, and `paging.js` makes the space bar go to the next year.
7. `strip.js` is the slider. It also tells a screen reader the year and the colonies of that year.

8. `voice.js` plays the recordings one after another, and `follow.js` moves the page so that the sentence being read is in sight. When the reader moves the page, it is left alone until the voice arrives at the same place; in another chapter, the voice comes to the reader.

An author sets a chapter in the lines at its beginning:

```md
:::section-metadata

id: queensland
style: chapter
years: 1859, 1861, 1862
show: queensland, brisbane
picture: 149.6, -10.2, 162, -21.5

:::
```

- `years` are the years that the text tells, in its order. You write only the numbers: the page finds each one in the text, and the map changes at the beginning of that sentence. `npm test` fails when a year is not in the text, and when a border changes in a year that no chapter tells.
- `show` makes areas and towns stand out. With `extent` the map moves closer.
- `picture` is the piece of sea in which the picture of the chapter lies on a wide screen: west, north, east, south. With `picture-place: sydney` a thin line leads from it to that town.

## 9. Preview {#preview}

Start a server on your computer. It asks for an e-mail address, sends no mail, and prints a link that signs you in:

```sh
foliwake docker install
foliwake login http://localhost:8080
```

Make a site for this folder. The command sends the code of your last commit, and the site takes the address rules and the permission for data files of section 7 from the project file:

```sh
foliwake connect --create my-australia --repository none --server http://localhost:8080
```

The command also prints next steps for a repository on GitHub. You do not need them here.

Now build the preview. The command first uploads the pages, the pictures and the data files of `content/`, then the server makes the preview from them:

```sh
foliwake preview
```

It is at `http://my-australia.preview.localhost:8080/`. Only people with an account on your server can open it.

## 10. Production {#production}

**The first publication.** The command lists what will go live and asks. There are 4 pages, because the header and the footer are pages too:

```sh
foliwake publish
node tools/crawl.mjs http://my-australia.live.localhost:8080 2
```

The site is at `http://my-australia.live.localhost:8080/`.

**An update** is section 11: there a border and its sentence change together.

**A rollback.** One command takes back the latest change to the live site, with its text, its data, its pictures and its voice:

```sh
foliwake release rollback
```

It shows what will change and asks. A rollback returns the whole site to an earlier release. On your own copy that is what you want. On a site with other sections, such as the showroom, it would take them back as well. There, the older text and data are published again instead.

**New code.** Scripts, styles, templates, `models/` and `collections/` are code; the tables in `content/data/` are not.
The server takes code from your last commit only, so commit it first. After a change of a colour, for example:

```sh
git commit -am "Another colour for Victoria"
foliwake preview
foliwake publish        # asks before it releases the code too
```

The code and the pages go live as one release, so one rollback takes back both.

**A deletion.** To take this guide off the live site, first remove its line from `content/nav.md` and publish that, so that no link leads nowhere. Then:

```sh
foliwake project unpublish content/how-this-is-made.md
git rm content/how-this-is-made.md
```

Remove its row from `content/data/australia.json` too. The table is content, and no page shows that row any more, so
nothing else changes.

**A cache that was not refreshed.** This setup has no cache, so there is nothing to refresh. With a cache, a publication can succeed while the refresh fails; `foliwake operation recover --wait` tries the refresh again.

## 11. Update the data {#update-the-data}

Queensland took in the islands of Torres Strait in two steps, in 1872 and in 1879. The story adds them in 1879. Suppose you decide for 1872. That is one decision in two places, the data and the text, and they belong into one commit.

1. In `content/data/borders.json`, find the two rows of `queensland` that meet in 1879. Change `"to": 1879` and
   `"from": 1879` to 1872, the `id` of the second row to `queensland-1872`, and its source to
   `Letters patent, 30 May 1872`.
2. Build the data again:

   ```sh
   npm run borders
   ```

3. In `content/index.md`, write `The map adds them in 1872, [the year of the first letters
   patent](borders:queensland-1872).` in place of `The map adds them in 1879, [when a law described them
   all](borders:queensland-1879).` The reference must name the new `id`: the old one is an error now. In the settings of
   that chapter, write `years: 1863, 1869, 1872` in place of `years: 1863, 1869, 1879`. The table at the end of the page
   has a row for 1879: change its year too.
4. Check and commit. The difference shows the decision in the table, the two shapes that changed, and the sentence:

   ```sh
   npm test
   git diff --stat
   git commit -am "Torres Strait: drawn from 1872"
   ```

5. Preview, look at it, publish:

   ```sh
   foliwake preview
   foliwake publish
   ```

The list names one page, `/`. A page and everything it links, its data, its pictures and its recordings, are one unit: they were previewed together and go live together. Move the slider to 1875, and the islands north of Cape York have the colour of Queensland.

Now take it back. On your own copy, one command takes back the text and the data together:

```sh
foliwake release rollback
git revert --no-edit HEAD
```

The first command returns the live page to the old text **and** the old borders. With a voice it is the same: the new recording and the new sentence go live in one step and back in one step. The second does the same in your folder; without it, the next publication would bring the change back.

If nothing changed, `npm run borders` writes the same bytes, and `foliwake publish` says "Nothing to publish" and makes no release.

## 12. Make it yours {#make-it-yours}

- **Another country.** Put your outlines into `pipeline/outlines/states.json`: a code and its rings for each part. Write your own table, and change the extent `CONTINENT` in `components/australia-map/drawing.js` and the years in `australia-map.js`. Countries that lie across 180° need more work.
- **Another story.** Replace the chapters in `content/index.md`. `npm test` tells you when a chapter points to a name that does not exist in its years.
- **Another look.** Colours of the page are at the top of `templates/australia/australia.css`, colours of the map at the top of `components/australia-map/australia-map.css`.
- **More pictures.** With them the history of your repository soon passes 512 KiB, and then the server no longer takes
  the code from your folder. Put the repository on GitHub or GitLab and give its address to `foliwake connect` in place
  of `none`.
- **This guide.** Edit `HOW-IT-IS-MADE.md` and run `npm run guide`, which writes the page you are reading from it.

When you are done, remove the server and everything on it:

```sh
foliwake docker remove --delete-data
```

## 13. Limits {#limits}

| Limit | Number | What would remove it |
| --- | --- | --- |
| Code sent from a folder without a repository address | 512 KiB of Git history; this demo starts at about 400 | a repository address |
| One GeoJSON file | 5 MB unless the site allows more | `files.limits` of the site |
| All data files of one release | 50 MB unless the site allows more | `files.maxReleaseBytes` of the site |
| Rollback | the whole site, not one page | planned for data sets, not for pages |
| Detail of the borders | about 2 km | a smaller tolerance in `pipeline/outlines.mjs`, and larger files |

## 14. Costs {#costs}

Measured on 15 December 2026 in Chromium, 1440 pixels wide, on the local server of section 9, without a cache:

| Visit | Requests | Transferred |
| --- | --- | --- |
| The story, first visit, to its end | 32 | 736 KiB |
| The story again | 1 to the server, the rest from the browser's cache | 1 KiB |

The recordings were left out; all ten are 3.4 MB, and each is loaded when the voice comes to its chapter. The four data files are 313 KiB of the first visit. This server sends them uncompressed; compressed with gzip they would be about 46 KiB. Operations on the store were not measured yet. With the data volume of section 9 they cost nothing.
