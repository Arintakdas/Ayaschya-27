import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { computeAuditEntryHash, signWithMlDsa, verifyWithMlDsa } from './pq-crypto';

export interface AuditInput {
  actorId?: string | null;
  actorRole?: Role | null;
  action: string;
  targetType?: string;
  targetId?: string;
  details: Record<string, unknown>;
}

const GENESIS_HASH = '0'.repeat(64);

export async function recordAuditEvent(input: AuditInput) {
  return csvDb.auditLog.append((prevHash) => {
    const detailsJson = JSON.stringify({
      actorId: input.actorId ?? null,
      actorRole: input.actorRole ?? null,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      details: input.details,
    });
    const entryHash = computeAuditEntryHash(prevHash, detailsJson);
    const mldsaSignature = signWithMlDsa(`${prevHash}:${entryHash}:${detailsJson}`);

    return {
      actorId: input.actorId ?? null,
      actorRole: input.actorRole ?? null,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      detailsJson,
      prevHash,
      entryHash,
      mldsaSignature,
    };
  });
}

export interface AuditVerifyResult {
  valid: boolean;
  checkedCount: number;
  brokenAtSeq?: number;
  reason?: string;
}

export function verifyAuditChainEntries(
  entries: Array<{
    seq: number;
    prevHash: string;
    entryHash: string;
    detailsJson: string;
    mldsaSignature: string;
  }>
): AuditVerifyResult {
  let expectedPrev = GENESIS_HASH;
  for (const entry of entries) {
    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        checkedCount: entries.length,
        brokenAtSeq: entry.seq,
        reason: 'prevHash mismatch',
      };
    }
    const recomputed = computeAuditEntryHash(entry.prevHash, entry.detailsJson);
    if (recomputed !== entry.entryHash) {
      return {
        valid: false,
        checkedCount: entries.length,
        brokenAtSeq: entry.seq,
        reason: 'entryHash mismatch',
      };
    }
    const sigOk = verifyWithMlDsa(
      `${entry.prevHash}:${entry.entryHash}:${entry.detailsJson}`,
      entry.mldsaSignature
    );
    if (!sigOk) {
      return {
        valid: false,
        checkedCount: entries.length,
        brokenAtSeq: entry.seq,
        reason: 'ML-DSA-65 signature invalid',
      };
    }
    expectedPrev = entry.entryHash;
  }
  return { valid: true, checkedCount: entries.length };
}
