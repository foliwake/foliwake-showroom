---
id: cafe-how-this-is-made
title: How this is made
description: A small café site made of eight plain blocks, from an empty folder to a server of your own.
template: cafe
authoring: blocks-v3
---

# How Halfpenny Coffee is made

Halfpenny Coffee is a café that does not exist. Its site is the simplest one in the showroom: five pages, eight plain blocks, no data. Switch on "Show blocks" at the bottom of any page to see which block makes which part.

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

- A café site of five pages (home, menu, about, visit and one journal post) and this guide: 6 pages.
- Every page is a Markdown file. Each part of a page is one block, a folder of its own with its fields, its styles and, for four of them, a small script. Headings, paragraphs, lists, pictures and quotes need no block.
- The "Show blocks" switch, which draws a line around every block and writes its name in the corner. `?blocks` at the end of an address opens a page with it switched on.
- Whether the café is open now, worked out in the reader's browser from the hours written on the page.

What it does not do: there is no search, no form, no booking, no account for readers and no build step. The photos are not here yet (section 6).

## 2. What is in this folder {#what-is-in-this-folder}

| Path | What it is |
| --- | --- |
| `content/` | The pages, one Markdown file each, and their pictures. Authors work here. |
| `content/nav.md`, `content/footer.md` | The header and the footer: pages too, shown on every page |
| `components/cafe-*/` | The eight blocks: their fields, styles and scripts |
| `templates/cafe/` | The look of every page, the fonts, and the "Show blocks" switch |
| `references/cafe.json` | The link table: the name of each page and its address |
| `components/guide-contents/`, `tools/guide.mjs` | The contents beside this guide, and the script that writes this page from `HOW-IT-IS-MADE.md` |
| `styles/styles.css` | The frame that all demos of the showroom share: header, footer, plain defaults |
| `scripts/components.js` | The loader that starts the blocks, as `foliwake create` wrote it |
| `drawings/map.svg` | The drawn map. `npm run drawings` writes `content/images/map.png` from it |
| `photos.json`, `tools/placeholders.sh` | The photos the site is waiting for, and the script that draws a grey stand-in for each |
| `tools/`, `tests/` | A link checker, and checks that the parts of the folder agree |
| `foliwake.config.json` | Where the code and the pages are, for work on your own computer |
| `site.yaml`, `access.yaml` | Settings that travel with the code |

## 3. Versions {#versions}

Sections 4 and 5 were followed on 19 December 2026 with Node.js 22.23 and the `foliwake` command built from the engine at commit `5cd8574e`. Sections 9 and 10 were not yet followed for this demo: they are the commands of Kitchen Notes, which were tried there with the `foliwake` command 0.16.0. You need Node.js 22.22 or newer, Git, and Docker 23 or newer with Compose 2.24 or newer. The project has no dependencies, so there is no lockfile and nothing to install for it.

```sh
npm install -g foliwake@0.16.0
foliwake --version
```

Foliwake is an early beta: commands can change between versions.

## 4. Build the sample {#build-the-sample}

This demo has no data and no pipeline, so the sample is the site itself. It needs no account.

One command downloads this demo into a new folder, checks it, and makes the first commit of a repository of its own, because a Foliwake server takes code from commits:

```sh
npx foliwake@0.16.0 create my-cafe --template cafe
cd my-cafe
```

The name of the folder is also the name of your site in section 9: at most 12 lowercase letters, digits and hyphens. If you choose another one, use it wherever `my-cafe` stands below.

Now check it and look at it:

```sh
npm test                # 11 tests pass
npm run check           # 0 errors: the server runs the same checks on the code
foliwake dev --watch    # leave it running; it starts the engine in Docker
```

The first time, `foliwake dev` downloads the engine: a Docker image of about 240 MB. In a second terminal, in the same folder:

```sh
node tools/crawl.mjs http://127.0.0.1:3000 6
```

It follows every link and must end with `6 pages, 38 addresses, 0 problems`.

## 5. Run it locally {#run-it-locally}

Open `http://127.0.0.1:3000/`. Under the photo, "Today" says whether the café is open now, in your own time. Switch on "Show blocks" at the bottom right: every part of the page gets its name, from `cafe-hero` at the top to `footer: footer.md` at the bottom. Open the menu and move between its tabs with the arrow keys.

Change the hours in `content/index.md` and save: the line under the photo follows. A mistake in a page is shown in the browser with its file and line. Stop the command with Ctrl+C.

## 6. The data {#the-data}

**The texts and the map** were made for this demo; the café, its people, its address and its prices are invented. They are dedicated to the public domain under CC0 1.0 (`DATA-LICENSE`), so you may copy and change them without asking. The code is under Apache-2.0 (`LICENSE`).

**The photos are not here yet.** The site is meant to show photos from [Unsplash](https://unsplash.com), under the Unsplash License. A page can show only pictures that are files of the site: an address of a picture elsewhere is refused, and `delivery.csp: strict` would block it anyway. Until the files are here, each photo is a grey picture with its name, in `content/images/placeholders/`. `photos.json` names the Unsplash photo that each one stands for. To bring a photo in, save it next to the pages as JPEG or WebP, point the page at it, and remove its placeholder and its line in `photos.json`. `npm test` checks that the two agree.

**The font** is Figtree, under the SIL Open Font License 1.1: `templates/cafe/fonts/`, with its licence beside it.

**The map** is a drawing, `drawings/map.svg`. Pages take raster pictures only, so `npm run drawings` writes it out as `content/images/map.png` (needs `rsvg-convert` and ImageMagick).

**How the files get to the site.** There is no separate upload. In section 9, `foliwake connect` sends the code of your last commit, and `foliwake preview` sends the pages and the pictures of `content/`. They end in the storage of your server: in this guide its own disk, a Docker volume. The commands are the same with an S3-compatible bucket.

## 7. The Foliwake configuration {#the-foliwake-configuration}

`foliwake.config.json` names the folder of the pages and gives each file its address:

```json
"mappings": [
  { "match": "index.md", "path": "/" },
  { "match": "journal/{post}.md", "path": "/journal/{post}" },
  { "match": "{page}.md", "path": "/{page}" }
]
```

The files themselves do not say where they are published.

In `site.yaml`:

- `delivery.csp: strict` makes live pages load scripts, styles, fonts and images from their own host only.
- `chrome` names the two pages that every page shows as its header and footer.
- `head` sets the icon, the colour of the browser's bar and the name in link previews.

`access.yaml` opens every page to everyone, for delivery services that ask.

**Links between pages** go through the link table. An author writes a name, and the table turns it into an address:

```md
[Our story](cafe:about)
```

A link inside a block must be written this way: block fields do not take other links yet. A link to an e-mail address or another site stays outside blocks, as on the visit page and in the footer.

**In the showroom** this demo is a site of its own, at `cafe.showroom.foliwake.org`, with the same addresses as here.

## 8. The page {#the-page}

What happens when a reader opens the home page:

1. The server answers with finished HTML made from `content/index.md`. Every text, link and picture is in it.
2. The browser loads `styles/styles.css`, then `templates/cafe/cafe.css`, then the styles of the blocks on this page.
3. `scripts/components.js` finds the blocks and loads the script of each one that has one. If one script fails, the other blocks still work.
4. `components/cafe-facts/cafe-facts.js` finds the hours in "Today", works out whether the café is open, and writes that in their place. The reading of the hours is in `components/cafe-hours/hours.js`, shared with the hours on the visit page. `components/cafe-cards/cafe-cards.js` turns each line of the list into a card.
5. `templates/cafe/cafe.js` adds the line under the header when the page scrolls, marks the open page in it, and adds the "Show blocks" switch.

The blocks:

| Block | Script | On |
| --- | --- | --- |
| `cafe-hero` | no | every page but the journal: the photo, the title, one sentence, up to two links |
| `cafe-facts` | yes | home: the strip under the photo |
| `cafe-cards` | yes | home and about |
| `cafe-columns` | no | home and about: a photo beside a text; `photo-right` puts it on the other side |
| `cafe-gallery` | no | home |
| `cafe-tabs` | yes | menu: one block per tab; blocks next to each other become one set of tabs |
| `cafe-hours` | yes | visit |
| `cafe-embed` | no | visit: the map in a frame, with its caption |

The journal post is a page with no block at all: headings, paragraphs, a picture and a quote.

An author writes a block between two lines of colons. Its fields are ordinary Markdown:

```md
:::cafe-hours

## When we are open

- Monday – Friday: 7:00 – 18:00
- Saturday: 8:00 – 16:00
- Sunday: 8:00 – 14:00

:::
```

The page title of the hero is the page's own heading, written just before the block: a page has exactly one first-level heading, and a block's headings start at the second level. The hero's styles put the two together on the photo.

`cafe-embed` takes a picture. An embed of another site, such as a map service in a frame, is not part of it: block fields take no links to other sites yet, and `delivery.csp: strict` would block the frame.

## 9. Preview {#preview}

Start a server on your computer. It asks for an e-mail address, sends no mail, and prints a link that signs you in:

```sh
foliwake docker install
foliwake login http://localhost:8080
```

Make a site for this folder. The command sends the code of your last commit, and the site takes the address rules of section 7 from the project file:

```sh
foliwake connect --create my-cafe --repository none --server http://localhost:8080
```

Now build the preview. The command first uploads the pages and the pictures of `content/`, then the server makes the preview from them:

```sh
foliwake preview
```

It is at `http://my-cafe.preview.localhost:8080/`. Only people with an account on your server can open it.

## 10. Production {#production}

**The first publication.** The command lists what will go live and asks. There are 8 pages, because the header and the footer are pages too:

```sh
foliwake publish
node tools/crawl.mjs http://my-cafe.live.localhost:8080 6
```

The site is at `http://my-cafe.live.localhost:8080/`.

**An update.** Put this week's filter on the board in `content/index.md`, then:

```sh
foliwake preview
foliwake publish
```

The list names one page, `/`. Nothing else on the site changes.

**A rollback.** One command takes back the latest change to the live site:

```sh
foliwake release rollback
```

It shows what will change and asks. Your file still has the new text, so undo it there too, or the next publication brings it back:

```sh
git checkout content/index.md
```

**A new journal post.** A new page needs a line in the link table, and the table is code. Copy `content/journal/one-filter-a-week.md` to `content/journal/new-beans.md` and give it another `id` and title. Add a line `new-beans` with the address `/journal/new-beans` to `references/cafe.json`. Then commit, because the server takes code from your last commit only:

```sh
git add content references
git commit -m "A new journal post"
foliwake preview
foliwake publish        # asks before it releases the code too
```

That is one release, so `foliwake release rollback` takes back the page and the code together.

**A deletion.** First remove every link to the page and publish that, so that no link leads nowhere. Then take the page off the live site, and delete its file:

```sh
foliwake project unpublish content/journal/new-beans.md
git rm content/journal/new-beans.md
```

Remove its line from `references/cafe.json` too. That goes live with your next code release.

## 11. Update the data {#update-the-data}

There is no data set. An update is an edited page: section 10. The hours are written three times, on the home page, on the visit page and in the footer; `npm test` fails when they disagree.

If nothing changed, `foliwake publish` says "Nothing to publish" and makes no release.

## 12. Make it yours {#make-it-yours}

- **Another café.** Replace the texts in `content/`. The blocks do not know what a café is, except `cafe-hours` and `cafe-facts`, which read opening hours.
- **Photos.** Section 6. The engine makes smaller sizes of each one. With photos the history of your repository soon passes 512 KiB, and then the server no longer takes the code from your folder. Put the repository on GitHub or GitLab and give its address to `foliwake connect` in place of `none`.
- **Another look.** The colours, the sizes and the font are tokens at the top of `templates/cafe/cafe.css`; the blocks use them and set no colours of their own.
- **Another block.** Copy the folder of the block that is closest, rename it and its files, and add its name to `templates/cafe/cafe.json`.
- **This guide.** Edit `HOW-IT-IS-MADE.md` and run `npm run guide`, which writes the page you are reading from it.

When you are done, remove the server and everything on it:

```sh
foliwake docker remove --delete-data
```

## 13. Limits {#limits}

| Limit | Number | What would remove it |
| --- | --- | --- |
| Links inside a block | names of the link table only | links in block fields, not yet planned |
| Pictures | files of the site, no SVG | nothing planned that we know of |
| Code sent from a folder without a repository address | 512 KiB of Git history | a repository address |
| Rollback | the whole site, not one page | planned for data sets, not for pages |
| Open now | the reader's clock, not the café's time zone | a time zone written with the hours |

## 14. Costs {#costs}

Not measured yet. The photos are not here, and they will be most of what a reader loads.
