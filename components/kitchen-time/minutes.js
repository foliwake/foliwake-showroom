// Reads the times an author wrote as text: "10 min hands-on, 25 min waiting".

function minutesOf(kind, text) {
  const match = new RegExp(`(\\d+) min ${kind}`).exec(text);
  return match ? Number(match[1]) : 0;
}

export function readMinutes(text) {
  const handsOn = minutesOf('hands-on', text);
  const waiting = minutesOf('waiting', text);
  return { handsOn, waiting, total: handsOn + waiting };
}
