# How the showroom is published

For the operator of the server that shows `showroom.foliwake.org`. The first part sets the site up and publishes it for
the first time. Follow its steps in this order: several of them fail, or fail later, in another one.

The steps were tried on a local server with SeaweedFS as the S3-compatible store. Parts that this could not show are
marked **not tried**.

Names used below: `$SERVER` is the address of the server's dashboard. `foliwake` is the command from npm, 0.27.0 or
newer (`npm install -g foliwake@0.28.0`): older ones put only pictures into the media catalog under a name. Sign in once
with `foliwake login $SERVER`, as the owner of the installation.

## 1. The engine

Every Opening reads a file of 2 GB. The server needs an engine that accepts indexed files over 64 MiB: one with the pull
requests [135](https://github.com/foliwake/foliwake/pull/135), [136](https://github.com/foliwake/foliwake/pull/136),
[138](https://github.com/foliwake/foliwake/pull/138) and [143](https://github.com/foliwake/foliwake/pull/143). An older
one refuses the page `/chess` with `CONTENT_DATA_TOO_LARGE`. It also needs to link files of the media catalog, commit
`bc0b84bc` or later: an older one refuses the pages of Every Opening and Australia. The public image is
`ghcr.io/foliwake/foliwake:main`. Make a backup before the update:

```sh
foliwake docker backup <instance>
foliwake docker update <instance>
foliwake docker status <instance>        # running, healthy
```

## 2. The bucket

The store must be S3-compatible: a server that keeps its files in a folder refuses a file of this size
(`FILE_STORE_NO_MULTIPART`). Create a bucket without a public address, and a new key that may read and write objects in
this bucket only. With Cloudflare R2 that is the permission **Object Read & Write**. The showroom's bucket is called
`foliwake-showroom`.

A large file arrives in parts. Parts of an upload that nobody finished stay in the bucket, so set a rule that removes
incomplete multipart uploads after 8 days.

**Not tried**: R2 itself.

## 3. Where new sites are stored

A site gets its bucket when it is created, and it cannot be changed afterwards (`FIELD_BOUND`). So the server must know
the bucket before step 4.

**A new installation** takes it from the command that installs it. The two values of the key come from the environment:

```sh
FOLIWAKE_STORAGE_ACCESS_KEY_ID=<the key> FOLIWAKE_STORAGE_SECRET_ACCESS_KEY=<the secret> \
foliwake docker install <instance> --storage s3 --storage-endpoint <the S3 endpoint of the store> \
  --storage-region auto --storage-bucket 'foliwake-{site}' --no-storage-create-buckets
```

**An existing installation**: `foliwake docker configure` has no options for the storage yet. Write these lines into the
`.env` of the instance, **inside** the block "managed by foliwake docker", with the quotation marks as they are here.
The same lines outside the block are refused:

```sh
FOLIWAKE_STORAGE_ENDPOINT=<the S3 endpoint of the store>
FOLIWAKE_STORAGE_REGION=auto
FOLIWAKE_STORAGE_BUCKET='foliwake-{site}'
FOLIWAKE_STORAGE_CREATE_BUCKETS=0
FOLIWAKE_STORAGE_ACCESS_KEY_ID=<the key>
FOLIWAKE_STORAGE_SECRET_ACCESS_KEY=<the secret>
```

Then recreate the container with `foliwake docker update <instance>`. `foliwake docker logs <instance>` must say: "Sites
created from now on use it; existing sites keep their storage."

- `{site}` becomes `showroom`, which gives the name of the bucket.
- If the server already has such variables, stop: other sites may use that key, and its values must stay available.
- The key must stay for as long as the site exists. The setting is for every new site, not only for this one.

## 4. The site

A site needs release 1 before it takes files and pages. The history of this repository can be larger than the 512 KiB
that the command may send, so a small start project makes release 1:

```sh
foliwake create showroom-start --template minimal --no-interactive --no-connect
cd showroom-start
foliwake site create showroom --server $SERVER \
  --repository https://github.com/foliwake/foliwake-showroom
```

Expected: `Release 1: sr_…; nothing is published yet`. The start project is not needed any more. Go to a checkout of
this repository for everything that follows.

```sh
foliwake site show --site showroom --server $SERVER    # "bucket": "foliwake-showroom"
foliwake site set --site showroom --server $SERVER codeRelease manual
foliwake site set --site showroom --server $SERVER files \
  '{"allow":["indexed"],"limits":{"indexed":{"maxBytes":2147483648}}}'
```

The last line is the setting `files` of `foliwake.config.json`. Without `limits`, the file of step 6 is refused.

```sh
foliwake site set --site showroom --server $SERVER collections '{}'
```

This is the setting `collections` of `foliwake.config.json`: syncs read the tables of the collections, such as
`content/data/kitchen.json`. Without it, every link between pages is an error and those pages are left out.

## 5. The first code

```sh
git fetch origin
foliwake code prepare --site showroom --server $SERVER --rev $(git rev-parse origin/main)
foliwake code release cd_… --latest-live --site showroom --server $SERVER
```

The first command prints `cd_…`. There are no pages yet, so nothing is shown to anybody. The sources are read with
this code; with the start project's code they would be refused.

## 6. The files in the media catalog

Large data and recordings are not in Git. They are in the media catalog of the site, and the pages name them. Each name
must be there before the sync of its section: a sync refuses a page that links a name the catalog does not have.

| Name in the catalog | File | Bytes |
| --- | --- | --- |
| `screenshots/chess`, `screenshots/australia`, `screenshots/kitchen-notes`, `screenshots/cafe` | a PNG each | |
| `chess/openings-2017-01` | `openings-2017-01.fwix` | 2,097,318,347 |
| `australia/voice/before-1788` | `before-1788.mp3` | 373,255 |
| `australia/voice/new-south-wales` | `new-south-wales.mp3` | 296,299 |
| `australia/voice/van-diemens-land` | `van-diemens-land.mp3` | 211,035 |
| `australia/voice/swan-river` | `swan-river.mp3` | 226,081 |
| `australia/voice/south-australia` | `south-australia.mp3` | 492,217 |
| `australia/voice/victoria` | `victoria.mp3` | 329,840 |
| `australia/voice/queensland` | `queensland.mp3` | 402,565 |
| `australia/voice/northern-territory` | `northern-territory.mp3` | 293,634 |
| `australia/voice/federation` | `federation.mp3` | 280,782 |
| `australia/voice/territories` | `territories.mp3` | 484,694 |

**The home page.** The four pictures are screenshots of 1440 × 1260 pixels. The page has the words that describe each
one; give them to `--alt`. For each of the four:

```sh
foliwake asset add chess.png --as screenshots/chess --title "Every Opening" --alt "<the words of the page>" \
  --site showroom --server $SERVER
```

**Every Opening.** Build the file in the folder of the demo, in this repository:

```sh
cd demos/chess
```

Follow section 4 of [its guide](demos/chess/HOW-IT-IS-MADE.md) from "Prepare the builder" on: do not create a project.
Write `2017-01` in place of `2013-01`, and `../../../foliwake-engine` in place of `../foliwake-engine`, so that the
engine does not land in `demos/`. Section 14 there says what the build takes. It writes the file into
`demos/chess/content/data/`, where Git ignores it. Then:

```sh
cd ../..    # the top folder of this repository
shasum -a 256 demos/chess/content/data/openings-2017-01.fwix
# 6ade9c5483053a813920638e43679417dbc31dab142f3adc15aeb65cd373b41b
foliwake asset add demos/chess/content/data/openings-2017-01.fwix --as chess/openings-2017-01 \
  --title "Games of January 2017" --site showroom --server $SERVER
```

The command reads the file, sends it in parts, and waits while the server checks all of it. On one laptop, with the
server and the store on it too, this took 3 minutes 20 seconds with the command of 16 December 2026; over a network, the
upload takes as long as your connection needs for 2.1 GB. When it is stopped, run it again: it sends what is missing.
Before release 1 the command fails with `SITE_NOT_ADOPTED`.

**Australia.** The ten recordings are not free to reuse, so they are kept outside this repository too. The SHA-256 of
each is `audio` in `demos/australia/voice/records/<chapter>.json`. In the folder that has them:

```sh
for file in *.mp3; do
  foliwake asset add $file --as australia/voice/${file%.mp3} --site showroom --server $SERVER
done
foliwake asset ls --site showroom --server $SERVER    # all fifteen names
```

The page `demos/chess/content/index.md` links `chess/openings-2013-01`. The showroom does not show that page, so its
catalog needs this name only for somebody who links the folder `demos/chess` itself to the site.

## 7. The sources and the first sync

```sh
foliwake site set --site showroom --server $SERVER sources "$(node tools/server-sources.mjs)"
for source in home chess australia kitchen-notes; do
  foliwake source sync --site showroom --source $source --server $SERVER
done
```

Every source must be synced once before the first preview: one that never was stops every preview of the site
(`SOURCE_NOT_SYNCED`).

GitHub answers few requests without a token. When a sync ends with `SOURCE_RATE_LIMITED`, store a token that may only
read public repositories, under a name of your own that starts with `SHOWROOM__`, and name it in the sources:

```sh
printf %s "$TOKEN" | foliwake credential set <NAME> --from-stdin --server $SERVER
foliwake site set --site showroom --server $SERVER sources "$(node tools/server-sources.mjs <NAME>)"
```

Without a token the four syncs worked once, and were refused when they were repeated within the hour. **Not tried**: the
token.

## 8. Preview

`tools/publish.mjs` needs the key of an account that may publish; a CI key may not (`ROLE_FORBIDS`). A sign-in with
`--insecure-storage` keeps the key in a file that only you can read, and from there it goes into the environment:

```sh
foliwake login $SERVER --insecure-storage
export FOLIWAKE_SERVER=$SERVER FOLIWAKE_SITE=showroom
export FOLIWAKE_TOKEN=$(jq -r --arg server "$SERVER" '.[$server]' ~/.config/foliwake/credentials.json)
node tools/publish.mjs preview        # prints sr_…
```

When everything is published, `foliwake logout $SERVER` revokes the key. Open the preview from the dashboard and look at
all four sections: the voice in Australia, a few moves in Every Opening, the slider in Kitchen Notes.

## 9. Publish

Publish the demos first and the home page last, so that no link leads nowhere. Until then the demos have no header: it
is a page of `home`. Make a new preview before each section:

```sh
for section in chess australia kitchen-notes home; do
  node tools/publish.mjs publish $section $(node tools/publish.mjs preview)
done
```

Expected: 3, 3, 13 and 6 pages.

## 10. The address

```sh
foliwake site set --site showroom --server $SERVER liveHosts '["showroom.foliwake.org"]'
foliwake site set --site showroom --server $SERVER liveUrl https://showroom.foliwake.org
```

Only the owner of the installation may set them. The managed address of the site stops answering then. The name also
needs DNS, a certificate, and a route in the proxy in front of the server. To let nobody in before step 11, open that
route last, or protect it with a password until then.

**Not tried**: DNS, certificate and proxy.

## 11. Check the live site

```sh
node tools/crawl.mjs https://showroom.foliwake.org 17    # 17 pages, 0 problems
curl -sI https://showroom.foliwake.org/chess             # 200, and a Content-Security-Policy
curl -s https://showroom.foliwake.org/chess | grep -o '/media/[^"]*fwix' | head -1
```

The data file is sent in parts only: one range with both ends, at most 2 MiB. Every other request for it is refused. Try
both, at the address from the last command:

```sh
curl -s -o /dev/null -w '%{http_code}\n' -r 0-99 <address>    # 206
curl -s -o /dev/null -w '%{http_code}\n' <address>            # 403
```

If the first answer is `403` too, something between the browser and the server removes the `Range` header, and the board
has no numbers. Parts are sent with `Cache-Control: no-store`, and the Varnish of the Docker package passes them on
without keeping them, so every lookup of a reader reaches the server, and the server reads that part from the bucket.

The voice of Australia is an ordinary file. It must answer a range with `206` as well; `200` means that the header is
lost on the way:

```sh
curl -s https://showroom.foliwake.org/australia | grep -o '/media/[^"]*mp3' | head -1
curl -s -o /dev/null -w '%{http_code}\n' -r 0-99 <address>    # 206
```

In a browser: play `e4` and `c5` in Every Opening ("Sicilian Defence", 1,167,707 games). Press "Play the story" in
Australia: the voice starts, and the text and the map move with it.

## Taking it back

| What | How |
| --- | --- |
| One page or one demo | Revert the commit in `main`, then sync that source, preview and publish that section. The others stay |
| The last publication | `foliwake release rollback --site showroom --server $SERVER`. It asks first. Again: it undoes itself |
| An earlier state of the whole site | `foliwake release rollback sr_… --latest-live --site showroom --server $SERVER` |
| Everything off the air | The same with the release of step 5: the site then has no pages, and every address answers 404 |
| The site itself | `foliwake site delete --site showroom --server $SERVER --force`. The bucket is not touched; empty it by hand |

A rollback takes back every section at once. The data file stays in the bucket. The settings of step 3 are not part of
a release: take them away again only when no site uses the key.

## After the first time

**Pages.** Commit them to `main`, then for the section they belong to, `home` or the name of a demo:

```sh
foliwake source sync --site showroom --source <section> --server $SERVER
node tools/publish.mjs publish <section> $(node tools/publish.mjs preview)
```

The other sections keep what they have, also when their sources were synced.

**A screenshot of the home page.** The four screenshots are in the media catalog of the site, not in Git. Save the new
one as a PNG of 1440 × 1260 pixels in the folder of this checkout, and do not commit it. Look at the names with
`foliwake asset ls`, then send it as a new version and publish the home page:

```sh
foliwake asset add <file>.png --as screenshots/<demo> --update --site showroom --server $SERVER
node tools/publish.mjs publish home $(node tools/publish.mjs preview)
```

- Live pages keep the version they were published with until the second command. A rollback brings the earlier one back.
- A new demo leaves out `--update`, and adds `--title` and `--alt`. Its picture must be in the catalog before the sync
  of `home`, or the sync refuses the page.
- The catalog needs an engine and a `foliwake` command from 26 December 2026 or newer (0.21.0). A site that has one
  cannot get another bucket, and its pictures cannot be deleted yet.

**Code.** Run steps 5 and 9 in another way, so that every page is rebuilt with the new code before it is live:

```sh
foliwake code deploy --site showroom --server $SERVER --rev $(git rev-parse origin/main) --sequence <a rising number>
foliwake migration commit --expect sr_…@cd_… --site showroom --server $SERVER
```

Code belongs to the whole site: synced pages of any section that were not published yet go live with it.

**Pages that need new code**, such as a page with a new block. A sync checks the pages with the live code and refuses
them, so name the new code in it. `cd_…` is what the first command prints:

```sh
foliwake code prepare --site showroom --server $SERVER --rev $(git rev-parse origin/main)
foliwake source sync --site showroom --source <section> --code cd_… --server $SERVER    # for each changed section
foliwake migration prepare cd_… --site showroom --server $SERVER                        # prints sr_…
foliwake migration commit --expect sr_…@cd_… --site showroom --server $SERVER
```

**A new month of Every Opening.** Send the file first, under a name of its own (step 6), and then the new link in
`demos/chess/content/showroom.md` to `main`, after `npm run guide` in `demos/chess`. Then publish `chess` and `home` as above.

**A chapter of Australia recorded again.** Send the file to its name with `--update` first, then the new text with
`voice/records/` to `main`, and publish `australia`. The live page keeps the older version until then, and a rollback
brings it back. Between the two steps, a preview has the new recording with the old text: do not publish it.

**From pointers and files in Git to the media catalog.** A showroom from before this change needs, in this order: the
engine (step 1), the names in the catalog (step 6), and, after the change is in `main`, the setting `sources` (step 7),
because the first page of `/australia` is now `showroom.md`; with the old setting a sync would put it at
`/australia/showroom`. The block of Every Opening has changed too. A sync checks the pages with the live code, and the
live code is enough for them, so publish `chess` and `australia` as above, and then release the code as in
**Code** above.
**Not tried** on the server.

**From January 2013 to January 2017.** A showroom that was set up with the small month needs four things first, in this
order: the engine (step 1), the setting `files` with its `limits` (step 4), the file (step 6), and, after the change is
in `main`, the setting `sources` before the first sync (step 7). Another page is now the first one of `/chess`, and with
the old setting a sync would put it at `/chess/showroom`.

**A new demo.** See [ADDING-A-DEMO.md](ADDING-A-DEMO.md). Set `files` and `sources` of the site again (steps 4 and 7).

**From link tables to collections.** A showroom whose code still has `references/` needs the setting `collections`
(step 4) before the new code; with the old code it reads no table and changes nothing. Then every section has pages
that need new code: run the steps of "Pages that need new code" above, with a sync of all four sections.
**Not tried** on the server.

**The workflow** `.github/workflows/publish.yml` can do the same from GitHub. It starts by hand only, and is switched
off until the repository has:

- the variables `FOLIWAKE_SERVER` and `SHOWROOM_PUBLISHING_ENABLED=true`;
- two environments, `showroom-preview` and `showroom-live` (with required reviewers), each with the secret
  `FOLIWAKE_TOKEN`: the key of an account that is used only for this, because a CI key may not publish pages.
