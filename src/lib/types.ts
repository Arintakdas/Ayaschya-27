export const Role = {
  STUDENT: 'STUDENT',
  ADMIN: 'ADMIN',
  MASTER: 'MASTER',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const PaymentStatus = {
  PENDING: 'PENDING',
  FREE: 'FREE',
  PAID: 'PAID',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  CASH: 'CASH',
  ONLINE: 'ONLINE',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const Wing = {
  GENERAL: 'GENERAL',
  FINANCE: 'FINANCE',
  GAMES: 'GAMES',
  CULTURAL: 'CULTURAL',
  CLASS_REP: 'CLASS_REP',
  DEVELOPER: 'DEVELOPER',
} as const;
export type Wing = (typeof Wing)[keyof typeof Wing];

export const ApprovalActionType = {
  PAYOUT: 'PAYOUT',
  REFUND_OVER_LIMIT: 'REFUND_OVER_LIMIT',
  ROLE_CHANGE: 'ROLE_CHANGE',
  SETTINGS_CHANGE: 'SETTINGS_CHANGE',
} as const;
export type ApprovalActionType =
  (typeof ApprovalActionType)[keyof typeof ApprovalActionType];

export const ApprovalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  EXECUTED: 'EXECUTED',
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  college: string | null;
  department: string | null;
  year: string | null;
  role: Role;
  passwordHash: string | null;
  emailVerified: string | null;
  emailVerifyToken: string | null;
  passwordResetToken: string | null;
  passwordResetExpiresAt: string | null;
  totpSecret: string | null;
  totpEnabled: boolean;
  dpdpConsentAt: string | null;
  dpdpConsentText: string | null;
  avatarUrl?: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionRecord {
  id: string;
  userId: string;
  role: Role;
  tokenHash: string;
  csrfToken: string;
  mfaVerified: boolean;
  webauthnVerified: boolean;
  expiresAt: string;
  rotatedFrom: string | null;
  ipHash: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface WebAuthnCredentialRecord {
  id: string;
  userId: string;
  credentialId: string;
  publicKeyBase64: string;
  counter: number;
  transports: string | null;
  deviceType: string | null;
  backedUp: boolean;
  label: string;
  createdAt: string;
}

export interface GameRecord {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  summary: string;
  details: string;
  venue: string | null;
  time: string | null;
  date: string | null;
  organizersInfo?: string | null;
  winnerInfo?: string | null;
  imageUrl?: string | null;
  iconKey: string;
  sort: number;
  active: boolean;
  minTeamSize: number;
  maxTeamSize: number;
  entryFeePaise: number;
  createdAt: string;
  updatedAt: string;
}

export interface RegistrationRecord {
  id: string;
  userId: string;
  gameId: string;
  teamId: string | null;
  ticketCode: string;
  mldsaSignature: string;
  paymentStatus: PaymentStatus;
  amountPaise: number;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  checkedInAt: string | null;
  checkedInBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  studentId: string;
  amountPaise: number;
  method: PaymentMethod | null;
  status: 'PENDING' | 'PAID';
  confirmedBy: string | null;
  confirmedAt: string | null;
  reference: string | null;
  receiptNo: string | null;
  idempotencyKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLogRecord {
  id: string;
  to: string;
  subject: string;
  template: string;
  paymentId: string | null;
  idempotencyKey: string | null;
  status: 'QUEUED' | 'SENT' | 'FAILED';
  attempts: number;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  registrationId: string | null;
  userId: string;
  type: string;
  amountPaise: number;
  currency: string;
  status: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ApprovalRequestRecord {
  id: string;
  actionType: ApprovalActionType;
  payload: string;
  amountPaise: number | null;
  targetUserId: string | null;
  requestedById: string;
  approvedById: string | null;
  status: ApprovalStatus;
  reason: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface EncryptedMessageRecord {
  id: string;
  senderId: string;
  recipientRole: Role;
  subjectCiphertext: string;
  bodyCiphertext: string;
  encapsulatedKey: string;
  iv: string;
  authTag: string;
  algorithm: string;
  attachmentMeta: string | null;
  createdAt: string;
}

export interface OrganizerRecord {
  id: string;
  name: string;
  roleTitle: string;
  wing: Wing;
  className: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  imageUrl: string | null;
  linkedinUrl: string | null;
  sort: number;
  active: boolean;
}

export interface SponsorRecord {
  id: string;
  name: string;
  tier: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  sort: number;
  active: boolean;
}

export interface GalleryItemRecord {
  id: string;
  title: string;
  caption: string;
  category: string;
  imageUrl: string;
  altText: string;
  sort: number;
  active: boolean;
  createdAt: string;
}

export interface SiteSettingRecord {
  key: string;
  value: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  id: string;
  seq: number;
  actorId: string | null;
  actorRole: Role | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  detailsJson: string;
  prevHash: string;
  entryHash: string;
  mldsaSignature: string;
  createdAt: string;
}

export interface DpdpRequestRecord {
  id: string;
  userId: string;
  type: string;
  status: string;
  createdAt: string;
}
