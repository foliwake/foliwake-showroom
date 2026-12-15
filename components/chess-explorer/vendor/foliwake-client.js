// foliwake-client 0.15.0, Apache-2.0, see foliwake-client.LICENSE.txt. Written by tools/vendor.mjs.

// dist/indexed-file/format/errors.js
var IndexedFileError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "IndexedFileError";
    this.code = code;
  }
};
function damaged(message) {
  return new IndexedFileError("DAMAGED", message);
}
function invalidInput(message) {
  return new IndexedFileError("INVALID_INPUT", message);
}

// dist/indexed-file/errors.js
var IndexedFileError2 = class extends Error {
  /** What went wrong, for code. */
  code;
  /** The HTTP status of a `HTTP` error; null when there was no answer, and for every other code. */
  status;
  constructor(code, message, options = {}) {
    super(message, "cause" in options ? { cause: options.cause } : void 0);
    this.name = "IndexedFileError";
    this.code = code;
    this.status = options.status ?? null;
  }
};
function invalidArgument(message) {
  return new IndexedFileError2("INVALID_ARGUMENT", message);
}
function publicError(error) {
  if (!(error instanceof IndexedFileError)) return error;
  const code = error.code === "INVALID_INPUT" ? "INVALID_ARGUMENT" : error.code;
  return new IndexedFileError2(code, error.message);
}

// dist/indexed-file/block-cache.js
var BlockCache = class {
  maxEntries;
  maxBytes;
  entries = /* @__PURE__ */ new Map();
  bytes = 0;
  constructor(maxEntries, maxBytes) {
    this.maxEntries = maxEntries;
    this.maxBytes = maxBytes;
  }
  has(id) {
    return this.entries.has(id);
  }
  get(id) {
    const entry = this.entries.get(id);
    if (entry === void 0) return void 0;
    this.entries.delete(id);
    this.entries.set(id, entry);
    return entry.value;
  }
  /** Keeps a value, unless it alone would pass the memory bound (it is then read again when it is needed). */
  put(id, value, bytes) {
    this.drop(id);
    if (bytes > this.maxBytes) return;
    this.entries.set(id, { value, bytes });
    this.bytes += bytes;
    for (const oldest of this.entries.keys()) {
      if (this.entries.size <= this.maxEntries && this.bytes <= this.maxBytes) return;
      this.drop(oldest);
    }
  }
  drop(id) {
    const entry = this.entries.get(id);
    if (entry === void 0) return;
    this.entries.delete(id);
    this.bytes -= entry.bytes;
  }
};

// dist/indexed-file/format/constants.js
var MAGIC = "FWIXFILE";
var FORMAT_VERSION = 2;
var FORMAT_NAME = "fwix/2";
var HEADER_BYTES = 96;
var COMPRESSION_GZIP = 1;
var OPEN_WINDOW = 65536;
var MIN_BLOCK_SIZE = 4096;
var MAX_BLOCK_SIZE = 1048576;
var MAX_BLOCK_INFLATED = 1048576;
var MAX_RECORD_BYTES = 1048576;
var MAX_ROOT_INFLATED = 262144;
var MIN_META_BYTES = 2;
var MAX_META_BYTES = 8192;
var MAX_KEY_BYTES = 1024;
var MAX_KEY_COMPONENTS = 8;
var MAX_KEY_WIDTH = 64;
var MIN_MEMBER_BYTES = 20;
var GZIP_HEADER = Uint8Array.of(31, 139, 8, 0, 0, 0, 0, 0, 0, 255);
var GZIP_HEADER_BYTES = 10;
var GZIP_TRAILER_BYTES = 8;
var MAX_VARINT_BYTES = 8;
var MAX_PAYLOAD_DEPTH = 18;
function gzipBound(n) {
  return n + 5 * (Math.floor(n / 65535) + 1) + GZIP_HEADER_BYTES + GZIP_TRAILER_BYTES;
}
var MAX_BLOCK_MEMBER = gzipBound(MAX_BLOCK_INFLATED);

// dist/indexed-file/format/unicode-assigned.js
var ASSIGNED_RANGES = [
  "0-377 37a-37f 384-38a 38c-38c 38e-3a1 3a3-52f 531-556 559-58a 58d-58f 591-5c7 5d0-5ea 5ef-5f4",
  "600-70d 70f-74a 74d-7b1 7c0-7fa 7fd-82d 830-83e 840-85b 85e-85e 860-86a 870-88e 890-891 898-983",
  "985-98c 98f-990 993-9a8 9aa-9b0 9b2-9b2 9b6-9b9 9bc-9c4 9c7-9c8 9cb-9ce 9d7-9d7 9dc-9dd 9df-9e3",
  "9e6-9fe a01-a03 a05-a0a a0f-a10 a13-a28 a2a-a30 a32-a33 a35-a36 a38-a39 a3c-a3c a3e-a42 a47-a48",
  "a4b-a4d a51-a51 a59-a5c a5e-a5e a66-a76 a81-a83 a85-a8d a8f-a91 a93-aa8 aaa-ab0 ab2-ab3 ab5-ab9",
  "abc-ac5 ac7-ac9 acb-acd ad0-ad0 ae0-ae3 ae6-af1 af9-aff b01-b03 b05-b0c b0f-b10 b13-b28 b2a-b30",
  "b32-b33 b35-b39 b3c-b44 b47-b48 b4b-b4d b55-b57 b5c-b5d b5f-b63 b66-b77 b82-b83 b85-b8a b8e-b90",
  "b92-b95 b99-b9a b9c-b9c b9e-b9f ba3-ba4 ba8-baa bae-bb9 bbe-bc2 bc6-bc8 bca-bcd bd0-bd0 bd7-bd7",
  "be6-bfa c00-c0c c0e-c10 c12-c28 c2a-c39 c3c-c44 c46-c48 c4a-c4d c55-c56 c58-c5a c5d-c5d c60-c63",
  "c66-c6f c77-c8c c8e-c90 c92-ca8 caa-cb3 cb5-cb9 cbc-cc4 cc6-cc8 cca-ccd cd5-cd6 cdd-cde ce0-ce3",
  "ce6-cef cf1-cf3 d00-d0c d0e-d10 d12-d44 d46-d48 d4a-d4f d54-d63 d66-d7f d81-d83 d85-d96 d9a-db1",
  "db3-dbb dbd-dbd dc0-dc6 dca-dca dcf-dd4 dd6-dd6 dd8-ddf de6-def df2-df4 e01-e3a e3f-e5b e81-e82",
  "e84-e84 e86-e8a e8c-ea3 ea5-ea5 ea7-ebd ec0-ec4 ec6-ec6 ec8-ece ed0-ed9 edc-edf f00-f47 f49-f6c",
  "f71-f97 f99-fbc fbe-fcc fce-fda 1000-10c5 10c7-10c7 10cd-10cd 10d0-1248 124a-124d 1250-1256",
  "1258-1258 125a-125d 1260-1288 128a-128d 1290-12b0 12b2-12b5 12b8-12be 12c0-12c0 12c2-12c5 12c8-12d6",
  "12d8-1310 1312-1315 1318-135a 135d-137c 1380-1399 13a0-13f5 13f8-13fd 1400-169c 16a0-16f8 1700-1715",
  "171f-1736 1740-1753 1760-176c 176e-1770 1772-1773 1780-17dd 17e0-17e9 17f0-17f9 1800-1819 1820-1878",
  "1880-18aa 18b0-18f5 1900-191e 1920-192b 1930-193b 1940-1940 1944-196d 1970-1974 1980-19ab 19b0-19c9",
  "19d0-19da 19de-1a1b 1a1e-1a5e 1a60-1a7c 1a7f-1a89 1a90-1a99 1aa0-1aad 1ab0-1ace 1b00-1b4c 1b50-1b7e",
  "1b80-1bf3 1bfc-1c37 1c3b-1c49 1c4d-1c88 1c90-1cba 1cbd-1cc7 1cd0-1cfa 1d00-1f15 1f18-1f1d 1f20-1f45",
  "1f48-1f4d 1f50-1f57 1f59-1f59 1f5b-1f5b 1f5d-1f5d 1f5f-1f7d 1f80-1fb4 1fb6-1fc4 1fc6-1fd3 1fd6-1fdb",
  "1fdd-1fef 1ff2-1ff4 1ff6-1ffe 2000-2064 2066-2071 2074-208e 2090-209c 20a0-20c0 20d0-20f0 2100-218b",
  "2190-2426 2440-244a 2460-2b73 2b76-2b95 2b97-2cf3 2cf9-2d25 2d27-2d27 2d2d-2d2d 2d30-2d67 2d6f-2d70",
  "2d7f-2d96 2da0-2da6 2da8-2dae 2db0-2db6 2db8-2dbe 2dc0-2dc6 2dc8-2dce 2dd0-2dd6 2dd8-2dde 2de0-2e5d",
  "2e80-2e99 2e9b-2ef3 2f00-2fd5 2ff0-303f 3041-3096 3099-30ff 3105-312f 3131-318e 3190-31e3 31ef-321e",
  "3220-a48c a490-a4c6 a4d0-a62b a640-a6f7 a700-a7ca a7d0-a7d1 a7d3-a7d3 a7d5-a7d9 a7f2-a82c a830-a839",
  "a840-a877 a880-a8c5 a8ce-a8d9 a8e0-a953 a95f-a97c a980-a9cd a9cf-a9d9 a9de-a9fe aa00-aa36 aa40-aa4d",
  "aa50-aa59 aa5c-aac2 aadb-aaf6 ab01-ab06 ab09-ab0e ab11-ab16 ab20-ab26 ab28-ab2e ab30-ab6b ab70-abed",
  "abf0-abf9 ac00-d7a3 d7b0-d7c6 d7cb-d7fb d800-fa6d fa70-fad9 fb00-fb06 fb13-fb17 fb1d-fb36 fb38-fb3c",
  "fb3e-fb3e fb40-fb41 fb43-fb44 fb46-fbc2 fbd3-fd8f fd92-fdc7 fdcf-fdcf fdf0-fe19 fe20-fe52 fe54-fe66",
  "fe68-fe6b fe70-fe74 fe76-fefc feff-feff ff01-ffbe ffc2-ffc7 ffca-ffcf ffd2-ffd7 ffda-ffdc ffe0-ffe6",
  "ffe8-ffee fff9-fffd 10000-1000b 1000d-10026 10028-1003a 1003c-1003d 1003f-1004d 10050-1005d",
  "10080-100fa 10100-10102 10107-10133 10137-1018e 10190-1019c 101a0-101a0 101d0-101fd 10280-1029c",
  "102a0-102d0 102e0-102fb 10300-10323 1032d-1034a 10350-1037a 10380-1039d 1039f-103c3 103c8-103d5",
  "10400-1049d 104a0-104a9 104b0-104d3 104d8-104fb 10500-10527 10530-10563 1056f-1057a 1057c-1058a",
  "1058c-10592 10594-10595 10597-105a1 105a3-105b1 105b3-105b9 105bb-105bc 10600-10736 10740-10755",
  "10760-10767 10780-10785 10787-107b0 107b2-107ba 10800-10805 10808-10808 1080a-10835 10837-10838",
  "1083c-1083c 1083f-10855 10857-1089e 108a7-108af 108e0-108f2 108f4-108f5 108fb-1091b 1091f-10939",
  "1093f-1093f 10980-109b7 109bc-109cf 109d2-10a03 10a05-10a06 10a0c-10a13 10a15-10a17 10a19-10a35",
  "10a38-10a3a 10a3f-10a48 10a50-10a58 10a60-10a9f 10ac0-10ae6 10aeb-10af6 10b00-10b35 10b39-10b55",
  "10b58-10b72 10b78-10b91 10b99-10b9c 10ba9-10baf 10c00-10c48 10c80-10cb2 10cc0-10cf2 10cfa-10d27",
  "10d30-10d39 10e60-10e7e 10e80-10ea9 10eab-10ead 10eb0-10eb1 10efd-10f27 10f30-10f59 10f70-10f89",
  "10fb0-10fcb 10fe0-10ff6 11000-1104d 11052-11075 1107f-110c2 110cd-110cd 110d0-110e8 110f0-110f9",
  "11100-11134 11136-11147 11150-11176 11180-111df 111e1-111f4 11200-11211 11213-11241 11280-11286",
  "11288-11288 1128a-1128d 1128f-1129d 1129f-112a9 112b0-112ea 112f0-112f9 11300-11303 11305-1130c",
  "1130f-11310 11313-11328 1132a-11330 11332-11333 11335-11339 1133b-11344 11347-11348 1134b-1134d",
  "11350-11350 11357-11357 1135d-11363 11366-1136c 11370-11374 11400-1145b 1145d-11461 11480-114c7",
  "114d0-114d9 11580-115b5 115b8-115dd 11600-11644 11650-11659 11660-1166c 11680-116b9 116c0-116c9",
  "11700-1171a 1171d-1172b 11730-11746 11800-1183b 118a0-118f2 118ff-11906 11909-11909 1190c-11913",
  "11915-11916 11918-11935 11937-11938 1193b-11946 11950-11959 119a0-119a7 119aa-119d7 119da-119e4",
  "11a00-11a47 11a50-11aa2 11ab0-11af8 11b00-11b09 11c00-11c08 11c0a-11c36 11c38-11c45 11c50-11c6c",
  "11c70-11c8f 11c92-11ca7 11ca9-11cb6 11d00-11d06 11d08-11d09 11d0b-11d36 11d3a-11d3a 11d3c-11d3d",
  "11d3f-11d47 11d50-11d59 11d60-11d65 11d67-11d68 11d6a-11d8e 11d90-11d91 11d93-11d98 11da0-11da9",
  "11ee0-11ef8 11f00-11f10 11f12-11f3a 11f3e-11f59 11fb0-11fb0 11fc0-11ff1 11fff-12399 12400-1246e",
  "12470-12474 12480-12543 12f90-12ff2 13000-13455 14400-14646 16800-16a38 16a40-16a5e 16a60-16a69",
  "16a6e-16abe 16ac0-16ac9 16ad0-16aed 16af0-16af5 16b00-16b45 16b50-16b59 16b5b-16b61 16b63-16b77",
  "16b7d-16b8f 16e40-16e9a 16f00-16f4a 16f4f-16f87 16f8f-16f9f 16fe0-16fe4 16ff0-16ff1 17000-187f7",
  "18800-18cd5 18d00-18d08 1aff0-1aff3 1aff5-1affb 1affd-1affe 1b000-1b122 1b132-1b132 1b150-1b152",
  "1b155-1b155 1b164-1b167 1b170-1b2fb 1bc00-1bc6a 1bc70-1bc7c 1bc80-1bc88 1bc90-1bc99 1bc9c-1bca3",
  "1cf00-1cf2d 1cf30-1cf46 1cf50-1cfc3 1d000-1d0f5 1d100-1d126 1d129-1d1ea 1d200-1d245 1d2c0-1d2d3",
  "1d2e0-1d2f3 1d300-1d356 1d360-1d378 1d400-1d454 1d456-1d49c 1d49e-1d49f 1d4a2-1d4a2 1d4a5-1d4a6",
  "1d4a9-1d4ac 1d4ae-1d4b9 1d4bb-1d4bb 1d4bd-1d4c3 1d4c5-1d505 1d507-1d50a 1d50d-1d514 1d516-1d51c",
  "1d51e-1d539 1d53b-1d53e 1d540-1d544 1d546-1d546 1d54a-1d550 1d552-1d6a5 1d6a8-1d7cb 1d7ce-1da8b",
  "1da9b-1da9f 1daa1-1daaf 1df00-1df1e 1df25-1df2a 1e000-1e006 1e008-1e018 1e01b-1e021 1e023-1e024",
  "1e026-1e02a 1e030-1e06d 1e08f-1e08f 1e100-1e12c 1e130-1e13d 1e140-1e149 1e14e-1e14f 1e290-1e2ae",
  "1e2c0-1e2f9 1e2ff-1e2ff 1e4d0-1e4f9 1e7e0-1e7e6 1e7e8-1e7eb 1e7ed-1e7ee 1e7f0-1e7fe 1e800-1e8c4",
  "1e8c7-1e8d6 1e900-1e94b 1e950-1e959 1e95e-1e95f 1ec71-1ecb4 1ed01-1ed3d 1ee00-1ee03 1ee05-1ee1f",
  "1ee21-1ee22 1ee24-1ee24 1ee27-1ee27 1ee29-1ee32 1ee34-1ee37 1ee39-1ee39 1ee3b-1ee3b 1ee42-1ee42",
  "1ee47-1ee47 1ee49-1ee49 1ee4b-1ee4b 1ee4d-1ee4f 1ee51-1ee52 1ee54-1ee54 1ee57-1ee57 1ee59-1ee59",
  "1ee5b-1ee5b 1ee5d-1ee5d 1ee5f-1ee5f 1ee61-1ee62 1ee64-1ee64 1ee67-1ee6a 1ee6c-1ee72 1ee74-1ee77",
  "1ee79-1ee7c 1ee7e-1ee7e 1ee80-1ee89 1ee8b-1ee9b 1eea1-1eea3 1eea5-1eea9 1eeab-1eebb 1eef0-1eef1",
  "1f000-1f02b 1f030-1f093 1f0a0-1f0ae 1f0b1-1f0bf 1f0c1-1f0cf 1f0d1-1f0f5 1f100-1f1ad 1f1e6-1f202",
  "1f210-1f23b 1f240-1f248 1f250-1f251 1f260-1f265 1f300-1f6d7 1f6dc-1f6ec 1f6f0-1f6fc 1f700-1f776",
  "1f77b-1f7d9 1f7e0-1f7eb 1f7f0-1f7f0 1f800-1f80b 1f810-1f847 1f850-1f859 1f860-1f887 1f890-1f8ad",
  "1f8b0-1f8b1 1f900-1fa53 1fa60-1fa6d 1fa70-1fa7c 1fa80-1fa88 1fa90-1fabd 1fabf-1fac5 1face-1fadb",
  "1fae0-1fae8 1faf0-1faf8 1fb00-1fb92 1fb94-1fbca 1fbf0-1fbf9 20000-2a6df 2a700-2b739 2b740-2b81d",
  "2b820-2cea1 2ceb0-2ebe0 2ebf0-2ee5d 2f800-2fa1d 30000-3134a 31350-323af e0001-e0001 e0020-e007f",
  "e0100-e01ef f0000-ffffd 100000-10fffd",
].join(" ");

// dist/indexed-file/format/unicode.js
var ASCII = /^[\u0000-\u007f]*$/;
function rangeClass(ranges) {
  return ranges
    .split(" ")
    .map((range) => {
      const [start, end] = range.split("-");
      return start === end ? `\\u{${start}}` : `\\u{${start}}-\\u{${end}}`;
    })
    .join("");
}
var UNASSIGNED = new RegExp(`[^${rangeClass(ASSIGNED_RANGES)}]`, "u");
var MARK_RUN = /\p{M}{32,}/gu;
function hasDisorderedMarks(text) {
  for (const [run] of text.matchAll(MARK_RUN)) {
    let previous = "";
    for (const mark of run) {
      if (mark.normalize("NFC") !== mark) return true;
      const isSwapped = mark !== previous && (previous + mark).normalize("NFC") === mark + previous;
      if (previous !== "" && isSwapped) return true;
      previous = mark;
    }
  }
  return false;
}
function textProblem(text) {
  if (ASCII.test(text)) return null;
  if (!text.isWellFormed()) return "a string with a lone surrogate";
  if (UNASSIGNED.test(text)) return "a string with a code point not assigned in Unicode 15.1";
  if (hasDisorderedMarks(text) || text.normalize("NFC") !== text) return "a string that is not in NFC";
  return null;
}

// dist/indexed-file/format/canonical-json.js
var DECODER = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var ENCODER = new TextEncoder();
function isPlainObject(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function writeString(text) {
  const problem = textProblem(text);
  if (problem !== null) throw invalidInput(`canonical JSON: ${problem}`);
  return JSON.stringify(text);
}
function writeNumber(value) {
  if (!Number.isFinite(value)) throw invalidInput("canonical JSON: a number that is not finite");
  if (Object.is(value, -0)) throw invalidInput("canonical JSON: -0");
  return JSON.stringify(value);
}
function writeArray(items, depth, maxDepth) {
  checkDepth(depth, maxDepth);
  const parts = [];
  for (let i = 0; i < items.length; i += 1) {
    if (!Object.hasOwn(items, i)) throw invalidInput("canonical JSON: a sparse array");
    parts.push(writeValue(items[i], depth, maxDepth));
  }
  return `[${parts.join(",")}]`;
}
function compareCodeUnits(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function writeObject(object, depth, maxDepth) {
  checkDepth(depth, maxDepth);
  const keys = Object.keys(object).sort(compareCodeUnits);
  const parts = keys.map((key) => `${writeString(key)}:${writeValue(object[key], depth, maxDepth)}`);
  return `{${parts.join(",")}}`;
}
function checkDepth(depth, maxDepth) {
  if (depth > maxDepth) throw invalidInput(`canonical JSON: nested deeper than ${maxDepth}`);
}
function writeValue(value, depth, maxDepth) {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return writeNumber(value);
  if (typeof value === "string") return writeString(value);
  if (Array.isArray(value)) return writeArray(value, depth + 1, maxDepth);
  if (isPlainObject(value)) return writeObject(value, depth + 1, maxDepth);
  throw invalidInput(`canonical JSON: a value of type ${typeof value}`);
}
function canonicalJson(value, maxDepth = 64) {
  return writeValue(value, 0, maxDepth);
}
function nestingDepth(text, limit) {
  let depth = 0;
  let deepest = 0;
  let inString = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    if (inString) {
      if (c === 92) i += 1;
      else if (c === 34) inString = false;
    } else if (c === 34) inString = true;
    else if (c === 91 || c === 123) {
      depth += 1;
      if (depth > deepest) deepest = depth;
      if (deepest > limit) return deepest;
    } else if (c === 93 || c === 125) depth -= 1;
  }
  return deepest;
}
function decodeUtf8(bytes, where) {
  try {
    return DECODER.decode(bytes);
  } catch {
    throw damaged(`${where}: not UTF-8`);
  }
}
function parseText(text, where) {
  try {
    return JSON.parse(text);
  } catch {
    throw damaged(`${where}: not JSON`);
  }
}
function rewrite(value, where, maxDepth) {
  try {
    return canonicalJson(value, maxDepth);
  } catch (error) {
    if (error instanceof Error) throw damaged(`${where}: ${error.message}`);
    throw error;
  }
}
function parseCanonicalJson(bytes, where, maxDepth) {
  const text = decodeUtf8(bytes, where);
  if (nestingDepth(text, maxDepth) > maxDepth) throw damaged(`${where}: nested deeper than ${maxDepth}`);
  const value = parseText(text, where);
  if (rewrite(value, where, maxDepth) !== text) throw damaged(`${where}: not canonical JSON`);
  return value;
}

// dist/indexed-file/format/geo.js
function geoBitsProblem(bits) {
  const valid = typeof bits === "number" && Number.isInteger(bits) && bits >= 2 && bits <= 60 && bits % 2 === 0;
  return valid ? null : "an even integer from 2 to 60";
}
function geoCell(lat, lng, bits) {
  const problem = geoBitsProblem(bits);
  if (problem !== null) throw invalidInput(`geo bits must be ${problem}`);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw invalidInput("a latitude outside [-90, 90]");
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) throw invalidInput("a longitude outside [-180, 180]");
  const half = bits / 2;
  const cells = 2 ** half;
  const x = Math.min(Math.floor((((lng === 180 ? -180 : lng) + 180) / 360) * cells), cells - 1);
  const y = Math.min(Math.floor(((lat + 90) / 180) * cells), cells - 1);
  return interleave(BigInt(x), BigInt(y), half);
}
function interleave(x, y, half) {
  let cell = 0n;
  for (let i = half - 1; i >= 0; i -= 1) {
    cell = (cell << 1n) | ((x >> BigInt(i)) & 1n);
    cell = (cell << 1n) | ((y >> BigInt(i)) & 1n);
  }
  return cell;
}
function geoKeyBytes(lat, lng, bits) {
  return uint64Bytes(geoCell(lat, lng, bits) << BigInt(64 - bits));
}
function uint64Bytes(value) {
  const out = new Uint8Array(8);
  let rest = value;
  for (let i = 7; i >= 0; i -= 1) {
    out[i] = Number(rest & 0xffn);
    rest >>= 8n;
  }
  return out;
}

// dist/indexed-file/format/meta.js
var COLUMN_TYPES = Object.freeze(["string", "int", "decimal", "bool", "date", "datetime", "json"]);
var PAYLOAD_KINDS = Object.freeze(["row-json/1", "row-json-group/1", "bytes"]);
var GEO_SCHEME = "geohash-bits/1";
var MAX_COLUMNS = 256;
var NAME_MAX = 64;
var TAG = /^[a-z0-9][a-z0-9./-]{0,63}$/;
var WRITER = /^[a-z0-9][a-z0-9-]{0,31}\/[1-9][0-9]{0,5}$/;
var CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function exactKeys(value, required, optional, where, fail) {
  if (!isObject(value)) throw fail(`${where} must be an object`);
  for (const key of Object.keys(value)) {
    if (!required.includes(key) && !optional.includes(key)) throw fail(`${where}: unknown field "${key}"`);
  }
  for (const key of required) if (!(key in value)) throw fail(`${where}: missing field "${key}"`);
  return value;
}
function nameProblem(name) {
  if (typeof name !== "string" || name.length === 0 || name.length > NAME_MAX) return `1 to ${NAME_MAX} characters`;
  if (textProblem(name) !== null) return "NFC text of assigned characters";
  return CONTROL.test(name) ? "no control characters" : null;
}
function checkName(name, where, fail) {
  const problem = nameProblem(name);
  if (problem !== null) throw fail(`${where} must be ${problem}`);
  return name;
}
function checkColumn(value, where, fail) {
  const object = exactKeys(value, ["name", "type"], [], where, fail);
  const name = checkName(object.name, `${where}.name`, fail);
  if (!COLUMN_TYPES.includes(object.type)) throw fail(`${where}.type is not a column type`);
  return { name, type: object.type };
}
function checkList(value, max, where, fail, item) {
  if (!Array.isArray(value) || value.length === 0 || value.length > max) {
    throw fail(`${where} must be a list of 1 to ${max}`);
  }
  const out = [];
  for (let i = 0; i < value.length; i += 1) {
    if (!Object.hasOwn(value, i)) throw fail(`${where} has a hole at ${i}`);
    out.push(item(value[i], `${where}[${i}]`));
  }
  return out;
}
function checkUnique(names, where, fail) {
  if (new Set(names).size !== names.length) throw fail(`${where}: a name appears twice`);
}
function checkInteger(value, min, max, where, fail) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw fail(`${where} must be an integer from ${min} to ${max}`);
  }
  return value;
}
function checkGeoComponent(object, name, where, fail) {
  exactKeys(object, ["name", "type", "scheme", "bits", "lat", "lng"], [], where, fail);
  if (object.scheme !== GEO_SCHEME) throw fail(`${where}.scheme must be "${GEO_SCHEME}"`);
  const problem = geoBitsProblem(object.bits);
  if (problem !== null) throw fail(`${where}.bits must be ${problem}`);
  const bits = object.bits;
  const lat = checkName(object.lat, `${where}.lat`, fail);
  const lng = checkName(object.lng, `${where}.lng`, fail);
  if (lat === lng) throw fail(`${where}: lat and lng must be two different names`);
  return { name, type: "geo", scheme: GEO_SCHEME, bits, lat, lng };
}
function checkKeyComponent(value, where, fail) {
  if (!isObject(value)) throw fail(`${where} must be an object`);
  const name = checkName(value.name, `${where}.name`, fail);
  const type = value.type;
  if (type === "geo") return checkGeoComponent(value, name, where, fail);
  if (type === "bytes") {
    exactKeys(value, ["name", "type", "width"], [], where, fail);
    return { name, type, width: checkInteger(value.width, 1, MAX_KEY_WIDTH, `${where}.width`, fail) };
  }
  exactKeys(value, ["name", "type"], [], where, fail);
  if (type === "string" || type === "hash64" || type === "u64" || type === "i64" || type === "u32")
    return { name, type };
  throw fail(`${where}.type is not a key type`);
}
function componentWidth(component) {
  if (component.type === "string") return 0;
  if (component.type === "u32") return 4;
  return component.type === "bytes" ? component.width : 8;
}
function keyWidth(key) {
  const widths = key.map(componentWidth);
  return widths.includes(0) ? 0 : widths.reduce((a, b) => a + b, 0);
}
var KEY_COLUMN_TYPES = {
  string: ["string", "date"],
  hash64: ["string"],
  u64: ["int"],
  i64: ["int"],
  u32: ["int"],
};
function columnOf(columns, name, where, fail) {
  const column = columns.find((c) => c.name === name);
  if (column === void 0) throw fail(`${where}: "${name}" is not a column`);
  return column;
}
function checkKeyAgainstColumns(key, columns, fail) {
  key.forEach((component, i) => {
    const where = `meta.key[${i}]`;
    if (component.type === "bytes") throw fail(`${where}: a bytes key needs the bytes payload`);
    if (component.type === "geo") {
      if (columns.some((c) => c.name === component.name)) throw fail(`${where}: a geo cell name is a column name`);
      for (const part of [component.lat, component.lng]) {
        if (columnOf(columns, part, where, fail).type !== "decimal") throw fail(`${where}: "${part}" is not decimal`);
      }
      return;
    }
    const column = columnOf(columns, component.name, where, fail);
    if (!KEY_COLUMN_TYPES[component.type].includes(column.type)) {
      throw fail(`${where}: a ${component.type} key cannot come from a ${column.type} column`);
    }
  });
}
var PRIMARY_KEY_TYPES = ["string", "date", "int"];
function checkPrimaryKey(value, columns, fail) {
  const names = checkList(value, MAX_KEY_COMPONENTS, "meta.primaryKey", fail, (v, w) => checkName(v, w, fail));
  checkUnique(names, "meta.primaryKey", fail);
  for (const name of names) {
    const column = columnOf(columns, name, "meta.primaryKey", fail);
    if (!PRIMARY_KEY_TYPES.includes(column.type)) throw fail(`meta.primaryKey: "${name}" must be string, date or int`);
  }
  return names;
}
function checkRowShape(object, payload, key, fail) {
  const isRow = payload !== "bytes";
  if (isRow !== "columns" in object) throw fail("meta.columns is required with row payloads and only with them");
  const isGroup = payload === "row-json-group/1";
  if (isGroup !== "primaryKey" in object) throw fail("meta.primaryKey is required with groups and only with them");
  if (!isRow) return {};
  const columns = checkList(object.columns, MAX_COLUMNS, "meta.columns", fail, (v, w) => checkColumn(v, w, fail));
  checkUnique(
    columns.map((c) => c.name),
    "meta.columns",
    fail,
  );
  checkKeyAgainstColumns(key, columns, fail);
  return isGroup ? { columns, primaryKey: checkPrimaryKey(object.primaryKey, columns, fail) } : { columns };
}
function checkTagAndWriter(object, fail) {
  if (typeof object.tag !== "string" || !TAG.test(object.tag)) throw fail("meta.tag must match [a-z0-9./-], 1 to 64");
  if (typeof object.writer !== "string" || !WRITER.test(object.writer)) {
    throw fail('meta.writer must be a profile name such as "fwix-writer/1"');
  }
  return { tag: object.tag, writer: object.writer };
}
function checkKeySpec(value, fail) {
  const key = checkList(value, MAX_KEY_COMPONENTS, "key", fail, (v, w) => checkKeyComponent(v, w, fail));
  checkUnique(
    key.map((c) => c.name),
    "key",
    fail,
  );
  if (keyWidth(key) > MAX_KEY_WIDTH) throw fail(`key: a fixed-width key is wider than ${MAX_KEY_WIDTH} bytes`);
  return key;
}
function checkMeta(value, fail) {
  const required = ["format", "key", "payload", "tag", "writer"];
  const object = exactKeys(value, required, ["columns", "primaryKey"], "meta", fail);
  if (object.format !== FORMAT_NAME) throw fail(`meta.format must be "${FORMAT_NAME}"`);
  if (!PAYLOAD_KINDS.includes(object.payload)) throw fail("meta.payload is not a payload kind");
  const payload = object.payload;
  const key = checkList(object.key, MAX_KEY_COMPONENTS, "meta.key", fail, (v, w) => checkKeyComponent(v, w, fail));
  checkUnique(
    key.map((c) => c.name),
    "meta.key",
    fail,
  );
  if (keyWidth(key) > MAX_KEY_WIDTH) throw fail(`meta.key: a fixed-width key is wider than ${MAX_KEY_WIDTH} bytes`);
  const rows = checkRowShape(object, payload, key, fail);
  return { format: FORMAT_NAME, key, payload, ...rows, ...checkTagAndWriter(object, fail) };
}

// dist/indexed-file/format/key-check.js
var DECODER2 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var TWO_63 = 2n ** 63n;
var MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
function uint64(bytes, at) {
  let value = 0n;
  for (let i = 0; i < 8; i += 1) value = (value << 8n) | BigInt(bytes[at + i]);
  return value;
}
function textOf(bytes) {
  try {
    const text = DECODER2.decode(bytes);
    return textProblem(text) === null ? text : null;
  } catch {
    return null;
  }
}
function fixedProblem(component, bytes, at) {
  if (component.type === "u64" && uint64(bytes, at) > MAX_SAFE) return "a u64 part above 2^53 - 1";
  if (component.type === "i64") {
    const value = uint64(bytes, at) - TWO_63;
    if (value > MAX_SAFE || value < -MAX_SAFE) return "an i64 part outside \xB1(2^53 - 1)";
  }
  if (component.type === "geo" && uint64(bytes, at) & ((1n << BigInt(64 - component.bits)) - 1n)) {
    return "a geo part with bits below its cell";
  }
  return null;
}
function stringPartEnd(bytes, at) {
  const text = [];
  for (let i = at; i < bytes.length; i += 1) {
    if (bytes[i] !== 0) {
      text.push(bytes[i]);
      continue;
    }
    const next = bytes[i + 1];
    if (next === 1) return textOf(Uint8Array.from(text)) === null ? "a string part that is not text" : i + 2;
    if (next !== 255) return "a string part with a bad escape";
    text.push(0);
    i += 1;
  }
  return "a string part without its end";
}
function compositeProblem(key, bytes) {
  let at = 0;
  for (const component of key) {
    if (component.type === "string") {
      const end = stringPartEnd(bytes, at);
      if (typeof end === "string") return end;
      at = end;
      continue;
    }
    const width = componentWidth(component);
    if (at + width > bytes.length) return "a key shorter than its parts";
    const problem = fixedProblem(component, bytes, at);
    if (problem !== null) return problem;
    at += width;
  }
  return at === bytes.length ? null : "bytes after the last key part";
}
function encodedKeyProblem(key, bytes) {
  if (key.length === 1 && key[0].type === "string")
    return textOf(bytes) === null ? "a string key that is not text" : null;
  return compositeProblem(key, bytes);
}

// dist/indexed-file/format/varint.js
var SEVEN_BITS = 128;
function readVarint(bytes, offset, where) {
  let value = 0;
  let scale = 1;
  for (let i = 0; i < MAX_VARINT_BYTES; i += 1) {
    const byte = bytes[offset + i];
    if (byte === void 0) throw damaged(`${where}: a varint runs past the end`);
    value += (byte & 127) * scale;
    if ((byte & SEVEN_BITS) === 0) return finishVarint(value, byte, i, offset, where);
    scale *= SEVEN_BITS;
  }
  throw damaged(`${where}: a varint is longer than ${MAX_VARINT_BYTES} bytes`);
}
function finishVarint(value, last, index, offset, where) {
  if (index > 0 && last === 0) throw damaged(`${where}: a varint is not in its shortest form`);
  if (!Number.isSafeInteger(value)) throw damaged(`${where}: a varint is above 2^53 - 1`);
  return { value, next: offset + index + 1 };
}

// dist/indexed-file/format/cursor.js
var Cursor = class {
  bytes;
  where;
  pos = 0;
  constructor(bytes, where) {
    this.bytes = bytes;
    this.where = where;
  }
  get done() {
    return this.pos === this.bytes.length;
  }
  varint() {
    const { value, next } = readVarint(this.bytes, this.pos, this.where);
    this.pos = next;
    return value;
  }
  take(length) {
    if (this.pos + length > this.bytes.length) throw damaged(`${this.where}: runs past its end`);
    const out = this.bytes.subarray(this.pos, this.pos + length);
    this.pos += length;
    return out;
  }
  /** A key: its length first when keys are variable (`keyWidth` 0), then its bytes, checked against the spec. */
  key(shape) {
    const length = shape.keyWidth === 0 ? this.varint() : shape.keyWidth;
    if (length < 1 || length > shape.longestKey) {
      throw damaged(`${this.where}: a key length outside 1..${shape.longestKey}`);
    }
    const key = this.take(length);
    const problem = encodedKeyProblem(shape.spec, key);
    if (problem !== null) throw damaged(`${this.where}: ${problem}`);
    return key;
  }
  end() {
    if (!this.done) throw damaged(`${this.where}: bytes are left over`);
  }
};

// dist/indexed-file/format/keys.js
var ENCODER2 = new TextEncoder();
var HEX64 = /^[0-9a-f]{16}$/;
var TWO_632 = 2n ** 63n;
function compareBytes(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}
function equalBytes(a, b) {
  return compareBytes(a, b) === 0;
}
var MAX_STRING_INPUT = 8 * MAX_KEY_BYTES;
function stringBytes(value, where) {
  if (typeof value !== "string" || !value.isWellFormed()) throw invalidInput(`${where}: a string key needs text`);
  if (value.length > MAX_STRING_INPUT) throw invalidInput(`${where}: a key is longer than ${MAX_KEY_BYTES} bytes`);
  const text = value.normalize("NFC");
  if (text.length > MAX_KEY_BYTES) throw invalidInput(`${where}: a key is longer than ${MAX_KEY_BYTES} bytes`);
  if (textProblem(text) !== null) throw invalidInput(`${where}: a string key with an unassigned code point`);
  return ENCODER2.encode(text);
}
function safeInteger(value, min, max, where) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) {
    throw invalidInput(`${where}: an integer key is out of its range`);
  }
  return value;
}
function u32Bytes(value) {
  return Uint8Array.of(value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
}
function hash64Bytes(value, where) {
  if (typeof value !== "string" || !HEX64.test(value)) throw invalidInput(`${where}: a hash64 key is 16 hex digits`);
  return uint64Bytes(BigInt(`0x${value}`));
}
function fixedBytes(value, width, where) {
  if (!(value instanceof Uint8Array) || value.length !== width) throw invalidInput(`${where}: needs ${width} bytes`);
  return value;
}
function coordinate(value, where) {
  if (typeof value === "number") return value;
  if (!/^-?[0-9]{1,40}(\.[0-9]{1,40})?$/.test(value)) throw invalidInput(`${where}: a coordinate is not decimal`);
  return Number(value);
}
function geoBytes(value, bits, where) {
  if (typeof value !== "object" || value instanceof Uint8Array) throw invalidInput(`${where}: a geo key needs a point`);
  return geoKeyBytes(coordinate(value.lat, where), coordinate(value.lng, where), bits);
}
function componentBytes(component, value, where) {
  switch (component.type) {
    case "string":
      return stringBytes(value, where);
    case "hash64":
      return hash64Bytes(value, where);
    case "u64":
      return uint64Bytes(BigInt(safeInteger(value, 0, Number.MAX_SAFE_INTEGER, where)));
    case "i64":
      return uint64Bytes(
        BigInt(safeInteger(value, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, where)) + TWO_632,
      );
    case "u32":
      return u32Bytes(safeInteger(value, 0, 4294967295, where));
    case "bytes":
      return fixedBytes(value, component.width, where);
    case "geo":
      return geoBytes(value, component.bits, where);
  }
}
function escapeStringPart(bytes) {
  const out = [];
  for (const byte of bytes) {
    out.push(byte);
    if (byte === 0) out.push(255);
  }
  out.push(0, 1);
  return out;
}
function joinParts(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}
function escapedLength(bytes) {
  let zeros = 0;
  for (const byte of bytes) if (byte === 0) zeros += 1;
  return bytes.length + zeros + 2;
}
function encodeKey(spec, values) {
  const key = checkKeySpec(spec, (message) => invalidInput(message));
  if (values.length !== key.length) throw invalidInput(`a key needs ${key.length} values, got ${values.length}`);
  const parts = [];
  let length = 0;
  key.forEach((component, i) => {
    const bytes = componentBytes(component, values[i], `key component "${component.name}"`);
    const escaped = key.length > 1 && component.type === "string";
    length += escaped ? escapedLength(bytes) : bytes.length;
    if (length > MAX_KEY_BYTES) throw invalidInput(`a key is longer than ${MAX_KEY_BYTES} bytes`);
    parts.push(escaped ? escapeStringPart(bytes) : bytes);
  });
  if (length === 0) throw invalidInput("a key is empty");
  return joinParts(parts);
}

// dist/indexed-file/format/interval.js
var WHOLE = { low: null, high: null };
var KeyOrder = class {
  interval;
  where;
  previous = null;
  constructor(interval, where) {
    this.interval = interval;
    this.where = where;
  }
  next(key) {
    const { low, high } = this.interval;
    if (this.previous === null && low !== null && !equalBytes(key, low)) {
      throw damaged(`${this.where}: the first key is not the key its parent lists`);
    }
    if (this.previous !== null && compareBytes(this.previous, key) >= 0)
      throw damaged(`${this.where}: keys do not rise`);
    if (high !== null && compareBytes(key, high) >= 0) throw damaged(`${this.where}: a key is outside its interval`);
    this.previous = key;
  }
};

// dist/indexed-file/format/index-pages.js
function checkSize(size, max, where) {
  if (size < MIN_MEMBER_BYTES || size > max)
    throw damaged(`${where}: a child size outside ${MIN_MEMBER_BYTES}..${max}`);
  return size;
}
function checkTotals(found, expected, where) {
  if (found.count !== expected.count)
    throw damaged(`${where}: ${found.count} entries, its parent says ${expected.count}`);
  if (found.bytes !== expected.bytes)
    throw damaged(`${where}: child sizes sum to ${found.bytes}, not ${expected.bytes}`);
}
function parseBlockPage(page, shape, interval, expected, where) {
  const cursor = new Cursor(page, where);
  const count = cursor.varint();
  if (count !== expected.count) throw damaged(`${where}: ${count} entries, expected ${expected.count}`);
  const order = new KeyOrder(interval, where);
  const entries = [];
  let bytes = 0;
  for (let i = 0; i < count; i += 1) {
    const key = cursor.key(shape);
    const size = checkSize(cursor.varint(), MAX_BLOCK_MEMBER, where);
    order.next(key);
    bytes += size;
    entries.push({ key, size });
  }
  cursor.end();
  checkTotals({ count, bytes }, expected, where);
  return entries;
}
function readLeafEntry(cursor, shape, maxLeaf) {
  const key = cursor.key(shape);
  const size = checkSize(cursor.varint(), maxLeaf, cursor.where);
  const blocks = cursor.varint();
  const bytes = cursor.varint();
  if (blocks < 1) throw damaged(`${cursor.where}: a leaf with no blocks`);
  if (bytes < MIN_MEMBER_BYTES * blocks || bytes > MAX_BLOCK_MEMBER * blocks) {
    throw damaged(`${cursor.where}: block bytes under a leaf outside their bounds`);
  }
  return { key, size, blocks, bytes };
}
function parseRootOfLeaves(page, shape, totals, maxLeaf, where) {
  const cursor = new Cursor(page, where);
  const count = cursor.varint();
  if (count !== totals.leafCount) throw damaged(`${where}: ${count} entries, the header says ${totals.leafCount}`);
  const order = new KeyOrder({ low: null, high: null }, where);
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    const entry = readLeafEntry(cursor, shape, maxLeaf);
    order.next(entry.key);
    entries.push(entry);
  }
  cursor.end();
  const sum = (pick) => entries.reduce((n, e) => n + pick(e), 0);
  checkTotals({ count, bytes: sum((e) => e.size) }, { count, bytes: totals.leafBytes }, `${where} (leaves)`);
  checkTotals({ count, bytes: sum((e) => e.blocks) }, { count, bytes: totals.blockCount }, `${where} (block count)`);
  checkTotals({ count, bytes: sum((e) => e.bytes) }, { count, bytes: totals.dataBytes }, `${where} (block bytes)`);
  return entries;
}
function childInterval(keys, i, parent) {
  return { low: keys[i], high: i + 1 < keys.length ? keys[i + 1] : parent.high };
}

// dist/indexed-file/format/crc32.js
var TABLE = buildTable();
function buildTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 3988292384 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
}
function crc32(bytes, start = 0, end = bytes.length) {
  let c = 4294967295;
  for (let i = start; i < end; i += 1) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 4294967295) >>> 0;
}

// dist/indexed-file/format/freeze.js
function deepFreeze(value) {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    for (const inner of Object.values(value)) deepFreeze(inner);
    Object.freeze(value);
  }
  return value;
}

// dist/indexed-file/format/inflate.js
var MAX_BITS = 15;
var LENGTH_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
];
var LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
var DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145,
  8193, 12289, 16385, 24577,
];
var DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
var CODE_LENGTH_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
var BitReader = class {
  input;
  end;
  buffer = 0;
  count = 0;
  pos;
  constructor(input, start, end) {
    this.input = input;
    this.end = end;
    this.pos = start;
  }
  /** Makes at least `n` (≤ 16) bits available when the input has them; returns how many are available. */
  fill(n) {
    while (this.count < n && this.pos < this.end) {
      this.buffer |= this.input[this.pos] << this.count;
      this.pos += 1;
      this.count += 8;
    }
    return this.count;
  }
  bits(n) {
    if (n === 0) return 0;
    if (this.fill(n) < n) throw damaged("deflate stream: truncated");
    const value = this.buffer & ((1 << n) - 1);
    this.drop(n);
    return value;
  }
  peek(n) {
    this.fill(n);
    return this.buffer & ((1 << n) - 1);
  }
  drop(n) {
    if (n > this.count) throw damaged("deflate stream: truncated");
    this.buffer >>>= n;
    this.count -= n;
  }
  /** Drops the rest of the current byte and gives back whole buffered bytes; returns the byte position. */
  alignToByte() {
    this.drop(this.count & 7);
    this.pos -= this.count >> 3;
    this.buffer = 0;
    this.count = 0;
    return this.pos;
  }
};
function reverseBits(code, length) {
  let out = 0;
  for (let i = 0; i < length; i += 1) out = (out << 1) | ((code >> i) & 1);
  return out;
}
function countLengths(lengths) {
  const counts = new Array(MAX_BITS + 1).fill(0);
  for (let i = 0; i < lengths.length; i += 1) counts[lengths[i]] += 1;
  return counts;
}
function checkCodeSet(counts, symbols, requireComplete) {
  let left = 1;
  for (let length = 1; length <= MAX_BITS; length += 1) {
    left = left * 2 - counts[length];
    if (left < 0) throw damaged("deflate stream: an over-subscribed code");
  }
  if (left === 0) return;
  if (requireComplete || symbols !== counts[0] + counts[1]) throw damaged("deflate stream: an incomplete code");
}
function buildHuffman(lengths, requireComplete = false) {
  const counts = countLengths(lengths);
  checkCodeSet(counts, lengths.length, requireComplete);
  let bits = 1;
  for (let length = 1; length <= MAX_BITS; length += 1) if (counts[length] > 0) bits = length;
  const next = new Array(MAX_BITS + 2).fill(0);
  for (let length = 1, code = 0; length <= MAX_BITS; length += 1) {
    code = (code + counts[length - 1]) << 1;
    next[length] = code;
  }
  const table = new Uint16Array(1 << bits);
  for (let symbol = 0; symbol < lengths.length; symbol += 1) {
    const length = lengths[symbol];
    if (length === 0) continue;
    const reversed = reverseBits(next[length], length);
    next[length] += 1;
    for (let index = reversed; index < table.length; index += 1 << length) table[index] = (symbol << 4) | length;
  }
  return { table, bits };
}
function decodeSymbol(reader, code) {
  const entry = code.table[reader.peek(code.bits)];
  if (entry === 0) throw damaged("deflate stream: an invalid code");
  reader.drop(entry & 15);
  return entry >> 4;
}
var FIXED = buildFixedCodes();
function buildFixedCodes() {
  const lit = new Uint8Array(288);
  lit.fill(8, 0, 144);
  lit.fill(9, 144, 256);
  lit.fill(7, 256, 280);
  lit.fill(8, 280, 288);
  const dist = new Uint8Array(32).fill(5);
  return { lit: buildHuffman(lit), dist: buildHuffman(dist) };
}
function readCodeLengths(reader, total, lengthCode) {
  const lengths = new Uint8Array(total);
  let i = 0;
  while (i < total) {
    const symbol = decodeSymbol(reader, lengthCode);
    if (symbol < 16) {
      lengths[i++] = symbol;
      continue;
    }
    const [value, repeat] = repeatOf(reader, symbol, i === 0 ? null : lengths[i - 1]);
    if (i + repeat > total) throw damaged("deflate stream: code lengths overflow");
    lengths.fill(value, i, i + repeat);
    i += repeat;
  }
  return lengths;
}
function repeatOf(reader, symbol, previous) {
  if (symbol === 16) {
    if (previous === null) throw damaged("deflate stream: a repeat with no previous length");
    return [previous, 3 + reader.bits(2)];
  }
  return symbol === 17 ? [0, 3 + reader.bits(3)] : [0, 11 + reader.bits(7)];
}
function readDynamicCodes(reader) {
  const nlen = reader.bits(5) + 257;
  const ndist = reader.bits(5) + 1;
  const ncode = reader.bits(4) + 4;
  if (nlen > 286 || ndist > 30) throw damaged("deflate stream: too many length or distance codes");
  const codeLengths = new Uint8Array(19);
  for (let i = 0; i < ncode; i += 1) codeLengths[CODE_LENGTH_ORDER[i]] = reader.bits(3);
  const lengthCode = buildHuffman(codeLengths, true);
  const lengths = readCodeLengths(reader, nlen + ndist, lengthCode);
  if (lengths[256] === 0) throw damaged("deflate stream: no end-of-block code");
  return { lit: buildHuffman(lengths.subarray(0, nlen)), dist: buildHuffman(lengths.subarray(nlen)) };
}
var Output = class {
  bytes;
  pos = 0;
  constructor(bytes) {
    this.bytes = bytes;
  }
  room(n) {
    if (this.pos + n > this.bytes.length) throw damaged("deflate stream: inflates past its stated size");
  }
};
function copyStored(reader, input, end, out) {
  reader.alignToByte();
  const length = reader.bits(16);
  const complement = reader.bits(16);
  if ((length ^ 65535) !== complement) throw damaged("deflate stream: a stored block length does not match");
  const start = reader.alignToByte();
  if (start + length > end) throw damaged("deflate stream: truncated");
  out.room(length);
  out.bytes.set(input.subarray(start, start + length), out.pos);
  out.pos += length;
  reader.pos = start + length;
}
function copyMatch(reader, symbol, dist, out) {
  const lengthIndex = symbol - 257;
  if (lengthIndex >= 29) throw damaged("deflate stream: an invalid length code");
  const length = LENGTH_BASE[lengthIndex] + reader.bits(LENGTH_EXTRA[lengthIndex]);
  const distSymbol = decodeSymbol(reader, dist);
  if (distSymbol >= 30) throw damaged("deflate stream: an invalid distance code");
  const distance = DIST_BASE[distSymbol] + reader.bits(DIST_EXTRA[distSymbol]);
  if (distance > out.pos) throw damaged("deflate stream: a distance before the start");
  out.room(length);
  const bytes = out.bytes;
  for (let i = 0; i < length; i += 1) bytes[out.pos + i] = bytes[out.pos + i - distance];
  out.pos += length;
}
function decodeBlock(reader, codes, out) {
  for (;;) {
    const symbol = decodeSymbol(reader, codes.lit);
    if (symbol < 256) {
      out.room(1);
      out.bytes[out.pos++] = symbol;
    } else if (symbol === 256) {
      return;
    } else {
      copyMatch(reader, symbol, codes.dist, out);
    }
  }
}
function inflateRawExact(input, start, end, size) {
  const reader = new BitReader(input, start, end);
  const out = new Output(new Uint8Array(size));
  let last = 0;
  while (last === 0) {
    last = reader.bits(1);
    const type = reader.bits(2);
    if (type === 0) copyStored(reader, input, end, out);
    else if (type === 1) decodeBlock(reader, FIXED, out);
    else if (type === 2) decodeBlock(reader, readDynamicCodes(reader), out);
    else throw damaged("deflate stream: an invalid block type");
  }
  if (reader.alignToByte() !== end) throw damaged("deflate stream: bytes follow its end");
  if (out.pos !== size) throw damaged("deflate stream: inflates to fewer bytes than stated");
  return out.bytes;
}

// dist/indexed-file/format/gzip.js
function readUint32LE(bytes, offset) {
  return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
}
function checkHeader(member, where) {
  for (let i = 0; i < GZIP_HEADER_BYTES; i += 1) {
    if (member[i] !== GZIP_HEADER[i]) throw damaged(`${where}: the gzip header is not the one format 2 allows`);
  }
}
function gunzipMember(member, cap, where) {
  if (member.length < MIN_MEMBER_BYTES) throw damaged(`${where}: a gzip member is shorter than 20 bytes`);
  checkHeader(member, where);
  const trailer = member.length - GZIP_TRAILER_BYTES;
  const size = readUint32LE(member, trailer + 4);
  if (size > cap) throw damaged(`${where}: inflates to ${size} bytes, more than its cap of ${cap}`);
  if (member.length > gzipBound(size)) throw damaged(`${where}: a gzip member larger than the bound of its size`);
  const inflated = inflateMember(member, trailer, size, where);
  if (crc32(inflated) !== readUint32LE(member, trailer)) throw damaged(`${where}: the gzip CRC-32 does not match`);
  return inflated;
}
function inflateMember(member, trailer, size, where) {
  try {
    return inflateRawExact(member, GZIP_HEADER_BYTES, trailer, size);
  } catch (error) {
    if (error instanceof Error) error.message = `${where}: ${error.message}`;
    throw error;
  }
}

// dist/indexed-file/format/header.js
var FIELD = {
  version: 8,
  headerBytes: 10,
  compression: 12,
  keyWidth: 14,
  levels: 16,
  flags: 18,
  blockSize: 20,
  metaBytes: 24,
  rootBytes: 28,
  leafBytes: 32,
  dataBytes: 40,
  recordCount: 48,
  blockCount: 56,
  leafCount: 64,
  longestKey: 68,
  fileSize: 72,
  metaCrc: 80,
  reserved: 84,
  headerCrc: 92,
};
var TWO_32 = 2 ** 32;
var MAX_HIGH_WORD = 2097151;
var HeaderView = class {
  bytes;
  constructor(bytes) {
    this.bytes = bytes;
  }
  u16(offset) {
    return this.bytes[offset] | (this.bytes[offset + 1] << 8);
  }
  u32(offset) {
    const b = this.bytes;
    return (b[offset] | (b[offset + 1] << 8) | (b[offset + 2] << 16) | (b[offset + 3] << 24)) >>> 0;
  }
  /** An 8-byte field; above 2^53 − 1 it is refused (spec §2.3). */
  u64(offset, name) {
    const high = this.u32(offset + 4);
    if (high > MAX_HIGH_WORD) throw damaged(`header: ${name} is above 2^53 - 1`);
    return high * TWO_32 + this.u32(offset);
  }
};
function checkFixedFields(view) {
  const magic = String.fromCharCode(...view.bytes.subarray(0, MAGIC.length));
  if (magic !== MAGIC) throw new IndexedFileError("NOT_FWIX", "not an indexed file (magic)");
  const version = view.u16(FIELD.version);
  if (version !== FORMAT_VERSION) throw new IndexedFileError("UNSUPPORTED_VERSION", `format version ${version}`);
  if (view.u16(FIELD.headerBytes) !== HEADER_BYTES) throw damaged("header: header bytes must be 96");
  if (view.u16(FIELD.compression) !== COMPRESSION_GZIP) throw damaged("header: compression must be 1 (gzip)");
  if (view.u16(FIELD.flags) !== 0) throw damaged("header: flags must be 0");
  for (let i = FIELD.reserved; i < FIELD.headerCrc; i += 1) {
    if (view.bytes[i] !== 0) throw damaged("header: reserved bytes must be 0");
  }
  if (view.u32(FIELD.headerCrc) !== crc32(view.bytes, 0, FIELD.headerCrc)) throw damaged("header: CRC-32 mismatch");
}
function readFields(view) {
  const levels = view.u16(FIELD.levels);
  if (levels !== 1 && levels !== 2) throw damaged("header: index levels must be 1 or 2");
  return {
    keyWidth: view.u16(FIELD.keyWidth),
    levels,
    blockSize: view.u32(FIELD.blockSize),
    metaBytes: view.u32(FIELD.metaBytes),
    rootBytes: view.u32(FIELD.rootBytes),
    leafBytes: view.u64(FIELD.leafBytes, "leaf bytes"),
    dataBytes: view.u64(FIELD.dataBytes, "data bytes"),
    recordCount: view.u64(FIELD.recordCount, "record count"),
    blockCount: view.u64(FIELD.blockCount, "block count"),
    leafCount: view.u32(FIELD.leafCount),
    longestKey: view.u32(FIELD.longestKey),
    fileSize: view.u64(FIELD.fileSize, "file size"),
    metaCrc: view.u32(FIELD.metaCrc),
  };
}
function decodeHeader(bytes) {
  if (bytes.length < HEADER_BYTES) throw new IndexedFileError("NOT_FWIX", "shorter than a header");
  const view = new HeaderView(bytes.subarray(0, HEADER_BYTES));
  checkFixedFields(view);
  const header = readFields(view);
  checkArithmetic(header);
  return header;
}
function mustHold(condition, rule) {
  if (!condition) throw damaged(`header: ${rule}`);
}
function isPowerOfTwo(n) {
  return n > 0 && (n & (n - 1)) === 0;
}
function checkSizes(h) {
  mustHold(h.keyWidth <= MAX_KEY_WIDTH, `key width is at most ${MAX_KEY_WIDTH}`);
  mustHold(isPowerOfTwo(h.blockSize) && h.blockSize >= MIN_BLOCK_SIZE && h.blockSize <= MAX_BLOCK_SIZE, "block size");
  mustHold(h.metaBytes >= MIN_META_BYTES && h.metaBytes <= MAX_META_BYTES, "meta bytes from 2 to 8 192");
  mustHold(h.rootBytes >= MIN_MEMBER_BYTES, "root bytes at least 20");
  mustHold(HEADER_BYTES + h.metaBytes + h.rootBytes <= OPEN_WINDOW, "header, meta and root fit 65 536 bytes");
  mustHold(h.longestKey <= MAX_KEY_BYTES, `longest key at most ${MAX_KEY_BYTES}`);
  mustHold(h.keyWidth === 0 || h.longestKey === 0 || h.longestKey === h.keyWidth, "longest key equals the key width");
  const sum = HEADER_BYTES + h.metaBytes + h.rootBytes + h.leafBytes + h.dataBytes;
  mustHold(Number.isSafeInteger(sum) && sum === h.fileSize, "file size is the sum of its sections");
}
function checkCounts(h) {
  mustHold(20 * h.blockCount <= h.dataBytes, "data bytes hold at least 20 per block");
  mustHold(h.dataBytes <= h.blockCount * MAX_BLOCK_MEMBER, "data bytes at most the bound per block");
  mustHold(h.blockCount <= h.recordCount, "block count at most the record count");
  mustHold(h.recordCount <= h.blockCount * (MAX_BLOCK_INFLATED / 2), "record count fits the blocks");
  mustHold(20 * h.leafCount <= h.leafBytes, "leaf bytes hold at least 20 per leaf");
  mustHold(h.leafBytes <= h.leafCount * gzipBound(h.blockSize), "leaf bytes at most the bound per leaf");
  mustHold(h.leafCount <= h.blockCount, "leaf count at most the block count");
}
function checkShape(h) {
  if (h.levels === 1) mustHold(h.leafBytes === 0 && h.leafCount === 0, "one level has no leaf pages");
  else mustHold(h.leafCount >= 1, "two levels have leaf pages");
  if (h.recordCount === 0) {
    const empty = h.blockCount === 0 && h.dataBytes === 0 && h.longestKey === 0 && h.levels === 1;
    mustHold(empty, "an empty file has zero blocks, data bytes and longest key, and one level");
  } else {
    mustHold(h.blockCount > 0 && h.dataBytes > 0 && h.longestKey > 0, "a file with records has blocks and keys");
  }
}
function checkArithmetic(h) {
  checkSizes(h);
  checkCounts(h);
  checkShape(h);
}

// dist/indexed-file/format/records.js
function parseBlock(block, shape, interval, where) {
  const cursor = new Cursor(block, where);
  const order = new KeyOrder(interval, where);
  const records = [];
  while (!cursor.done) {
    const start = cursor.pos;
    const key = cursor.key(shape);
    const payload = cursor.take(cursor.varint());
    if (cursor.pos - start > MAX_RECORD_BYTES) throw damaged(`${where}: a record is larger than 1 MiB`);
    order.next(key);
    records.push({ key, payload });
  }
  if (records.length === 0) throw damaged(`${where}: a block is empty`);
  return records;
}

// dist/indexed-file/format/open.js
var META_DEPTH = 4;
async function readExact(source, offset, length, where) {
  const bytes = await source.read(offset, length);
  if (bytes.length !== length) throw damaged(`${where}: read ${bytes.length} bytes, asked for ${length}`);
  return bytes;
}
function checkSourceSize(size) {
  if (!Number.isSafeInteger(size) || size < 0) throw new IndexedFileError("NOT_FWIX", "the source has no valid size");
  if (size < HEADER_BYTES) throw new IndexedFileError("NOT_FWIX", "shorter than a header");
}
function readMeta(head, header, accept) {
  const bytes = head.subarray(HEADER_BYTES, HEADER_BYTES + header.metaBytes);
  if (crc32(bytes) !== header.metaCrc) throw damaged("meta: CRC-32 mismatch");
  const meta = checkMeta(parseCanonicalJson(bytes, "meta", META_DEPTH), (m) => damaged(m));
  if (keyWidth(meta.key) !== header.keyWidth) throw damaged("header: key width does not match the meta");
  if (accept !== void 0 && !accept.includes(meta.tag)) {
    throw new IndexedFileError("INCOMPATIBLE_TAG", "the file has a tag this reader does not accept");
  }
  return meta;
}
function place(entries, start) {
  let offset = start;
  return entries.map((entry) => {
    const placed = { entry, offset };
    offset += entry.size;
    return placed;
  });
}
function placeLeaves(opened, entries, leafStart, dataStart) {
  opened.leaves = place(entries, leafStart);
  let offset = dataStart;
  opened.leafDataOffsets = entries.map((entry) => {
    const start = offset;
    offset += entry.bytes;
    return start;
  });
}
function readRoot(opened, head) {
  const { header, shape } = opened;
  const start = HEADER_BYTES + header.metaBytes;
  const root = gunzipMember(head.subarray(start, start + header.rootBytes), MAX_ROOT_INFLATED, "root index");
  const leafStart = start + header.rootBytes;
  const dataStart = leafStart + header.leafBytes;
  if (header.levels === 1) {
    const totals2 = { count: header.blockCount, bytes: header.dataBytes };
    opened.blocks = place(parseBlockPage(root, shape, WHOLE, totals2, "root index"), dataStart);
    return;
  }
  const totals = {
    leafCount: header.leafCount,
    leafBytes: header.leafBytes,
    blockCount: header.blockCount,
    dataBytes: header.dataBytes,
  };
  const leaves = parseRootOfLeaves(root, shape, totals, gzipBound(header.blockSize), "root index");
  placeLeaves(opened, leaves, leafStart, dataStart);
}
function parseHead(head, size, options) {
  const header = decodeHeader(head);
  if (header.fileSize !== size) throw damaged(`header: file size ${header.fileSize}, the source has ${size}`);
  const meta = deepFreeze(readMeta(head, header, options.accept));
  deepFreeze(header);
  const shape = { keyWidth: header.keyWidth, longestKey: header.longestKey, spec: meta.key };
  const opened = { header, meta, shape, blocks: [], leaves: [], leafDataOffsets: [] };
  readRoot(opened, head);
  return opened;
}
async function openFile(source, options = {}) {
  checkSourceSize(source.size);
  const head = await readExact(source, 0, Math.min(OPEN_WINDOW, source.size), "open");
  return { source, ...parseHead(head, source.size, options) };
}
async function readLeaf(opened, index, interval) {
  const { entry, offset } = opened.leaves[index];
  const where = `leaf page ${index}`;
  const member = await readExact(opened.source, offset, entry.size, where);
  const page = gunzipMember(member, opened.header.blockSize, where);
  const totals = { count: entry.blocks, bytes: entry.bytes };
  const blocks = place(parseBlockPage(page, opened.shape, interval, totals, where), opened.leafDataOffsets[index]);
  return { blocks, inflatedBytes: page.length };
}
async function readBlock(opened, block, interval, where) {
  const member = await readExact(opened.source, block.offset, block.entry.size, where);
  const inflated = gunzipMember(member, MAX_BLOCK_INFLATED, where);
  return parseBlock(inflated, opened.shape, interval, where);
}

// dist/indexed-file/http.js
var CONTENT_RANGE = /^bytes ([0-9]{1,16})-([0-9]{1,16})\/([0-9]{1,16})$/;
var STRONG_ETAG = /^"[^"]*"$/;
function rangeRefused(message) {
  return new IndexedFileError2("RANGE_NOT_SUPPORTED", message);
}
function fileChanged(message) {
  return new IndexedFileError2("FILE_CHANGED", message);
}
function httpError(response) {
  if (response.status === 0) return new IndexedFileError2("HTTP", "the address of the open file now redirects");
  return new IndexedFileError2("HTTP", `the server answered ${response.status}`, { status: response.status });
}
function strongEtag(response) {
  const etag = response.headers.get("ETag");
  return etag !== null && STRONG_ETAG.test(etag) ? etag : null;
}
function statedRange(response) {
  if (!response.ok) throw httpError(response);
  if (response.status !== 206) throw rangeRefused(`the server ignored the range (status ${response.status})`);
  if (response.headers.has("Content-Encoding")) throw rangeRefused("a range answer has a Content-Encoding");
  const match = CONTENT_RANGE.exec(response.headers.get("Content-Range") ?? "");
  if (match === null) throw rangeRefused("a range answer has no readable Content-Range");
  const [first, last, total] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const isPossible = Number.isSafeInteger(total) && first <= last && last < total;
  if (!isPossible) throw rangeRefused("Content-Range states an impossible range");
  return { first, last, total };
}
function checkedLength(response, stated, first, last) {
  const isAsked = stated.first === first && stated.last === Math.min(last, stated.total - 1);
  if (!isAsked) throw rangeRefused("Content-Range is not the range asked");
  const length = stated.last - stated.first + 1;
  const header = response.headers.get("Content-Length");
  if (header !== null && Number(header) !== length) throw rangeRefused("Content-Length does not match Content-Range");
  return length;
}
async function readChunks(response, counters, take) {
  if (response.body === null) return;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      counters.bytes += value.length;
      take(value);
    }
  } catch (error) {
    reader.cancel().catch(() => void 0);
    throw error;
  }
}
async function readExactly(response, length, counters) {
  const out = new Uint8Array(length);
  let at = 0;
  await readChunks(response, counters, (chunk) => {
    if (at + chunk.length > length) throw rangeRefused("a range answer has more bytes than its range");
    out.set(chunk, at);
    at += chunk.length;
  });
  if (at < length) throw rangeRefused("a range answer has fewer bytes than its range");
  return out;
}
async function readAtMost(response, max, counters) {
  const chunks = [];
  let length = 0;
  await readChunks(response, counters, (chunk) => {
    length += chunk.length;
    if (length > max) throw tooLarge(max);
    chunks.push(chunk);
  });
  const out = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}
function tooLarge(max) {
  return new IndexedFileError2("TOO_LARGE", `the file is larger than ${max} bytes (maxWholeBytes)`);
}
function discard(response) {
  response.body?.cancel().catch(() => void 0);
}
async function request(context, init, read) {
  const { url, counters, signal } = context;
  signal?.throwIfAborted();
  counters.requests += 1;
  try {
    return await read(await fetch(url, { ...init, signal: signal ?? null }));
  } catch (error) {
    if (signal?.aborted) {
      counters.aborted += 1;
      throw signal.reason;
    }
    if (error instanceof IndexedFileError2) throw error;
    throw new IndexedFileError2("HTTP", "the request failed", { cause: error });
  }
}
function checked(response, check) {
  try {
    return check();
  } catch (error) {
    discard(response);
    throw error;
  }
}
function rangeInit(first, last) {
  return { headers: { Range: `bytes=${first}-${last}` }, cache: "no-store" };
}
function answeredBy(response, asked) {
  return response.url === "" ? asked : response.url;
}
function fetchHead(context, length) {
  return request(context, rangeInit(0, length - 1), async (response) => {
    const { size, expected } = checked(response, () => {
      const stated = statedRange(response);
      return { size: stated.total, expected: checkedLength(response, stated, 0, length - 1) };
    });
    const file = { url: answeredBy(response, context.url), size, etag: strongEtag(response) };
    return { bytes: await readExactly(response, expected, context.counters), file };
  });
}
function checkSameFile(response, file) {
  if (response.status === 416) throw fileChanged("the file is shorter than when it was opened");
  const { total } = statedRange(response);
  if (total !== file.size) throw fileChanged("the file has another size than when it was opened");
  if (file.etag !== null && strongEtag(response) !== file.etag) {
    throw fileChanged("the file has another ETag than when it was opened");
  }
}
function fetchRange(file, counters, signal, [first, last]) {
  const init = { ...rangeInit(first, last), redirect: "manual" };
  return request({ url: file.url, counters, signal }, init, (response) => {
    const length = checked(response, () => {
      checkSameFile(response, file);
      return checkedLength(response, statedRange(response), first, last);
    });
    return readExactly(response, length, counters);
  });
}
function checkWhole(response, max) {
  if (response.status !== 200) throw httpError(response);
  const length = Number(response.headers.get("Content-Length") ?? 0);
  if (length > max && !response.headers.has("Content-Encoding")) throw tooLarge(max);
}
function fetchWhole(context, max) {
  return request(context, {}, (response) => {
    checked(response, () => checkWhole(response, max));
    return readAtMost(response, max, context.counters);
  });
}

// dist/indexed-file/shared-reads.js
var SharedReads = class {
  reads = /* @__PURE__ */ new Map();
  /**
   * The result of the read with this `id`; `start` begins it when none is running. The same id must always mean the
   * same read. Aborting `signal` ends this caller's wait only.
   */
  join(id, signal, start) {
    if (signal?.aborted) return Promise.reject(signal.reason);
    const read = this.reads.get(id) ?? this.begin(id, start);
    return this.wait(id, read, signal);
  }
  begin(id, start) {
    const controller = new AbortController();
    const read = { promise: start(controller.signal), controller, waiters: 0, settled: false };
    this.reads.set(id, read);
    const settle = () => {
      read.settled = true;
      this.forget(id, read);
    };
    read.promise.then(settle, settle);
    return read;
  }
  wait(id, read, signal) {
    read.waiters += 1;
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        reject(signal.reason);
        this.leave(id, read);
      };
      const stopListening = () => signal?.removeEventListener("abort", onAbort);
      signal?.addEventListener("abort", onAbort, { once: true });
      read.promise.then(resolve, reject).finally(stopListening);
    });
  }
  /** The read is forgotten before it is aborted: a caller that comes next starts a new one. */
  leave(id, read) {
    read.waiters -= 1;
    if (read.waiters > 0 || read.settled) return;
    this.forget(id, read);
    read.controller.abort();
  }
  forget(id, read) {
    if (this.reads.get(id) === read) this.reads.delete(id);
  }
};

// dist/indexed-file/file-reads.js
var ENTRY_OVERHEAD = 192;
function lastAtOrBelow(items, key) {
  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (compareBytes(items[middle].key, key) <= 0) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
function spansOf(entries, parent, name) {
  const keys = entries.map(({ entry }) => entry.key);
  return entries.map(({ entry, offset }, i) => ({
    key: entry.key,
    offset,
    size: entry.size,
    interval: childInterval(keys, i, parent),
    where: `${name} ${i}`,
  }));
}
var FileReads = class _FileReads {
  head;
  opened;
  counters;
  /** The file's block lists, in key order. */
  lists;
  rootBlocks;
  cache;
  shared = new SharedReads();
  constructor(head, opened, counters, limits) {
    this.head = head;
    this.opened = opened;
    this.counters = counters;
    this.cache = new BlockCache(limits.cacheBlocks, limits.cacheBytes);
    this.rootBlocks = spansOf(opened.blocks, WHOLE, "block");
    const leaves = spansOf(opened.leaves, WHOLE, "leaf page");
    this.lists =
      opened.header.levels === 2
        ? leaves.map((span, index) => ({ key: span.key, page: { span, index } }))
        : this.rootBlocks.slice(0, 1).map(({ key }) => ({ key, page: null }));
  }
  /** Opens a file with one request: its first 64 KiB, or all of it when `wholeBytes` is given. */
  static async open(url, options, limits) {
    const counters = { requests: 0, bytes: 0, cacheHits: 0, aborted: 0 };
    const context = { url, counters, signal: options.signal };
    const head = await readHead(context, options.wholeBytes);
    const read = async (at, length) => head.bytes.subarray(at, at + length);
    const source = { size: head.file.size, read };
    const opened = await openFile(source, options.accept === void 0 ? {} : { accept: options.accept });
    return new _FileReads(head, opened, counters, limits);
  }
  /** True when `span` can be had without a request. */
  isAtHand(span) {
    return span.offset + span.size <= this.head.bytes.length || this.cache.has(span.offset);
  }
  /** The blocks of a list. */
  async blocks(list, signal) {
    if (list.page === null) return this.rootBlocks;
    const { span, index } = list.page;
    return this.load(span, signal, async (opened) => {
      const { blocks, inflatedBytes } = await readLeaf(opened, index, span.interval);
      const spans = spansOf(blocks, span.interval, `leaf page ${index}, block`);
      return { value: spans, bytes: inflatedBytes + spans.length * ENTRY_OVERHEAD };
    });
  }
  /** The records of a block, in key order. They are views of the cached block: copy what leaves the reader. */
  records(span, signal) {
    return this.load(span, signal, async (opened) => {
      const block = { entry: span, offset: span.offset };
      const records = await readBlock(opened, block, span.interval, span.where);
      const inflatedBytes = records[0].key.buffer.byteLength;
      return { value: records, bytes: inflatedBytes + records.length * ENTRY_OVERHEAD };
    });
  }
  /** One part of the file, parsed: from the cache, or with a read its callers share. */
  async load(span, signal, parse) {
    signal?.throwIfAborted();
    const hit = this.cache.get(span.offset);
    if (hit !== void 0) {
      this.counters.cacheHits += 1;
      return hit;
    }
    return this.shared.join(span.offset, signal, async (shared) => {
      const { value, bytes } = await parse(this.openedFor(shared));
      this.cache.put(span.offset, value, bytes);
      return value;
    });
  }
  /** The open file as the format code takes it, with reads that end with `signal`. */
  openedFor(signal) {
    const read = (offset, length) => this.read(offset, length, signal);
    return { ...this.opened, source: { size: this.head.file.size, read } };
  }
  async read(offset, length, signal) {
    const end = offset + length;
    if (end <= this.head.bytes.length) return this.head.bytes.subarray(offset, end);
    return fetchRange(this.head.file, this.counters, signal, [offset, end - 1]);
  }
};
async function readHead(context, wholeBytes) {
  if (wholeBytes === null) return fetchHead(context, OPEN_WINDOW);
  const bytes = await fetchWhole(context, wholeBytes);
  return { bytes, file: { url: context.url, size: bytes.length, etag: null } };
}

// dist/indexed-file/format/rows.js
var ENCODER3 = new TextEncoder();
var ROW_DEPTH = MAX_PAYLOAD_DEPTH - 1;
var DECIMAL = /^-?[0-9]{1,40}(\.[0-9]{1,40})?$/;
var DATE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
var TIME = String.raw`([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9](\.[0-9]{1,9})?)?`;
var OFFSET = String.raw`(Z|[+-]([01][0-9]|2[0-3]):[0-5][0-9])`;
var DATETIME = new RegExp(`^([0-9]{4}-[0-9]{2}-[0-9]{2})T${TIME}${OFFSET}$`);
function daysInMonth(year, month) {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}
function isDate(text) {
  const match = DATE.exec(text);
  if (match === null) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}
function isDatetime(text) {
  const match = DATETIME.exec(text);
  return match !== null && isDate(match[1]);
}
function isDecimal(text) {
  return DECIMAL.test(text);
}
function fitsColumnType(type, value) {
  if (value === null || type === "json") return true;
  switch (type) {
    case "string":
      return typeof value === "string";
    case "int":
      return typeof value === "number" && Number.isSafeInteger(value);
    case "decimal":
      return typeof value === "string" && isDecimal(value);
    case "bool":
      return typeof value === "boolean";
    case "date":
      return typeof value === "string" && isDate(value);
    case "datetime":
      return typeof value === "string" && isDatetime(value);
  }
}
function isRowObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function checkRow(columns, value, where, fail) {
  if (!isRowObject(value)) throw fail(`${where}: a row must be an object`);
  const names = Object.keys(value);
  if (names.length !== columns.length) throw fail(`${where}: a row must have exactly the columns of the meta`);
  for (const column of columns) {
    if (!Object.hasOwn(value, column.name)) throw fail(`${where}: column "${column.name}" is missing`);
    if (!fitsColumnType(column.type, value[column.name])) {
      throw fail(`${where}: column "${column.name}" does not hold a ${column.type}`);
    }
  }
  return value;
}
function keyValue(component, row) {
  if (component.type === "geo") {
    const [lat, lng] = [row[component.lat], row[component.lng]];
    if (typeof lat !== "string" || typeof lng !== "string") throw invalidInput("a geo key needs both coordinates");
    return { lat, lng };
  }
  const value = row[component.name];
  if (typeof value !== "string" && typeof value !== "number")
    throw invalidInput(`key column "${component.name}" is null`);
  return value;
}
function rowKey(key, row) {
  return encodeKey(
    key,
    key.map((component) => keyValue(component, row)),
  );
}
function primaryKeyBytes(meta, row) {
  const columns = meta.columns ?? [];
  const key = (meta.primaryKey ?? []).map((name) => {
    const type = columns.find((c) => c.name === name)?.type;
    return type === "int" ? { name, type: "i64" } : { name, type: "string" };
  });
  return rowKey(key, row);
}
function columnsOf(meta) {
  if (meta.columns === void 0) throw invalidInput("a row payload needs meta.columns");
  return meta.columns;
}
function asDamaged(where, run) {
  try {
    return run();
  } catch (error) {
    if (error instanceof IndexedFileError) throw damaged(`${where}: ${error.message}`);
    throw error;
  }
}
function checkGroupOrder(meta, rows, where) {
  let previous = null;
  for (const row of rows) {
    const pk = asDamaged(where, () => primaryKeyBytes(meta, row));
    if (previous !== null && compareBytes(previous, pk) >= 0) throw damaged(`${where}: group rows out of order`);
    previous = pk;
  }
}
function checkAgreement(meta, rows, key, where) {
  for (const row of rows) {
    const computed = asDamaged(where, () => rowKey(meta.key, row));
    if (!equalBytes(computed, key)) throw damaged(`${where}: the key does not match its payload`);
  }
}
function checkRowPayload(meta, key, payload, where) {
  const columns = columnsOf(meta);
  const group = meta.payload === "row-json-group/1";
  const value = parseCanonicalJson(payload, where, group ? MAX_PAYLOAD_DEPTH : ROW_DEPTH);
  if (group && (!Array.isArray(value) || value.length === 0)) throw damaged(`${where}: a group must be a list of rows`);
  const items = group ? value : [value];
  const rows = items.map((item) => checkRow(columns, item, where, damaged));
  if (group) checkGroupOrder(meta, rows, where);
  checkAgreement(meta, rows, key, where);
  return rows;
}

// dist/indexed-file/key-prefix.js
function openStringPart(bytes) {
  return Array.from(bytes).flatMap((byte) => (byte === 0 ? [0, 255] : [byte]));
}
var STRING_END = [0, 1];
function partBytes(component, value) {
  return componentBytes(component, value, `key component "${component.name}"`);
}
function wholePart(component, value) {
  const bytes = partBytes(component, value);
  return component.type === "string" ? [...openStringPart(bytes), ...STRING_END] : Array.from(bytes);
}
function checkedPrefix(bytes) {
  if (bytes.length > MAX_KEY_BYTES) throw invalidArgument(`a key prefix is longer than ${MAX_KEY_BYTES} bytes`);
  return Uint8Array.from(bytes);
}
function leadingParts(spec, parts) {
  return parts.flatMap((value, i) => wholePart(spec[i], value));
}
function keyPrefix(spec, parts) {
  if (parts.length === spec.length) return encodeKey(spec, parts);
  return checkedPrefix(leadingParts(spec, parts));
}
function keyTextPrefix(spec, parts, text) {
  const component = spec[parts.length];
  if (component?.type !== "string") throw invalidArgument("startsWith needs a string key part after the prefix");
  const bytes = partBytes(component, text);
  if (spec.length === 1) return checkedPrefix(bytes);
  return checkedPrefix([...leadingParts(spec, parts), ...openStringPart(bytes)]);
}

// dist/indexed-file/key-range.js
var NO_BYTES = new Uint8Array(0);
var CURSOR_PREFIX = "k1.";
var CURSOR = /^k1\.([A-Za-z0-9_-]+)$/;
function checkParts(spec, parts, where) {
  if (!Array.isArray(parts)) throw invalidArgument(`${where} must be a list of key parts`);
  if (parts.length > spec.length) throw invalidArgument(`${where} has more parts than the key (${spec.length})`);
  if (parts.some((part) => part === null || part === void 0)) throw invalidArgument(`${where} has an empty part`);
}
function encoded(encode) {
  try {
    return encode();
  } catch (error) {
    throw publicError(error);
  }
}
function storedKey(spec, key) {
  const hasLength = key.length >= 1 && key.length <= MAX_KEY_BYTES;
  if (!hasLength || encodedKeyProblem(spec, key) !== null) throw invalidArgument("not an encoded key of this file");
  return new Uint8Array(key);
}
function fullKey(spec, key) {
  if (key instanceof Uint8Array) return storedKey(spec, key);
  checkParts(spec, key, "key");
  if (key.length < spec.length) throw invalidArgument(`key needs all ${spec.length} parts, got ${key.length}`);
  return encoded(() => encodeKey(spec, key));
}
function leadingBytes(spec, parts) {
  return encoded(() => keyPrefix(spec, parts));
}
function behindPrefix(prefix) {
  let length = prefix.length;
  while (length > 0 && prefix[length - 1] === 255) length -= 1;
  if (length === 0) return null;
  const out = prefix.slice(0, length);
  out[length - 1] += 1;
  return out;
}
function behindKey(key) {
  const out = new Uint8Array(key.length + 1);
  out.set(key);
  return out;
}
function later(a, b) {
  return compareBytes(a, b) >= 0 ? a : b;
}
function scanRange(spec, { from, to }) {
  if (from !== void 0) checkParts(spec, from, "from");
  if (to !== void 0) checkParts(spec, to, "to");
  return {
    low: from === void 0 ? NO_BYTES : leadingBytes(spec, from),
    // No parts name no key to end before.
    high: to === void 0 || to.length === 0 ? null : leadingBytes(spec, to),
  };
}
function prefixRange(spec, parts, options) {
  checkParts(spec, parts, "prefix");
  const { from, startsWith } = options;
  if (startsWith !== void 0) {
    if (from !== void 0) throw invalidArgument("from and startsWith do not go together");
    if (typeof startsWith !== "string") throw invalidArgument("startsWith must be text");
    const low = encoded(() => keyTextPrefix(spec, parts, startsWith));
    return { low, high: behindPrefix(low) };
  }
  const prefix = leadingBytes(spec, parts);
  const high = parts.length === spec.length ? behindKey(prefix) : behindPrefix(prefix);
  if (from === void 0) return { low: prefix, high };
  if (!Array.isArray(from)) throw invalidArgument("from must be a list of key parts");
  const bound = [...parts, ...from];
  checkParts(spec, bound, "from");
  return { low: leadingBytes(spec, bound), high };
}
function cursorBehind(key) {
  const text = btoa(String.fromCharCode(...key));
  return CURSOR_PREFIX + text.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function cursorKey(cursor) {
  const match = typeof cursor === "string" ? CURSOR.exec(cursor) : null;
  const invalid = invalidArgument("after is not a cursor of this reader");
  if (match === null) throw invalid;
  let text;
  try {
    text = atob(match[1].replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    throw invalid;
  }
  if (text.length < 1 || text.length > MAX_KEY_BYTES) throw invalid;
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}
function rangeAfter(range, after) {
  if (after === void 0) return range;
  return { low: later(range.low, behindKey(cursorKey(after))), high: range.high };
}
function isPast(range, key) {
  return range.high !== null && compareBytes(key, range.high) >= 0;
}

// dist/indexed-file/options.js
var MIB = 1048576;
var DEFAULT_PAGE_LIMIT = 100;
var MAX_PREFETCH_KEYS = 1e3;
var MAX_PARALLEL = 16;
function integer(value, fallback, min, name) {
  if (value === void 0) return fallback;
  if (!Number.isSafeInteger(value) || value < min) throw invalidArgument(`${name} must be an integer from ${min}`);
  return value;
}
function parallelReads(value) {
  const parallel = integer(value, 4, 1, "parallel");
  if (parallel > MAX_PARALLEL) throw invalidArgument(`parallel must be at most ${MAX_PARALLEL}`);
  return parallel;
}
function fileLimits(options) {
  const wholeBytes = integer(options.maxWholeBytes, 8 * MIB, 1, "maxWholeBytes");
  return {
    cacheBlocks: integer(options.cacheBlocks, 256, 1, "cacheBlocks"),
    cacheBytes: integer(options.cacheBytes, 32 * MIB, 1, "cacheBytes"),
    parallel: parallelReads(options.parallel),
    prefetchBudgetBytes: integer(options.prefetchBudgetBytes, 256 * 1024, 0, "prefetchBudgetBytes"),
    wholeBytes: options.whole === true ? wholeBytes : null,
  };
}
function pageLimit(limit) {
  return integer(limit, DEFAULT_PAGE_LIMIT, 1, "limit");
}
function readBudget(budget = {}) {
  return {
    requests: integer(budget.requests, 8, 0, "budget.requests"),
    bytes: integer(budget.bytes, MIB, 0, "budget.bytes"),
  };
}

// dist/indexed-file/page-read.js
var PageState = class {
  reads;
  request;
  records = [];
  requests = 0;
  bytes = 0;
  constructor(reads, request2) {
    this.reads = reads;
    this.request = request2;
  }
  get isFull() {
    return this.records.length >= this.request.limit;
  }
  /** Whether the page may go on to `span`; counts the read. Until it has its first record, a page always may. */
  admits(span) {
    if (this.isFull || (this.request.isOneBlock && this.records.length > 0)) return false;
    if (this.reads.isAtHand(span)) return true;
    const { budget } = this.request;
    const fits = this.requests + 1 <= budget.requests && this.bytes + span.size <= budget.bytes;
    if (!fits && this.records.length > 0) return false;
    this.requests += 1;
    this.bytes += span.size;
    return true;
  }
  end(complete) {
    return { records: this.records, complete };
  }
};
function firstIndex(items, range) {
  return Math.max(0, lastAtOrBelow(items, range.low));
}
function takeRecords(state, records, range) {
  for (const record of records) {
    if (compareBytes(record.key, range.low) < 0) continue;
    if (isPast(range, record.key)) return state.end(true);
    if (state.isFull) return state.end(false);
    state.records.push(record);
  }
  return null;
}
async function takeBlocks(reads, state, blocks, { range, signal }) {
  for (const block of blocks.slice(firstIndex(blocks, range))) {
    if (isPast(range, block.key)) return state.end(true);
    if (!state.admits(block)) return state.end(false);
    const end = takeRecords(state, await reads.records(block, signal), range);
    if (end !== null) return end;
  }
  return null;
}
async function readPage(reads, request2) {
  const { range, signal } = request2;
  signal?.throwIfAborted();
  const state = new PageState(reads, request2);
  if (isPast(range, range.low)) return state.end(true);
  for (const list of reads.lists.slice(firstIndex(reads.lists, range))) {
    if (isPast(range, list.key)) return state.end(true);
    if (state.isFull || (list.page !== null && !state.admits(list.page.span))) return state.end(false);
    const end = await takeBlocks(reads, state, await reads.blocks(list, signal), request2);
    if (end !== null) return end;
  }
  return state.end(true);
}

// dist/indexed-file/pages.js
function publicPage({ entries, next }) {
  const rows = entries.map((entry) => entry.value);
  return next === null ? { rows, complete: true, next } : { rows, complete: false, next };
}
async function* iterate(read, limit, signal) {
  let left = limit;
  let after;
  for (;;) {
    const { entries, next } = await read(after, left);
    signal?.throwIfAborted();
    for (const entry of entries) {
      yield entry;
      signal?.throwIfAborted();
    }
    if (left !== void 0) left -= entries.length;
    if (next === null || left === 0) return;
    after = next;
  }
}

// dist/indexed-file/limiter.js
var Limiter = class {
  max;
  running = 0;
  waiting = /* @__PURE__ */ new Set();
  constructor(max) {
    this.max = max;
  }
  async run(signal, task) {
    await this.turn(signal);
    try {
      return await task();
    } finally {
      this.release();
    }
  }
  async turn(signal) {
    signal?.throwIfAborted();
    if (this.running < this.max) {
      this.running += 1;
      return;
    }
    await new Promise((resolve, reject) => {
      const start = () => {
        signal?.removeEventListener("abort", leave);
        resolve();
      };
      const leave = () => {
        this.waiting.delete(start);
        reject(signal.reason);
      };
      this.waiting.add(start);
      signal?.addEventListener("abort", leave, { once: true });
    });
  }
  /** A waiting task takes over the place of the one that ended. */
  release() {
    const [next] = this.waiting;
    if (next === void 0) {
      this.running -= 1;
      return;
    }
    this.waiting.delete(next);
    next();
  }
};

// dist/indexed-file/prefetch.js
var silent = () => void 0;
var BudgetSpent = class extends Error {};
var Job = class {
  reads;
  limiter;
  left;
  signal;
  parts = /* @__PURE__ */ new Map();
  isSpent = false;
  constructor(reads, limiter, left, signal) {
    this.reads = reads;
    this.limiter = limiter;
    this.left = left;
    this.signal = signal;
  }
  /** False when no further read may start. */
  get isOpen() {
    return !this.isSpent && this.signal?.aborted !== true;
  }
  blocks(list) {
    if (list.page === null) return this.reads.blocks(list, this.signal);
    return this.once(list.page.span, () => this.reads.blocks(list, this.signal));
  }
  async block(span) {
    await this.once(span, async () => {
      if (!this.reads.isAtHand(span)) await this.reads.records(span, this.signal);
    });
  }
  /** The one read of `span` in this job, whatever became of it: a failed or dropped part is not read again. */
  once(span, load) {
    const known = this.parts.get(span.offset);
    if (known !== void 0) return known;
    const read = this.limiter.run(this.signal, () => {
      this.charge(span);
      return load();
    });
    this.parts.set(span.offset, read);
    return read;
  }
  /** Takes a read from the budget, in the turn that sends it. The first one that does not fit ends the job. */
  charge(span) {
    if (this.reads.isAtHand(span)) return;
    if (this.isSpent || span.size > this.left) {
      this.isSpent = true;
      throw new BudgetSpent();
    }
    this.left -= span.size;
  }
};
async function work(job, count, step) {
  const worker = async () => {
    while (job.isOpen && (await step())) {}
  };
  await Promise.all(Array.from({ length: count }, worker));
}
var Prefetcher = class {
  reads;
  parallel;
  budgetBytes;
  limiter;
  constructor(reads, parallel, budgetBytes) {
    this.reads = reads;
    this.parallel = parallel;
    this.budgetBytes = budgetBytes;
    this.limiter = new Limiter(parallel);
  }
  /** The blocks of these keys, in the order given. */
  async keys(keys, signal) {
    const job = this.job(signal);
    let next = 0;
    await work(job, Math.min(this.parallel, keys.length), async () => {
      const key = keys[next];
      next += 1;
      if (key === void 0) return false;
      await this.key(job, key).catch(silent);
      return true;
    });
  }
  /** The first blocks of a range. */
  async range(range, signal) {
    const job = this.job(signal);
    const blocks = this.blocksIn(job, range);
    await work(job, Math.min(this.parallel, this.reads.opened.header.blockCount), async () => {
      const next = await blocks.next().catch(silent);
      if (next === void 0 || next.done === true) return false;
      await job.block(next.value).catch(silent);
      return true;
    });
  }
  job(signal) {
    return new Job(this.reads, this.limiter, this.budgetBytes, signal);
  }
  async key(job, key) {
    const list = this.reads.lists[lastAtOrBelow(this.reads.lists, key)];
    if (list === void 0) return;
    const blocks = await job.blocks(list);
    const block = blocks[lastAtOrBelow(blocks, key)];
    if (block !== void 0) await job.block(block);
  }
  async *blocksIn(job, range) {
    if (isPast(range, range.low)) return;
    const { lists } = this.reads;
    for (const list of lists.slice(Math.max(0, lastAtOrBelow(lists, range.low)))) {
      if (isPast(range, list.key)) return;
      const blocks = await job.blocks(list);
      for (const block of blocks.slice(Math.max(0, lastAtOrBelow(blocks, range.low)))) {
        if (isPast(range, block.key)) return;
        yield block;
      }
    }
  }
};

// dist/indexed-file/reader.js
function metaOf({ opened }) {
  const { meta, header } = opened;
  return Object.freeze({
    tag: meta.tag,
    key: meta.key,
    payload: meta.payload,
    columns: meta.columns ?? null,
    primaryKey: meta.primaryKey ?? null,
    records: header.recordCount,
    bytes: header.fileSize,
  });
}
function isKeyList(target) {
  return Array.isArray(target);
}
var Reader = class {
  reads;
  meta;
  prefetcher;
  constructor(reads, limits) {
    this.reads = reads;
    this.meta = metaOf(reads);
    this.prefetcher = new Prefetcher(reads, limits.parallel, limits.prefetchBudgetBytes);
  }
  get stats() {
    return { ...this.reads.counters };
  }
  async get(lookup, options = {}) {
    const key = fullKey(this.meta.key, lookup);
    options.signal?.throwIfAborted();
    try {
      const record = await this.find(key, options.signal);
      return record === null ? null : this.valueOf(record);
    } catch (error) {
      throw publicError(error);
    }
  }
  async scan(options = {}) {
    return publicPage(await this.entryPage(scanRange(this.meta.key, options), options));
  }
  async prefix(parts, options = {}) {
    return publicPage(await this.entryPage(prefixRange(this.meta.key, parts, options), options));
  }
  async *scanEach(options = {}) {
    yield* this.each(scanRange(this.meta.key, options), options);
  }
  async *prefixEach(parts, options = {}) {
    yield* this.each(prefixRange(this.meta.key, parts, options), options);
  }
  async prefetch(target, options = {}) {
    if (isKeyList(target)) {
      if (target.length > MAX_PREFETCH_KEYS) throw invalidArgument(`prefetch takes ${MAX_PREFETCH_KEYS} keys at most`);
      const keys = target.map((key) => fullKey(this.meta.key, key));
      await this.prefetcher.keys(keys, options.signal);
      return;
    }
    await this.prefetcher.range(scanRange(this.meta.key, target), options.signal);
  }
  async find(key, signal) {
    const { lists } = this.reads;
    const list = lists[lastAtOrBelow(lists, key)];
    if (list === void 0) return null;
    const blocks = await this.reads.blocks(list, signal);
    const block = blocks[lastAtOrBelow(blocks, key)];
    if (block === void 0) return null;
    const records = await this.reads.records(block, signal);
    const record = records[lastAtOrBelow(records, key)];
    return record !== void 0 && equalBytes(record.key, key) ? record : null;
  }
  each(range, options) {
    const { limit, signal } = options;
    pageLimit(limit);
    const read = (after = options.after, left) => {
      const page = {};
      if (after !== void 0) page.after = after;
      if (left !== void 0) page.limit = left;
      if (signal !== void 0) page.signal = signal;
      return this.entryPage(range, page, true);
    };
    return iterate(read, limit, signal);
  }
  async entryPage(range, options, isOneBlock = false) {
    const { signal } = options;
    const bounds = { limit: pageLimit(options.limit), budget: readBudget(options.budget), isOneBlock };
    const request2 = { range: rangeAfter(range, options.after), signal, ...bounds };
    try {
      const { records, complete } = await readPage(this.reads, request2);
      const entries = records.map((record) => ({ encodedKey: record.key.slice(), value: this.valueOf(record) }));
      const last = records.at(-1);
      return { entries, next: complete || last === void 0 ? null : cursorBehind(last.key) };
    } catch (error) {
      throw publicError(error);
    }
  }
  /** A record's value, checked (its payload, and that it belongs to its key). Never shares memory with the cache. */
  valueOf(record) {
    const { meta } = this.reads.opened;
    if (meta.payload === "bytes") return record.payload.slice();
    const rows = checkRowPayload(meta, record.key, record.payload, "record");
    return meta.payload === "row-json-group/1" ? rows : rows[0];
  }
};
function absolute(url) {
  try {
    return new URL(url, globalThis.document?.baseURI ?? globalThis.location?.href).href;
  } catch {
    throw invalidArgument("url is not a URL");
  }
}
async function openIndexedFile(url, options = {}) {
  const limits = fileLimits(options);
  const { signal, accept } = options;
  if (accept !== void 0 && !Array.isArray(accept)) throw invalidArgument("accept must be a list of tags");
  const opening = { wholeBytes: limits.wholeBytes, ...(signal && { signal }), ...(accept && { accept }) };
  try {
    return new Reader(await FileReads.open(absolute(url), opening, limits), limits);
  } catch (error) {
    throw publicError(error);
  }
}

// dist/indexed-file/data-links.js
function dataLink(link) {
  return {
    name: link.getAttribute("data-file-name"),
    title: link.title,
    kind: link.getAttribute("data-file") ?? "",
    type: link.type,
    url: link.href,
  };
}
function dataLinks(block) {
  return Array.from(block.querySelectorAll("a[data-file][href]"), dataLink);
}
export { IndexedFileError2 as IndexedFileError, dataLinks, openIndexedFile };
