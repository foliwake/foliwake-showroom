# Every Opening

A chess board that shows what people played in the same position, published with [Foliwake](https://foliwake.org). All
answers come from one prepared data file, and the page reads only the parts it needs. There is no database behind it.
Here that file holds January 2013 and has 31 MB; on
[showroom.foliwake.org/chess](https://showroom.foliwake.org/chess) it holds January 2017 and has 2 GB.

This folder is a complete site. The guide below begins with your own copy of it. The data file is not in Git: build it
once, then run the site.

```sh
npm run build:data -- pipeline/download/lichess_db_standard_rated_2013-01.pgn.zst \
  --work pipeline/work --out content/data        # prepare it first: HOW-IT-IS-MADE.md, section 4
foliwake dev --watch                             # http://127.0.0.1:3000/
```

- [HOW-IT-IS-MADE.md](HOW-IT-IS-MADE.md): from an empty folder to the published page, a second month, and one step back.
- [AGENTS.md](AGENTS.md): the same steps as instructions an AI agent can check.
- [DATA-SOURCES.md](DATA-SOURCES.md): where the games come from, and the licences of everything used.

- **Code:** Apache-2.0 ([LICENSE](LICENSE)).
- **Our texts and the chess pieces:** CC0 1.0 ([DATA-LICENSE](DATA-LICENSE)).
- **Data:** CC0 1.0, from Lichess. Parts and tools by others keep their own licences
  ([DATA-SOURCES.md](DATA-SOURCES.md)).
