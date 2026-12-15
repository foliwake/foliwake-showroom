// Prints the `sources` setting of the site on the server, made from foliwake.config.json: the same sections and
// addresses, read from the main branch of this repository instead of the folders on this computer.
// Usage: node tools/server-sources.mjs [name of the stored read token, such as SHOWROOM__GIT_TOKEN]
import { readFileSync } from 'node:fs';

const REPOSITORY = 'https://github.com/foliwake/foliwake-showroom';

const tokenName = process.argv[2];
const config = JSON.parse(readFileSync(new URL('../foliwake.config.json', import.meta.url), 'utf8'));
const sources = config.sites[0].sources.map((source) => ({
  ...source,
  plugin: 'git-markdown',
  settings: { repository: REPOSITORY, branch: 'main', subfolder: source.settings.root.replace('./', '') },
  ...(tokenName && { credentials: { token: tokenName } }),
}));
console.log(JSON.stringify(sources));
