// Cuts the code of a guide into pieces that the style sheet can colour. A small set of rules for each language the guides
// use, not a parser: what no rule names stays plain text, and the pieces together are always the text as it was.

// A command: the first word of a line, or after one of && || | ( and a pipe. Not on a line that goes on from "\".
const COMMAND = /(?<=(?<!\\\n[ \t]*)^[ \t]*|(?:&&|\|\|?|\()[ \t]*)[\w.~$][\w./~-]*(?=\s|$)/;
const JS_WORDS = [
  'async', 'await', 'const', 'else', 'export', 'for', 'from', 'function', 'if', 'import', 'let', 'new', 'null', 'of',
  'return', 'true', 'false',
];
const QUOTED = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/;
const NUMBER = /(?<![\w.#-])-?\d+(?:\.\d+)?(?![\w.])/;

/** For each language, the kinds of its pieces in the order in which they are tried. */
const RULES = {
  sh: {
    comment: /(?<=^|\s)#.*/,
    string: QUOTED,
    variable: /\$\w+|\$\{\w+\}/,
    command: COMMAND,
    option: /(?<=\s)--?[A-Za-z][\w-]*/,
  },
  js: {
    comment: /\/\/.*|\/\*[^]*?\*\//,
    string: new RegExp(`${QUOTED.source}|\`[^\`]*\``),
    command: new RegExp(`\\b(?:${JS_WORDS.join('|')})\\b`),
    variable: /[A-Za-z_$][\w$]*(?=\()/,
    option: NUMBER,
  },
  json: { variable: /"(?:\\.|[^"\\])*"(?=\s*:)/, string: QUOTED, command: /\b(?:true|false|null)\b/, option: NUMBER },
  md: { command: /^(?:#{1,6} .*|:::.*|---)$/, variable: /^[a-z]+(?=:)/, string: /\]\([^)\n]*\)/ },
};

const patternOf = (rules) =>
  new RegExp(Object.entries(rules).map(([kind, { source }]) => `(?<${kind}>${source})`).join('|'), 'gm');

/** The pieces of `text`, in order: `{ kind, text }`, with the kind null for plain text. */
export function codeTokens(language, text) {
  const rules = Object.hasOwn(RULES, language) ? RULES[language] : null;
  if (!rules) return [{ kind: null, text }];
  const pieces = [];
  let end = 0;
  for (const match of text.matchAll(patternOf(rules))) {
    if (match[0] === '') continue;
    if (match.index > end) pieces.push({ kind: null, text: text.slice(end, match.index) });
    const [kind] = Object.entries(match.groups).find(([, found]) => found !== undefined);
    pieces.push({ kind, text: match[0] });
    end = match.index + match[0].length;
  }
  if (end < text.length) pieces.push({ kind: null, text: text.slice(end) });
  return pieces;
}
