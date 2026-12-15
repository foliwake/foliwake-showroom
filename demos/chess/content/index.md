---
id: chess-board
title: Every Opening
description: Play a move and see what other people did in the same position, how often, and who won.
template: chess
authoring: blocks-v3
---

# What did everyone else play?

Move a piece. The yellow arrows and the list show what people did next in the same position, and how their games ended.

:::chess-explorer

[Games of January 2013](./data/openings-2013-01.fwix)

## Openings to try

- Italian Game: 1. e4 e5 2. Nf3 Nc6 3. Bc4
- Ruy Lopez: 1. e4 e5 2. Nf3 Nc6 3. Bb5
- Scotch Game: 1. e4 e5 2. Nf3 Nc6 3. d4
- King's Gambit: 1. e4 e5 2. f4
- Sicilian Defence: 1. e4 c5
- French Defence: 1. e4 e6
- Caro-Kann Defence: 1. e4 c6
- Scandinavian Defence: 1. e4 d5
- Queen's Gambit: 1. d4 d5 2. c4
- London System: 1. d4 d5 2. Bf4
- King's Indian Defence: 1. d4 Nf6 2. c4 g6 3. Nc3 Bg7
- English Opening: 1. c4

:::

---

## How to read it

- **The arrows** are the five most played replies, without those that fewer than 2 in 100 chose. A thicker arrow means more games.
- **Reply** is the move in chess notation, with the same move in words below it. Choose it to play it.
- **Played** is the share of the games that went on from this position, and their number.
- **White won, draw, Black won** shows how those games ended. It says who won in the end, not that the reply was good: stronger players and later mistakes are in there too.
- **Mean rating** is the average strength of the players who chose the reply. On Lichess every player starts at 1500.

The address of the page changes with every move. Send it to somebody, and they see the same position.

## Where the numbers come from

They are counted from the rated games that Lichess published for one month, under the [CC0 dedication](https://database.lichess.org/). A game counts once for a position and a reply, however often it came back to it, and only its first 15 moves by each side are counted. There are no names of players in the file.

All of it is one prepared file. After each move the page works out where the position stands in that file and asks for that part only. [How this is made](chess:how-this-is-made) shows the whole way, from the games to this page.
