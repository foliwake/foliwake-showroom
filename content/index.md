---
id: home
path: /
title: Foliwake showroom
description: Small sites made with Foliwake. Open them, read how they are made, and make your own copy.
template: home
authoring: blocks-v3
---

# Sites you can open, read and copy

Every demo here is a working site. Its guide, on the site or on GitHub, takes you from an empty folder to the same pages on a server of your own.

No demo has a database or an API behind it: pages and data are prepared files in an S3-compatible bucket, published together.

---

:::showroom-demo

![A chess board with yellow arrows for the most played first moves, and the list of replies beside it.](asset:screenshots/chess)

## Every Opening

[Open Every Opening](demo:chess)

- **What you see** A chess board, and how often each reply was played from the position on it.
- **What to try** Play a few moves, then take one back and choose another reply.
- **What it shows** How to publish a file that is too big for Git: ten million games in one file of 2 GB, sent with one command, and each move reads about 27 kB of it.
- **How it works** [How Every Opening is made](demo:chess-guide), with a link to the guide
- **Data and licence** Games from the Lichess open database, CC0. Texts and chess pieces made for this demo, under CC0 1.0. The code is Apache-2.0.
- **What it does not show** More than one month at a time, and advice on good moves.

:::

---

:::showroom-demo

![The first page of Six colonies, one country: a map of Australia with its states in different colours, a button that plays the story, and below the map the word Today and a strip of years.](asset:screenshots/australia)

## Australia

[Open Australia](demo:australia)

- **What you see** A story in ten chapters, and a map that shows the borders of the year you are reading about, from 1788 to 1940.
- **What to try** Press "Play the story": a voice tells it, and the text, the years, the borders and the pictures follow. Or scroll: the year in red is the year of the map.
- **What it shows** Text, data, pictures and voice as one unit: a border, the sentence about it and its recording are published together.
- **The guide** [How Australia is made](demo:australia-guide)
- **Data and licence** Outlines from Natural Earth and four historical pictures, all in the public domain. Our own texts and border data are CC0 1.0, the code is Apache-2.0. The voice is made with ElevenLabs and is not for reuse.
- **What it does not show** The borders of Aboriginal and Torres Strait Islander nations, and exact survey lines.

:::

---

:::showroom-demo

![The first page of Kitchen Notes: ten recipes with a bar for the time each one takes, and a slider set to 45 minutes.](asset:screenshots/kitchen-notes)

## Kitchen Notes

[Open Kitchen Notes](demo:kitchen-notes)

- **What you see** Ten recipes on one time scale, and a page for each.
- **What to try** Move the handle to the time you have. Then open a recipe and change the servings.
- **What it shows** The author's cycle: write Markdown, look at a preview, publish the pages you looked at.
- **The guide** [How Kitchen Notes is made](demo:kitchen-notes-guide)
- **Data and licence** Recipes, texts and drawings made for this demo, free to copy under CC0 1.0. The code is Apache-2.0.
- **What it does not show** Photographs, data files, and publishing on a schedule.

:::

---

:::showroom-demo

![The first page of Halfpenny Coffee: a café counter with hanging bulbs, the line "Coffee on the corner, bread before eight.", today's hours and four things people order.](asset:screenshots/cafe)

## Halfpenny Coffee

[Open Halfpenny Coffee](demo:cafe)

- **What you see** The site of a small café that does not exist: home, menu, about, visit and a journal post.
- **What to try** Switch on "Show blocks" at the bottom of a page: every part is one plain block, with its name. Then move through the menu with the arrow keys.
- **What it shows** A site that looks like a small business, made of Markdown and eight blocks you can copy. Whether the café is open is worked out in your browser from the hours on the page.
- **The guide** [How Halfpenny Coffee is made](demo:cafe-guide)
- **Data and licence** Texts and the drawn map made for this demo, under CC0 1.0. Photos from Unsplash, under the Unsplash License. The font Figtree is under the SIL Open Font License. The code is Apache-2.0.
- **What it does not show** No booking, no ordering, no form.

:::

---

## In the works

These two are designed and not here yet.

- **Quakes** The earthquakes of the last 30 days on one page, published again every day.
- **Near me** Toilets, drinking water and camp sites around you, from OpenStreetMap.
