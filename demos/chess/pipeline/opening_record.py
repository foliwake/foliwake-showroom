"""The payload of one position, format tag `chess-openings/2` (HOW-IT-IS-MADE.md, section 13).

    move count (varint, at least 1), then per move, most played first:
      move          u16 little-endian: from | to << 6 | promotion << 12 (squares a1 = 0 to h8 = 63;
                    promotion 0 none, 1 knight, 2 bishop, 3 rook, 4 queen). Castling is the king's move
      white wins    varint
      draws         varint
      black wins    varint
      rated games   varint: the games in which the player who made the move had a rating
      rating sum    varint: the sum of those ratings

The record is exact. The mean rating is not stored: a reader computes it with `mean_rating`.
Exact records can be added up, so two months merge into one without any rounding error.

The browser decoder is components/chess-explorer/opening-record.js.
Both sides are tested against tests/fixtures/record-v2.json.
"""

from __future__ import annotations

from typing import Iterable, NamedTuple

FORMAT_TAG = "chess-openings/2"
MAX_INTEGER = 2 ** 53 - 1  # the largest integer a JavaScript number holds exactly
MAX_VARINT_BYTES = 8
MAX_MEAN = 0xFFFF
MAX_PROMOTION = 4
FILES = "abcdefgh"
PROMOTIONS = " nbrq"


class MoveStats(NamedTuple):
    """One move of a position. `move` is the code of encode_move."""

    move: int
    white: int
    draws: int
    black: int
    rated: int
    rating_sum: int


class RecordError(ValueError):
    """A payload or a move that breaks a rule of chess-openings/2."""


def encode_move(uci: str) -> int:
    promotion = PROMOTIONS.index(uci[4]) if len(uci) > 4 else 0
    return _square(uci[0:2]) | _square(uci[2:4]) << 6 | promotion << 12


def _square(name: str) -> int:
    return FILES.index(name[0]) + 8 * (int(name[1]) - 1)


def mean_rating(rated: int, rating_sum: int) -> int:
    """The shown mean: rounded half to even, at most 65 535; 0 (unknown) when no game was rated."""
    if rated == 0:
        return 0
    quotient, remainder = divmod(rating_sum, rated)
    above_half = 2 * remainder > rated
    odd_tie = 2 * remainder == rated and quotient % 2 == 1
    return min(quotient + (above_half or odd_tie), MAX_MEAN)


def check_move(stats: MoveStats) -> None:
    """The rules that the encoder and both decoders share."""
    if not 0 <= stats.move <= 0xFFFF or stats.move >> 12 > MAX_PROMOTION:
        raise RecordError("not a move code")
    if stats.rated > stats.white + stats.draws + stats.black:
        raise RecordError("more rated games than games")
    if (stats.rated == 0) != (stats.rating_sum == 0):
        raise RecordError("a rating sum without rated games, or rated games without a sum")


def encode_position(moves: Iterable[MoveStats]) -> bytes:
    moves = list(moves)
    if not moves:
        raise RecordError("a position has at least one move")
    out = bytearray(_varint(len(moves)))
    for stats in moves:
        check_move(stats)
        out += stats.move.to_bytes(2, "little")
        for value in stats[1:]:
            out += _varint(value)
    return bytes(out)


def frame_record(key: int, payload: bytes) -> bytes:
    """One record as it stands inside a block: key (8 bytes, big-endian), payload length (varint), payload."""
    return key.to_bytes(8, "big") + _varint(len(payload)) + payload


def decode_position(payload: bytes) -> list[MoveStats]:
    count, at = _read_varint(payload, 0)
    if count == 0:
        raise RecordError("a position has at least one move")
    moves = []
    for _ in range(count):
        stats, at = _read_move(payload, at)
        moves.append(stats)
    if at != len(payload):
        raise RecordError("bytes left over after the last move")
    return moves


def _read_move(payload: bytes, at: int) -> tuple[MoveStats, int]:
    if at + 2 > len(payload):
        raise RecordError("the payload ends inside a move")
    move = int.from_bytes(payload[at:at + 2], "little")
    at += 2
    values = []
    for _ in range(5):
        value, at = _read_varint(payload, at)
        values.append(value)
    stats = MoveStats(move, *values)
    check_move(stats)
    return stats, at


def _encode_varint(value: int) -> bytes:
    """Unsigned LEB128, shortest form."""
    if not 0 <= value <= MAX_INTEGER:
        raise RecordError("an integer outside 0 to 2^53 - 1")
    out = bytearray()
    while value >= 0x80:
        out.append(value & 0x7F | 0x80)
        value >>= 7
    out.append(value)
    return bytes(out)


# Nearly every count of a month is small, so the small varints come from a table.
_SMALL_VARINTS = [_encode_varint(value) for value in range(1 << 14)]


def _varint(value: int) -> bytes:
    return _SMALL_VARINTS[value] if 0 <= value < len(_SMALL_VARINTS) else _encode_varint(value)


def _read_varint(payload: bytes, at: int) -> tuple[int, int]:
    """(value, next position). Refuses a truncated, too long or not shortest varint."""
    value = 0
    for index in range(MAX_VARINT_BYTES):
        if at + index >= len(payload):
            raise RecordError("the payload ends inside a varint")
        byte = payload[at + index]
        value |= (byte & 0x7F) << (7 * index)
        if byte < 0x80:
            if value > MAX_INTEGER or (byte == 0 and index > 0):
                raise RecordError("a varint over 2^53 - 1 or not in its shortest form")
            return value, at + index + 1
    raise RecordError("a varint longer than 8 bytes")
