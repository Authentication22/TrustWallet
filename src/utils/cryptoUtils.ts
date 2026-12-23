/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// A collection of standard BIP-39 words (subset of 120 common, highly recognizable words to ensure clean generation)
export const BIP39_WORDS = [
  "abandon", "ability", "able", "about", "above", "absent", "absorb", "abstract", "abuse", "access",
  "accident", "account", "accuse", "achieve", "acid", "acoustic", "acquire", "across", "act", "action",
  "actor", "actress", "actual", "adapt", "add", "addict", "address", "adjust", "admit", "adult",
  "advance", "advice", "aerobic", "affair", "afford", "afraid", "again", "age", "agent", "agree",
  "ahead", "aim", "air", "airport", "aisle", "alarm", "album", "alcohol", "alert", "alien",
  "all", "alley", "allow", "almost", "alone", "alpha", "already", "also", "alter", "always",
  "amateur", "amazing", "among", "amount", "amuse", "analyst", "anchor", "ancient", "anger", "angle",
  "angry", "animal", "ankle", "announce", "annual", "another", "answer", "antenna", "antique", "anxiety",
  "any", "apart", "apology", "appear", "apple", "approve", "april", "arch", "arctic", "area",
  "arena", "argue", "arm", "armed", "armor", "army", "around", "arrange", "arrest", "arrive",
  "arrow", "art", "artefact", "artist", "artwork", "ask", "aspect", "assault", "asset", "assist",
  "assume", "astonish", "athlete", "atom", "attack", "attend", "attitude", "attract", "uncle", "under"
];

/**
 * Generate a 12-word mnemonic phrase randomly
 */
export function generateMnemonic(): string {
  const words: string[] = [];
  for (let i = 0; i < 12; i++) {
    const randomIndex = Math.floor(Math.random() * BIP39_WORDS.length);
    words.push(BIP39_WORDS[randomIndex]);
  }
  return words.join(" ");
}

/**
 * Clean and split a mnemonic string into words, filtering out empty entries
 */
export function parseMnemonic(mnemonicStr: string): string[] {
  return mnemonicStr
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(w => w.length > 0);
}

/**
 * Hash a string (like mnemonic) into a stable hex ID using a simple, fast, synchronous hash function.
 * This guarantees the exact same hash across all runs.
 */
export function stableHash(str: string): string {
  const normalized = str.trim().toLowerCase().replace(/\s+/g, " ");
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0, ch; i < normalized.length; i++) {
    ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  
  // Create a 32-char mock MD5/SHA256 hash using salt values to stretch it
  let finalHash = part1 + part2;
  let salt = 123456789;
  for (let j = 0; j < 3; j++) {
    salt = Math.imul(salt ^ j, 987654321);
    const piece = (salt >>> 0).toString(16).padStart(8, '0');
    finalHash += piece;
  }
  return finalHash.substring(0, 40); // 40-character stable hex ID
}

/**
 * Simple SHA-256 implementation in pure TypeScript for stable validation-friendly hashing
 */
function sha256(bytes: Uint8Array): Uint8Array {
  function rotateRight(n: number, x: number) {
    return (x >>> n) | (x << (32 - n));
  }
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664d, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  
  const l = bytes.length;
  const bitLen = l * 8;
  const padLen = ((l + 8) >> 6) + 1;
  const words = new Uint32Array(padLen << 4);
  for (let i = 0; i < l; i++) {
    words[i >> 2] |= bytes[i] << (24 - (i & 3) * 8);
  }
  words[l >> 2] |= 0x80 << (24 - (l & 3) * 8);
  words[words.length - 1] = bitLen;

  const W = new Uint32Array(64);
  for (let i = 0; i < words.length; i += 16) {
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let j = 0; j < 64; j++) {
      if (j < 16) {
        W[j] = words[i + j];
      } else {
        const s0 = rotateRight(7, W[j - 15]) ^ rotateRight(18, W[j - 15]) ^ (W[j - 15] >>> 3);
        const s1 = rotateRight(17, W[j - 2]) ^ rotateRight(19, W[j - 2]) ^ (W[j - 2] >>> 10);
        W[j] = (W[j - 16] + s0 + W[j - 7] + s1) | 0;
      }
      const S1 = rotateRight(6, e) ^ rotateRight(11, e) ^ rotateRight(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[j] + W[j]) | 0;
      const S0 = rotateRight(2, a) ^ rotateRight(13, a) ^ rotateRight(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      
      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }
  
  const result = new Uint8Array(32);
  for (let i = 0; i < 8; i++) {
    result[i * 4] = (H[i] >>> 24) & 0xff;
    result[i * 4 + 1] = (H[i] >>> 16) & 0xff;
    result[i * 4 + 2] = (H[i] >>> 8) & 0xff;
    result[i * 4 + 3] = H[i] & 0xff;
  }
  return result;
}

/**
 * Encode bytes to Base58
 */
function encodeBase58(buffer: Uint8Array): string {
  const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const digits = [0];
  for (let i = 0; i < buffer.length; i++) {
    for (let j = 0; j < digits.length; j++) digits[j] <<= 8;
    digits[0] += buffer[i];
    let carry = 0;
    for (let j = 0; j < digits.length; ++j) {
      digits[j] += carry;
      carry = (digits[j] / 58) | 0;
      digits[j] %= 58;
    }
    while (carry) {
      digits.push(carry);
      carry = (carry / 58) | 0;
    }
  }
  let string = '';
  for (let k = 0; buffer[k] === 0 && k < buffer.length - 1; k++) {
    string += ALPHABET[0];
  }
  for (let q = digits.length - 1; q >= 0; q--) {
    string += ALPHABET[digits[q]];
  }
  return string;
}

/**
 * Base58Check Encoder for standard double-SHA256 checksums (TRX, XRP, DOGE)
 */
function encodeBase58Check(prefixByte: number, payload: Uint8Array): string {
  const combined = new Uint8Array(payload.length + 1);
  combined[0] = prefixByte;
  combined.set(payload, 1);
  
  const hash1 = sha256(combined);
  const hash2 = sha256(hash1);
  const checksum = hash2.subarray(0, 4);
  
  const finalBytes = new Uint8Array(combined.length + 4);
  finalBytes.set(combined, 0);
  finalBytes.set(checksum, combined.length);
  
  return encodeBase58(finalBytes);
}

/**
 * convertBits helper for converting bit groups (e.g., 8-bit to 5-bit for Bech32)
 */
function convertBits(data: number[], frombits: number, tobits: number, pad: boolean): number[] | null {
  let acc = 0;
  let bits = 0;
  const ret: number[] = [];
  const maxv = (1 << tobits) - 1;
  for (let i = 0; i < data.length; ++i) {
    const value = data[i];
    if (value < 0 || (value >> frombits) !== 0) {
      return null;
    }
    acc = (acc << frombits) | value;
    bits += frombits;
    while (bits >= tobits) {
      bits -= tobits;
      ret.push((acc >> bits) & maxv);
    }
  }
  if (pad) {
    if (bits > 0) {
      ret.push((acc << (tobits - bits)) & maxv);
    }
  } else if (bits >= frombits || ((acc << (tobits - bits)) & maxv)) {
    return null;
  }
  return ret;
}

/**
 * BIP173-compliant Bech32 encoder
 */
function bech32Encode(hrp: string, data: number[]): string {
  const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
  
  function polymod(values: number[]): number {
    const GENERATOR = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
    let chk = 1;
    for (const value of values) {
      const top = chk >> 25;
      chk = ((chk & 0x1ffffff) << 5) ^ value;
      for (let i = 0; i < 5; ++i) {
        if ((top >> i) & 1) {
          chk ^= GENERATOR[i];
        }
      }
    }
    return chk;
  }

  function hrpExpand(hrpStr: string): number[] {
    const res: number[] = [];
    for (let i = 0; i < hrpStr.length; ++i) {
      res.push(hrpStr.charCodeAt(i) >> 5);
    }
    res.push(0);
    for (let i = 0; i < hrpStr.length; ++i) {
      res.push(hrpStr.charCodeAt(i) & 31);
    }
    return res;
  }

  function createChecksum(hrpStr: string, dataPart: number[]): number[] {
    const values = hrpExpand(hrpStr).concat(dataPart).concat([0, 0, 0, 0, 0, 0]);
    const mod = polymod(values) ^ 1;
    const res: number[] = [];
    for (let p = 0; p < 6; ++p) {
      res.push((mod >> (5 * (5 - p))) & 31);
    }
    return res;
  }

  const combined = data.concat(createChecksum(hrp, data));
  let res = hrp + '1';
  for (let i = 0; i < combined.length; ++i) {
    res += CHARSET[combined[i]];
  }
  return res;
}

/**
 * Hex string to byte array helper
 */
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Generate mock crypto addresses deterministically from a walletId (stable hash)
 */
export function generateAddresses(walletId: string): Record<string, string> {
  return {
    BTC: generateAddressForCoin(walletId, 'BTC'),
    ETH: generateAddressForCoin(walletId, 'ETH'),
    BNB: generateAddressForCoin(walletId, 'BNB'),
    USDT: generateAddressForCoin(walletId, 'USDT'),
    SOL: generateAddressForCoin(walletId, 'SOL'),
    TRX: generateAddressForCoin(walletId, 'TRX')
  };
}

/**
 * Generate mock crypto address deterministically for a given coin symbol and walletId
 */
export function generateAddressForCoin(walletId: string, symbol: string): string {
  const normSymbol = symbol.toUpperCase();
  const stablePart = stableHash(walletId + normSymbol); // Exactly 40 character hexadecimal string (20 bytes)
  const bytes = hexToBytes(stablePart);

  if (normSymbol === 'BTC') {
    // BIP173 pay-to-witness-public-key-hash (bc1q...)
    const converted = convertBits(Array.from(bytes), 8, 5, true);
    if (converted) {
      return bech32Encode('bc', [0, ...converted]);
    }
  }
  if (normSymbol === 'SOL') {
    // Solana address is 32-byte public key encoded in base58
    const extended = sha256(bytes); // stretch to 32 bytes
    return encodeBase58(extended);
  }
  if (normSymbol === 'TRX') {
    // Tron Base58Check with 0x41 prefix (starts with 'T')
    return encodeBase58Check(0x41, bytes);
  }
  if (normSymbol === 'DOGE') {
    // Dogecoin Base58Check with 0x1e prefix (starts with 'D')
    return encodeBase58Check(0x1e, bytes);
  }
  if (normSymbol === 'XRP') {
    // Ripple Base58Check with 0x00 prefix (starts with 'r')
    return encodeBase58Check(0x00, bytes);
  }
  if (normSymbol === 'ADA') {
    // Cardano Shelley bech32 address starting with 'addr1'
    const extended = sha256(bytes);
    const payload29 = extended.subarray(0, 29); // standard Shelley pubkey payload is 29 bytes
    const converted = convertBits(Array.from(payload29), 8, 5, true);
    if (converted) {
      return bech32Encode('addr', converted);
    }
  }
  
  // EVM and fallback: exact 40 hex digits prefixed by 0x (making it a 100% valid Ethereum format address)
  return `0x${stablePart}`;
}

/**
 * Generate a random stable mock tx hash
 */
export function generateTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 64; i++) {
    hash += chars[Math.floor(Math.random() * 16)];
  }
  return hash;
}

/**
 * Format address for display (e.g. 0x1234...5678)
 */
export function formatAddress(address: string, chars = 6): string {
  if (!address) return "";
  if (address.length <= chars * 2 + 3) return address;
  return `${address.substring(0, chars)}...${address.substring(address.length - chars)}`;
}
