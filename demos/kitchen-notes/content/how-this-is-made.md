---
id: kitchen-how-this-is-made
title: How this is made
description: From an empty folder to Kitchen Notes on a server of your own, then one step back.
template: kitchen
authoring: blocks-v3
---

# How Kitchen Notes is made

Follow this guide from an empty folder, and you end with the same pages on a server on your own computer: published, changed, and taken one step back.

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

- A cookbook of ten recipes, a list of them on one time scale, and this guide: 12 pages.
- Every page is a Markdown file. The scripts add to pages that already work without them.
- The author's cycle: change a file, look at a preview, publish exactly what you looked at. On your own copy, one command takes the change back.

What it does not do: there is no search, no form, no account for readers and no build step.

## 2. What is in this folder {#what-is-in-this-folder}

| Path | What it is |
| --- | --- |
| `content/` | The pages, one Markdown file each, and their pictures. Authors work here. |
| `components/kitchen-*/` | The four blocks: their fields, styles and scripts |
| `templates/kitchen/` | The look of every page of this demo |
| `content/data/kitchen.json` | The table of pages: the name of each page and its address. Authors work here too. |
| `models/`, `collections/` | What the fields of the table are, and which file the collection reads |
| `components/guide-contents/`, `tools/guide.mjs` | The contents beside this guide, and the script that writes this page from `HOW-IT-IS-MADE.md` |
| `styles/styles.css` | The frame that all demos of the showroom share: header, footer, plain defaults |
| `scripts/components.js` | The loader that starts the blocks, as `foliwake create` wrote it |
| `drawings/` | The drawings as SVG. `npm run drawings` writes the pictures of `content/images/` |
| `tools/`, `tests/` | A link checker, and checks that the parts of the folder agree |
| `foliwake.config.json` | Where the code and the pages are, for work on your own computer |
| `site.yaml`, `access.yaml` | Settings that travel with the code |

## 3. Versions {#versions}

This guide was followed on 16 December 2026 with Node.js 22.23, the `foliwake` command 0.16.0, and the server image `ghcr.io/foliwake/foliwake:main` at commit `03c04c0`. You need Node.js 22.22 or newer, Git, and Docker 23 or newer with Compose 2.24 or newer. The project has no dependencies, so there is no lockfile and nothing to install for it.

```sh
npm install -g foliwake@0.17.0
foliwake --version
```

Foliwake is an early beta: commands can change between versions.

## 4. Build the sample {#build-the-sample}

This demo has no data and no pipeline, so the sample is the site itself. It needs no account.

One command downloads this demo into a new folder, checks it, and makes the first commit of a repository of its own, because a Foliwake server takes code from commits:

```sh
npx foliwake@0.17.0 create my-kitchen --template kitchen-notes
cd my-kitchen
```

The name of the folder is also the name of your site in section 9: at most 12 lowercase letters, digits and hyphens. If you choose another one, use it wherever `my-kitchen` stands below.

Now check it and look at it:

```sh
npm test                # 13 tests pass
npm run check           # 0 errors: the server runs the same checks on the code
foliwake dev --watch    # leave it running; it starts the engine in Docker
```

The first time, `foliwake dev` downloads the engine: a Docker image of about 240 MB. In a second terminal, in the same folder:

```sh
node tools/crawl.mjs http://127.0.0.1:3000 12
```

It follows every link and must end with `12 pages, 42 addresses, 0 problems`.

## 5. Run it locally {#run-it-locally}

Open `http://127.0.0.1:3000/`. With the handle at 45 minutes, 5 of 10 recipes fit. Open "Red lentil soup" and press "+" four times: the soup now serves 8 and needs 500 g of lentils. "Show ounces" turns that into 17¾ oz.

Change a sentence in `content/lentil-soup.md` and save: the page in the browser follows. A mistake in a page is shown in the browser with its file and line. Stop the command with Ctrl+C.

## 6. The data {#the-data}

The recipes and the drawings were made for this demo; nothing comes from another source. They are dedicated to the public domain under CC0 1.0 (`DATA-LICENSE`), so you may copy and change them without asking. The code is under Apache-2.0 (`LICENSE`).

**How the files get to the site.** There is no separate upload. In section 9, `foliwake connect` sends the code of your last commit, and `foliwake preview` sends the pages and the pictures of `content/`. They end in the storage of your server: in this guide its own disk, a Docker volume; an S3-compatible bucket, when a server is installed with one. The commands are the same.

The pictures in the folder take about 300 KB. Each drawing is written out at 720 pixels for its recipe and at 216 pixels for the list.

## 7. The Foliwake configuration {#the-foliwake-configuration}

`foliwake.config.json` names the folder of the pages and gives each file its address:

```json
"mappings": [
  { "match": "index.md", "path": "/" },
  { "match": "{page}.md", "path": "/{page}" }
]
```

The files themselves do not say where they are published. That is why the same files can be a site of their own and a section of the showroom.

In `site.yaml`:

- `delivery.csp: strict` makes live pages load scripts, styles and images from their own host only.
- `chrome` names the two pages that every page shows as its header and footer.
- `head` sets the icon, the colour of the browser's bar and the name in link previews.

`access.yaml` opens every page to everyone, for delivery services that ask.

**Links between pages** go through the table of pages, because an address such as `/flatbread` is wrong inside the
showroom. An author writes a name, and the table turns it into an address. `"collections": {}` in
`foliwake.config.json` turns tables on; `models/link.json` says that a row has an `id`, a `label` and an `href`, and
`collections/kitchen.json` that the rows of the collection `kitchen` are in `content/data/kitchen.json`:

```md
Good with a [skillet flatbread](kitchen:flatbread).
```

**In the showroom** the same pages live below `/kitchen-notes`. The showroom reads this folder with rules of its own, in
the `foliwake.config.json` at the top of its repository. Its copy of the table has `/kitchen-notes` in front of every
address.

## 8. The page {#the-page}

What happens when a reader opens the list of recipes:

1. The server answers with finished HTML made from `content/index.md`. The list, the links and the minutes are in it.
2. The browser loads `styles/styles.css`, then `templates/kitchen/kitchen.css`, then the styles of the blocks on this page.
3. `scripts/components.js` finds the blocks and loads the script of each one by itself. If one script fails, the other blocks still work.
4. `components/kitchen-shelf/kitchen-shelf.js` reads the minutes from the text, draws the bars and adds the slider. It shares `components/kitchen-time/minutes.js` with the bar on the recipe pages.
5. On a recipe, `components/kitchen-ingredients/kitchen-ingredients.js` does the same for the amounts. The arithmetic is in `amounts.js` beside it.

`components/kitchen-tip/` has no script.

An author writes a block between two lines of colons. Its fields are ordinary Markdown:

```md
:::kitchen-time

- 10 min hands-on
- 25 min waiting
- Serves 4

:::
```

## 9. Preview {#preview}

Start a server on your computer. It asks for an e-mail address, sends no mail, and prints a link that signs you in:

```sh
foliwake docker install
foliwake login http://localhost:8080
```

Make a site for this folder. The command sends the code of your last commit, and the site takes the address rules of section 7 from the project file:

```sh
foliwake connect --create my-kitchen --repository none --server http://localhost:8080
```

The command also prints next steps for a repository on GitHub. You do not need them here.

Now build the preview. The command first uploads the pages and the pictures of `content/`, then the server makes the preview from them:

```sh
foliwake preview
```

It is at `http://my-kitchen.preview.localhost:8080/`. Only people with an account on your server can open it.

## 10. Production {#production}

**The first publication.** The command lists what will go live and asks. There are 14 pages, because the header and the footer are pages too:

```sh
foliwake publish
node tools/crawl.mjs http://my-kitchen.live.localhost:8080 12
```

The site is at `http://my-kitchen.live.localhost:8080/`.

**An update.** Change the amount of salt in `content/yogurt-loaf.md`, then:

```sh
foliwake preview
foliwake publish
```

The list names one page, `/yogurt-loaf`. Nothing else on the site changes.

**A rollback.** One command takes back the latest change to the live site:

```sh
foliwake release rollback
```

It shows what will change and asks. Reload the page: the old amount is back. Your file still has the new one, so undo it there too, or the next publication brings it back:

```sh
git checkout content/yogurt-loaf.md
```

A rollback returns the whole site to an earlier release. On your own copy that is what you want. On a site with other sections, such as the showroom, it would take them back as well. There, the older text of a page is published again instead.

**A new page.** A new recipe needs a row in the table of pages. The table is content, as the pages are, so no code
changes. Copy `content/tomato-eggs.md` to `content/garlic-toast.md` and give it another `id` and title. Add a line for
it to the list in `content/index.md`, and a row to `content/data/kitchen.json`:

```sh
foliwake preview
foliwake publish
node tools/crawl.mjs http://my-kitchen.live.localhost:8080 13
```

That is one release, so `foliwake release rollback` takes back the new page and the list together.

**A deletion.** First remove the line from the list and publish that, so that no link leads nowhere. Then take the page off the live site, and delete its file:

```sh
foliwake preview
foliwake publish
foliwake project unpublish content/garlic-toast.md
git rm content/garlic-toast.md
```

Remove its row from `content/data/kitchen.json` too. No page shows that row any more, so nothing else changes.

**A cache that was not refreshed.** This setup has no cache, so there is nothing to refresh. With a cache, a publication can succeed while the refresh fails; `foliwake operation recover --wait` tries the refresh again.

## 11. Update the data {#update-the-data}

There is no data set. An update is an edited page: section 10.

If nothing changed, `foliwake publish` says "Nothing to publish" and makes no release.

## 12. Make it yours {#make-it-yours}

- **Other recipes.** Replace the files in `content/` and the rows in `content/data/kitchen.json`. `npm test` tells you
  when they disagree.
- **Another look.** Colours and fonts are at the top of `templates/kitchen/kitchen.css`.
- **Photographs.** Put them next to the pages as JPEG, PNG or WebP; the engine makes smaller sizes. With photographs the history of your repository soon passes 512 KiB, and then the server no longer takes the code from your folder. Put the repository on GitHub or GitLab and give its address to `foliwake connect` in place of `none`.
- **This guide.** Edit `HOW-IT-IS-MADE.md` and run `npm run guide`, which writes the page you are reading from it.

When you are done, remove the server and everything on it:

```sh
foliwake docker remove --delete-data
```

## 13. Limits {#limits}

| Limit | Number | What would remove it |
| --- | --- | --- |
| Code sent from a folder without a repository address | 512 KiB of Git history | a repository address |
| Addresses of one link table | 5,000 | links that follow the place of a section by themselves |
| Pages of one source | 5,000 | several sources |
| Rollback | the whole site, not one page | planned for data sets, not for pages |
| Pictures | no SVG | nothing planned that we know of |

## 14. Costs {#costs}

Measured on 15 December 2026 in Chromium, 1440 pixels wide, on the local server of section 9, without a cache:

| Visit | Requests | Transferred |
| --- | --- | --- |
| The list, first visit | 20 | 130 KiB |
| Then a recipe | 8 | 38 KiB |
| The list again | 1 | under 1 KiB |

Operations on the store were not measured yet. With the data volume of section 9 they cost nothing.
