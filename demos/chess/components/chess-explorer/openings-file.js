// The one data file of the page: the moves of a position, read by its key. Every failure becomes one of the few
// problems a reader can do something about.
import { decodePosition, FORMAT_TAG, RecordError } from './opening-record.js';
import { IndexedFileError, openIndexedFile } from './vendor/foliwake-client.js';

const PROBLEMS = {
  NOT_FWIX: 'damaged',
  UNSUPPORTED_VERSION: 'damaged',
  INCOMPATIBLE_TAG: 'damaged',
  DAMAGED: 'damaged',
  FILE_CHANGED: 'changed',
  RANGE_NOT_SUPPORTED: 'unavailable',
};

/** The page has no address of a data file. */
class NoFileError extends Error {}

/** Why a lookup failed: `noFile`, `offline`, `unavailable`, `changed` or `damaged`. */
export function problemOf(error) {
  if (error instanceof NoFileError) return 'noFile';
  if (error instanceof RecordError) return 'damaged';
  if (!(error instanceof IndexedFileError)) throw error;
  if (error.code === 'HTTP') return error.status === null ? 'offline' : 'unavailable';
  return PROBLEMS[error.code] ?? 'unavailable';
}

export class OpeningsFile {
  #url;
  #opening = null;
  #file = null;

  constructor(url) {
    this.#url = url;
  }

  /** The moves played in a position, most played first; null when the file does not have the position. */
  async movesAt(key, signal) {
    const file = await this.#open();
    const payload = await file.get([key], { signal });
    return payload && decodePosition(payload);
  }

  /** What the file holds and what it cost so far, in the reader's own numbers; null before it is open. */
  facts() {
    if (!this.#file) return null;
    const { meta, stats } = this.#file;
    return { positions: meta.records, fileBytes: meta.bytes, bytes: stats.bytes, requests: stats.requests };
  }

  /** Forgets the open file, so that the next lookup opens it again. */
  close() {
    this.#opening = null;
    this.#file = null;
  }

  async #open() {
    if (!this.#url) throw new NoFileError();
    this.#opening ??= openIndexedFile(this.#url, { accept: [FORMAT_TAG] });
    try {
      this.#file = await this.#opening;
    } catch (error) {
      this.close();
      throw error;
    }
    return this.#file;
  }
}
