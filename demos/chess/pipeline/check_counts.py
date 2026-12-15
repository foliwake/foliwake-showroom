"""Check a indexed file against a second, deliberately simple count of the same month.

    FOLIWAKE_ENGINE=<built engine checkout> \
        pipeline/.venv/bin/python -I pipeline/check_counts.py <month.pgn.zst> <file.fwix> [--workers N]

The second count shares no code with the builder. python-chess parses the PGN (`chess.pgn`) and hashes the
positions, and a dictionary in memory holds the sums. It is slow and needs memory for the whole month, so it is for
small months. The file must be built with --min-games 1 and --max-ply 30.

Definition checked: a game counts once per (position, move), with its result and the mover's rating.
"""

from __future__ import annotations

import argparse
import io
import os
import subprocess
from collections import Counter
from itertools import batched
from multiprocessing import Pool

import chess.pgn
import chess.polyglot

DUMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dump_openings.mjs")
MAX_PLY = 30
GAMES_PER_JOB = 1000


def game_texts(path: str):
    """The text of one game after another."""
    lines: list[str] = []
    with subprocess.Popen(["zstd", "-dc", path], stdout=subprocess.PIPE, encoding="utf-8") as process:
        for line in process.stdout:
            if line.startswith("[Event ") and lines:
                yield "".join(lines)
                lines = []
            lines.append(line)
    if process.returncode != 0:
        raise RuntimeError(f"zstd failed on {path}")
    if lines:
        yield "".join(lines)


def moves_of(game: chess.pgn.Game) -> set[tuple[str, str, str]]:
    """The different (position key, move, colour that moves) of a game: a set, so repetitions fall away."""
    moves = set()
    for node in game.mainline():
        if node.ply() > MAX_PLY:
            break
        board = node.parent.board()
        key = chess.polyglot.zobrist_hash(board)
        moves.add((f"{key:016x}", node.move.uci(), "White" if board.turn else "Black"))
    return moves


def count_games(texts: tuple[str, ...]) -> Counter:
    counts: Counter = Counter()
    for text in texts:
        game = chess.pgn.read_game(io.StringIO(text))
        result = game.headers.get("Result")
        if result not in ("1-0", "1/2-1/2", "0-1"):
            continue
        for key, move, colour in moves_of(game):
            rating = game.headers.get(colour + "Elo", "")
            counts[key, move, result] += 1
            if rating.isdigit() and int(rating) > 0:
                counts[key, move, "rated"] += 1
                counts[key, move, "sum"] += int(rating)
    return counts


def simple_count(path: str, workers: int) -> Counter:
    total: Counter = Counter()
    with Pool(workers) as pool:
        for counts in pool.imap_unordered(count_games, batched(game_texts(path), GAMES_PER_JOB)):
            for field, value in counts.items():
                total[field] += value
    return total


def compare(total: Counter, file: str) -> int:
    """Takes every line of the file out of `total`; returns the number of lines. Anything left over is an error."""
    lines = 0
    with subprocess.Popen(["node", DUMP, file], stdout=subprocess.PIPE, encoding="ascii") as process:
        for line in process.stdout:
            key, move, *found = line.split()
            fields = ("1-0", "1/2-1/2", "0-1", "rated", "sum")
            expected = [total.pop((key, move, field), 0) for field in fields]
            if expected != [int(value) for value in found]:
                raise SystemExit(f"{key} {move}: the file has {found}, the simple count {expected}")
            lines += 1
    if process.returncode != 0:
        raise SystemExit("the file could not be read")
    if total:
        raise SystemExit(f"the file lacks {len(total)} counts, for example {next(iter(total))}")
    return lines


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pgn_zst")
    parser.add_argument("fwix")
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args(argv)
    lines = compare(simple_count(args.pgn_zst, args.workers), args.fwix)
    print(f"equal: {lines:,} (position, move) pairs, every result, rated count and rating sum")


if __name__ == "__main__":
    main()
