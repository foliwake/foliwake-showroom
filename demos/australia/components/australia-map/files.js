// The data of the map. Each file is a GeoJSON FeatureCollection; `from` and `to` are the years in which a feature
// exists: from the first one up to, but not including, the second. No `to` means: until today.

/** Finds a file by the name it has in the repository. The address in `href` is another one on the published site. */
async function loadFeatures(links, name, signal) {
  const link = links.find((candidate) => candidate.dataset.fileName === `${name}.geojson`);
  if (!link) throw new Error(`The map needs a link to ${name}.geojson`);
  const response = await fetch(link.href, { signal });
  if (!response.ok) throw new Error(`${response.status} for ${link.href}`);
  return (await response.json()).features;
}

export async function loadFiles(list, signal) {
  const links = [...list.querySelectorAll('a[data-file]')];
  const names = ['colonies', 'lines', 'places', 'neighbours'];
  const features = await Promise.all(names.map((name) => loadFeatures(links, name, signal)));
  return Object.fromEntries(names.map((name, index) => [name, features[index]]));
}

export function existsIn({ properties: { from, to } }, year) {
  return from <= year && (to === null || year < to);
}

/** The years in which a border changed, in order. */
export function changeYears(colonies) {
  return [...new Set(colonies.map(({ properties }) => properties.from))].sort((a, b) => a - b);
}
