# Six colonies, one country

How the map of Australia was divided into colonies between 1788 and 1911, and became six states and two territories: a
story with a map and a voice that follow the years. Published with [Foliwake](https://foliwake.org). It
shows how a text and the data behind it change together, go live together and go back together.

Make your own copy of it, without the recorded voice, and run it (needs Node.js 22.22 or newer, Git and Docker):

```sh
npx foliwake@0.28.0 create my-australia --template australia
cd my-australia
npx foliwake@0.28.0 dev --watch        # http://127.0.0.1:3000/
```

- [HOW-IT-IS-MADE.md](HOW-IT-IS-MADE.md): how to make a copy, correct a border, publish it, and take it back.
- [AGENTS.md](AGENTS.md): the same steps as instructions an AI agent can check.
- [content/data/borders.json](content/data/borders.json): every border with its years and its document.

The borders are approximate reconstructions. None of them follows the borders of the Aboriginal and Torres Strait
Islander nations whose Country they cross.

Code: Apache-2.0 ([LICENSE](LICENSE)). Our texts and border data: CC0 1.0. Map outlines from Natural Earth and the
pictures: public domain. The recordings of the voice are made with ElevenLabs and are not for reuse. Each item is listed
with its source in [DATA-LICENSE](DATA-LICENSE).
