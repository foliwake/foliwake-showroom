---
id: chess-how-this-is-made
title: How this is made
description: Publish a data file that is too big for Git, know which version of it a page uses, and read single records of it in the browser.
template: chess
authoring: blocks-v3
---

# How Every Opening is made

This guide uses a small file on purpose. 31 MB builds in half a minute and needs nothing but your own computer. Real data is often much larger: [the live demo](https://showroom.foliwake.org/chess) answers from one file of 2 GB, with ten million games. You will use the same commands and the same code. What changes is the size of the file and where your server keeps it.

| | This guide | The live demo |
| --- | --- | --- |
| Games | 121,332, January 2013 | 10,644,186, January 2017 |
| Size of the data file | 31 MB | 2.1 GB, 67 times as large |
| What Git holds | a link, one line | a link, one line |
| Upload into Media | `foliwake asset add` | `foliwake asset add` |
| The browser reads to open the board | 78 kB in 2 requests | 92 kB in 3 requests |
| The browser reads for one move | 12 kB in 1 request | 27 kB in 2 requests |
| Where the server keeps the file | on its own disk | in an S3-compatible bucket, needed above 64 MiB |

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
- [4. Build the file](#build-the-file)
- [5. Run it locally](#run-it-locally)
- [6. Upload the file](#upload-the-file)
- [7. The name in the page](#pointers)
- [8. How the page reads the file](#how-the-page-reads-the-file)
- [9. Publish](#publish)
- [10. A new version of the data](#a-new-version-of-the-data)
- [11. Your own data](#your-own-data)
- [12. Make it yours](#make-it-yours)
- [13. For the curious: the chess](#for-the-curious-the-chess)
- [14. Limits](#limits)
- [15. Costs](#costs)

---

## 1. What you get {#what-you-get}

Chess is only the example. After this guide you can:

- **publish a file that is too big for Git**, with one command that goes on where it was when the connection breaks;
- **know which version of the file a page uses**: every release of the page keeps the version it was made with, and
  going back takes both back;
- **read single records of it in the browser**, without a database and without an API.

On the way you build a chess board that shows what people played in the same position, from 121,332 real games. It does not say which move is good, it does not look up a player or a game, and it covers one month at a time.

## 2. What is in this folder {#what-is-in-this-folder}

| Path | What it is |
| --- | --- |
| `content/` | The pages. `index.md` links the data file and lists the openings to try |
| `content/showroom.md` | The same first page with the link to January 2017. Only the showroom uses it; your copy does not have it |
| `content/data/` | The data file, once you have built it, and two tables |
| `components/chess-explorer/` | The one block: its fields, styles and scripts |
| `components/chess-explorer/vendor/` | Two packages that the block uses: the rules of chess, and the reader of the data file |
| `templates/chess/` | The look of the pages |
| `content/data/chess.json`, `content/data/openings.json`, `models/`, `collections/` | Two tables: the pages, with the name and address of each, and the openings of the list, with their ECO codes |
| `pipeline/` | The builder of the data file, in Python, with its last step in JavaScript |
| `tests/` | Tests of the scripts, of the builder, and that the parts of the folder agree |
| `tools/` | A link checker, and the script that writes `vendor/` |
| `components/guide-contents/`, `tools/guide.mjs` | The contents beside this guide, and the script that writes this page from `HOW-IT-IS-MADE.md` |
| `styles/styles.css`, `scripts/components.js` | The frame that all demos share, and the loader that starts the blocks |
| `foliwake.config.json`, `site.yaml`, `access.yaml` | Settings: which files a page may link, the addresses of the pages, the header and the footer |

## 3. Versions {#versions}

This guide was followed on 15 and 16 December 2026 on macOS. The steps with Media, in sections 5 to 10, were run on 28
December 2026 with January 2013 and with a second file under the same name, on a server started without Docker. The
versions:

- Node.js 22.23 and Git. You need Node.js 22.22 or newer.
- The `foliwake` command 0.16.0, and 0.28.0 for Media. 0.27.0 is the first that puts a file of this kind into Media
  under a name.
- The Foliwake engine: the public image `ghcr.io/foliwake/foliwake:main` at commit `03c04c0`, and commit `9fd4073` for
  Media. An image from before Media could be linked refuses the page: `docker pull ghcr.io/foliwake/foliwake:main`.
- Python 3.14, python-chess 1.11.2, NumPy 2.5.5 and zstd, for the builder. You need Python 3.12 or newer.

```sh
npm install -g foliwake@0.28.0
foliwake --version
```

The page itself needs no installation: `package.json` lists only the tools that write `vendor/`. Foliwake is an early beta, and commands can change between versions.

## 4. Build the file {#build-the-file}

**Get the demo.** One command downloads it into a new folder, checks it, and makes the first commit of a repository of its own, because a Foliwake server takes code from commits:

```sh
npx foliwake@0.28.0 create my-chess --template chess
cd my-chess
```

The name of the folder is also the name of your site in section 6: at most 12 lowercase letters, digits and hyphens. If you choose another one, use it wherever `my-chess` stands below.

**Prepare the builder.** It needs one part of Foliwake that is not on npm yet: the library that writes this kind of data file, `.fwix`. So the first commands below get the source code of the whole engine and build that library from it. Only a small part of it is used, but the repository comes with its history and the tools for the build, about 700 MB. You can delete the folder `foliwake-engine` when the data file is built:

```sh
git clone https://github.com/foliwake/foliwake ../foliwake-engine
git -C ../foliwake-engine checkout cf965e75
(cd ../foliwake-engine && corepack pnpm install --frozen-lockfile --ignore-scripts &&
  node tools/build.mjs --package-only)
export FOLIWAKE_ENGINE="$PWD/../foliwake-engine"

python3 -m venv pipeline/.venv
pipeline/.venv/bin/pip install -r pipeline/requirements.txt
```

You also need `zstd`: `brew install zstd`, or `apt install zstd`.

**Download the games**, 18 MB, and check them against the checksum that Lichess publishes:

```sh
mkdir -p pipeline/download
cd pipeline/download
curl -O https://database.lichess.org/standard/lichess_db_standard_rated_2013-01.pgn.zst
curl -s https://database.lichess.org/standard/sha256sums.txt | grep 2013-01 | shasum -a 256 -c
cd ../..
```

**Build the data file.** It takes about half a minute:

```sh
npm run build:data -- pipeline/download/lichess_db_standard_rated_2013-01.pgn.zst \
  --work pipeline/work --out content/data
shasum -a 256 content/data/openings-2013-01.fwix
```

The answer must be `c369cd36db4494d5d22b4dd0632b9d28a556f057544f7f4b61d3f23e4cc565a8`. The same games always give the same file, byte for byte. Section 13 says what is counted.

**Check it:**

```sh
npm test                   # 72 tests pass
npm run test:pipeline      # 17 tests pass
npm run check              # 0 errors: the server runs the same checks on the code
```

## 5. Run it locally {#run-it-locally}

The page asks for its file by a name, and the file gets that name on your server, in section 6. There is no server yet,
so for now link the file in your folder. In `content/index.md`, write:

```md
[Games of January 2013](./data/openings-2013-01.fwix)
```

in place of `[Games of January 2013](asset:chess/openings-2013-01)`. A file beside the page may be linked because of the
setting `"files": { "allow": ["indexed"] }` in `foliwake.config.json`. Then:

```sh
foliwake dev --watch
```

Without this change the page opens too, and you can move the pieces, but the board has no numbers and the terminal warns
`CONTENT_ASSET_UNCHECKED`: nobody can be asked about the name.

The first time, `foliwake dev` downloads the engine: a Docker image of about 240 MB. Open `http://127.0.0.1:3000/`. The list must begin with `e4`, played in 72,488 of 121,332 games. Play it, then `c5`: the title is now [Sicilian Defence](openings:B20), and 11,434 games went on from there.

In a second terminal, in the same folder:

```sh
node tools/crawl.mjs http://127.0.0.1:3000 2
```

It follows every link and must end with `2 pages, 10 addresses, 0 problems`. One of the addresses is the script that reloads the page after a change; without `--watch` there are 9. Stop `foliwake dev` with Ctrl+C.

Nothing has been uploaded yet: this server reads the file from your folder. It does so up to 64 MiB; a larger file has
to be in Media.

## 6. Upload the file {#upload-the-file}

The file does not go into Git. It goes to your server, into the Media of your site: its store of named files. So the
order is: server, site, file.

**The server.** Start one on your computer. It asks for an e-mail address, sends no mail, and prints a link that signs you in:

```sh
foliwake docker install
foliwake login http://localhost:8080
```

**The site.** This command makes it and sends the code of your last commit. The site takes its settings from
`foliwake.config.json`:

```sh
foliwake connect --create my-chess --repository none --server http://localhost:8080
```

It also prints next steps for a repository on GitHub. You do not need them here.

**The file.** `--as` is the name it gets in Media:

```sh
foliwake asset add content/data/openings-2013-01.fwix --as chess/openings-2013-01 \
  --title "Games of January 2013"
```

```text
Site my-chess on http://localhost:8080 (this folder's link)
content/data/openings-2013-01.fwix: added as chess/openings-2013-01 (30.0 MB sent)
  [Games of January 2013](asset:chess/openings-2013-01)
```

The command computes the SHA-256 of the file, a number that belongs to exactly these bytes, and sends the file. The
server checks all of it, and only after that the name exists. The last line is the link for a page. (The command counts
30.0 MB where this guide says 31: its MB has 1,048,576 bytes.)

**When the connection breaks**, or you press Ctrl+C, run the same command again. The server keeps the parts of a large
file that have arrived, and the command sends the rest. As long as the file has no name in Media, the upload is not
finished. When it is there already, nothing is sent:

```text
content/data/openings-2013-01.fwix: already there as chess/openings-2013-01, version 1 (nothing sent)
```

**What the site has:**

```sh
foliwake asset ls
```

```text
chess/openings-2013-01  indexed  fwix 30.0 MB  v1
```

**Where the file ends.** In the storage of your server: here its own disk, a Docker volume. When a server is installed with an S3-compatible bucket, it is that bucket, and the commands are the same. A file over 64 MiB needs such a bucket, because only there it can arrive in parts. Over 100 MB, also raise the limit of the site (section 14).

## 7. The name in the page {#pointers}

**The page links the name, not a file.** If you changed the link in `content/index.md` in section 5, change it back now:
`git checkout content/index.md`. It is the line that `asset add` has printed:

```md
[Games of January 2013](asset:chess/openings-2013-01)
```

**In Git** is this line, **not in Git** is the data file: `content/data/.gitignore` names `*.fwix`. There is nothing
else to commit.

**A name has versions.** Suppose you build January again, with `--min-games 2` (section 12). It is another file, and the
command does not replace the first one by accident:

```text
Error: content/data/openings-2013-01.fwix: "chess/openings-2013-01" shows another indexed file. Add --update to make this file its new version, or name it --as <name>.
```

With `--update` the name has a second version. Version 1 stays where it is.

**A page keeps its version.** `foliwake preview` looks the name up and writes the version it finds into the preview.
`foliwake publish` takes the preview you looked at, so it publishes exactly the file that was checked. A new version in
Media changes nothing on the live page until you preview and publish the page again. And an older release of the page
goes on reading the older version. That is why going back needs no upload (section 10).

```sh
foliwake asset usage chess/openings-2013-01
```

This says which pages use the name, on the live site and in the preview, and in which version.

**What is checked.** `foliwake preview` stops when a page links a name that Media does not have:

```text
  index.md
    ✗ line 15: The media catalog of this site has no item "asset:chess/openings-2013-01".  [CONTENT_ASSET_UNKNOWN]
      → Search the catalog: `foliwake asset ls --query <words>`.
```

**On another computer**, a fresh clone has the link, and the file is on the server. To publish from there, link the
folder to the site. The file is not needed for that:

```sh
foliwake login http://localhost:8080
foliwake site link my-chess --server http://localhost:8080
```

To have the file itself, for example to look at the board as in section 5:

```sh
foliwake asset fetch --item chess/openings-2013-01 --to content/data/openings-2013-01.fwix
```

**`foliwake dev` and Media.** The `foliwake` command from npm runs the engine in a Docker container, and the container
does not have your sign-in. So there a link to Media leads nowhere: the board works without numbers, and the terminal
says `CONTENT_ASSET_UNCHECKED`. Signing in, as the message advises, does not help the container. To see the numbers,
open the preview, or run the scripts of your folder with the pages of the live site, once there is one:

```sh
foliwake dev --remote live --remote-url http://my-chess.live.localhost:8080
```

With the engine on your computer, in a checkout of its repository, `foliwake dev` does look the name up, and fetches the
file at the first request. A file over 200 MB it does not fetch by itself; `foliwake asset fetch --item <name>` puts it
where `dev` finds it.

## 8. How the page reads the file {#how-the-page-reads-the-file}

Nobody should have to download 31 MB to see one position, let alone 2 GB. The file is built so that a page can ask for one record of it. It holds the records sorted by key and cut into blocks, with an index in front:

```text
openings-2013-01.fwix, 31,468,838 bytes

  header, description   227 bytes      how large the parts are, what a key is
  index              25,460 bytes      the first key of each block, and where it begins
  block 1           ~12,000 bytes      records, sorted by key, compressed
  block 2           ~12,000 bytes
  …
  block 2,631
```

The index of this file fits into the first 64 KiB. The file of 2 GB has 182,768 blocks, and its index has two levels: a short one in front that leads to 112 pages of about 15 kB, and one of these leads to the block. So a lookup there takes one request more.

**The four steps.** This is the code of the block `components/chess-explorer/`, without what draws the board.

1. **Find the link.** The page that the server sends holds the link of section 7, but its address is now made of the
   hash of the file, `/media/c369cd36…565a8.fwix`. In `foliwake dev` it has another form. The name and the kind of the
   file stand beside it, in `data-file-name` and `data-file`. `chess-explorer.js` takes the address from the link, so no
   script ever names a file:

   ```js
   const link = dataLinks(ctx.root).find(({ kind }) => kind === 'indexed');
   const file = new OpeningsFile(link?.url);
   ```

2. **Open the file.** `openings-file.js` does it at the first lookup. One request gets the first 64 KiB, with the header and the index. `accept` names the kind of records that this code understands:

   ```js
   openIndexedFile(this.#url, { accept: [FORMAT_TAG] });
   ```

3. **Get one record.** The key is made from the position on the board. The reader looks into the index, fetches the one block that can hold the key, and returns the record, or `null`:

   ```js
   const payload = await file.get([key], { signal });
   ```

4. **Decode it.** `opening-record.js` turns the bytes into moves with their numbers:

   ```js
   return payload && decodePosition(payload);
   ```

`dataLinks` and `openIndexedFile` come from [`@foliwake/client`](https://sdk.foliwake.org/reference/packages/client). A block cannot import a package by its name, so the demo has them in `vendor/foliwake-client.js`.

**Try it.** Open the page where it has its numbers, in `foliwake dev` as in section 5 or in the preview of section 9,
and paste this into the console of the browser. It asks for the position after `e4` and `c5`:

```js
const { dataLinks, openIndexedFile } =
  await import('/components/chess-explorer/vendor/foliwake-client.js');
const { decodePosition } = await import('/components/chess-explorer/opening-record.js');

const [link] = dataLinks(document.querySelector('.chess-explorer'));
const file = await openIndexedFile(link.url);
const payload = await file.get(['644d4afe02564aeb']);
console.table(decodePosition(payload));
console.log(file.stats); // requests: 2, bytes: 77540
```

The first row is `g1f3`, the knight to f3: White won 2,521 of these games, Black 2,549, and 182 were draws.

**What the browser shows.** Open its developer tools, the tab Network, and play a move. One line appears, with the status `206 Partial Content`:

```text
Range:          bytes=12336576-12348579
Content-Range:  bytes 12336576-12348579/31468838
Content-Length: 12004
```

The browser asked for 12,004 of 31,468,838 bytes and got exactly these. A request for the whole file is refused with `403`: the server sends a file of this kind in parts only when it is over 8 MiB. That prevents a download in one go by accident. It does not protect the data: everybody can read all of it, part by part.

**What it cost** stands below the board. After two moves it says "Read so far: 102 kB of one 31.5 MB file, in 4 requests." These are the reader's own numbers, from `file.stats`.

**When something goes wrong**, the reader throws an `IndexedFileError` with a `code`, and the page says it in plain words:

- `HTTP`: no connection, or the server answered with an error.
- `RANGE_NOT_SUPPORTED`: something between the server and the browser does not pass on requests for parts.
- `FILE_CHANGED`: the file was replaced while the page was open.
- `NOT_FWIX`, `DAMAGED`: the bytes are not a whole file of this kind.
- `INCOMPATIBLE_TAG`: the file holds records of a kind that this code does not know.

The board itself works in all of these cases. The [reference of the reader](https://sdk.foliwake.org/reference/packages/client) lists all codes and the other ways to read, such as all records whose key begins with something.

## 9. Publish {#publish}

The file is in Media. Now build the preview. The command sends the pages, with the link:

```sh
foliwake preview
```

The data file is not sent again. `Files sent by pointer: 1 (1 already stored, 0 uploaded, 0 bytes sent)` in the answer
is the copy in `content/data/`: the command looks at every data file of the folder, and the server has this one.

The preview is at `http://my-chess.preview.localhost:8080/`. Only people with an account on your server can open it. Publish it when it is right. The command lists four pages, because the header and the footer are pages too, and asks:

```sh
foliwake publish
node tools/crawl.mjs http://my-chess.live.localhost:8080 2
```

The board is at `http://my-chess.live.localhost:8080/`.

## 10. A new version of the data {#a-new-version-of-the-data}

Build the next month beside the first one:

```sh
cd pipeline/download
curl -O https://database.lichess.org/standard/lichess_db_standard_rated_2013-02.pgn.zst
curl -s https://database.lichess.org/standard/sha256sums.txt | grep 2013-02 | shasum -a 256 -c
cd ../..
npm run build:data -- pipeline/download/lichess_db_standard_rated_2013-02.pgn.zst \
  --work pipeline/work --out content/data
```

Change the link in `content/index.md`:

```md
[Games of February 2013](asset:chess/openings-2013-02)
```

Then the same three steps as before: file, commit, page.

```sh
foliwake asset add content/data/openings-2013-02.fwix --as chess/openings-2013-02 \
  --title "Games of February 2013"
git add content
git commit -m "Games of February 2013"
foliwake preview
foliwake publish
```

`publish` lists one page. It now begins with 123,961 games of February 2013. No code was changed: the script takes the
month from the name, and every other number from the file.

February has a name of its own, because January is not wrong now and another page may show it. When you build the
**same** month again, because the builder counts in another way or leaves something out, keep the name and send the file
with `--update` (section 7). Then nothing changes in Git, and `foliwake preview` and `foliwake publish` bring the new
version to the page.

**One step back** takes the page and its data back together:

```sh
foliwake release rollback
```

Reload the page: it shows January again, at once. Nothing was uploaded, because the file of January never left the
store. It is the same with two versions of one name: the older release brings back the older version. Your folder still
has February, so undo it there too, with `git revert HEAD`, or the next publication brings it back.

**Code goes with it.** Change the colour `--chess-arrow` in `templates/chess/chess.css` together with the link, and commit both. `foliwake preview` then says that it uses new site code, and `foliwake publish` asks before it releases the code too. Page, data and code are one release, and one rollback takes back all three.

A rollback returns the whole site to an earlier release. On your own copy that is what you want. On a site with other sections, such as the showroom, it would take them back as well. There, the older text of the page, with its older link, is published again instead.

**What stays.** Every version of a file stays in Media, also when no page shows it any more. A page is taken off the
live site with `foliwake project unpublish content/<page>.md`.

## 11. Your own data {#your-own-data}

The reader and the commands know nothing about chess. Whatever has a key and is looked up by it fits: products, stops, words of a dictionary. Here are the same three steps for a small table, in the same project. Keep the table itself outside `content/`, because only the built file belongs to the page.

**1. Build the file.** Make a folder `data/`, and save this in it as `airports.csv`:

```csv
code,name,country
BER,Berlin Brandenburg,DE
FRA,Frankfurt,DE
TBS,Tbilisi,GE
```

A second file says which columns may be published, and which one is the key. Save it beside the table as `airports.dataset.json`:

```json
{
  "datasets": [
    {
      "name": "airports",
      "columns": [
        { "name": "code", "type": "string", "required": true },
        { "name": "name", "type": "string", "required": true },
        { "name": "country", "type": "string", "required": true }
      ],
      "public": { "acknowledge": "every row of airports is public" },
      "acceptedSchema": "sha256:b97e99a39f826386084f9a9686fc794ba65dc8698672d24e837d2ad435826633",
      "files": [{ "name": "airports", "key": ["code"], "tag": "airports/1" }]
    }
  ]
}
```

`acceptedSchema` is your signature under the list of columns. For your own table leave the line out at first: the command then stops, shows what would become public, and prints the number to write there.

The command that builds is not in npm's `foliwake`. It is in the server's image, so it runs there:

```sh
docker run --rm -v "$PWD":/site -w /site ghcr.io/foliwake/foliwake:main \
  index build data/airports.csv --config foliwake.config.json \
  --dataset data/airports.dataset.json --file airports --out content/data/airports.fwix
```

**2. Upload it** into Media:

```sh
foliwake asset add content/data/airports.fwix --as data/airports
```

**3. Link it in a page**, `[Airports](asset:data/airports)`, **and read it** in the block that holds the link. The name
of the file is the last part of the name in Media, with the extension. A record of a table is a plain object:

```js
const link = dataLinks(ctx.root).find(({ name }) => name === 'airports.fwix');
const file = await openIndexedFile(link.url, { accept: ['airports/1'] });
const airport = await file.get(['FRA']); // { code: 'FRA', name: 'Frankfurt', country: 'DE' }
```

More about it: [files from Media on a page](https://docs.foliwake.org/guide/writing-content#media-files),
[the command `index build`](https://docs.foliwake.org/reference/cli),
[how a block is written](https://docs.foliwake.org/guide/write-a-block). A table of gigabytes goes the same way; its
file then needs the bucket of section 6. A builder of your own, for records that are no rows, can start from
`pipeline/write_indexed_file.mjs`.

## 12. Make it yours {#make-it-yours}

- **Another month.** Section 10, with another date. The months grew quickly: over 64 MiB your server needs an S3-compatible bucket (section 14). `--min-games 2` leaves out the positions that only one game reached, and makes the file much smaller: 2.6 MB instead of 31 MB for January 2013.
- **Other openings.** Edit the list in `content/index.md`: a name, a colon and the moves. The name is a reference to
  its row in `content/data/openings.json`, `[Sicilian Defence](openings:B20)`, so add the row too: the ECO code as
  `id`, the name and the same moves. `npm test` plays every line and compares the list with the table. The name is
  also shown above the list of replies when a game begins with these moves.

  The reference keeps the words of the list, and the row adds its moves on hover (`models/opening.json`). A code that
  no row has is an error, so `foliwake page check` finds a misspelt one. The block does not read the table itself:
  blocks cannot read collections yet, so it keeps reading the names and moves from the list.
- **Another look.** Colours and fonts are at the top of `templates/chess/chess.css`, and the pieces are in `components/chess-explorer/pieces.js`.
- **Other words.** All words of the board are in `components/chess-explorer/chess-explorer.json`.
- **This guide.** Edit `HOW-IT-IS-MADE.md` and run `npm run guide`, which writes the page you are reading from it.

When you are done, remove the server and everything on it:

```sh
foliwake docker remove --delete-data
```

## 13. For the curious: the chess {#for-the-curious-the-chess}

The games are the rated standard games that Lichess published for January 2013, under CC0. `DATA-SOURCES.md` has the details and all licences.

The builder works in three steps:

1. **Count.** `pipeline/count_games.py` replays the first 30 half-moves of every game. For each position and reply it adds up the results and the ratings. A game counts once for a position and a reply, however often it comes back to them.
2. **Sort.** `pipeline/build_openings.py` adds up the counts of all parts, orders them by position and writes one record for each position. `pipeline/opening_record.py` describes the record.
3. **Write.** `pipeline/write_indexed_file.mjs` packs the records into blocks of 16 KB, compresses each one, puts an index in front, and checks the finished file as a whole before it gets its name.

**The key of a position** is a number of 64 bits, made by the Polyglot method: every piece on its square, the castling rights, a possible capture in passing and the side to move each stand for a fixed random number, and all of them are combined. The browser computes the same number after each move, in `components/chess-explorer/zobrist.js`. A test compares both sides over 68 games.

**The record is exact.** It holds, for each reply, the three result counts, the number of rated players and the sum of their ratings. The mean is computed when it is shown. So two months could be added up without an error.

**A second count.** `npm run check:counts -- <the download> <the .fwix file>` counts the month again with a simple program that shares no code with the builder, and compares every number. It takes a few minutes and must end with `equal: 2,482,265 (position, move) pairs`.

| | January 2013 | February 2013 |
| --- | --- | --- |
| Download | 17,761,302 bytes | 18 MB |
| Games | 121,332 | 123,961 |
| Positions | 2,320,725 | 2,363,010 |
| Data file | 31,468,838 bytes | 32,038,769 bytes |
| Time to build, 9 workers | 35 s | 33 s |

**How the page draws it.** `lookup.js` reads the moves from the address, such as `#moves=e4.c5`, and `line.js` plays them with the rules of `vendor/chess.js`. The address is the only memory of the page. That is why a link reopens a position, and why the Back button of the browser takes a move back. `answer.js` turns the record into rows, and `explorer-view.js` draws the board, the list and the line below the board from its parts. `player.js` and `dragging.js` turn clicks, keys and dragging into the next address.

**In the showroom** the same pages live below `/chess`, and `content/showroom.md` takes the place of `index.md`. The two
differ in their ids and in the link to the data: here `asset:chess/openings-2013-01`, there
`asset:chess/openings-2017-01`. The showroom has address rules of its own for this folder, and a header with the way
back.

## 14. Limits {#limits}

| Limit | Number | What to do above it |
| --- | --- | --- |
| A data file of this kind on a server that keeps its files on its own disk | 64 MiB | install the server with an S3-compatible bucket |
| A data file of a site | 100 MB | raise `files.limits` of the site, up to 2 GiB |
| A data file beside the page in `foliwake dev` | 64 MiB | put it into Media |
| A file of Media in `foliwake dev` | none with the `foliwake` command from npm; with the engine on your computer, 200 MB are fetched by themselves | look at the page in the preview; with the engine, `foliwake asset fetch --item <name>` |
| One request of a page | 2 MiB | nothing: the reader never needs more than one block, here 12 kB |
| A lookup | by the whole key only | build another file, sorted by the other key |
| The first 30 half-moves of a game | `--max-ply` of the builder | a larger number, and a larger file |
| Code sent from a folder without a repository address | 512 KiB of Git history | give the site a repository address |
| Rollback | the whole site, not one page | publish the older text again |

**What the live page has that this guide has not.** The pages, the scripts and the commands are the same.

| | January 2013, this guide | January 2017, the live page |
| --- | --- | --- |
| Download | 17,761,302 bytes | 1,902,198,021 bytes |
| Games with a result | 121,332 | 10,679,150 |
| Of these, with at least one move | 121,332 | 10,644,186 |
| Positions | 2,320,725 | 159,494,129 |
| Data file | 31,468,838 bytes | 2,097,318,347 bytes |
| Time to build | 35 s with 9 workers | 38 minutes with 5 workers, on a laptop that was busy with other work |
| Setting `files` | `{"allow":["indexed"]}` | `{"allow":["indexed"],"limits":{"indexed":{"maxBytes":2147483648}}}` |
| Time of `asset add`, server on the same laptop, on 16 December 2026, before Media | 3 s | 3 minutes 12 seconds |

The board counts only games with a move. It begins with 10,644,189 games, three more than in the table: three times a game came back to the first position and went on with another move, and it counts for both. The builder needs only the other month in its command; `--workers 5` was the one other option, and it does not change the file. The live file was built with an earlier version of `pipeline/build_openings.py`, which counts in the same way: both versions give the same file for January 2013, byte for byte. Its work files, which are deleted at the end, took about 9.3 GB when the counting was done. How a server with a bucket is set up is in [PUBLISH.md](https://github.com/foliwake/foliwake-showroom/blob/main/PUBLISH.md) of the showroom.

## 15. Costs {#costs}

Measured on 15 December 2026 in Chrome, 1440 pixels wide, on a local server without a cache:

| Visit | Requests | Transferred | Of these, the data file |
| --- | --- | --- | --- |
| January 2013: the board, first visit | 33 | 367 KiB | 2 requests, 77.6 kB |
| Then ten moves | 10 | 121 KiB | 10 requests, about 12 kB each |
| January 2017: the board, first visit | 34 | 383 KiB | 3 requests, 92 kB |
| Then ten moves | 20 | 267 KiB | 20 requests, about 27 kB for each move |

The file of January 2017 is 67 times as large, and a move costs about twice as much: its index has two levels, so the page reads one page of the index and then the block with the position. A window 390 pixels wide costs the same.

**What is stored.** One month is one file of 31.5 MB. It stays in Media, so two months are about 63 MB. The file of the
live page takes 2.1 GB.

**Where it is stored.** The showroom keeps its files in an S3-compatible bucket, Cloudflare R2. Your own copy from section 6 keeps them in the data volume of your server, where no operations are billed.

**The list price of R2**, read on 15 December 2026 on [Cloudflare's price page](https://developers.cloudflare.com/r2/pricing/), for standard storage:

| | Price | Free each month |
| --- | --- | --- |
| Storage | $0.0185 for a GB and month; $0.015 until 15 March 2027 for subscriptions that began before 2027 | 10 GB |
| Reads (class B operations) | $0.36 for a million | 10 million |
| Data sent out | no charge | |

Not included: the server that runs Foliwake and sends the files to readers. We have not measured yet how many reads of the store one request of a browser causes, so this is no price for a visit.
