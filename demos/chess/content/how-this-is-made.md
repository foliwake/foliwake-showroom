---
id: chess-how-this-is-made-own
title: How this is made
description: A chess board that answers from one large file and reads only small parts of it. Play a move and see how much.
template: chess
authoring: blocks-v3
---

# How Every Opening is made

The board answers from one large file. Play a move and see how little of it the page reads.

:::chess-follow

[Games of January 2013](asset:chess/openings-2013-01)

:::

Now take the move back: **0 kB**. The page still has the parts it has read.

## What is in the file

We took a month of games from the [Lichess open database](https://database.lichess.org/) and counted, once, what people played in each position of the first 15 moves. The result is one file with a record for every position: the moves, how often each was played, and who won.

## How the page finds a record

Each record has a **key**, a short code made from the position. The records are sorted by key, and packed into small **blocks**. An **index** at the front of the file says which keys are in which block.

:::chess-file

- The page reads the start of the file once. The index begins there.
- In a very large file the index has many pages, so it reads one more of them.
- Then it reads one block. If the file knows the position, its record is there.

:::

In code it comes down to three lines:

```js
const [{ url }] = dataLinks(board);
const file = await openIndexedFile(url);
const record = await file.get([key]);
```

`dataLinks` finds the link to the file in the page. Both functions are in the package `@foliwake/client`.

## What Foliwake does

You write the page in Markdown, and the file is one link in it:

`[Games of January 2017](asset:chess/openings-2017-01)`

Foliwake stores the file under that name and sends the parts that the page asks for. There is no database to ask and no API to write.

When you publish, Foliwake makes a **release**: the page together with the exact version of its file. If you go back to an older release, the older file comes back too.

## Under the hood

Open the Network tab of your browser and play `e4`. On showroom.foliwake.org, where the file has 2.1 GB, you see two requests with the status `206`, which means "a part of a file":

| Part | Bytes of the file | Size |
| --- | --- | --- |
| Index page | 840153-855128 | 15 kB |
| Block | 1067940923-1067952469 | 11.5 kB |

The browser does not store these parts, so after a reload the page reads them again.

## Make your own

[The guide on GitHub](https://github.com/foliwake/foliwake-showroom/blob/main/demos/chess/HOW-IT-IS-MADE.md) builds [this board](chess:index) with a smaller month of games, step by step.
