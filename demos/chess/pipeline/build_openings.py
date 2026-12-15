"""Build the openings of one Lichess month as one indexed file (`.fwix`, records `chess-openings/2`).

    export FOLIWAKE_ENGINE=<a built checkout of the Foliwake engine>
    pipeline/.venv/bin/python -I pipeline/build_openings.py <lichess_db_standard_rated_YYYY-MM.pgn.zst> \
        --work <folder for intermediate files> --out <folder for .fwix and .summary.json> [options]

Three stages:

1. count   pipeline/count_games.py replays the games in parallel and adds up results and ratings per (position,
           move). A game counts once per (position, move), also when the position comes back by repetition.
2. reduce  One job per key prefix: add up its sums and encode its records.
           The result is `records-<p>.bin`: framed records in key order, not compressed.
3. write   One Node process (pipeline/write_indexed_file.mjs) streams the records through the engine's own writer,
           checks the whole file with the engine's own verifier and moves it into place.

Only stages 1 and 2 are parallel, and neither decides a byte of the file: the sums do not depend on the order
of the games, and the writer sees one sorted stream of records. So any number of workers gives the same file.

Memory: stage 1 holds two chunks of games per worker, stage 2 one partition per worker, stage 3 one partition's
records. A bigger month needs more partitions (--partition-bits), not more memory.

Every build starts from the dump in a fresh work folder. Nothing of an earlier build is reused.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import resource
import subprocess
import sys
import time
from multiprocessing import Pool

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from count_games import CountOptions, bounded_map, count_month, read_run, sum_rows, work_folder  # noqa: E402
from opening_record import FORMAT_TAG, MoveStats, encode_position, frame_record  # noqa: E402

WRITER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "write_indexed_file.mjs")
DEFAULT_BLOCK_SIZE = 16 * 1024
PARTITION_TIMEOUT_S = 1800
WRITE_TIMEOUT_S = 2 * 3600
MOVES_PER_BATCH = 50_000
RUN_COLUMNS = ("move", "white", "draws", "black", "rated", "elo")

# Whoever opens the published file can read all of it, so the builder must say that its content is public.
# The engine asks for these statements when it builds a file from rows (`foliwake index build`).
# Its writer library has no place for them yet, so pipeline/write_indexed_file.mjs checks them.
DECLARATIONS = {
    "public": {"acknowledge": "every row of the Lichess open database is public"},
    "prepared": "these bytes are prepared public data",
}


# ---------------------------------------------------------------- stage 2: reduce

def reduce_partition(job) -> dict:
    """Encode the records of one key prefix into records-<p>.bin; returns what the writer must find there."""
    work, partition, expected_rows, min_games = job
    sums = sum_rows(read_run(work, partition, expected_rows))
    file_name = f"records-{partition:03x}.bin"
    written = write_records(os.path.join(work, file_name), records_of(sums, min_games))
    return {"file": file_name, "position_moves": len(sums["key"]), **written}


def records_of(sums: dict, min_games: int):
    """(key, payload) batches, in key order, of the positions with at least `min_games` games over their moves."""
    if len(sums["key"]) == 0:
        return
    sums = without_rare_positions(sums, min_games)
    keys = sums["key"]
    starts = position_starts(keys)
    ends = np.append(starts[1:], len(keys))
    for first, last in batches(starts, MOVES_PER_BATCH):
        offset = int(starts[first])
        rows = slice(offset, int(ends[last - 1]))
        moves = list(map(MoveStats, *(sums[name][rows].tolist() for name in RUN_COLUMNS)))
        bounds = zip(keys[starts[first:last]].tolist(), starts[first:last].tolist(), ends[first:last].tolist())
        yield [(key, encode_position(moves[start - offset:end - offset])) for key, start, end in bounds]


def position_starts(keys: np.ndarray) -> np.ndarray:
    """The index of the first row of each position. `keys` is sorted."""
    return np.flatnonzero(np.append(True, keys[1:] != keys[:-1])[:len(keys)])


def without_rare_positions(sums: dict, min_games: int) -> dict:
    starts = position_starts(sums["key"])
    moves_per_position = np.diff(np.append(starts, len(sums["key"])))
    frequent = np.add.reduceat(sums["games"], starts) >= min_games
    kept = np.repeat(frequent, moves_per_position)
    return {name: sums[name][kept] for name in ("key", *RUN_COLUMNS)}


def batches(starts: np.ndarray, size: int):
    """Ranges of positions with about `size` rows each, so that only one batch is Python objects at a time."""
    first = 0
    while first < len(starts):
        last = max(first + 1, int(np.searchsorted(starts, starts[first] + size)))
        yield first, last
        first = last


def write_records(path: str, record_batches) -> dict:
    """Write the records back to back, each framed as inside a block, and take their digest on the way."""
    count = size = 0
    digest = hashlib.sha256()
    with open(path, "xb") as out:
        for records in record_batches:
            framed = b"".join(frame_record(key, payload) for key, payload in records)
            digest.update(framed)
            count += len(records)
            size += out.write(framed)
    return {"records": count, "bytes": size, "sha256": digest.hexdigest()}


def reduce_stage(work: str, run_rows: list[int], min_games: int, workers: int) -> list[dict]:
    jobs = [(work, partition, rows, min_games) for partition, rows in enumerate(run_rows)]
    with Pool(workers) as pool:
        parts = list(bounded_map(pool, reduce_partition, jobs, workers, PARTITION_TIMEOUT_S))
    print(f"reduce: {len(parts)} partitions", flush=True)
    return parts


# ---------------------------------------------------------------- stage 3: write

def check_writer(block_size: int) -> None:
    """Load the engine and check the settings now, not after half an hour of counting."""
    command = ["node", WRITER, "--check", str(block_size)]
    if subprocess.run(command, timeout=60).returncode != 0:
        raise SystemExit("the writer cannot run (see above and HOW-IT-IS-MADE.md)")


def write_stage(work: str, parts: list[dict], block_size: int, out_path: str) -> dict:
    """Run the Node writer on the record files; returns its report."""
    manifest = {
        "declarations": DECLARATIONS,
        "meta": {"key": [{"name": "position", "type": "hash64"}], "payload": "bytes", "tag": FORMAT_TAG},
        "blockSize": block_size,
        "parts": [{name: part[name] for name in ("file", "records", "bytes", "sha256")} for part in parts],
    }
    manifest_path = os.path.join(work, "manifest.json")
    write_json(manifest_path, manifest)
    command = ["node", WRITER, manifest_path, out_path]
    try:
        result = subprocess.run(command, stdout=subprocess.PIPE, text=True, timeout=WRITE_TIMEOUT_S, check=True)
    finally:
        remove_if_exists(out_path + ".tmp")  # left only when the writer itself was killed
    return json.loads(result.stdout)


def remove_if_exists(path: str) -> None:
    if os.path.exists(path):
        os.remove(path)


# ---------------------------------------------------------------- main

def parse_args(argv):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pgn_zst")
    parser.add_argument("--work", required=True, help="a fresh folder for intermediate files is made here")
    parser.add_argument("--out", required=True, help="where the .fwix and the .summary.json go")
    parser.add_argument("--month", help="YYYY-MM (default: from the file name)")
    parser.add_argument("--max-ply", type=int, default=30, help="half-moves counted from the start of each game")
    parser.add_argument("--min-games", type=int, default=1,
                        help="leave out positions whose moves have fewer games in total")
    parser.add_argument("--block-size", type=int, default=DEFAULT_BLOCK_SIZE)
    parser.add_argument("--partition-bits", type=int, default=8, help="2^N partitions: more need less memory each")
    parser.add_argument("--chunk-kb", type=int, default=8192, help="decompressed PGN per counting job")
    parser.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    parser.add_argument("--keep-work", action="store_true", help="keep the intermediate files")
    args = parser.parse_args(argv)
    args.month = args.month or re.search(r"\d{4}-\d{2}", os.path.basename(args.pgn_zst)).group()
    return args


def output_path(args) -> str:
    """A file without the rare positions says so in its name."""
    rare = "" if args.min_games == 1 else f"-min{args.min_games}"
    return os.path.join(args.out, f"openings-{args.month}{rare}.fwix")


def main(argv=None) -> dict:
    args = parse_args(argv)
    options = CountOptions(args.max_ply, args.partition_bits, args.chunk_kb, args.workers)
    options.check()
    check_writer(args.block_size)
    os.makedirs(args.out, exist_ok=True)
    out_path = output_path(args)
    with work_folder(args.work, args.keep_work) as work:
        started = time.time()
        totals = count_month(args.pgn_zst, work, options)
        counted = time.time()
        parts = reduce_stage(work, totals["run_rows"], args.min_games, args.workers)
        reduced = time.time()
        indexed_file = write_stage(work, parts, args.block_size, out_path)
        written = time.time()

    summary = summarize(args, totals, parts, indexed_file)
    summary["seconds"] = {"count": round(counted - started, 1), "reduce": round(reduced - counted, 1),
                          "write": round(written - reduced, 1), "total": round(written - started, 1)}
    write_json(out_path.removesuffix(".fwix") + ".summary.json", summary)
    print(json.dumps(summary, indent=2))
    return summary


def summarize(args, totals: dict, parts: list[dict], indexed_file: dict) -> dict:
    return {
        "month": args.month,
        "source": f"https://database.lichess.org/standard/{os.path.basename(args.pgn_zst)}",
        "licence": "CC0 1.0 (database.lichess.org)",
        "builder": "pipeline/build_openings.py",
        "games": totals["games"],
        "games_with_unreadable_moves": totals["bad"],
        "counted_moves": totals["plies"],
        "counting": "once per game",
        "max_ply": args.max_ply,
        "min_games": args.min_games,
        "position_moves": sum(part["position_moves"] for part in parts),
        "run_rows": sum(totals["run_rows"]),
        "record_bytes": sum(part["bytes"] for part in parts),
        "workers": args.workers,
        "max_rss_mib": {"main": max_rss_mib(resource.RUSAGE_SELF),
                        "largest_child": max_rss_mib(resource.RUSAGE_CHILDREN)},
        "indexed_file": indexed_file,
    }


def write_json(path: str, value) -> None:
    with open(path, "w") as out:
        json.dump(value, out, indent=2)
        out.write("\n")


def max_rss_mib(who) -> int:
    value = resource.getrusage(who).ru_maxrss
    return round(value / (1 << 20)) if sys.platform == "darwin" else round(value / 1024)


if __name__ == "__main__":
    main()
