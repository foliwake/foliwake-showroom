---
id: chess-how-this-is-made
title: How this is made
description: From a month of chess games to Every Opening on a server of your own, then a second month, and one step back.
template: chess
authoring: blocks-v3
---

# How Every Opening is made

Follow this guide from an empty folder, and you end with the same board on a server on your own computer: built from a month of real games, published, moved on to the next month, and taken one step back.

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

- A chess board that shows how often each reply was played, how those games ended, and the mean rating of the players who chose it.
- One data file with every position of one month's games, up to the 15th move of each side: 2,320,725 positions, 31 MB. The page reads a few small parts of it.
- The builder that counts the games and writes the file. The same games always give the same file, byte for byte.
- Two pages: the board and this guide.

**The live page uses a larger month.** [showroom.foliwake.org/chess](https://showroom.foliwake.org/chess) reads January 2017: more than 10 million games in one file of 2.1 GB. This guide builds January 2013, 31 MB, because anybody can build and run that on their own computer. A file over 64 MiB needs an S3-compatible store and one more command, `foliwake asset add`. The pages, the scripts and the builder are the same. Section 13 says what differs.

What it does not do: it does not say which move is good, it does not look up a player or a game, and it covers one month at a time.

## 2. What is in this folder {#what-is-in-this-folder}

| Path | What it is |
| --- | --- |
| `content/` | The pages. `index.md` links the data file and lists the openings to try |
| `content/showroom.md`, `content/data/openings-2017-01.fwix.ptr` | The same first page with the link to January 2017, and the pointer of that file. Only the showroom uses them; your copy does not have them |
| `content/data/` | The data file, once you have built it. Git keeps only its pointer, a small file with its SHA-256 |
| `components/chess-explorer/` | The one block: its fields, styles and scripts |
| `components/chess-explorer/vendor/` | Two packages that the block uses: the rules of chess, and the reader of the data file |
| `templates/chess/` | The look of the pages |
| `references/chess.json` | The link table: the name of each page and its address |
| `pipeline/` | The builder of the data file, in Python, with its last step in JavaScript |
| `tests/` | Tests of the scripts, of the builder, and that the parts of the folder agree |
| `tools/` | A link checker, and the script that writes `vendor/` |
| `components/guide-contents/`, `tools/guide.mjs` | The contents beside this guide, and the script that writes this page from `HOW-IT-IS-MADE.md` |
| `styles/styles.css`, `scripts/components.js` | The frame that all demos share, and the loader that starts the blocks |
| `foliwake.config.json`, `site.yaml`, `access.yaml` | Settings: section 7 |

## 3. Versions {#versions}

This guide was followed on 15 and 16 December 2026 on macOS with:

- Node.js 22.23 and Git. You need Node.js 22.22 or newer.
- The `foliwake` command 0.16.0. Older versions cannot send this kind of data file to a server.
- The Foliwake engine: the public image `ghcr.io/foliwake/foliwake:main` at commit `03c04c0`.
- Python 3.14, python-chess 1.11.2, NumPy 2.5.5 and zstd, for the builder. You need Python 3.12 or newer.

```sh
npm install -g foliwake@0.16.0
foliwake --version
```

The page itself needs no installation: `package.json` lists only the tools that write `vendor/`. Foliwake is an early beta, and commands can change between versions.

## 4. Build the sample {#build-the-sample}

The sample is the real data, because a smaller file would not show the point. Nothing here needs an account.

**Get the demo.** One command downloads it into a new folder, checks it, and makes the first commit of a repository of its own, because a Foliwake server takes code from commits. It leaves out the two files that only the showroom uses:

```sh
npx foliwake@0.16.0 create my-chess --template chess
cd my-chess
```

The name of the folder is also the name of your site in section 9: at most 12 lowercase letters, digits and hyphens. If you choose another one, use it wherever `my-chess` stands below. The data file is not part of the download: the next steps build it, and until then the board has no numbers.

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

The answer must be `c369cd36db4494d5d22b4dd0632b9d28a556f057544f7f4b61d3f23e4cc565a8`. The pointer in `content/data/` names the same file.

**Check it:**

```sh
npm test                   # 70 tests pass
npm run test:pipeline      # 17 tests pass
npm run check              # 0 errors: the server runs the same checks on the code
```

Nothing has been uploaded yet. Section 5 shows the board on your computer. Section 6 says how the file gets to a site, and section 9 does it.

## 5. Run it locally {#run-it-locally}

```sh
foliwake dev --watch
```

The first time, `foliwake dev` downloads the engine: a Docker image of about 240 MB. Open `http://127.0.0.1:3000/`. The list must begin with `e4`, played in 72,488 of 121,332 games. Play it, then `c5`: the title is now "Sicilian Defence", and 11,434 games went on from there.

In a second terminal, in the same folder:

```sh
node tools/crawl.mjs http://127.0.0.1:3000 2
```

It follows every link and must end with `2 pages, 10 addresses, 0 problems`. One of the addresses is the script that reloads the page after a change; without `--watch` there are 9. Stop `foliwake dev` with Ctrl+C.

## 6. The data {#the-data}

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

### How the file gets to the site

**Up to 64 MiB**, as in this guide, there is no step of its own: `foliwake preview` in section 9 sends the data file together with the pages.

**A larger file goes first**, with a command of its own. The live page does it so:

```sh
foliwake asset add content/data/openings-2017-01.fwix
```

This uploads the file and writes a small text file beside it, the pointer `openings-2017-01.fwix.ptr`. The pointer holds the size and the SHA-256 of the data file, and Git keeps it in place of the file. Then `foliwake preview` sends the pages and the pointer.

**Where it ends.** The file is kept in the storage of your server. In this guide that is the server's own disk, a Docker volume. When a server is installed with an S3-compatible bucket, it is that bucket. The commands are the same, but a file over 64 MiB needs the bucket, and one over 100 MB also a higher limit in the setting `files` (section 13).

## 7. The Foliwake configuration {#the-foliwake-configuration}

In `foliwake.config.json`:

- `"files": { "allow": ["indexed"] }` lets pages link `.fwix` files. This kind is off unless a site asks for it, because a published file is public: everybody can read all of it.
- `sources` names the folder of the pages, and `mappings` gives each file its address. The files themselves do not say where they are published.

In `site.yaml`, `delivery.csp: strict` makes live pages load scripts, styles and data from their own host only. `chrome` names the pages that are shown as header and footer. `access.yaml` opens every page to everyone.

**The link to the data is the only place that names the file.** It is an ordinary link in `content/index.md`:

```md
:::chess-explorer

[Games of January 2013](./data/openings-2013-01.fwix)
```

Foliwake reads the whole file when it accepts it, stores it under the hash of its bytes, and puts that address into the page. So a page always reads the file it was published with. The script takes the month from the file's name, and every other number from the file.

**In the showroom** the same pages live below `/chess`, and `content/showroom.md` takes the place of `index.md`. The two differ in their ids and in the link to the data. The showroom has its own address rules for this folder, the same `files` setting, and a header with the way back. It puts `/chess` in front of every address in the link table.

## 8. The page {#the-page}

What happens when a reader opens the board and plays a move:

1. The server answers with finished HTML made from `content/index.md`. Without scripts it shows the openings and the link to the file.
2. `scripts/components.js` finds the block and loads `components/chess-explorer/chess-explorer.js`.
3. `lookup.js` reads the moves from the address, such as `#moves=e4.c5`, and `line.js` plays them with the rules of `vendor/chess.js`. The address is the only memory of the page. That is why a link reopens a position, and why the Back button of the browser takes a move back.
4. `zobrist.js` computes the key of the position.
5. `openings-file.js` asks `vendor/foliwake-client.js` for the record with this key. At the first call the reader fetches the first 64 KB of the file, with the index. After that a position costs one request of about 12 KB, or none when its block is already there.
6. `opening-record.js` decodes the record, and `answer.js` turns it into rows.
7. `explorer-view.js` draws the result from four parts: `board-view.js` with `pieces.js` and `arrows.js`, `file-view.js`, `side-view.js` with `moves-view.js`, and `promotion.js`. `words.js` puts moves and numbers into words.
8. `player.js` and `dragging.js` turn clicks, keys and dragging into the next address, and step 3 follows again.

The line below the board, "Read so far", is written from the reader's own count of requests and bytes. The bar under it stands for the whole file, and its filled part for what was read. No database and no chess program answers: the numbers were counted before the file was published.

When something goes wrong, the page says what: no connection, a server that does not send parts of the file, a damaged file, or a file that was replaced while you were reading. The board works in all of these cases.

## 9. Preview {#preview}

Start a server on your computer. It asks for an e-mail address, sends no mail, and prints a link that signs you in:

```sh
foliwake docker install
foliwake login http://localhost:8080
```

Make a site for this folder. The command sends the code of your last commit, and the site takes the two settings of section 7 from the project file:

```sh
foliwake connect --create my-chess --repository none --server http://localhost:8080
```

The command also prints next steps for a repository on GitHub. You do not need them here.

Now build the preview. **This command also uploads the data file**: first the file, then the pages, and then the server makes the preview from them:

```sh
foliwake preview
```

It says `1 uploaded, 31468838 bytes sent`. Later previews do not send the file again. The preview is at `http://my-chess.preview.localhost:8080/`. Only people with an account on your server can open it.

## 10. Production {#production}

**The first publication.** The command lists four pages, because the header and the footer are pages too, and asks:

```sh
foliwake publish
node tools/crawl.mjs http://my-chess.live.localhost:8080 2
```

The board is at `http://my-chess.live.localhost:8080/`.

**An update.** Section 11 publishes the next month. `foliwake publish` then lists one page.

**A rollback of data and text.** One command takes back the latest change to the live site:

```sh
foliwake release rollback
```

Reload the page: it shows January again. The file of January never left the store, so nothing is sent.

**A rollback of data, text and code.** Data, text and code can also go live in one step, and then one command takes all three back. Change three things: the link and the heading in `content/index.md` as in section 11, and the colour `--chess-arrow` in `templates/chess/chess.css`. Commit, because the server takes code from your last commit only:

```sh
git add content templates
git commit -m "February 2013, with other arrows"
foliwake preview
```

The answer says that the preview uses new site code. Publish the pages and the code together:

```sh
foliwake publish        # asks before it releases the code too
```

Look at the live page, then run `foliwake release rollback`. The month, the heading and the colour go back together, because they were one release.

After a rollback your folder still has the newer files. Undo them there too, with `git revert HEAD` or `git checkout`, or the next publication brings them back.

A rollback returns the whole site to an earlier release. On your own copy that is what you want. On a site with other sections, such as the showroom, it would take them back as well. There, the older text of the page, with its older link, is published again instead.

**A deletion.** Take a page off the live site with `foliwake project unpublish content/<page>.md`. A data file has no page of its own: it is no longer linked when no page names it. It stays in the store as long as an earlier release names it, so that a rollback can work.

**A cache that was not refreshed.** This setup has no cache, so there is nothing to refresh. With a cache, a publication can succeed while the refresh fails; `foliwake operation recover --wait` tries the refresh again.

## 11. Update the data {#update-the-data}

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
[Games of February 2013](./data/openings-2013-02.fwix)
```

Then look at it and publish:

```sh
foliwake preview
foliwake publish
```

The page now begins with 123,961 games of February 2013. No code was changed.

Give a new month a new file name, always. If the same games are built again, the file has the same bytes: nothing is sent, and "Nothing to publish" is the answer. Do not publish a file when its download does not match the checksum, or when the builder reports `games_with_unreadable_moves` above 0.

## 12. Make it yours {#make-it-yours}

- **Another month.** Section 11, with another date. The months grew quickly; section 13 says how large a file may be. `--min-games 2` leaves out the positions that only one game reached, and makes the file much smaller: 2.6 MB instead of 31 MB for January 2013.
- **Other openings.** Edit the list in `content/index.md`: a name, a colon and the moves. `npm test` plays every line. The name is also shown above the list of replies when a game begins with these moves.
- **Another look.** Colours and fonts are at the top of `templates/chess/chess.css`, and the pieces are in `components/chess-explorer/pieces.js`.
- **Other words.** All words of the board are in `components/chess-explorer/chess-explorer.json`.
- **Other data.** The file format and its reader know nothing about chess. Whatever has a key and is looked up by it fits: stops and departures, products, words of a dictionary. Start from `pipeline/write_indexed_file.mjs` and `components/chess-explorer/openings-file.js`.
- **This guide.** Edit `HOW-IT-IS-MADE.md` and run `npm run guide`, which writes the page you are reading from it.

When you are done, remove the server and everything on it:

```sh
foliwake docker remove --delete-data
```

## 13. Limits {#limits}

| Limit | Number | What would remove it |
| --- | --- | --- |
| Size of the data file | 64 MiB with the server of this guide | a server with an S3-compatible store, and `foliwake asset add`: up to 2 GiB |
| A lookup | by the whole position only | nothing: another question needs another file |
| Openings | one month of games runs out after the common lines | a larger month |
| The first 30 half-moves of a game | `--max-ply` of the builder | a larger file |
| Code sent from a folder without a repository address | 512 KiB of Git history | a repository address |
| Rollback | the whole site, not one page | planned for data sets, not for pages |

**What the live page needs.** The same page reads January 2017 in the showroom:

| | January 2013, this guide | January 2017, the live page |
| --- | --- | --- |
| Download | 17,761,302 bytes | 1,902,198,021 bytes |
| Games with a result | 121,332 | 10,679,150 |
| Of these, with at least one move | 121,332 | 10,644,186 |
| Positions | 2,320,725 | 159,494,129 |
| Data file | 31,468,838 bytes | 2,097,318,347 bytes |
| Time to build | 35 s with 9 workers | 38 minutes with 5 workers, on a laptop that was busy with other work |
| Engine | commit `cf965e75` or later | commit `f368a1d7` or later |
| Setting `files` | `{"allow":["indexed"]}` | `{"allow":["indexed"],"limits":{"indexed":{"maxBytes":2147483648}}}` |
| Store | any | S3-compatible; a folder on the server's disk does not take a file of this size |
| How the file gets there (section 6) | `foliwake preview` sends it | `foliwake asset add` sends it in parts, and the server checks all of it; then `foliwake preview` |

The board counts only games with a move. It begins with 10,644,189 games, three more than in the table: three times a game came back to the first position and went on with another move, and it counts for both. The builder needs only the other month in its command; `--workers 5` was the one other option, and it does not change the file. The live file was built with an earlier version of `pipeline/build_openings.py`, which counts in the same way: both versions give the same file for January 2013, byte for byte. Its work files, which are deleted at the end, took about 9.3 GB when the counting was done. `foliwake dev` does not serve a file over 64 MiB: the page opens, and the board has no numbers. To see them, you need a server with such a store, as [PUBLISH.md](https://github.com/foliwake/foliwake-showroom/blob/main/PUBLISH.md) of the showroom describes.

**Parts only.** The engine sends an indexed file over 8 MiB, so also the one of January 2013, in parts only: one range with both ends, at most 2 MiB. Opening the link to the file is refused with `403`. The page never asks for more than one block or one page of the index at a time, and its largest request is the first one, 64 KiB. This prevents a download in one go by accident. It does not protect the data: everybody can still read all of it, part by part.

## 14. Costs {#costs}

Measured on 15 December 2026 in Chrome, 1440 pixels wide, on a local server without a cache:

| Visit | Requests | Transferred | Of these, the data file |
| --- | --- | --- | --- |
| January 2013: the board, first visit | 33 | 367 KiB | 2 requests, 77.6 kB |
| Then ten moves | 10 | 121 KiB | 10 requests, about 12 kB each |
| January 2017: the board, first visit | 34 | 383 KiB | 3 requests, 92 kB |
| Then ten moves | 20 | 267 KiB | 20 requests, about 27 kB for each move |

The file of January 2017 is 67 times as large, and a move costs about twice as much: its index has two levels, so the page reads one page of the index and then the block with the position. A window 390 pixels wide costs the same.

**What is stored.** One month is one file of 31.5 MB. It stays in the store as long as a release names it, so two months are about 63 MB. The file of the live page takes 2.1 GB.

**Where it is stored.** The showroom keeps its files in an S3-compatible bucket, Cloudflare R2. Your own copy from section 9 keeps them in the data volume of your server, where no operations are billed.

**The list price of R2**, read on 15 December 2026 on [Cloudflare's price page](https://developers.cloudflare.com/r2/pricing/), for standard storage:

| | Price | Free each month |
| --- | --- | --- |
| Storage | $0.0185 for a GB and month; $0.015 until 15 March 2027 for subscriptions that began before 2027 | 10 GB |
| Reads (class B operations) | $0.36 for a million | 10 million |
| Data sent out | no charge | |

Not included: the server that runs Foliwake and sends the files to readers. We have not measured yet how many reads of the store one request of a browser causes, so this is no price for a visit.
