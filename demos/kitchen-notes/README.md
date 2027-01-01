# Kitchen Notes

A small cookbook in Markdown, published with [Foliwake](https://foliwake.org). It shows the author's cycle: change a
file, look at a preview, publish exactly what you looked at, and undo it.

Make your own copy of it and run it (needs Node.js 22.22 or newer, Git and Docker):

```sh
npx foliwake@0.28.0 create my-kitchen --template kitchen-notes
cd my-kitchen
npx foliwake@0.28.0 dev --watch        # http://127.0.0.1:3000/
```

- [The first steps](https://showroom.foliwake.org/kitchen-notes/how-this-is-made): eight small steps, and you publish in
  the dashboard. Start here.
- [HOW-IT-IS-MADE.md](HOW-IT-IS-MADE.md): the full guide for developers, from a copy to publishing with commands.
- [AGENTS.md](AGENTS.md): the same steps as instructions an AI agent can check.

Code: Apache-2.0 ([LICENSE](LICENSE)). Recipes, texts and drawings: CC0 1.0
([DATA-LICENSE](DATA-LICENSE)).
