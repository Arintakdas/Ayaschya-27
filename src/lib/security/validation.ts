import { z } from 'zod';

export const studentSignupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(8).max(20),
  college: z.string().trim().min(2).max(160),
  department: z.string().trim().min(2).max(80),
  year: z.string().trim().min(1).max(20),
  password: z.string().min(10).max(128),
  dpdpConsent: z.literal(true, {
    errorMap: () => ({ message: 'DPDP Act consent is required to register.' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  totpCode: z.string().trim().regex(/^\d{6}$/, '6-digit TOTP code required'),
});

export const gameUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  tagline: z.string().trim().min(2).max(160),
  summary: z.string().trim().min(10).max(400),
  details: z.string().trim().min(10).max(5000),
  venue: z.string().trim().max(160).nullable().optional(),
  time: z.string().trim().max(80).nullable().optional(),
  date: z.string().trim().max(80).nullable().optional(),
  organizersInfo: z.string().trim().max(500).nullable().optional(),
  winnerInfo: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  iconKey: z.string().trim().min(2).max(60),
  sort: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
  minTeamSize: z.number().int().min(1).max(10).default(1),
  maxTeamSize: z.number().int().min(1).max(10).default(1),
  entryFeePaise: z.number().int().min(0).max(1000000).default(0),
});

export const encryptedMessageSchema = z.object({
  recipientRole: z.enum(['ADMIN', 'MASTER']).default('ADMIN'),
  subjectCiphertext: z.string().min(16).max(20000),
  bodyCiphertext: z.string().min(16).max(100000),
  encapsulatedKey: z.string().min(16).max(20000),
  iv: z.string().min(16).max(2000),
  authTag: z.string().min(1).max(256),
  algorithm: z.literal('ML-KEM-768+X25519+AES-256-GCM'),
  attachmentMeta: z.string().max(4000).optional(),
});

export const masterApprovalCreateSchema = z.object({
  actionType: z.enum(['PAYOUT', 'REFUND_OVER_LIMIT', 'ROLE_CHANGE', 'SETTINGS_CHANGE']),
  amountPaise: z.number().int().min(0).optional(),
  targetUserId: z.string().optional(),
  payload: z.record(z.unknown()),
  reason: z.string().trim().min(5).max(500),
});
