# The parts of an indexed file

<!-- example: Three reads -->

:::chess-file

- **The first 64 KiB**: the header and the top of the index.
- **One index page**. It says which block can hold the key.
- **One block**. The record is in it, or nowhere.

:::
