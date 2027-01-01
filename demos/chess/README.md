# Every Opening

How to publish a data file that is too big for Git, and read single records of it in the browser. The example is a chess
board that shows what people played in the same position, published with [Foliwake](https://foliwake.org). All answers
come from one prepared data file, and the page reads only the parts it needs. There is no database behind it.
Here that file holds January 2013 and has 31 MB; on
[showroom.foliwake.org/chess](https://showroom.foliwake.org/chess) it holds January 2017 and has 2 GB.

Make your own copy of it (needs Node.js 22.22 or newer, Git and Docker):

```sh
npx foliwake@0.28.0 create my-chess --template chess
cd my-chess
```

The data file is not in Git, and without it the board has no numbers. Sections 4 and 5 of the guide say how to build it
and show it. Then `npx foliwake@0.28.0 dev --watch` shows the board at `http://127.0.0.1:3000/`.

- [HOW-IT-IS-MADE.md](HOW-IT-IS-MADE.md): from an empty folder to the published page, a second month, and one step back.
- [PAGE.md](PAGE.md): the text of the page
  [How this is made](https://showroom.foliwake.org/chess/how-this-is-made), for developers: what the board requests, and what runs on the server.
- [AGENTS.md](AGENTS.md): the same steps as instructions an AI agent can check.
- [DATA-SOURCES.md](DATA-SOURCES.md): where the games come from, and the licences of everything used.

- **Code:** Apache-2.0 ([LICENSE](LICENSE)).
- **Our texts and the chess pieces:** CC0 1.0 ([DATA-LICENSE](DATA-LICENSE)).
- **Data:** CC0 1.0, from Lichess. Parts and tools by others keep their own licences
  ([DATA-SOURCES.md](DATA-SOURCES.md)).
