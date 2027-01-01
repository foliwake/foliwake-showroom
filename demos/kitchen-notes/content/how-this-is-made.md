---
id: kitchen-how-this-is-made
title: How this is made
description: Eight small steps from nothing to this cookbook on your own computer, changed and published by you.
template: kitchen
authoring: blocks-v3
---

# Make this cookbook your own

Eight small steps, about ten minutes. At the end these recipes run on your own computer, with a line that you wrote and published yourself.

![The red lentil soup as a page of your own site. Its text now says: Extra lemon at the end wakes it up.](./images/first-steps/your-page.webp)

You need [Node.js](https://nodejs.org) 22.22 or newer, [Git](https://git-scm.com), and [Docker](https://www.docker.com), which must be running.

---

:::section-metadata

style: step

:::

## Take the example

A finished site is easier to learn from than an empty one. Type this in a terminal:

:::kitchen-command

`npx foliwake create my-kitchen --template kitchen-notes`

:::

Press Enter for each question until it asks about a server. There, choose **Not now**: you get one in step 4. The folder `my-kitchen` now holds all the recipes.

---

:::section-metadata

style: step

:::

## Open it

Look at the site before you change it.

:::kitchen-command

`cd my-kitchen`

`npx foliwake dev --watch`

:::

The first start takes a minute. Then open `http://127.0.0.1:3000` in your browser: this cookbook, from your own folder.

---

:::section-metadata

style: step

:::

## Change a line

Every page is a text file. Open **Red lentil soup** in the browser, and its file, `content/lentil-soup.md`, in any editor. Near the top is this sentence:

> Lemon at the end wakes it up.

Write something of your own and save the file. The page in the browser follows by itself.

---

:::section-metadata

style: step

:::

## Get a dashboard

So far only you can see your change. Pages are published by a server, and the server has a dashboard. For now it also runs on your computer. Open a second terminal in the same folder:

:::kitchen-command

`npx foliwake docker install`

:::

It asks a few questions. Press Enter for each, and type an e-mail address when it wants one: no mail is sent. At the end the dashboard opens in your browser, and you are signed in.

---

:::section-metadata

style: step

:::

## Connect your folder

The server does not know your folder yet. This makes a site for it there:

:::kitchen-command

`npx foliwake connect`

:::

Press Enter twice. The terminal shows an address and a short code: open the address, type the code and approve. Back in the terminal, press Enter once more. The list of next steps that it prints can wait.

---

:::section-metadata

style: step

:::

## Send your pages

This sends the pages to the server, for you to look at. Nothing is public yet.

:::kitchen-command

`npx foliwake preview`

:::

A few seconds later they wait for you in the dashboard, under Pages.

---

:::section-metadata

style: step

:::

## Publish

You decide when readers see a change. Follow **Open preview** and look around. When you like what you see, press **Publish 14 pages** and confirm.

![The dashboard, under Pages: 14 pages differ from live, with the link Open preview and the green button Publish 14 pages.](./images/first-steps/publish.webp)

**Open live** now shows your cookbook, published.

---

:::section-metadata

style: step

:::

## Change your mind

Now something you will regret. Change the soup again, send it with the same command, reload the dashboard and publish. Then press **Undo**.

![The dashboard asks: Undo this publication, make version 2 live again? It lists one page that changes, Red lentil soup, and has the button Make version 2 live.](./images/first-steps/undo.webp)

Confirm, and readers have the earlier soup back at once. Your file keeps the new words, so you can work on them.

---

:::section-metadata

style: learned

:::

## What you have learned

- A page is a text file. You change it, and the site follows.
- Nothing is public until you press Publish.
- Every version is kept, so you can always go back.

From here: [every command](https://docs.foliwake.org/reference/cli), [how to write a block of your own](https://docs.foliwake.org/guide/write-a-block), and [the full guide for developers](https://github.com/foliwake/foliwake-showroom/blob/main/demos/kitchen-notes/HOW-IT-IS-MADE.md) to this cookbook.
