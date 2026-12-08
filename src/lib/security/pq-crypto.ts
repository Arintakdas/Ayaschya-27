import { ml_dsa65 } from '@noble/post-quantum/ml-dsa';
import { ml_kem768 } from '@noble/post-quantum/ml-kem';
import { x25519 } from '@noble/curves/ed25519';
import { hkdf } from '@noble/hashes/hkdf';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';

const DEFAULT_DEV_SEED =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

function getMlDsaSeed(): Uint8Array {
  const hex = process.env.MLDSA_SIGNING_SEED || DEFAULT_DEV_SEED;
  const clean = hex.trim();
  if (clean.length !== 64) {
    throw new Error('MLDSA_SIGNING_SEED must be a 32-byte (64-char) hex string');
  }
  return hexToBytes(clean);
}

let cachedDsaKeys: { publicKey: Uint8Array; secretKey: Uint8Array } | null = null;

export function getPlatformMlDsaKeys() {
  if (!cachedDsaKeys) {
    cachedDsaKeys = ml_dsa65.keygen(getMlDsaSeed());
  }
  return cachedDsaKeys;
}

export function signWithMlDsa(message: string): string {
  const { secretKey } = getPlatformMlDsaKeys();
  const sig = ml_dsa65.sign(secretKey, utf8ToBytes(message));
  return bytesToHex(sig);
}

export function verifyWithMlDsa(message: string, signatureHex: string): boolean {
  try {
    const { publicKey } = getPlatformMlDsaKeys();
    return ml_dsa65.verify(publicKey, utf8ToBytes(message), hexToBytes(signatureHex));
  } catch {
    return false;
  }
}

export function computeAuditEntryHash(prevHash: string, detailsCanonical: string): string {
  return bytesToHex(sha256(utf8ToBytes(`${prevHash}|${detailsCanonical}`)));
}

export interface HybridPublicKeyBundle {
  mlKemPublicKeyHex: string;
  x25519PublicKeyHex: string;
}

export interface HybridKeypairBundle extends HybridPublicKeyBundle {
  mlKemSecretKeyHex: string;
  x25519SecretKeyHex: string;
}

export function generateHybridOrganiserKeypair(): HybridKeypairBundle {
  const mlKemKeys = ml_kem768.keygen();
  const x25519Priv = x25519.utils.randomPrivateKey();
  const x25519Pub = x25519.getPublicKey(x25519Priv);
  return {
    mlKemPublicKeyHex: bytesToHex(mlKemKeys.publicKey),
    mlKemSecretKeyHex: bytesToHex(mlKemKeys.secretKey),
    x25519PublicKeyHex: bytesToHex(x25519Pub),
    x25519SecretKeyHex: bytesToHex(x25519Priv),
  };
}

export interface HybridEncryptedPayload {
  subjectCiphertext: string;
  bodyCiphertext: string;
  encapsulatedKey: string; // JSON: { kemCiphertextHex, ephemeralX25519PubHex }
  iv: string; // hex 12 bytes
  authTag: string; // combined/metadata tag
  algorithm: 'ML-KEM-768+X25519+AES-256-GCM';
}

function getSubtleCrypto(): SubtleCrypto {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    return globalThis.crypto.subtle;
  }
  throw new Error('WebCrypto SubtleCrypto is unavailable in this runtime');
}

function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

function deriveHybridAesKeyBytes(
  kemSharedSecret: Uint8Array,
  x25519SharedSecret: Uint8Array
): Uint8Array {
  const ikm = concatBytes(kemSharedSecret, x25519SharedSecret);
  const info = utf8ToBytes('ayaschya27-e2e-hybrid-v1');
  return hkdf(sha256, ikm, undefined, info, 32);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/**
 * Browser & Node compatible hybrid post-quantum E2E encryption:
 * ML-KEM-768 (FIPS 203) + X25519 -> HKDF-SHA256 -> AES-256-GCM.
 */
export async function hybridEncryptMessage(
  recipient: HybridPublicKeyBundle,
  subject: string,
  body: string
): Promise<HybridEncryptedPayload> {
  const subtle = getSubtleCrypto();
  const { cipherText: kemCt, sharedSecret: kemSs } = ml_kem768.encapsulate(
    hexToBytes(recipient.mlKemPublicKeyHex)
  );

  const ephPriv = x25519.utils.randomPrivateKey();
  const ephPub = x25519.getPublicKey(ephPriv);
  const xSs = x25519.getSharedSecret(ephPriv, hexToBytes(recipient.x25519PublicKeyHex));

  const aesKeyBytes = deriveHybridAesKeyBytes(kemSs, xSs);
  const cryptoKey = await subtle.importKey(
    'raw',
    toArrayBuffer(aesKeyBytes),
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );

  const ivSubject = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ivBody = globalThis.crypto.getRandomValues(new Uint8Array(12));

  const subjectEnc = new Uint8Array(
    await subtle.encrypt({ name: 'AES-GCM', iv: ivSubject }, cryptoKey, toArrayBuffer(utf8ToBytes(subject)))
  );
  const bodyEnc = new Uint8Array(
    await subtle.encrypt({ name: 'AES-GCM', iv: ivBody }, cryptoKey, toArrayBuffer(utf8ToBytes(body)))
  );

  return {
    subjectCiphertext: bytesToHex(subjectEnc),
    bodyCiphertext: bytesToHex(bodyEnc),
    encapsulatedKey: JSON.stringify({
      kemCiphertextHex: bytesToHex(kemCt),
      ephemeralX25519PubHex: bytesToHex(ephPub),
    }),
    iv: JSON.stringify({
      subjectIvHex: bytesToHex(ivSubject),
      bodyIvHex: bytesToHex(ivBody),
    }),
    authTag: 'embedded-in-gcm-ciphertext',
    algorithm: 'ML-KEM-768+X25519+AES-256-GCM',
  };
}

export async function hybridDecryptMessage(
  recipientSecrets: { mlKemSecretKeyHex: string; x25519SecretKeyHex: string },
  payload: HybridEncryptedPayload
): Promise<{ subject: string; body: string }> {
  const subtle = getSubtleCrypto();
  const { kemCiphertextHex, ephemeralX25519PubHex } = JSON.parse(payload.encapsulatedKey) as {
    kemCiphertextHex: string;
    ephemeralX25519PubHex: string;
  };
  const { subjectIvHex, bodyIvHex } = JSON.parse(payload.iv) as {
    subjectIvHex: string;
    bodyIvHex: string;
  };

  const kemSs = ml_kem768.decapsulate(
    hexToBytes(kemCiphertextHex),
    hexToBytes(recipientSecrets.mlKemSecretKeyHex)
  );
  const xSs = x25519.getSharedSecret(
    hexToBytes(recipientSecrets.x25519SecretKeyHex),
    hexToBytes(ephemeralX25519PubHex)
  );

  const aesKeyBytes = deriveHybridAesKeyBytes(kemSs, xSs);
  const cryptoKey = await subtle.importKey(
    'raw',
    aesKeyBytes.buffer.slice(aesKeyBytes.byteOffset, aesKeyBytes.byteOffset + aesKeyBytes.byteLength) as ArrayBuffer,
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  );

  const subjectBytes = new Uint8Array(
    await subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(hexToBytes(subjectIvHex)) },
      cryptoKey,
      toArrayBuffer(hexToBytes(payload.subjectCiphertext))
    )
  );
  const bodyBytes = new Uint8Array(
    await subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(hexToBytes(bodyIvHex)) },
      cryptoKey,
      toArrayBuffer(hexToBytes(payload.bodyCiphertext))
    )
  );

  const decoder = new TextDecoder();
  return {
    subject: decoder.decode(subjectBytes),
    body: decoder.decode(bodyBytes),
  };
}
