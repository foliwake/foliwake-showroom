# How the showroom is published

For the operator of the server that shows `showroom.foliwake.org`. The first part sets the site up and publishes it for
the first time. Follow its steps in this order: several of them fail, or fail later, in another one.

The steps were tried on a local server with SeaweedFS as the S3-compatible store. Parts that this could not show are
marked **not tried**.

Names used below: `$SERVER` is the address of the server's dashboard. `foliwake` is the engine's own command, from a
checkout of [foliwake/foliwake](https://github.com/foliwake/foliwake) at the version the server runs, because npm's
`foliwake` 0.15.0 has no `asset` command. Sign in once with `foliwake login $SERVER`, as the owner of the installation.

## 1. The engine

The server needs the engine at commit `cf965e75` or later; an older one refuses the showroom's configuration. The public
image `ghcr.io/foliwake/foliwake:main` is new enough since 15 December 2026. Make a backup before the update:

```sh
foliwake docker backup <instance>
foliwake docker update <instance>
foliwake docker status <instance>        # running, healthy
```

## 2. The bucket

Create a bucket without a public address, and a new key that may read and write objects in this bucket only. With
Cloudflare R2 that is the permission **Object Read & Write**. The showroom's bucket is called `foliwake-showroom`.

**Not tried**: R2 itself.

## 3. Where new sites are stored

A site gets its bucket when it is created, and it cannot be changed afterwards (`FIELD_BOUND`). So the server must know
the bucket before step 4. Set these variables for the server. With the Docker package they are lines in the `.env` of
the instance, above the block "managed by foliwake docker":

```sh
FOLIWAKE_STORAGE_ENDPOINT=<the S3 endpoint of the store>
FOLIWAKE_STORAGE_REGION=auto
FOLIWAKE_STORAGE_BUCKET=foliwake-{site}
FOLIWAKE_STORAGE_CREATE_BUCKETS=0
FOLIWAKE_STORAGE_ACCESS_KEY_ID=<the key>
FOLIWAKE_STORAGE_SECRET_ACCESS_KEY=<the secret>
```

Then recreate the container with `foliwake docker update <instance>`. The log must say: "Sites created from now on use
it; existing sites keep their storage."

- `{site}` becomes `showroom`, which gives the name of the bucket.
- If the server already has such variables, stop: other sites may use that key, and its values must stay available.
- The key must stay for as long as the site exists. The setting is for every new site, not only for this one.

**Not tried**: the `.env` of the Docker package. The variables were given to the server directly.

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
foliwake site set --site showroom --server $SERVER files '{"allow":["indexed"]}'
```

## 5. The first code

```sh
git fetch origin
foliwake code prepare --site showroom --server $SERVER --rev $(git rev-parse origin/main)
foliwake code release cd_… --latest-live --site showroom --server $SERVER
```

The first command prints `cd_…`. There are no pages yet, so nothing is shown to anybody. The sources are read with
this code; with the start project's code they would be refused.

## 6. The data file of Every Opening

The file is not in Git; its pointer is. Build it as section 4 of
[its guide](demos/chess/HOW-IT-IS-MADE.md) says, then:

```sh
shasum -a 256 demos/chess/content/data/openings-2013-01.fwix    # c369cd36db44…cc565a8
foliwake asset add demos/chess/content/data/openings-2013-01.fwix --site showroom --server $SERVER
foliwake asset status demos/chess/content --site showroom --server $SERVER    # present
git status                                                      # clean: the pointer did not change
```

Without it the page `/chess` is left out of every preview. Before release 1 the command fails with `SITE_NOT_ADOPTED`.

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

**Not tried**: the sync of this repository from GitHub; local folders stood in for it. The token.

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

A part of the data file, at the address from the last command, must be answered with `206`. If it is `200`, something
between the server and the browser removes the `Range` header, and neither the board nor the voice works well:

```sh
curl -s -o /dev/null -w '%{http_code}\n' -r 0-99 <address>
```

Run it once after every publication of a new data file. With Varnish in front, the first request for a part loads the
whole file into the cache, and the next reader does not have to wait for that.

In a browser: play `e4` and `c5` in Every Opening ("Sicilian Defence", 11,434 games). Press
"Play the story" in Australia: the voice starts, and the text and the map move with it.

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

**Code.** Run steps 5 and 9 in another way, so that every page is rebuilt with the new code before it is live:

```sh
foliwake code deploy --site showroom --server $SERVER --rev $(git rev-parse origin/main) --sequence <a rising number>
foliwake migration commit --expect sr_…@cd_… --site showroom --server $SERVER
```

Code belongs to the whole site: synced pages of any section that were not published yet go live with it.

**A new month of Every Opening.** Send the file first (step 6), and then its pointer to `main`.

**A new demo.** See [ADDING-A-DEMO.md](ADDING-A-DEMO.md). Set `files` and `sources` of the site again (steps 4 and 7).

**The workflow** `.github/workflows/publish.yml` can do the same from GitHub. It starts by hand only, and is switched
off until the repository has:

- the variables `FOLIWAKE_SERVER` and `SHOWROOM_PUBLISHING_ENABLED=true`;
- two environments, `showroom-preview` and `showroom-live` (with required reviewers), each with the secret
  `FOLIWAKE_TOKEN`: the key of an account that is used only for this, because a CI key may not publish pages.
