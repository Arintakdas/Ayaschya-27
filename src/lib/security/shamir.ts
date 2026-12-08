import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

// GF(256) arithmetic with AES irreducible polynomial x^8 + x^4 + x^3 + x + 1 (0x11b)
function gfAdd(a: number, b: number): number {
  return a ^ b;
}

function gfMul(a: number, b: number): number {
  let p = 0;
  let aa = a;
  let bb = b;
  for (let i = 0; i < 8; i++) {
    if ((bb & 1) !== 0) {
      p ^= aa;
    }
    const hiBit = aa & 0x80;
    aa = (aa << 1) & 0xff;
    if (hiBit !== 0) {
      aa ^= 0x1b;
    }
    bb >>= 1;
  }
  return p;
}

function gfPow(base: number, exp: number): number {
  let res = 1;
  let b = base;
  let e = exp;
  while (e > 0) {
    if (e & 1) res = gfMul(res, b);
    b = gfMul(b, b);
    e >>= 1;
  }
  return res;
}

function gfInv(a: number): number {
  if (a === 0) throw new Error('Division by zero in GF(256)');
  return gfPow(a, 254);
}

function evalPoly(coeffs: Uint8Array, x: number): number {
  let result = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    result = gfAdd(gfMul(result, x), coeffs[i]);
  }
  return result;
}

/**
 * Split a secret into `totalShares` using Shamir's Secret Sharing (t-of-n).
 * Default: 2-of-3 for Master Launch-Key Vault recovery.
 */
export function splitSecret(
  secret: Uint8Array,
  threshold = 2,
  totalShares = 3
): string[] {
  if (threshold < 2 || threshold > totalShares || totalShares > 255) {
    throw new Error('Invalid Shamir threshold/share count');
  }
  if (secret.length === 0) {
    throw new Error('Secret cannot be empty');
  }

  const shares: Uint8Array[] = Array.from(
    { length: totalShares },
    () => new Uint8Array(secret.length)
  );

  for (let byteIdx = 0; byteIdx < secret.length; byteIdx++) {
    const coeffs = new Uint8Array(threshold);
    coeffs[0] = secret[byteIdx];
    const rand = globalThis.crypto.getRandomValues(new Uint8Array(threshold - 1));
    coeffs.set(rand, 1);

    for (let s = 0; s < totalShares; s++) {
      const x = s + 1;
      shares[s][byteIdx] = evalPoly(coeffs, x);
    }
  }

  return shares.map((data, idx) => `v1:${idx + 1}:${bytesToHex(data)}`);
}

export function combineShares(encodedShares: string[]): Uint8Array {
  if (encodedShares.length < 2) {
    throw new Error('At least 2 shares are required');
  }

  const parsed = encodedShares.map((s) => {
    const parts = s.trim().split(':');
    if (parts.length !== 3 || parts[0] !== 'v1') {
      throw new Error('Invalid Shamir share format');
    }
    const x = Number.parseInt(parts[1], 10);
    if (!Number.isInteger(x) || x < 1 || x > 255) {
      throw new Error('Invalid Shamir share index');
    }
    return { x, data: hexToBytes(parts[2]) };
  });

  const len = parsed[0].data.length;
  if (parsed.some((p) => p.data.length !== len)) {
    throw new Error('Share lengths do not match');
  }

  const seenX = new Set(parsed.map((p) => p.x));
  if (seenX.size !== parsed.length) {
    throw new Error('Duplicate share indices provided');
  }

  const secret = new Uint8Array(len);

  for (let byteIdx = 0; byteIdx < len; byteIdx++) {
    let val = 0;
    for (let i = 0; i < parsed.length; i++) {
      const xi = parsed[i].x;
      const yi = parsed[i].data[byteIdx];
      let li = 1;
      for (let j = 0; j < parsed.length; j++) {
        if (i === j) continue;
        const xj = parsed[j].x;
        // L_i(0) = prod_{j != i} xj / (xj ^ xi)
        li = gfMul(li, gfMul(xj, gfInv(gfAdd(xj, xi))));
      }
      val = gfAdd(val, gfMul(yi, li));
    }
    secret[byteIdx] = val;
  }

  return secret;
}
