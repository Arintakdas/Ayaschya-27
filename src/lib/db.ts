import { generateId, mutateCsvTable, readCsvTable } from './csv-db';
import {
  ApprovalActionType,
  ApprovalRequestRecord,
  ApprovalStatus,
  AuditLogRecord,
  DpdpRequestRecord,
  EmailLogRecord,
  EncryptedMessageRecord,
  GalleryItemRecord,
  GameRecord,
  OrganizerRecord,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  RegistrationRecord,
  Role,
  SessionRecord,
  SiteSettingRecord,
  SponsorRecord,
  TransactionRecord,
  UserRecord,
  WebAuthnCredentialRecord,
  Wing,
} from './types';

export const CSV_HEADERS = {
  users: [
    'id', 'email', 'name', 'phone', 'college', 'department', 'year', 'role',
    'passwordHash', 'emailVerified', 'emailVerifyToken', 'passwordResetToken',
    'passwordResetExpiresAt', 'totpSecret', 'totpEnabled',
    'dpdpConsentAt', 'dpdpConsentText', 'deletedAt', 'createdAt', 'updatedAt', 'avatarUrl',
  ],
  sessions: [
    'id', 'userId', 'role', 'tokenHash', 'csrfToken', 'mfaVerified',
    'webauthnVerified', 'expiresAt', 'rotatedFrom', 'ipHash', 'userAgent', 'createdAt',
  ],
  webauthn_credentials: [
    'id', 'userId', 'credentialId', 'publicKeyBase64', 'counter',
    'transports', 'deviceType', 'backedUp', 'label', 'createdAt',
  ],
  games: [
    'id', 'name', 'slug', 'tagline', 'summary', 'details', 'venue', 'time', 'date',
    'organizersInfo', 'winnerInfo', 'imageUrl', 'iconKey', 'sort', 'active', 'minTeamSize', 'maxTeamSize',
    'entryFeePaise', 'createdAt', 'updatedAt',
  ],
  registrations: [
    'id', 'userId', 'gameId', 'teamId', 'ticketCode', 'mldsaSignature',
    'paymentStatus', 'amountPaise', 'razorpayOrderId', 'razorpayPaymentId',
    'checkedInAt', 'checkedInBy', 'createdAt', 'updatedAt',
  ],
  payments: [
    'id', 'studentId', 'amountPaise', 'method', 'status', 'confirmedBy',
    'confirmedAt', 'reference', 'receiptNo', 'idempotencyKey', 'createdAt', 'updatedAt',
  ],
  email_logs: [
    'id', 'to', 'subject', 'template', 'paymentId', 'idempotencyKey',
    'status', 'attempts', 'lastError', 'sentAt', 'createdAt',
  ],
  transactions: [
    'id', 'registrationId', 'userId', 'type', 'amountPaise', 'currency',
    'status', 'razorpayOrderId', 'razorpayPaymentId', 'notes', 'createdAt',
  ],
  approvals: [
    'id', 'actionType', 'payload', 'amountPaise', 'targetUserId',
    'requestedById', 'approvedById', 'status', 'reason', 'expiresAt',
    'createdAt', 'updatedAt',
  ],
  encrypted_messages: [
    'id', 'senderId', 'recipientRole', 'subjectCiphertext', 'bodyCiphertext',
    'encapsulatedKey', 'iv', 'authTag', 'algorithm', 'attachmentMeta', 'createdAt',
  ],
  organizers: [
    'id', 'name', 'roleTitle', 'wing', 'className', 'phone', 'whatsapp',
    'email', 'imageUrl', 'linkedinUrl', 'sort', 'active',
  ],
  sponsors: [
    'id', 'name', 'tier', 'logoUrl', 'websiteUrl', 'sort', 'active',
  ],
  gallery: [
    'id', 'title', 'caption', 'category', 'imageUrl', 'altText', 'sort', 'active', 'createdAt',
  ],
  settings: ['key', 'value', 'updatedAt'],
  audit_log: [
    'id', 'seq', 'actorId', 'actorRole', 'action', 'targetType', 'targetId',
    'detailsJson', 'prevHash', 'entryHash', 'mldsaSignature', 'createdAt',
  ],
  dpdp_requests: ['id', 'userId', 'type', 'status', 'createdAt'],
};

const nullable = (v: string | undefined): string | null => (v && v.length > 0 ? v : null);
const toBool = (v: string | undefined): boolean => v === 'true';
const toInt = (v: string | undefined, fallback = 0): number => {
  const n = Number.parseInt(v || '', 10);
  return Number.isNaN(n) ? fallback : n;
};

function mapUser(r: Record<string, string>): UserRecord {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    phone: nullable(r.phone),
    college: nullable(r.college),
    department: nullable(r.department),
    year: nullable(r.year),
    role: (r.role || Role.STUDENT) as Role,
    passwordHash: nullable(r.passwordHash),
    emailVerified: nullable(r.emailVerified),
    emailVerifyToken: nullable(r.emailVerifyToken),
    passwordResetToken: nullable(r.passwordResetToken),
    passwordResetExpiresAt: nullable(r.passwordResetExpiresAt),
    totpSecret: nullable(r.totpSecret),
    totpEnabled: toBool(r.totpEnabled),
    dpdpConsentAt: nullable(r.dpdpConsentAt),
    dpdpConsentText: nullable(r.dpdpConsentText),
    avatarUrl: nullable(r.avatarUrl),
    deletedAt: nullable(r.deletedAt),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function mapSession(r: Record<string, string>): SessionRecord {
  return {
    id: r.id,
    userId: r.userId,
    role: r.role as Role,
    tokenHash: r.tokenHash,
    csrfToken: r.csrfToken,
    mfaVerified: toBool(r.mfaVerified),
    webauthnVerified: toBool(r.webauthnVerified),
    expiresAt: r.expiresAt,
    rotatedFrom: nullable(r.rotatedFrom),
    ipHash: nullable(r.ipHash),
    userAgent: nullable(r.userAgent),
    createdAt: r.createdAt,
  };
}

function mapGame(r: Record<string, string>): GameRecord {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    tagline: r.tagline,
    summary: r.summary,
    details: r.details,
    venue: nullable(r.venue),
    time: nullable(r.time),
    date: nullable(r.date),
    organizersInfo: nullable(r.organizersInfo),
    winnerInfo: nullable(r.winnerInfo),
    imageUrl: nullable(r.imageUrl),
    iconKey: r.iconKey,
    sort: toInt(r.sort, 0),
    active: r.active !== 'false',
    minTeamSize: toInt(r.minTeamSize, 1),
    maxTeamSize: toInt(r.maxTeamSize, 1),
    entryFeePaise: toInt(r.entryFeePaise, 0),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function mapRegistration(r: Record<string, string>): RegistrationRecord {
  return {
    id: r.id,
    userId: r.userId,
    gameId: r.gameId,
    teamId: nullable(r.teamId),
    ticketCode: r.ticketCode,
    mldsaSignature: r.mldsaSignature,
    paymentStatus: (r.paymentStatus || PaymentStatus.PENDING) as PaymentStatus,
    amountPaise: toInt(r.amountPaise, 0),
    razorpayOrderId: nullable(r.razorpayOrderId),
    razorpayPaymentId: nullable(r.razorpayPaymentId),
    checkedInAt: nullable(r.checkedInAt),
    checkedInBy: nullable(r.checkedInBy),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function mapPayment(r: Record<string, string>): PaymentRecord {
  return {
    id: r.id,
    studentId: r.studentId,
    amountPaise: toInt(r.amountPaise, 0),
    method: nullable(r.method) as PaymentMethod | null,
    status: (r.status === 'PAID' ? 'PAID' : 'PENDING'),
    confirmedBy: nullable(r.confirmedBy),
    confirmedAt: nullable(r.confirmedAt),
    reference: nullable(r.reference),
    receiptNo: nullable(r.receiptNo),
    idempotencyKey: nullable(r.idempotencyKey),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function mapEmailLog(r: Record<string, string>): EmailLogRecord {
  return {
    id: r.id,
    to: r.to,
    subject: r.subject,
    template: r.template,
    paymentId: nullable(r.paymentId),
    idempotencyKey: nullable(r.idempotencyKey),
    status: (r.status === 'SENT' || r.status === 'FAILED' ? r.status : 'QUEUED'),
    attempts: toInt(r.attempts, 0),
    lastError: nullable(r.lastError),
    sentAt: nullable(r.sentAt),
    createdAt: r.createdAt,
  };
}

function mapOrganizer(r: Record<string, string>): OrganizerRecord {
  return {
    id: r.id,
    name: r.name,
    roleTitle: r.roleTitle,
    wing: r.wing as Wing,
    className: nullable(r.className),
    phone: nullable(r.phone),
    whatsapp: nullable(r.whatsapp),
    email: nullable(r.email),
    imageUrl: nullable(r.imageUrl),
    linkedinUrl: nullable(r.linkedinUrl),
    sort: toInt(r.sort, 0),
    active: r.active !== 'false',
  };
}

function mapSponsor(r: Record<string, string>): SponsorRecord {
  return {
    id: r.id,
    name: r.name,
    tier: r.tier,
    logoUrl: nullable(r.logoUrl),
    websiteUrl: nullable(r.websiteUrl),
    sort: toInt(r.sort, 0),
    active: r.active !== 'false',
  };
}

function mapApproval(r: Record<string, string>): ApprovalRequestRecord {
  return {
    id: r.id,
    actionType: r.actionType as ApprovalActionType,
    payload: r.payload,
    amountPaise: r.amountPaise ? toInt(r.amountPaise, 0) : null,
    targetUserId: nullable(r.targetUserId),
    requestedById: r.requestedById,
    approvedById: nullable(r.approvedById),
    status: r.status as ApprovalStatus,
    reason: r.reason,
    expiresAt: r.expiresAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function mapAudit(r: Record<string, string>): AuditLogRecord {
  return {
    id: r.id,
    seq: toInt(r.seq, 0),
    actorId: nullable(r.actorId),
    actorRole: nullable(r.actorRole) as Role | null,
    action: r.action,
    targetType: nullable(r.targetType),
    targetId: nullable(r.targetId),
    detailsJson: r.detailsJson,
    prevHash: r.prevHash,
    entryHash: r.entryHash,
    mldsaSignature: r.mldsaSignature,
    createdAt: r.createdAt,
  };
}

export const csvDb = {
  users: {
    async listStudents(): Promise<UserRecord[]> {
      const rows = await readCsvTable('users', CSV_HEADERS.users);
      return rows
        .map(mapUser)
        .filter((u) => u.role === Role.STUDENT && !u.deletedAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async findByEmail(email: string, bypassCache = false): Promise<UserRecord | null> {
      const needle = email.trim().toLowerCase();
      if (!needle) return null;
      const rows = await readCsvTable('users', CSV_HEADERS.users, bypassCache);
      const found = rows.find((r) => (r.email || '').trim().toLowerCase() === needle);
      return found ? mapUser(found) : null;
    },
    async findAdminOrMasterByIdentifier(identifier: string): Promise<UserRecord | null> {
      const needle = identifier.trim().toLowerCase();
      if (!needle) return null;
      const rows = await readCsvTable('users', CSV_HEADERS.users);
      const found = rows
        .map(mapUser)
        .find(
          (u) =>
            !u.deletedAt &&
            (u.role === Role.ADMIN || u.role === Role.MASTER) &&
            (u.name.trim().toLowerCase() === needle || u.email.trim().toLowerCase() === needle)
        );
      return found ?? null;
    },
    async findById(id: string): Promise<UserRecord | null> {
      const rows = await readCsvTable('users', CSV_HEADERS.users);
      const found = rows.find((r) => r.id === id);
      return found ? mapUser(found) : null;
    },
    async findByVerifyToken(token: string): Promise<UserRecord | null> {
      const rows = await readCsvTable('users', CSV_HEADERS.users);
      const found = rows.find((r) => r.emailVerifyToken === token);
      return found ? mapUser(found) : null;
    },
    async findByResetToken(token: string): Promise<UserRecord | null> {
      const rows = await readCsvTable('users', CSV_HEADERS.users);
      const found = rows.find((r) => r.passwordResetToken === token);
      return found ? mapUser(found) : null;
    },
    async create(
      data: Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt' | 'passwordResetToken' | 'passwordResetExpiresAt'> & {
        id?: string;
        passwordResetToken?: string | null;
        passwordResetExpiresAt?: string | null;
      }
    ): Promise<UserRecord> {
      const now = new Date().toISOString();
      const rec: UserRecord = {
        ...data,
        avatarUrl: data.avatarUrl ?? null,
        passwordResetToken: data.passwordResetToken ?? null,
        passwordResetExpiresAt: data.passwordResetExpiresAt ?? null,
        id: data.id || generateId('usr'),
        createdAt: now,
        updatedAt: now,
      };
      return mutateCsvTable('users', CSV_HEADERS.users, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
    async update(id: string, patch: Partial<UserRecord>): Promise<UserRecord | null> {
      const now = new Date().toISOString();
      return mutateCsvTable('users', CSV_HEADERS.users, (rows) => {
        let updated: UserRecord | null = null;
        const next = rows.map((r) => {
          if (r.id !== id) return r;
          const merged = { ...mapUser(r), ...patch, updatedAt: now };
          updated = merged;
          return merged as unknown as Record<string, unknown>;
        });
        return { rows: next, result: updated };
      });
    },
  },

  sessions: {
    async findByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
      const rows = await readCsvTable('sessions', CSV_HEADERS.sessions);
      const found = rows.find((r) => r.tokenHash === tokenHash);
      return found ? mapSession(found) : null;
    },
    async findById(id: string): Promise<SessionRecord | null> {
      const rows = await readCsvTable('sessions', CSV_HEADERS.sessions);
      const found = rows.find((r) => r.id === id);
      return found ? mapSession(found) : null;
    },
    async create(data: Omit<SessionRecord, 'id' | 'createdAt'>): Promise<SessionRecord> {
      const rec: SessionRecord = {
        ...data,
        id: generateId('ses'),
        createdAt: new Date().toISOString(),
      };
      return mutateCsvTable('sessions', CSV_HEADERS.sessions, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
    async deleteById(id: string): Promise<void> {
      await mutateCsvTable('sessions', CSV_HEADERS.sessions, (rows) => ({
        rows: rows.filter((r) => r.id !== id),
        result: undefined,
      }));
    },
    async deleteByTokenHash(tokenHash: string): Promise<void> {
      await mutateCsvTable('sessions', CSV_HEADERS.sessions, (rows) => ({
        rows: rows.filter((r) => r.tokenHash !== tokenHash),
        result: undefined,
      }));
    },
    async deleteByUserId(userId: string): Promise<void> {
      await mutateCsvTable('sessions', CSV_HEADERS.sessions, (rows) => ({
        rows: rows.filter((r) => r.userId !== userId),
        result: undefined,
      }));
    },
  },

  webauthnCredentials: {
    async findByUserId(userId: string): Promise<WebAuthnCredentialRecord[]> {
      const rows = await readCsvTable('webauthn_credentials', CSV_HEADERS.webauthn_credentials);
      return rows
        .filter((r) => r.userId === userId)
        .map((r) => ({
          id: r.id,
          userId: r.userId,
          credentialId: r.credentialId,
          publicKeyBase64: r.publicKeyBase64,
          counter: toInt(r.counter, 0),
          transports: nullable(r.transports),
          deviceType: nullable(r.deviceType),
          backedUp: toBool(r.backedUp),
          label: r.label || 'Hardware Security Key',
          createdAt: r.createdAt,
        }));
    },
    async updateCounter(id: string, counter: number): Promise<void> {
      await mutateCsvTable('webauthn_credentials', CSV_HEADERS.webauthn_credentials, (rows) => ({
        rows: rows.map((r) => (r.id === id ? { ...r, counter } : r)),
        result: undefined,
      }));
    },
  },

  games: {
    async listAll(): Promise<GameRecord[]> {
      const rows = await readCsvTable('games', CSV_HEADERS.games);
      return rows.map(mapGame).sort((a, b) => a.sort - b.sort);
    },
    async listActive(): Promise<GameRecord[]> {
      const all = await this.listAll();
      return all.filter((g) => g.active);
    },
    async findBySlug(slug: string): Promise<GameRecord | null> {
      const rows = await readCsvTable('games', CSV_HEADERS.games);
      const found = rows.find((r) => r.slug === slug);
      return found ? mapGame(found) : null;
    },
    async findById(id: string): Promise<GameRecord | null> {
      const rows = await readCsvTable('games', CSV_HEADERS.games);
      const found = rows.find((r) => r.id === id);
      return found ? mapGame(found) : null;
    },
    async upsert(
      data: Omit<GameRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<GameRecord> {
      const now = new Date().toISOString();
      return mutateCsvTable('games', CSV_HEADERS.games, (rows) => {
        if (data.id) {
          let updated: GameRecord | null = null;
          const next = rows.map((r) => {
            if (r.id !== data.id) return r;
            const prev = mapGame(r);
            updated = { ...prev, ...data, id: prev.id, createdAt: prev.createdAt, updatedAt: now };
            return updated as unknown as Record<string, unknown>;
          });
          if (updated) return { rows: next, result: updated };
        }
        const created: GameRecord = {
          ...data,
          id: data.id || generateId('gam'),
          createdAt: now,
          updatedAt: now,
        };
        return { rows: [...rows, created as unknown as Record<string, unknown>], result: created };
      });
    },
  },

  registrations: {
    async listAll(): Promise<RegistrationRecord[]> {
      const rows = await readCsvTable('registrations', CSV_HEADERS.registrations);
      return rows.map(mapRegistration);
    },
    async listByUserId(userId: string): Promise<RegistrationRecord[]> {
      const all = await this.listAll();
      return all.filter((r) => r.userId === userId);
    },
    async countByGameId(gameId: string): Promise<number> {
      const all = await this.listAll();
      return all.filter((r) => r.gameId === gameId).length;
    },
    async countAll(): Promise<number> {
      const rows = await readCsvTable('registrations', CSV_HEADERS.registrations);
      return rows.length;
    },
    async findByUserAndGame(userId: string, gameId: string): Promise<RegistrationRecord | null> {
      const all = await this.listAll();
      return all.find((r) => r.userId === userId && r.gameId === gameId) ?? null;
    },
    async findByTicketCode(ticketCode: string): Promise<RegistrationRecord | null> {
      const all = await this.listAll();
      return all.find((r) => r.ticketCode === ticketCode) ?? null;
    },
    async findByRazorpayOrderId(orderId: string): Promise<RegistrationRecord | null> {
      const all = await this.listAll();
      return all.find((r) => r.razorpayOrderId === orderId) ?? null;
    },
    async create(
      data: Omit<RegistrationRecord, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<RegistrationRecord> {
      const now = new Date().toISOString();
      const rec: RegistrationRecord = {
        ...data,
        id: generateId('reg'),
        createdAt: now,
        updatedAt: now,
      };
      return mutateCsvTable('registrations', CSV_HEADERS.registrations, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
    async createMany(
      items: Array<Omit<RegistrationRecord, 'id' | 'createdAt' | 'updatedAt'>>
    ): Promise<RegistrationRecord[]> {
      if (items.length === 0) return [];
      const now = new Date().toISOString();
      const recs: RegistrationRecord[] = items.map((data) => ({
        ...data,
        id: generateId('reg'),
        createdAt: now,
        updatedAt: now,
      }));
      return mutateCsvTable('registrations', CSV_HEADERS.registrations, (rows) => ({
        rows: [...rows, ...(recs as unknown as Array<Record<string, unknown>>)],
        result: recs,
      }));
    },
    async replaceForStudent(
      studentId: string,
      items: Array<Omit<RegistrationRecord, 'id' | 'createdAt' | 'updatedAt'>>
    ): Promise<RegistrationRecord[]> {
      const now = new Date().toISOString();
      return mutateCsvTable('registrations', CSV_HEADERS.registrations, (rows) => {
        const otherRows = rows.filter((r) => r.userId !== studentId);
        const existingByGame = new Map<string, RegistrationRecord>();
        for (const r of rows) {
          if (r.userId === studentId) {
            const mapped = mapRegistration(r);
            existingByGame.set(mapped.gameId, mapped);
          }
        }
        const seen = new Set<string>();
        const newRegs: RegistrationRecord[] = [];
        for (const item of items) {
          if (seen.has(item.gameId)) continue;
          seen.add(item.gameId);
          const prev = existingByGame.get(item.gameId);
          newRegs.push({
            ...item,
            id: prev?.id || generateId('reg'),
            createdAt: prev?.createdAt || now,
            updatedAt: now,
          });
        }
        return {
          rows: [...otherRows, ...(newRegs as unknown as Array<Record<string, unknown>>)],
          result: newRegs,
        };
      });
    },
    async removeGameForStudent(studentId: string, gameId: string): Promise<RegistrationRecord[]> {
      return mutateCsvTable('registrations', CSV_HEADERS.registrations, (rows) => {
        const filtered = rows.filter(
          (r) => !(r.userId === studentId && r.gameId === gameId)
        );
        const remaining = filtered
          .filter((r) => r.userId === studentId)
          .map(mapRegistration);
        return {
          rows: filtered,
          result: remaining,
        };
      });
    },
    async markAllPaidForStudent(studentId: string): Promise<void> {
      const now = new Date().toISOString();
      await mutateCsvTable('registrations', CSV_HEADERS.registrations, (rows) => ({
        rows: rows.map((r) =>
          r.userId === studentId ? { ...r, paymentStatus: PaymentStatus.PAID, updatedAt: now } : r
        ),
        result: undefined,
      }));
    },
    async update(id: string, patch: Partial<RegistrationRecord>): Promise<RegistrationRecord | null> {
      const now = new Date().toISOString();
      return mutateCsvTable('registrations', CSV_HEADERS.registrations, (rows) => {
        let updated: RegistrationRecord | null = null;
        const next = rows.map((r) => {
          if (r.id !== id) return r;
          updated = { ...mapRegistration(r), ...patch, updatedAt: now };
          return updated as unknown as Record<string, unknown>;
        });
        return { rows: next, result: updated };
      });
    },
  },

  payments: {
    async listAll(): Promise<PaymentRecord[]> {
      const rows = await readCsvTable('payments', CSV_HEADERS.payments);
      return rows.map(mapPayment);
    },
    async findByStudentId(studentId: string): Promise<PaymentRecord | null> {
      const all = await this.listAll();
      return all.find((p) => p.studentId === studentId) ?? null;
    },
    async upsertPendingForStudent(studentId: string, amountPaise: number): Promise<PaymentRecord> {
      const now = new Date().toISOString();
      return mutateCsvTable<PaymentRecord>('payments', CSV_HEADERS.payments, (rows) => {
        const existingIdx = rows.findIndex((r) => r.studentId === studentId);
        if (existingIdx >= 0) {
          const existing = mapPayment(rows[existingIdx]);
          if (existing.status === 'PAID') {
            return { rows, result: existing };
          }
          const updated: PaymentRecord = {
            ...existing,
            amountPaise,
            updatedAt: now,
          };
          const next: Array<Record<string, unknown>> = [...rows];
          next[existingIdx] = updated as unknown as Record<string, unknown>;
          return { rows: next, result: updated };
        }
        const created: PaymentRecord = {
          id: generateId('pay'),
          studentId,
          amountPaise,
          method: null,
          status: 'PENDING',
          confirmedBy: null,
          confirmedAt: null,
          reference: null,
          receiptNo: null,
          idempotencyKey: null,
          createdAt: now,
          updatedAt: now,
        };
        return {
          rows: [...rows, created as unknown as Record<string, unknown>],
          result: created,
        };
      });
    },
    async markPaidIdempotent(params: {
      studentId: string;
      amountPaise: number;
      method: PaymentMethod;
      confirmedBy: string;
      reference: string | null;
      receiptNo: string;
      idempotencyKey: string;
    }): Promise<{ payment: PaymentRecord; alreadyPaid: boolean }> {
      const now = new Date().toISOString();
      return mutateCsvTable<{ payment: PaymentRecord; alreadyPaid: boolean }>(
        'payments',
        CSV_HEADERS.payments,
        (rows) => {
          const idx = rows.findIndex((r) => r.studentId === params.studentId);
          if (idx >= 0) {
            const existing = mapPayment(rows[idx]);
            if (existing.status === 'PAID') {
              return { rows, result: { payment: existing, alreadyPaid: true } };
            }
            const updated: PaymentRecord = {
              ...existing,
              amountPaise: params.amountPaise,
              method: params.method,
              status: 'PAID',
              confirmedBy: params.confirmedBy,
              confirmedAt: now,
              reference: params.reference,
              receiptNo: params.receiptNo,
              idempotencyKey: params.idempotencyKey,
              updatedAt: now,
            };
            const next: Array<Record<string, unknown>> = [...rows];
            next[idx] = updated as unknown as Record<string, unknown>;
            return { rows: next, result: { payment: updated, alreadyPaid: false } };
          }

        const created: PaymentRecord = {
          id: generateId('pay'),
          studentId: params.studentId,
          amountPaise: params.amountPaise,
          method: params.method,
          status: 'PAID',
          confirmedBy: params.confirmedBy,
          confirmedAt: now,
          reference: params.reference,
          receiptNo: params.receiptNo,
          idempotencyKey: params.idempotencyKey,
          createdAt: now,
          updatedAt: now,
        };
        return {
          rows: [...rows, created as unknown as Record<string, unknown>],
          result: { payment: created, alreadyPaid: false },
        };
      });
    },
    async reverseToPending(studentId: string): Promise<PaymentRecord | null> {
      const now = new Date().toISOString();
      return mutateCsvTable('payments', CSV_HEADERS.payments, (rows) => {
        let updated: PaymentRecord | null = null;
        const next = rows.map((r) => {
          if (r.studentId !== studentId) return r;
          updated = {
            ...mapPayment(r),
            status: 'PENDING',
            method: null,
            confirmedBy: null,
            confirmedAt: null,
            updatedAt: now,
          };
          return updated as unknown as Record<string, unknown>;
        });
        return { rows: next, result: updated };
      });
    },
    async recordAdditionalPaid(params: {
      studentId: string;
      totalPaidPaise: number;
      method: PaymentMethod;
      confirmedBy: string;
      reference: string | null;
      receiptNo: string;
      idempotencyKey: string;
    }): Promise<PaymentRecord> {
      const now = new Date().toISOString();
      return mutateCsvTable<PaymentRecord>('payments', CSV_HEADERS.payments, (rows) => {
        const idx = rows.findIndex((r) => r.studentId === params.studentId);
        if (idx >= 0) {
          const existing = mapPayment(rows[idx]);
          const updated: PaymentRecord = {
            ...existing,
            amountPaise: params.totalPaidPaise,
            method: params.method,
            status: 'PAID',
            confirmedBy: params.confirmedBy,
            confirmedAt: now,
            reference: params.reference || existing.reference,
            receiptNo: params.receiptNo,
            idempotencyKey: params.idempotencyKey,
            updatedAt: now,
          };
          const next: Array<Record<string, unknown>> = [...rows];
          next[idx] = updated as unknown as Record<string, unknown>;
          return { rows: next, result: updated };
        }

        const created: PaymentRecord = {
          id: generateId('pay'),
          studentId: params.studentId,
          amountPaise: params.totalPaidPaise,
          method: params.method,
          status: 'PAID',
          confirmedBy: params.confirmedBy,
          confirmedAt: now,
          reference: params.reference,
          receiptNo: params.receiptNo,
          idempotencyKey: params.idempotencyKey,
          createdAt: now,
          updatedAt: now,
        };
        return {
          rows: [...rows, created as unknown as Record<string, unknown>],
          result: created,
        };
      });
    },
  },

  emailLogs: {
    async listAll(): Promise<EmailLogRecord[]> {
      const rows = await readCsvTable('email_logs', CSV_HEADERS.email_logs);
      return rows.map(mapEmailLog).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async findByIdempotencyKey(key: string): Promise<EmailLogRecord | null> {
      const all = await this.listAll();
      return all.find((e) => e.idempotencyKey === key && e.status === 'SENT') ?? null;
    },
    async findById(id: string): Promise<EmailLogRecord | null> {
      const all = await this.listAll();
      return all.find((e) => e.id === id) ?? null;
    },
    async create(data: Omit<EmailLogRecord, 'id' | 'createdAt'>): Promise<EmailLogRecord> {
      const rec: EmailLogRecord = {
        ...data,
        id: generateId('eml'),
        createdAt: new Date().toISOString(),
      };
      return mutateCsvTable('email_logs', CSV_HEADERS.email_logs, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
    async update(id: string, patch: Partial<EmailLogRecord>): Promise<EmailLogRecord | null> {
      return mutateCsvTable('email_logs', CSV_HEADERS.email_logs, (rows) => {
        let updated: EmailLogRecord | null = null;
        const next = rows.map((r) => {
          if (r.id !== id) return r;
          updated = { ...mapEmailLog(r), ...patch };
          return updated as unknown as Record<string, unknown>;
        });
        return { rows: next, result: updated };
      });
    },
  },

  transactions: {
    async create(data: Omit<TransactionRecord, 'id' | 'createdAt'>): Promise<TransactionRecord> {
      const rec: TransactionRecord = {
        ...data,
        id: generateId('txn'),
        createdAt: new Date().toISOString(),
      };
      return mutateCsvTable('transactions', CSV_HEADERS.transactions, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
  },

  approvals: {
    async listRecent(limit = 25): Promise<ApprovalRequestRecord[]> {
      const rows = await readCsvTable('approvals', CSV_HEADERS.approvals);
      return rows
        .map(mapApproval)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async findById(id: string): Promise<ApprovalRequestRecord | null> {
      const rows = await readCsvTable('approvals', CSV_HEADERS.approvals);
      const found = rows.find((r) => r.id === id);
      return found ? mapApproval(found) : null;
    },
    async create(
      data: Omit<ApprovalRequestRecord, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<ApprovalRequestRecord> {
      const now = new Date().toISOString();
      const rec: ApprovalRequestRecord = {
        ...data,
        id: generateId('apr'),
        createdAt: now,
        updatedAt: now,
      };
      return mutateCsvTable('approvals', CSV_HEADERS.approvals, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
    async update(
      id: string,
      patch: Partial<ApprovalRequestRecord>
    ): Promise<ApprovalRequestRecord | null> {
      const now = new Date().toISOString();
      return mutateCsvTable('approvals', CSV_HEADERS.approvals, (rows) => {
        let updated: ApprovalRequestRecord | null = null;
        const next = rows.map((r) => {
          if (r.id !== id) return r;
          updated = { ...mapApproval(r), ...patch, updatedAt: now };
          return updated as unknown as Record<string, unknown>;
        });
        return { rows: next, result: updated };
      });
    },
  },

  encryptedMessages: {
    async create(
      data: Omit<EncryptedMessageRecord, 'id' | 'createdAt'>
    ): Promise<EncryptedMessageRecord> {
      const rec: EncryptedMessageRecord = {
        ...data,
        id: generateId('msg'),
        createdAt: new Date().toISOString(),
      };
      return mutateCsvTable('encrypted_messages', CSV_HEADERS.encrypted_messages, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
  },

  organizers: {
    async listActive(): Promise<OrganizerRecord[]> {
      const rows = await readCsvTable('organizers', CSV_HEADERS.organizers);
      return rows
        .map(mapOrganizer)
        .filter((o) => o.active)
        .sort((a, b) => a.sort - b.sort);
    },
    async upsert(
      data: Omit<OrganizerRecord, 'id'> & { id?: string }
    ): Promise<OrganizerRecord> {
      return mutateCsvTable('organizers', CSV_HEADERS.organizers, (rows) => {
        if (data.id) {
          let updated: OrganizerRecord | null = null;
          const next = rows.map((r) => {
            if (r.id !== data.id) return r;
            updated = { ...data, id: r.id };
            return updated as unknown as Record<string, unknown>;
          });
          if (updated) return { rows: next, result: updated };
        }
        const created: OrganizerRecord = { ...data, id: data.id || generateId('org') };
        return { rows: [...rows, created as unknown as Record<string, unknown>], result: created };
      });
    },
  },

  sponsors: {
    async listActive(): Promise<SponsorRecord[]> {
      const rows = await readCsvTable('sponsors', CSV_HEADERS.sponsors);
      return rows
        .map(mapSponsor)
        .filter((s) => s.active)
        .sort((a, b) => a.sort - b.sort);
    },
    async upsert(
      data: Omit<SponsorRecord, 'id'> & { id?: string }
    ): Promise<SponsorRecord> {
      return mutateCsvTable('sponsors', CSV_HEADERS.sponsors, (rows) => {
        if (data.id) {
          let updated: SponsorRecord | null = null;
          const next = rows.map((r) => {
            if (r.id !== data.id) return r;
            updated = { ...data, id: r.id };
            return updated as unknown as Record<string, unknown>;
          });
          if (updated) return { rows: next, result: updated };
        }
        const created: SponsorRecord = { ...data, id: data.id || generateId('spn') };
        return { rows: [...rows, created as unknown as Record<string, unknown>], result: created };
      });
    },
  },

  gallery: {
    async listActive(): Promise<GalleryItemRecord[]> {
      const rows = await readCsvTable('gallery', CSV_HEADERS.gallery);
      return rows
        .map((r) => ({
          id: r.id,
          title: r.title,
          caption: r.caption,
          category: r.category,
          imageUrl: r.imageUrl,
          altText: r.altText,
          sort: toInt(r.sort, 0),
          active: r.active !== 'false',
          createdAt: r.createdAt,
        }))
        .filter((g) => g.active)
        .sort((a, b) => a.sort - b.sort);
    },
  },

  settings: {
    async listAll(): Promise<SiteSettingRecord[]> {
      const rows = await readCsvTable('settings', CSV_HEADERS.settings);
      return rows.map((r) => ({ key: r.key, value: r.value, updatedAt: r.updatedAt }));
    },
    async upsertMany(entries: Array<[string, string]>): Promise<void> {
      const now = new Date().toISOString();
      await mutateCsvTable('settings', CSV_HEADERS.settings, (rows) => {
        const map = new Map<string, SiteSettingRecord>();
        for (const r of rows) {
          map.set(r.key, { key: r.key, value: r.value, updatedAt: r.updatedAt });
        }
        for (const [key, value] of entries) {
          map.set(key, { key, value, updatedAt: now });
        }
        return {
          rows: Array.from(map.values()) as unknown as Array<Record<string, unknown>>,
          result: undefined,
        };
      });
    },
  },

  auditLog: {
    async listOrdered(): Promise<AuditLogRecord[]> {
      const rows = await readCsvTable('audit_log', CSV_HEADERS.audit_log);
      return rows.map(mapAudit).sort((a, b) => a.seq - b.seq);
    },
    async append(
      buildEntry: (prevHash: string, nextSeq: number) => Omit<AuditLogRecord, 'id' | 'seq' | 'createdAt'>
    ): Promise<AuditLogRecord> {
      return mutateCsvTable('audit_log', CSV_HEADERS.audit_log, (rows) => {
        const ordered = rows.map(mapAudit).sort((a, b) => a.seq - b.seq);
        const last = ordered[ordered.length - 1];
        const prevHash = last?.entryHash ?? '0'.repeat(64);
        const nextSeq = (last?.seq ?? 0) + 1;
        const partial = buildEntry(prevHash, nextSeq);
        const rec: AuditLogRecord = {
          ...partial,
          id: generateId('aud'),
          seq: nextSeq,
          createdAt: new Date().toISOString(),
        };
        return {
          rows: [...rows, rec as unknown as Record<string, unknown>],
          result: rec,
        };
      });
    },
  },

  dpdpRequests: {
    async create(data: Omit<DpdpRequestRecord, 'id' | 'createdAt'>): Promise<DpdpRequestRecord> {
      const rec: DpdpRequestRecord = {
        ...data,
        id: generateId('dpd'),
        createdAt: new Date().toISOString(),
      };
      return mutateCsvTable('dpdp_requests', CSV_HEADERS.dpdp_requests, (rows) => ({
        rows: [...rows, rec as unknown as Record<string, unknown>],
        result: rec,
      }));
    },
  },
};
