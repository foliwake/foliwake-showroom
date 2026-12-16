# Data sources and licences

Checked on 13 and 15 December 2026.

## The games

- **Source**: the [Lichess open database](https://database.lichess.org/), the rated standard games of one month:
  `https://database.lichess.org/standard/lichess_db_standard_rated_2013-01.pgn.zst`, 17,761,302 bytes, 121,332 games,
  SHA-256 `aa40b3671fa3cf1072eb182892cd90b0e1e003a4a5943492f64b77e7f3fd1635`.
- **The live page** of the showroom uses a later month of the same database:
  `https://database.lichess.org/standard/lichess_db_standard_rated_2017-01.pgn.zst`, 1,902,198,021 bytes, 10,679,150
  games, SHA-256 `d1236dcd954089aee162c7b0d82f51162f7c912882343d47b77ba5c0e05512f6`.
- **Licence**: Lichess releases the database under
  [Creative Commons CC0](https://creativecommons.org/publicdomain/zero/1.0/). It asks for no attribution; the page
  names Lichess anyway. Lichess did not make this demo and is not responsible for it.
- **What the data file keeps**: for each position and reply, the number of games, their results, the number of rated
  players who chose it and the sum of their ratings. No names, no addresses of games, no dates. A position that only one
  game reached is in the file too.

## Code in the page that is not ours

| Part | Version | Licence | Where |
| --- | --- | --- | --- |
| [chess.js](https://github.com/jhlywa/chess.js), the rules of chess | 1.4.0 | BSD-2-Clause | `components/chess-explorer/vendor/chess.js` |
| `@foliwake/client`, the reader of the data file | 0.15.0, from foliwake-js at `b372acb` | Apache-2.0 | `components/chess-explorer/vendor/foliwake-client.js` |
| The Polyglot table of random numbers | | published constants of the Polyglot book format | `components/chess-explorer/polyglot-keys.js` |

Each licence text is beside its file. The pieces were drawn for this demo: see `DATA-LICENSE`.

The `@foliwake/client` on npm has the reader since 0.16.0; this copy was made before that release. To take a newer one,
unpack the package and run `npm run vendor -- <its folder>`.

## Build tools

They run on your computer and are not part of the page.

| Tool | Licence | Used by |
| --- | --- | --- |
| [python-chess](https://github.com/niklasf/python-chess) 1.11.2 | **GPL-3.0-or-later** | `pipeline/*.py`, `tests/test_pipeline.py` |
| [NumPy](https://numpy.org/) 2.5.5 | BSD-3-Clause | `pipeline/build_openings.py`, `pipeline/count_games.py` |
| [esbuild](https://esbuild.github.io/) 0.28.2, [Prettier](https://prettier.io/) 3.10.3 | MIT | `tools/vendor.mjs` |
| [zstd](https://github.com/facebook/zstd) | BSD or GPL-2.0 | reading the download |

Our Python files are Apache-2.0 and contain nothing of python-chess, but they import it. Whoever passes on a program that
includes both has to follow the GPL for the whole. The data file they write is not affected.
