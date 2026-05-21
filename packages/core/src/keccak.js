const MASK_64 = (1n << 64n) - 1n;
const RATE_BYTES = 136;
const ROUND_CONSTANTS = [
  0x0000000000000001n,
  0x0000000000008082n,
  0x800000000000808an,
  0x8000000080008000n,
  0x000000000000808bn,
  0x0000000080000001n,
  0x8000000080008081n,
  0x8000000000008009n,
  0x000000000000008an,
  0x0000000000000088n,
  0x0000000080008009n,
  0x000000008000000an,
  0x000000008000808bn,
  0x800000000000008bn,
  0x8000000000008089n,
  0x8000000000008003n,
  0x8000000000008002n,
  0x8000000000000080n,
  0x000000000000800an,
  0x800000008000000an,
  0x8000000080008081n,
  0x8000000000008080n,
  0x0000000080000001n,
  0x8000000080008008n
];

const ROTATION_OFFSETS = [
  [0, 36, 3, 41, 18],
  [1, 44, 10, 45, 2],
  [62, 6, 43, 15, 61],
  [28, 55, 25, 21, 56],
  [27, 20, 39, 8, 14]
];

export function keccak256(input) {
  const bytes = normalizeBytes(input);
  const state = Array.from({ length: 25 }, () => 0n);
  let offset = 0;

  while (offset + RATE_BYTES <= bytes.length) {
    absorbBlock(state, bytes.subarray(offset, offset + RATE_BYTES));
    offset += RATE_BYTES;
  }

  const finalBlock = new Uint8Array(RATE_BYTES);
  finalBlock.set(bytes.subarray(offset));
  finalBlock[bytes.length - offset] ^= 0x01;
  finalBlock[RATE_BYTES - 1] ^= 0x80;
  absorbBlock(state, finalBlock);

  const output = new Uint8Array(32);
  for (let index = 0; index < output.length; index += 1) {
    const lane = state[Math.floor(index / 8)];
    output[index] = Number((lane >> BigInt(8 * (index % 8))) & 0xffn);
  }

  return bytesToHex(output);
}

export function bytesToHex(bytes) {
  return `0x${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export function hexToBytes(hex) {
  if (typeof hex !== "string" || !/^0x(?:[0-9a-fA-F]{2})*$/.test(hex)) {
    throw new Error(`Invalid hex bytes: ${hex}`);
  }

  const bytes = new Uint8Array((hex.length - 2) / 2);

  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(2 + index * 2, 4 + index * 2), 16);
  }

  return bytes;
}

export function concatBytes(chunks) {
  const totalLength = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const output = new Uint8Array(totalLength);
  let offset = 0;

  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }

  return output;
}

export function utf8Bytes(value) {
  return new TextEncoder().encode(value);
}

function normalizeBytes(input) {
  if (typeof input === "string") {
    return input.startsWith("0x") ? hexToBytes(input) : utf8Bytes(input);
  }

  if (input instanceof Uint8Array) {
    return input;
  }

  throw new TypeError("keccak256 input must be a string or Uint8Array");
}

function absorbBlock(state, block) {
  for (let index = 0; index < RATE_BYTES; index += 1) {
    state[Math.floor(index / 8)] ^= BigInt(block[index]) << BigInt(8 * (index % 8));
  }

  keccakF1600(state);
}

function keccakF1600(state) {
  for (const roundConstant of ROUND_CONSTANTS) {
    const columnParity = Array.from({ length: 5 }, () => 0n);
    const theta = Array.from({ length: 5 }, () => 0n);
    const rotated = Array.from({ length: 25 }, () => 0n);

    for (let x = 0; x < 5; x += 1) {
      columnParity[x] =
        state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20];
    }

    for (let x = 0; x < 5; x += 1) {
      theta[x] = columnParity[(x + 4) % 5] ^ rotateLeft64(columnParity[(x + 1) % 5], 1);
    }

    for (let x = 0; x < 5; x += 1) {
      for (let y = 0; y < 5; y += 1) {
        state[x + 5 * y] = (state[x + 5 * y] ^ theta[x]) & MASK_64;
      }
    }

    for (let x = 0; x < 5; x += 1) {
      for (let y = 0; y < 5; y += 1) {
        rotated[y + 5 * ((2 * x + 3 * y) % 5)] = rotateLeft64(
          state[x + 5 * y],
          ROTATION_OFFSETS[x][y]
        );
      }
    }

    for (let x = 0; x < 5; x += 1) {
      for (let y = 0; y < 5; y += 1) {
        state[x + 5 * y] =
          (rotated[x + 5 * y] ^
            ((~rotated[((x + 1) % 5) + 5 * y] & MASK_64) &
              rotated[((x + 2) % 5) + 5 * y])) &
          MASK_64;
      }
    }

    state[0] = (state[0] ^ roundConstant) & MASK_64;
  }
}

function rotateLeft64(value, shift) {
  if (shift === 0) {
    return value & MASK_64;
  }

  const bigShift = BigInt(shift);
  return ((value << bigShift) | (value >> (64n - bigShift))) & MASK_64;
}

