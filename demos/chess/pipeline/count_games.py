"""Count the moves of one Lichess month: the first stage of the builder.

`count_month` replays the games in parallel and adds up the results and ratings per (position key, move).
The sums of one chunk of games are fixed-size rows (ROW). They are appended to run files, one run file per
partition, where the partition is the top bits of the key. So each run file can be summed on its own later
(`sum_rows`), and the partitions are in key order.

Memory: at most two chunks per worker are read, counted or waiting to be written at any time (`bounded_map`).

There are no checkpoints. A build that stops starts again in a fresh work folder (`work_folder`), so a half
written file or the counts of another input can never reach a result.
"""

from __future__ import annotations

import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from multiprocessing import Pool
from typing import NamedTuple

import chess
import chess.polyglot
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from opening_record import encode_move  # noqa: E402

# One row of a run file: the sums of one chunk for one (position, move). u16 counts: a chunk has < 65 536 games.
ROW = np.dtype([("key", "<u8"), ("move", "<u2"), ("white", "<u2"), ("draws", "<u2"), ("black", "<u2"),
                ("rated", "<u2"), ("elo", "<u4")])
GAME_START = b"\n\n[Event "
RESULTS = {"1-0": 0, "1/2-1/2": 1, "0-1": 2}
COMMENT = re.compile(r"\{[^}]*\}")
VARIATION = re.compile(r"\([^()]*\)")
NAG = re.compile(r"\$\d+")
MOVE_NUMBER = re.compile(r"\d+\.(\.\.)?")
HEADER_FIELD = re.compile(r'^\[(Result|WhiteElo|BlackElo) "([^"]*)"\]$', re.MULTILINE)
HASHER = chess.polyglot.ZobristHasher(chess.polyglot.POLYGLOT_RANDOM_ARRAY)
CHUNK_TIMEOUT_S = 600
JOBS_PER_WORKER = 2
PARTITION_BITS = range(1, 11)
CHUNK_KB = range(16, 32769)


class CountOptions(NamedTuple):
    max_ply: int
    partition_bits: int
    chunk_kb: int
    workers: int

    def check(self) -> None:
        """Refuses options that would fail, or need too much memory, long after the start."""
        if self.max_ply < 1 or self.workers < 1:
            raise SystemExit("--max-ply and --workers are at least 1")
        if self.partition_bits not in PARTITION_BITS:
            raise SystemExit(f"--partition-bits is {PARTITION_BITS[0]} to {PARTITION_BITS[-1]}")
        if self.chunk_kb not in CHUNK_KB:
            raise SystemExit(f"--chunk-kb is {CHUNK_KB[0]} to {CHUNK_KB[-1]}")


# ---------------------------------------------------------------- work folder and worker pool

@contextmanager
def work_folder(parent: str, keep: bool):
    """A new, empty folder for one build. Removed at the end, also after an error, Ctrl-C or SIGTERM."""
    os.makedirs(parent, exist_ok=True)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit("stopped"))
    folder = tempfile.mkdtemp(prefix="build-", dir=parent)
    try:
        yield folder
    finally:
        if not keep:
            shutil.rmtree(folder)


def bounded_map(pool, function, jobs, workers: int, timeout: int):
    """Results in the order of `jobs`. Unlike Pool.imap it never runs ahead of the slowest job without limit."""
    waiting = deque()
    for job in jobs:
        waiting.append(pool.apply_async(function, (job,)))
        if len(waiting) == workers * JOBS_PER_WORKER:
            yield waiting.popleft().get(timeout)
    while waiting:
        yield waiting.popleft().get(timeout)


# ---------------------------------------------------------------- the key of a position

def _byte_table() -> list[list[int]]:
    """table[8 * piece index + byte][byte value] = XOR of the Polyglot randoms of the squares set in that byte."""
    table = []
    for piece_index in range(12):
        for byte in range(8):
            row = [0] * 256
            for value in range(1, 256):
                low = value & -value
                square = 8 * byte + low.bit_length() - 1
                row[value] = row[value ^ low] ^ chess.polyglot.POLYGLOT_RANDOM_ARRAY[64 * piece_index + square]
            table.append(row)
    return table


BYTE_TABLE = _byte_table()
PIECE_MASKS = [(piece_type, color, 8 * ((piece_type - 1) * 2 + (1 if color else 0)))
               for piece_type in chess.PIECE_TYPES for color in (chess.BLACK, chess.WHITE)]


def polyglot_key(board: chess.Board) -> int:
    """chess.polyglot.zobrist_hash(board), about five times faster: the piece part by bytes of the bitboards."""
    key = HASHER.hash_castling(board) ^ HASHER.hash_ep_square(board) ^ HASHER.hash_turn(board)
    table = BYTE_TABLE
    for piece_type, color, base in PIECE_MASKS:
        mask = board.pieces_mask(piece_type, color)
        while mask:
            byte = ((mask & -mask).bit_length() - 1) >> 3
            shift = byte << 3
            key ^= table[base + byte][(mask >> shift) & 0xFF]
            mask &= ~(0xFF << shift)
    return key


# ---------------------------------------------------------------- reading the dump

def read_chunks(path: str, chunk_bytes: int):
    """Whole-game chunks of the decompressed PGN. The same file and size always give the same chunks."""
    process = subprocess.Popen(["zstd", "-dc", path], stdout=subprocess.PIPE, bufsize=1 << 20)
    rest = b""
    while True:
        data = process.stdout.read(chunk_bytes)
        if not data:
            break
        buffer = rest + data
        cut = buffer.rfind(GAME_START)
        if cut <= 0:
            rest = buffer
            continue
        yield buffer[:cut + 2]
        rest = buffer[cut + 2:]
    if rest.strip():
        yield rest
    if process.wait() != 0:
        raise RuntimeError(f"zstd failed on {path}")


def parse_games(raw: bytes):
    """(result index, white elo, black elo, movetext) per game of a chunk."""
    text = raw.decode("utf-8", "replace")
    for game in text.split("\n\n[Event "):
        head, _, movetext = game.partition("\n\n")
        fields = dict(HEADER_FIELD.findall(head))
        yield (RESULTS.get(fields.get("Result", "*")), _elo(fields.get("WhiteElo")),
               _elo(fields.get("BlackElo")), movetext)


def san_tokens(movetext: str) -> list[str]:
    """The moves of a game as written, without comments, variations, move numbers and marks such as `!`."""
    text = COMMENT.sub(" ", movetext)
    while "(" in text:
        stripped = VARIATION.sub(" ", text)
        if stripped == text:
            break
        text = stripped
    text = MOVE_NUMBER.sub(" ", NAG.sub(" ", text))
    tokens = (token.rstrip("?!") for token in text.split())
    return [token for token in tokens if token and token not in RESULTS and token != "*"]


def _elo(value: str | None) -> int:
    return int(value) if value and value.isdigit() else 0


# ---------------------------------------------------------------- one chunk, in a worker

def count_chunk(job):
    """(games, unreadable games, counted moves, rows sorted by partition, rows per partition) of one chunk."""
    raw, options = job
    stats: dict[tuple[int, int], list[int]] = defaultdict(lambda: [0, 0, 0, 0, 0])
    games = bad = plies = 0
    for result, white_elo, black_elo, movetext in parse_games(raw):
        if result is None:
            continue
        games += 1
        try:
            for played, white_moves in moves_played(movetext, options):
                _add(stats[played], result, white_elo if white_moves else black_elo)
                plies += 1
        except ValueError:
            bad += 1
    rows, counts = _partitioned(_rows(stats), options.partition_bits)
    return games, bad, plies, rows.tobytes(), counts


def moves_played(movetext: str, options: CountOptions):
    """((position key, move code), white moves?) for the moves of a game: each pair once, also when it comes back."""
    board = chess.Board()
    seen = set()
    for san in san_tokens(movetext)[:options.max_ply]:
        move = board.parse_san(san)
        played = (polyglot_key(board), encode_move(move.uci()))
        if played not in seen:
            yield played, board.turn == chess.WHITE
        seen.add(played)
        board.push(move)


def _add(entry: list[int], result: int, elo: int) -> None:
    entry[result] += 1
    if elo:
        entry[3] += 1
        entry[4] += elo


def _partitioned(rows: np.ndarray, bits: int) -> tuple[np.ndarray, list[int]]:
    partition = (rows["key"] >> np.uint64(64 - bits)).astype(np.int64)
    counts = np.bincount(partition, minlength=1 << bits)
    return rows[np.argsort(partition, kind="stable")], counts.tolist()


def _rows(stats) -> np.ndarray:
    rows = np.empty(len(stats), dtype=ROW)
    keys = list(stats.keys())
    values = np.array(list(stats.values()), dtype=np.uint64).reshape(-1, 5)
    if len(values) and (values[:, :4].max() > 0xFFFF or values[:, 4].max() > 0xFFFFFFFF):
        raise OverflowError("a chunk has too many games for the run rows; lower --chunk-kb")
    rows["key"] = np.array([k[0] for k in keys], dtype=np.uint64)
    rows["move"] = np.array([k[1] for k in keys], dtype=np.uint16)
    for column, name in enumerate(("white", "draws", "black", "rated")):
        rows[name] = values[:, column]
    rows["elo"] = values[:, 4]
    return rows


# ---------------------------------------------------------------- the whole month

def run_path(work: str, partition: int) -> str:
    return os.path.join(work, f"run-{partition:03x}.bin")


def count_month(source: str, work: str, options: CountOptions) -> dict:
    """Writes the run files into `work`. Returns the totals and the number of rows of each run file."""
    partitions = 1 << options.partition_bits
    totals = {"games": 0, "bad": 0, "plies": 0, "run_rows": [0] * partitions}
    runs = [open(run_path(work, partition), "xb") for partition in range(partitions)]
    jobs = ((raw, options) for raw in read_chunks(source, options.chunk_kb << 10))
    started = time.time()
    try:
        with Pool(options.workers) as pool:
            results = bounded_map(pool, count_chunk, jobs, options.workers, CHUNK_TIMEOUT_S)
            for number, (games, bad, plies, rows, counts) in enumerate(results, 1):
                _append_rows(runs, rows, counts)
                totals["games"] += games
                totals["bad"] += bad
                totals["plies"] += plies
                totals["run_rows"] = [a + b for a, b in zip(totals["run_rows"], counts)]
                if number % 10 == 0:
                    speed = totals["games"] / (time.time() - started)
                    print(f"count: {number} chunks, {totals['games']:,} games, {speed:,.0f} games/s", flush=True)
    finally:
        for handle in runs:
            handle.close()
    return totals


def _append_rows(runs, rows: bytes, counts: list[int]) -> None:
    view = memoryview(rows)
    start = 0
    for handle, count in zip(runs, counts):
        end = start + count * ROW.itemsize
        handle.write(view[start:end])
        start = end


def read_run(work: str, partition: int, expected_rows: int) -> np.ndarray:
    """The rows of one run file. A file of another size than counted is an error, never fewer games."""
    path = run_path(work, partition)
    size = os.path.getsize(path)
    if size != expected_rows * ROW.itemsize:
        raise ValueError(f"{path}: {size} bytes, expected {expected_rows} rows of {ROW.itemsize}")
    return np.fromfile(path, dtype=ROW)


def sum_rows(rows: np.ndarray) -> dict:
    """Exact columns per distinct (key, move), sorted by key, then by games (most first), then by move."""
    if len(rows) == 0:
        return {name: np.empty(0, np.uint64) for name in (*ROW.names, "games")}
    order = np.lexsort((rows["move"], rows["key"]))
    rows = rows[order]
    key, move = rows["key"], rows["move"]
    starts = np.flatnonzero(np.concatenate(([True], (key[1:] != key[:-1]) | (move[1:] != move[:-1]))))
    sums = {"key": key[starts], "move": move[starts]}
    for name in ("white", "draws", "black", "rated", "elo"):
        sums[name] = np.add.reduceat(rows[name].astype(np.uint64), starts)
    games = sums["white"] + sums["draws"] + sums["black"]
    order = np.lexsort((sums["move"], -games.astype(np.int64), sums["key"]))
    for name in sums:
        sums[name] = sums[name][order]
    sums["games"] = games[order]
    return sums
