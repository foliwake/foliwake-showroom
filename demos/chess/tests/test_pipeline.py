"""The builder: the chess-openings/2 codec, counting, and the same bytes for any number of workers.

    npm run test:pipeline

The tests of the whole build also need `zstd`, `node` and FOLIWAKE_ENGINE (HOW-IT-IS-MADE.md); else they are skipped.
"""

import json
import os
import random
import shutil
import subprocess
import sys
import tempfile
import unittest
import unittest.mock
from collections import defaultdict

import chess
import chess.polyglot
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "pipeline"))

import build_openings  # noqa: E402
import count_games  # noqa: E402
from opening_record import (MoveStats, RecordError, decode_position, encode_move, encode_position,  # noqa: E402
                            mean_rating)

RESULTS = ["1-0", "1/2-1/2", "0-1"]
CAN_BUILD = shutil.which("zstd") and shutil.which("node") and os.environ.get("FOLIWAKE_ENGINE")


def random_pgn(games: int, seed: int) -> str:
    """Random legal games (with promotions, castling, en passant now and then) as a Lichess-like PGN."""
    rng = random.Random(seed)
    out = []
    for number in range(games):
        board = chess.Board()
        sans = []
        for _ in range(rng.randrange(0, 50)):
            moves = list(board.legal_moves)
            if not moves:
                break
            move = rng.choice(moves)
            sans.append(board.san(move))
            board.push(move)
        result = rng.choice(RESULTS)
        text = " ".join(f"{i // 2 + 1}. {s}" if i % 2 == 0 else s for i, s in enumerate(sans))
        elo = "" if number % 7 == 0 else f'[WhiteElo "{rng.randrange(800, 2600)}"]\n'
        out.append(f'[Event "Rated game"]\n[Result "{result}"]\n{elo}[BlackElo "{rng.randrange(800, 2600)}"]\n\n'
                   f"{text} {result}\n\n")
    return "".join(out)


def load_vectors() -> dict:
    with open(os.path.join(ROOT, "tests", "fixtures", "record-v2.json")) as handle:
        return json.load(handle)


class PolyglotKeyTest(unittest.TestCase):
    def test_the_fast_key_equals_python_chess(self):
        with open(os.path.join(ROOT, "tests", "fixtures", "zobrist.json")) as handle:
            cases = json.load(handle)["cases"]
        for case in cases:
            board = chess.Board()
            for uci, key in zip(case["moves"], case["keys"]):
                self.assertEqual(format(count_games.polyglot_key(board), "016x"), key)
                board.push_uci(uci)


class RecordVectorsTest(unittest.TestCase):
    vectors = load_vectors()

    def test_means(self):
        for case in self.vectors["means"]:
            with self.subTest(case["why"]):
                self.assertEqual(mean_rating(case["rated"], case["ratingSum"]), case["rating"])

    def test_positions_both_ways(self):
        for case in self.vectors["positions"]:
            with self.subTest(case["why"]):
                moves = [MoveStats(encode_move(uci), *counts) for uci, *counts, _ in case["moves"]]
                self.assertEqual(encode_position(moves).hex(), case["payload"])
                self.assertEqual(decode_position(bytes.fromhex(case["payload"])), moves)
                for move, (*_, rating) in zip(moves, case["moves"]):
                    self.assertEqual(mean_rating(move.rated, move.rating_sum), rating)

    def test_refused_payloads(self):
        for case in self.vectors["refused"]:
            with self.subTest(case["why"]), self.assertRaises(RecordError):
                decode_position(bytes.fromhex(case["payload"]))

    def test_the_encoder_refuses_what_the_decoder_refuses(self):
        refused = {
            "no moves": [],
            "over 2^53 - 1": [MoveStats(0, 2 ** 53, 0, 0, 0, 0)],
            "negative": [MoveStats(0, 1, -1, 1, 0, 0)],
            "promotion code 5": [MoveStats(5 << 12, 1, 0, 0, 0, 0)],
            "more rated games than games": [MoveStats(0, 1, 0, 0, 2, 3000)],
            "a sum without rated games": [MoveStats(0, 1, 0, 0, 0, 1500)],
        }
        for why, moves in refused.items():
            with self.subTest(why), self.assertRaises(RecordError):
                encode_position(moves)


def game(movetext: str, result: str, white: int, black: int) -> str:
    headers = f'[Event "Test"]\n[Result "{result}"]\n[WhiteElo "{white}"]\n[BlackElo "{black}"]\n'
    return f"{headers}\n{movetext} {result}\n\n"


START = chess.polyglot.zobrist_hash(chess.Board())
NF3, E4 = encode_move("g1f3"), encode_move("e2e4")
# The start position comes back twice. White plays Nf3 from it, Nf3 again, and then e4.
REPETITION = game("1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. e4", "1/2-1/2", 1500, 1600)


class CountingTest(unittest.TestCase):
    def count(self, pgn: str) -> dict:
        options = count_games.CountOptions(30, 1, 64, 1)
        _, _, _, rows, _ = count_games.count_chunk((pgn.encode(), options))
        return {(int(row["key"]), int(row["move"])): tuple(int(row[name]) for name in
                ("white", "draws", "black", "rated", "elo")) for row in np.frombuffer(rows, count_games.ROW)}

    def test_a_repeated_position_and_move_counts_once_per_game(self):
        counts = self.count(REPETITION)
        self.assertEqual(counts[START, NF3], (0, 1, 0, 1, 1500))
        self.assertEqual(counts[START, E4], (0, 1, 0, 1, 1500), "another move of the same game counts too")

    def test_two_games_count_twice(self):
        counts = self.count(REPETITION + game("1. Nf3", "1-0", 1700, 1600))
        self.assertEqual(counts[START, NF3], (1, 1, 0, 2, 3200))

    def test_options_that_cannot_work_are_refused_at_the_start(self):
        for options in [(0, 8, 8192, 1), (30, 0, 8192, 1), (30, 11, 8192, 1), (30, 8, 1, 1), (30, 8, 8192, 0)]:
            with self.subTest(options), self.assertRaises(SystemExit):
                count_games.CountOptions(*options).check()


class StageTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = folder.name

    def test_a_run_file_of_another_size_is_refused(self):
        rows = np.zeros(4, count_games.ROW)
        path = count_games.run_path(self.folder, 0)
        rows.tofile(path)
        self.assertEqual(len(count_games.read_run(self.folder, 0, 4)), 4)
        for size in (3 * rows.itemsize, 3 * rows.itemsize + 1):
            os.truncate(path, size)
            with self.subTest(size), self.assertRaises(ValueError):
                count_games.read_run(self.folder, 0, 4)

    def test_the_work_folder_is_always_new_and_removed_after_an_error(self):
        with self.assertRaises(RuntimeError), count_games.work_folder(self.folder, keep=False) as first:
            with count_games.work_folder(self.folder, keep=False) as second:
                self.assertNotEqual(first, second)
            raise RuntimeError("a failed build")
        self.assertEqual(os.listdir(self.folder), [])

    def test_never_more_waiting_jobs_than_the_limit(self):
        pool = RecordingPool()
        results = []
        for result in count_games.bounded_map(pool, str, range(50), workers=3, timeout=1):
            results.append(result)
        self.assertEqual(results, [str(number) for number in range(50)])
        self.assertEqual(pool.most_waiting, 3 * count_games.JOBS_PER_WORKER)

    def test_batches_do_not_change_the_records(self):
        keys = np.repeat(np.arange(40, dtype=np.uint64), np.arange(40) % 5 + 1)
        sums = {"key": keys, "games": np.ones(len(keys), np.int64)}
        sums |= {name: np.arange(len(keys)) % 7 for name in build_openings.RUN_COLUMNS}
        sums["white"], sums["rated"], sums["elo"] = sums["games"], sums["games"], sums["games"] * 1500
        with unittest.mock.patch.object(build_openings, "MOVES_PER_BATCH", 3):
            small = list(build_openings.records_of(sums, 2))
        large = list(build_openings.records_of(sums, 2))
        self.assertGreater(len(small), len(large))
        self.assertEqual([record for batch in small for record in batch], large[0])
        self.assertEqual([key for key, _ in large[0]], [key for key in range(40) if key % 5 >= 1])
        self.assertEqual(list(build_openings.records_of(sums, 99)), [], "no position is frequent enough")


class RecordingPool:
    """Stands in for a multiprocessing pool: runs a job when its result is asked for, counts the waiting ones."""

    def __init__(self):
        self.waiting = self.most_waiting = 0

    def apply_async(self, function, arguments):
        self.waiting += 1
        self.most_waiting = max(self.most_waiting, self.waiting)
        return RecordingResult(self, function, arguments)


class RecordingResult:
    def __init__(self, pool, function, arguments):
        self.pool, self.function, self.arguments = pool, function, arguments

    def get(self, timeout):
        self.pool.waiting -= 1
        return self.function(*self.arguments)


@unittest.skipUnless(CAN_BUILD, "needs zstd, node and FOLIWAKE_ENGINE")
class BuildTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = folder.name
        pgn = os.path.join(self.folder, "lichess_db_standard_rated_2000-01.pgn")
        with open(pgn, "w") as handle:
            handle.write(REPETITION * 3 + random_pgn(1500, seed=11))
        subprocess.run(["zstd", "-q", "--rm", pgn], check=True, timeout=60)
        self.source = pgn + ".zst"

    def build(self, name: str, *more: str) -> str:
        """Builds into the folder `name`; returns the path of the file."""
        options = [self.source, "--work", os.path.join(self.folder, "work"), "--workers", "2",
                   "--out", os.path.join(self.folder, name), "--block-size", "4096", *more]
        path = build_openings.main(options)["indexed_file"]["path"]
        self.assertEqual(os.listdir(os.path.join(self.folder, "work")), [])
        return path

    def run_tool(self, *command: str) -> str:
        return subprocess.run(command, check=True, capture_output=True, text=True, timeout=120).stdout

    def positions(self, path: str) -> dict:
        """Lines of the dump by position."""
        positions = defaultdict(list)
        for line in self.run_tool("node", os.path.join(ROOT, "pipeline", "dump_openings.mjs"), path).splitlines():
            positions[line.split()[0]].append(line)
        return positions

    def test_equal_to_the_independent_simple_count(self):
        tool = os.path.join(ROOT, "pipeline", "check_counts.py")
        report = self.run_tool(sys.executable, "-I", tool, self.source, self.build("one"))
        self.assertTrue(report.startswith("equal: "), report)

    def test_same_bytes_for_any_workers_chunks_and_partitions(self):
        with open(self.build("one", "--workers", "1", "--partition-bits", "2"), "rb") as handle:
            expected = handle.read()
        with open(self.build("three", "--workers", "3", "--partition-bits", "5", "--chunk-kb", "64"), "rb") as handle:
            self.assertEqual(handle.read(), expected)

    def test_min_games_leaves_out_rare_positions(self):
        everything = self.positions(self.build("one"))
        frequent = {key: lines for key, lines in everything.items()
                    if sum(int(number) for line in lines for number in line.split()[2:5]) >= 2}
        self.assertEqual(self.positions(self.build("two", "--min-games", "2")), frequent)
        self.assertLess(len(frequent), len(everything))

    def test_a_failed_build_keeps_the_file_of_an_earlier_one(self):
        path = self.build("one")
        with open(path, "rb") as handle:
            before = handle.read()
        with unittest.mock.patch.object(build_openings, "DECLARATIONS", {}):
            with self.assertRaises(subprocess.CalledProcessError):
                self.build("one")
        with open(path, "rb") as handle:
            self.assertEqual(handle.read(), before)
        names = sorted(os.listdir(os.path.dirname(path)))
        self.assertEqual(names, ["openings-2000-01.fwix", "openings-2000-01.summary.json"])

    def test_a_block_size_the_format_refuses_stops_before_counting(self):
        with unittest.mock.patch.object(build_openings, "count_month") as count_month:
            with self.assertRaises(SystemExit):
                self.build("one", "--block-size", "5000")
        count_month.assert_not_called()


if __name__ == "__main__":
    unittest.main()
