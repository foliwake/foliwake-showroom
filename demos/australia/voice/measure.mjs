// Finds out when each sentence begins in a recording. Optional: without these times the page estimates them.
// Needs ffmpeg and whisper.cpp on this computer; nothing is sent anywhere.
//   WHISPER_MODEL=~/models/ggml-large-v3-turbo.bin npm run voice -- --measure
//
// 1. whisper hears the words in short pieces that overlap, because it loses sentences in longer ones.
// 2. The words heard are matched with the words written, in their order. That gives about the right time.
// 3. The exact time is the end of the silence before the sentence.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ALIGNMENT = 'large.v3.turbo'; // the name that whisper-cli has for the timing data of the model
const PIECE = 18; // seconds
const STEP = 12;
const EDGE = 2; // seconds at the edge of a piece where a word may be cut; the next piece has it whole
const SEARCH = { before: 0.9, after: 0.3 }; // seconds around the time heard in which the silence must end
const SILENCE = 'silencedetect=noise=-38dB:d=0.12';

const wordsOf = (text) => text.toLowerCase().replaceAll('–', ' ').match(/[a-z]+|\d+(?:[.,]\d+)*/g) ?? [];

function run(command, args) {
  const { status, stderr, error } = spawnSync(command, args, { encoding: 'utf8', timeout: 120_000 });
  if (status !== 0) throw new Error(`${command} failed: ${error?.message ?? stderr.slice(-400)}`);
  return stderr;
}

function durationOf(file) {
  const args = ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file];
  return Number(execFileSync('ffprobe', args, { encoding: 'utf8' }));
}

/** The moments at which a silence ends, so at which somebody begins to speak. */
function speechStarts(file) {
  const log = run('ffmpeg', ['-hide_banner', '-i', file, '-af', SILENCE, '-f', 'null', '-']);
  return [...log.matchAll(/silence_end: ([\d.]+)/g)].map((match) => Number(match[1]));
}

function hearPiece(file, start, folder) {
  const piece = path.join(folder, 'piece.wav');
  run('ffmpeg', ['-v', 'error', '-y', '-ss', String(start), '-t', String(PIECE), '-i', file, '-ar', '16000', piece]);
  const output = path.join(folder, 'piece');
  const model = process.env.WHISPER_MODEL;
  // "dtw" gives each word the time of its sound; the plain times of whisper are up to two seconds wrong.
  run('whisper-cli', ['-m', model, '-dtw', ALIGNMENT, '-nfa', '-l', 'en', '-f', piece, '-ojf', '-of', output]);
  const { transcription } = JSON.parse(readFileSync(`${output}.json`, 'utf8'));
  return joinTokens(transcription.flatMap(({ tokens }) => tokens))
    .map(({ text, hundredths }) => ({ text, time: start + hundredths / 100 }));
}

/** whisper hears parts of words; a new word begins with a space. " 18" and "59" are the word "1859". */
function joinTokens(tokens) {
  const words = [];
  for (const { text, t_dtw: hundredths } of tokens.filter((token) => !token.text.startsWith('[_'))) {
    if (text.startsWith(' ') || words.length === 0) words.push({ text, hundredths });
    else words.at(-1).text += text;
  }
  return words;
}

/** Every word that was heard, with its time. Of a moment that two pieces share, the piece with more margin counts. */
function hear(file, duration) {
  const folder = mkdtempSync(path.join(tmpdir(), 'measure-'));
  const heard = [];
  for (let start = 0; start === 0 || start + PIECE - STEP < duration; start += STEP) {
    const from = start === 0 ? 0 : start + (PIECE - STEP) / 2;
    const isLast = start + PIECE >= duration;
    const to = isLast ? Infinity : start + STEP + (PIECE - STEP) / 2;
    const words = hearPiece(file, start, folder).filter(({ time }) => time >= from - EDGE / 10 && time < to);
    heard.push(...words.flatMap(({ text, time }) => wordsOf(text).map((word) => ({ word, time }))));
  }
  rmSync(folder, { recursive: true });
  return heard;
}

/** The longest list of words that both have in the same order. Each written word that was heard gets its time. */
function align(written, heard) {
  const best = Array.from({ length: written.length + 1 }, () => new Uint16Array(heard.length + 1));
  for (let i = written.length - 1; i >= 0; i -= 1) {
    for (let j = heard.length - 1; j >= 0; j -= 1) {
      const same = written[i].word === heard[j].word;
      best[i][j] = same ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }
  for (let i = 0, j = 0; i < written.length && j < heard.length;) {
    if (written[i].word === heard[j].word) written[i++].time = heard[j++].time;
    else if (best[i + 1][j] >= best[i][j + 1]) i += 1;
    else j += 1;
  }
  return written;
}

/** The end of a silence that is nearest to the time at which the sentence was heard. */
function exactStart(time, starts) {
  const near = starts.filter((start) => start > time - SEARCH.before && start < time + SEARCH.after);
  return near.sort((a, b) => Math.abs(a - time) - Math.abs(b - time))[0] ?? time;
}

/** The start of every sentence in seconds, and the end of the recording. `doubts` names those without a silence. */
export function measure(file, sentences) {
  const duration = durationOf(file);
  const heard = hear(file, duration);
  const written = sentences.flatMap(({ text }, sentence) => wordsOf(text).map((word) => ({ word, sentence })));
  align(written, heard);
  const silences = speechStarts(file);
  const doubts = [];
  const starts = sentences.map(({ text }, index) => {
    if (index === 0) return 0;
    const own = written.filter(({ sentence }) => sentence === index);
    const first = own.findIndex(({ time }) => time !== undefined);
    if (first < 0) throw new Error(`Not heard: "${text}"`);
    const about = own[first].time - first * 0.3; // the words before the first one that was recognised
    const exact = exactStart(about, silences);
    if (exact === about || first > 2) doubts.push(`${exact.toFixed(2)} s "${text.slice(0, 40)}"`);
    return Number(exact.toFixed(2));
  });
  return { starts: [...starts, Number(duration.toFixed(2))], doubts };
}
