'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import {
  Banknote,
  CheckCircle2,
  Download,
  Gamepad2,
  GraduationCap,
  LogOut,
  Mail,
  Plus,
  QrCode,
  Receipt,
  Search,
  Settings,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Wing, type OrganizerRecord, type SponsorRecord } from '@/lib/types';

interface AdminGame {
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
  registeredCount?: number;
}

export interface AdminStudentRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  department: string;
  year: string;
  status: 'INTERESTED' | 'PENDING' | 'PAID';
  method: 'CASH' | 'ONLINE' | null;
  receiptNo: string | null;
  reference: string | null;
  totalPaise: number;
  paidTotalPaise: number;
  games: Array<{
    gameId: string;
    name: string;
    pricePaise: number;
    ticketCode: string;
    paymentStatus: string;
  }>;
  emailStatus: string | null;
}

interface AdminPortalClientProps {
  userName: string;
  csrfToken: string;
  games: AdminGame[];
  students: AdminStudentRow[];
  settings: {
    college_address: string;
    copyright_holder: string;
    copyright_year: string;
    credit_text: string;
    credit_enabled: string;
    contact_email: string;
    contact_phone: string;
    active_payment_qr?: string;
    payment_qr_1_data?: string;
    payment_qr_2_data?: string;
  };
  organizers: OrganizerRecord[];
  sponsors: SponsorRecord[];
  totalRegistrations: number;
}

interface AddGamesReceipt {
  receiptNo: string;
  method: 'CASH' | 'ONLINE';
  reference: string | null;
  addedPaise: number;
  totalPaidPaise: number;
  addedGames: Array<{ gameId: string; name: string; pricePaise: number; ticketCode: string }>;
  emailStatus: string;
  studentEmail: string;
}

type PaymentFilter = 'ALL' | 'PENDING' | 'PAID_CASH' | 'PAID_ONLINE';
type AdminTab = 'students' | 'games' | 'team' | 'desk';

function formatInr(paise: number) {
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? `₹${rupees}` : `₹${rupees.toFixed(2)}`;
}

const QR_OWNERS: Record<'1' | '2', { name: string; label: string; upiId: string; aid?: string }> = {
  '1': {
    name: 'Bapan Mahato',
    label: 'QR 1 — Bapan Mahato',
    upiId: 'bapanmahata65-2@okhdfcbank',
    aid: 'uGICAgMCahuz8WQ',
  },
  '2': {
    name: 'Akash Kundu',
    label: 'QR 2 — Akash Kundu',
    upiId: 'akashkundu571-1@oksbi',
  },
};

function buildUpiPayUrl(amountPaise: number, note: string, slot: '1' | '2'): string {
  const owner = QR_OWNERS[slot];
  const rupees = (amountPaise / 100).toFixed(2);
  const aidPart = owner.aid ? `&aid=${encodeURIComponent(owner.aid)}` : '';
  return `upi://pay?pa=${encodeURIComponent(owner.upiId)}&pn=${encodeURIComponent(owner.name)}${aidPart}&am=${rupees}&cu=INR&tn=${encodeURIComponent(note)}`;
}

function PaymentQrPanel({
  amountPaise,
  note,
  activeQrSlot,
  customQrSrc,
}: {
  amountPaise: number;
  note: string;
  activeQrSlot: '1' | '2';
  customQrSrc: string;
}) {
  const [useAutoAmount, setUseAutoAmount] = useState(true);
  const [autoQrDataUrl, setAutoQrDataUrl] = useState('');

  useEffect(() => {
    if (!useAutoAmount || amountPaise <= 0) {
      setAutoQrDataUrl('');
      return;
    }
    QRCode.toDataURL(buildUpiPayUrl(amountPaise, note, activeQrSlot), {
      width: 200,
      margin: 2,
      color: { dark: '#050A08', light: '#F2F7F4' },
    })
      .then(setAutoQrDataUrl)
      .catch(() => setAutoQrDataUrl(''));
  }, [useAutoAmount, amountPaise, note, activeQrSlot]);

  const showingDynamic = useAutoAmount && amountPaise > 0 && Boolean(autoQrDataUrl);
  const owner = QR_OWNERS[activeQrSlot];

  return (
    <div className="flex min-w-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-[rgba(34,240,140,0.3)] bg-[#07110D] p-3 text-center">
      <div className="rounded-full border border-[rgba(34,240,140,0.3)] bg-[#050A08] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#22F08C]">
        {owner.label}
      </div>
      {showingDynamic ? (
        <img
          src={autoQrDataUrl}
          alt={`UPI QR for ${formatInr(amountPaise)}`}
          className="h-44 w-44 rounded-lg bg-white p-1 object-contain"
        />
      ) : (
        <img
          src={customQrSrc}
          alt={`Pay via ${owner.label}`}
          className="h-52 w-auto max-w-[180px] rounded-lg bg-white p-1 object-contain"
        />
      )}
      <span className="font-mono text-[10px] font-bold text-[#22F08C]">
        {amountPaise > 0 ? `SCAN TO PAY ${formatInr(amountPaise)}` : 'SELECT GAMES FOR ₹ TOTAL'}
      </span>
      <span className="font-mono text-[10px] text-[#98ABA2]">{owner.upiId}</span>
      {amountPaise > 0 && (
        <button
          type="button"
          onClick={() => setUseAutoAmount((prev) => !prev)}
          className="rounded border border-[rgba(34,240,140,0.28)] px-2 py-0.5 font-mono text-[10px] text-[#C2D4CA] hover:border-[#22F08C] hover:text-[#22F08C]"
        >
          {showingDynamic ? 'Show Static QR' : `Auto-Fill ${formatInr(amountPaise)} QR`}
        </button>
      )}
    </div>
  );
}

function AyaschyaHexLogo() {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 shrink-0" aria-hidden="true">
      <polygon points="32,3 58,18 58,46 32,61 6,46 6,18" fill="#0a1913" stroke="#22F08C" strokeWidth="2.5" />
      <polygon points="32,10 51,21 51,43 32,54 13,43 13,21" stroke="#b8d4c4" strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M20 43L32 16L44 43M24.5 34H39.5" stroke="#22F08C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="16" r="2.5" fill="#dff5e8" />
    </svg>
  );
}

export function AdminPortalClient({
  userName,
  csrfToken,
  games,
  students,
  settings,
  organizers,
  sponsors,
  totalRegistrations,
}: AdminPortalClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('students');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PaymentFilter>('ALL');

  // Modals: Add More Games OR Pay Pending Student
  const [modalStudentId, setModalStudentId] = useState<string | null>(null);
  const [pendingPayStudentId, setPendingPayStudentId] = useState<string | null>(null);

  // Add More Games modal state
  const [modalGameSearch, setModalGameSearch] = useState('');
  const [addGameIds, setAddGameIds] = useState<string[]>([]);
  const [addPayMethod, setAddPayMethod] = useState<'CASH' | 'ONLINE'>('CASH');
  const [addPayRef, setAddPayRef] = useState('');
  const [addGamesError, setAddGamesError] = useState('');
  const [addGamesReceipt, setAddGamesReceipt] = useState<AddGamesReceipt | null>(null);

  // Pending student payment state
  const [pendingRef, setPendingRef] = useState('');
  const [pendingMethod, setPendingMethod] = useState<'CASH' | 'ONLINE'>('CASH');

  // Direct Admin student password reset state
  const [resetStudentId, setResetStudentId] = useState<string | null>(null);
  const [adminNewPassword, setAdminNewPassword] = useState('');

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Check-in, Schedule & Settings state
  const [ticketCode, setTicketCode] = useState('');
  const [checkinMsg, setCheckinMsg] = useState('');
  const [selectedGameId, setSelectedGameId] = useState(games[0]?.id || '');
  const selectedGame = games.find((g) => g.id === selectedGameId) || games[0];
  const [venue, setVenue] = useState(selectedGame?.venue || '');
  const [time, setTime] = useState(selectedGame?.time || '');
  const [date, setDate] = useState(selectedGame?.date || '');
  const [organizersInfo, setOrganizersInfo] = useState(selectedGame?.organizersInfo || '');
  const [winnerInfo, setWinnerInfo] = useState(selectedGame?.winnerInfo || '');
  const [gameImageUrl, setGameImageUrl] = useState(selectedGame?.imageUrl || '');

  // Team / Organizers state
  const [orgList, setOrgList] = useState<OrganizerRecord[]>(organizers);
  const [selectedOrgId, setSelectedOrgId] = useState<string>(organizers[0]?.id || 'NEW');
  const selectedOrg = orgList.find((o) => o.id === selectedOrgId) || null;
  const [orgName, setOrgName] = useState(selectedOrg?.name || '');
  const [orgRoleTitle, setOrgRoleTitle] = useState(selectedOrg?.roleTitle || '');
  const [orgWing, setOrgWing] = useState<Wing>(selectedOrg?.wing || Wing.GENERAL);
  const [orgClassName, setOrgClassName] = useState(selectedOrg?.className || '');
  const [orgPhone, setOrgPhone] = useState(selectedOrg?.phone || '');
  const [orgEmail, setOrgEmail] = useState(selectedOrg?.email || '');
  const [orgImageUrl, setOrgImageUrl] = useState(selectedOrg?.imageUrl || '');
  const [orgLinkedinUrl, setOrgLinkedinUrl] = useState(selectedOrg?.linkedinUrl || '');
  const [orgSort, setOrgSort] = useState(String(selectedOrg?.sort ?? orgList.length + 1));

  // Sponsors state
  const [sponsorList, setSponsorList] = useState<SponsorRecord[]>(sponsors);
  const [selectedSponsorId, setSelectedSponsorId] = useState<string>(sponsors[0]?.id || 'NEW');
  const selectedSponsor = sponsorList.find((s) => s.id === selectedSponsorId) || null;
  const [spName, setSpName] = useState(selectedSponsor?.name || '');
  const [spTier, setSpTier] = useState(selectedSponsor?.tier || 'Partner');
  const [spLogoUrl, setSpLogoUrl] = useState(selectedSponsor?.logoUrl || '');
  const [spWebsiteUrl, setSpWebsiteUrl] = useState(selectedSponsor?.websiteUrl || '');
  const [spSort, setSpSort] = useState(String(selectedSponsor?.sort ?? sponsorList.length + 1));

  const [copyrightHolder, setCopyrightHolder] = useState(settings.copyright_holder);
  const [creditText, setCreditText] = useState(settings.credit_text);
  const [collegeAddress, setCollegeAddress] = useState(settings.college_address);
  const [qrVersion, setQrVersion] = useState(0);
  const [activeQrSlot, setActiveQrSlot] = useState<'1' | '2'>(
    settings.active_payment_qr === '2' ? '2' : '1'
  );
  const [qr1Data, setQr1Data] = useState(settings.payment_qr_1_data || '');
  const [qr2Data, setQr2Data] = useState(settings.payment_qr_2_data || '');
  const activeCustomQrSrc =
    activeQrSlot === '2'
      ? qr2Data || '/asset/Akash_Qr.png'
      : qr1Data || '/asset/Bapan_Qr.png';

  // KPI Overview calculations
  const overview = useMemo(() => {
    let totalPaidPaise = 0;
    let cashPaise = 0;
    let qrPaise = 0;
    for (const s of students) {
      totalPaidPaise += s.paidTotalPaise;
      if (s.method === 'CASH') cashPaise += s.paidTotalPaise;
      if (s.method === 'ONLINE') qrPaise += s.paidTotalPaise;
    }
    return {
      totalStudents: students.length,
      totalGames: games.filter((g) => g.active).length,
      totalRegistrations,
      totalPaidPaise,
      cashPaise,
      qrPaise,
    };
  }, [students, games, totalRegistrations]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filter === 'PENDING' && s.status !== 'PENDING') return false;
      if (filter === 'PAID_CASH' && !(s.status === 'PAID' && s.method === 'CASH')) return false;
      if (filter === 'PAID_ONLINE' && !(s.status === 'PAID' && s.method === 'ONLINE')) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.college.toLowerCase().includes(q) ||
        (s.receiptNo || '').toLowerCase().includes(q) ||
        s.games.some((g) => g.name.toLowerCase().includes(q))
      );
    });
  }, [students, search, filter]);

  const modalStudent = useMemo(
    () => students.find((s) => s.id === modalStudentId) || null,
    [students, modalStudentId]
  );

  const pendingPayStudent = useMemo(
    () => students.find((s) => s.id === pendingPayStudentId) || null,
    [students, pendingPayStudentId]
  );

  const modalRegisteredGameIds = useMemo(
    () => new Set((modalStudent?.games || []).map((g) => g.gameId)),
    [modalStudent]
  );

  const modalFilteredGames = useMemo(() => {
    const q = modalGameSearch.trim().toLowerCase();
    return games.filter((g) => {
      if (!g.active) return false;
      if (!q) return true;
      return g.name.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q);
    });
  }, [games, modalGameSearch]);

  const selectedAddGames = useMemo(
    () => games.filter((g) => addGameIds.includes(g.id)),
    [games, addGameIds]
  );

  const addGamesSubtotalPaise = useMemo(
    () => selectedAddGames.reduce((sum, g) => sum + g.entryFeePaise, 0),
    [selectedAddGames]
  );


  function openAddGamesModal(studentId: string) {
    setModalStudentId(studentId);
    setModalGameSearch('');
    setAddGameIds([]);
    setAddPayMethod('CASH');
    setAddPayRef('');
    setAddGamesError('');
    setAddGamesReceipt(null);
  }

  function closeAddGamesModal() {
    setModalStudentId(null);
    setAddGamesReceipt(null);
    setAddGamesError('');
  }

  function toggleAddGame(gameId: string) {
    if (modalRegisteredGameIds.has(gameId)) return;
    setAddGameIds((prev) =>
      prev.includes(gameId) ? prev.filter((id) => id !== gameId) : [...prev, gameId]
    );
  }

  async function handleConfirmAddGames(e: React.FormEvent) {
    e.preventDefault();
    if (!modalStudent || busy || addGameIds.length === 0) return;

    setBusy(true);
    setAddGamesError('');
    setAddGamesReceipt(null);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/students/add-games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({
          studentId: modalStudent.id,
          gameIds: addGameIds,
          method: addPayMethod,
          reference: addPayRef.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddGamesError(data.error || 'Failed to register additional games');
        return;
      }

      setAddGamesReceipt({
        receiptNo: data.receiptNo,
        method: data.method,
        reference: data.reference,
        addedPaise: data.addedPaise,
        totalPaidPaise: data.totalPaidPaise,
        addedGames: data.addedGames,
        emailStatus: data.emailStatus,
        studentEmail: data.studentEmail,
      });
      setAddGameIds([]);
      setAddPayRef('');
      setStatusMsg(
        `Registration successful for ${modalStudent.name} (${data.receiptNo}). Confirmation mail: ${data.emailStatus}.`
      );
      router.refresh();
    } catch {
      setAddGamesError('Network error while adding games');
    } finally {
      setBusy(false);
    }
  }

  async function confirmPendingPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingPayStudent || busy) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({
          studentId: pendingPayStudent.id,
          method: pendingMethod,
          reference: pendingRef.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Payment confirmation failed');
        return;
      }
      setPendingPayStudentId(null);
      setPendingRef('');
      setStatusMsg(
        data.alreadyPaid
          ? 'Already confirmed — duplicate email prevented.'
          : `Confirmed ${pendingMethod} payment (${data.payment.receiptNo}) for ${pendingPayStudent.name}. Confirmation mail: ${data.emailStatus}.`
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleRemovePendingGame(studentId: string, gameId: string, gameName: string) {
    if (busy) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/students/remove-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ studentId, gameId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Could not remove game');
        return;
      }
      setStatusMsg(`Removed ${gameName}. Updated payable total.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminResetStudentPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetStudentId || busy) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/students/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ studentId: resetStudentId, newPassword: adminNewPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setStatusMsg(data?.error || 'Could not reset student password');
        return;
      }
      setStatusMsg(data.message);
      setResetStudentId(null);
      setAdminNewPassword('');
    } finally {
      setBusy(false);
    }
  }

  async function handleResendEmail(studentId: string) {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/payments/resend-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ studentId }),
      });
      const data = await res.json();
      setStatusMsg(res.ok ? `Confirmation email resent (${data.status}).` : data.error);
    } finally {
      setBusy(false);
    }
  }

  function exportFilteredCsv() {
    const headers = [
      'Name',
      'Email',
      'Phone',
      'College',
      'Department',
      'Year',
      'Games',
      'Status',
      'Method',
      'PaidINR',
      'Receipt',
    ];
    const lines = [
      headers.join(','),
      ...filteredStudents.map((s) =>
        [
          s.name,
          s.email,
          s.phone,
          s.college,
          s.department,
          s.year,
          s.games.map((g) => g.name).join(' | '),
          s.status,
          s.method || '',
          (s.paidTotalPaise / 100).toFixed(2),
          s.receiptNo || '',
        ]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ayaschya27-students.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function switchQrSlot(slot: '1' | '2') {
    setActiveQrSlot(slot);
    const res = await fetch('/api/admin/payment-qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({ activeSlot: slot }),
    });
    if (res.ok) {
      setStatusMsg(`Switched active desk QR to QR ${slot}.`);
    }
  }

  async function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>, slot: '1' | '2' = '1') {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const rawUrl = String(reader.result || '');
      let dataUrl = rawUrl;
      if (rawUrl.length > 42_000) {
        const img = new Image();
        dataUrl = await new Promise<string>((resolve) => {
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = 260;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, size, size);
              ctx.drawImage(img, 0, 0, size, size);
              resolve(canvas.toDataURL('image/png'));
            } else {
              resolve(rawUrl);
            }
          };
          img.onerror = () => resolve(rawUrl);
          img.src = rawUrl;
        });
      }
      const res = await fetch('/api/admin/payment-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ slot, activeSlot: slot, dataUrl }),
      });
      const data = await res.json();
      if (res.ok) {
        if (slot === '2') setQr2Data(dataUrl);
        else setQr1Data(dataUrl);
        setActiveQrSlot(slot);
        setQrVersion((v) => v + 1);
        setStatusMsg(`Updated Payment QR ${slot} successfully.`);
      } else {
        setStatusMsg(data.error || 'Failed to update QR image');
      }
    };
    reader.readAsDataURL(file);
  }

  function selectOrganizerForEdit(id: string) {
    setSelectedOrgId(id);
    if (id === 'NEW') {
      setOrgName('');
      setOrgRoleTitle('');
      setOrgWing(Wing.GENERAL);
      setOrgClassName('');
      setOrgPhone('');
      setOrgEmail('');
      setOrgImageUrl('');
      setOrgLinkedinUrl('');
      setOrgSort(String(orgList.length + 1));
      return;
    }
    const found = orgList.find((o) => o.id === id);
    if (!found) return;
    setOrgName(found.name);
    setOrgRoleTitle(found.roleTitle);
    setOrgWing(found.wing);
    setOrgClassName(found.className || '');
    setOrgPhone(found.phone || '');
    setOrgEmail(found.email || '');
    setOrgImageUrl(found.imageUrl || '');
    setOrgLinkedinUrl(found.linkedinUrl || '');
    setOrgSort(String(found.sort));
  }

  function selectSponsorForEdit(id: string) {
    setSelectedSponsorId(id);
    if (id === 'NEW') {
      setSpName('');
      setSpTier('Title Sponsor');
      setSpLogoUrl('');
      setSpWebsiteUrl('');
      setSpSort(String(sponsorList.length + 1));
      return;
    }
    const found = sponsorList.find((s) => s.id === id);
    if (!found) return;
    setSpName(found.name);
    setSpTier(found.tier);
    setSpLogoUrl(found.logoUrl || '');
    setSpWebsiteUrl(found.websiteUrl || '');
    setSpSort(String(found.sort));
  }

  function handleAvatarUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (dataUrl: string) => void
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 180;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minDim = Math.min(img.width, img.height);
          const sx = (img.width - minDim) / 2;
          const sy = (img.height - minDim) / 2;
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
          setter(canvas.toDataURL('image/webp', 0.82));
        } else {
          setter(rawUrl);
        }
      };
      img.onerror = () => setter(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveOrganizer(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/organizers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({
          id: selectedOrgId === 'NEW' ? undefined : selectedOrgId,
          name: orgName,
          roleTitle: orgRoleTitle,
          wing: orgWing,
          className: orgClassName || null,
          phone: orgPhone || null,
          email: orgEmail || null,
          imageUrl: orgImageUrl || null,
          linkedinUrl: orgLinkedinUrl || null,
          sort: Number(orgSort) || 0,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Failed to save team member');
      } else {
        const saved: OrganizerRecord = data.organizer;
        setOrgList((prev) => {
          const exists = prev.some((o) => o.id === saved.id);
          return exists ? prev.map((o) => (o.id === saved.id ? saved : o)) : [...prev, saved];
        });
        setSelectedOrgId(saved.id);
        setStatusMsg(`Saved team member: ${saved.name}`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSponsor(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/sponsors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({
          id: selectedSponsorId === 'NEW' ? undefined : selectedSponsorId,
          name: spName,
          tier: spTier,
          logoUrl: spLogoUrl || null,
          websiteUrl: spWebsiteUrl || null,
          sort: Number(spSort) || 0,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Failed to save sponsor');
      } else {
        const saved: SponsorRecord = data.sponsor;
        setSponsorList((prev) => {
          const exists = prev.some((s) => s.id === saved.id);
          return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved];
        });
        setSelectedSponsorId(saved.id);
        setStatusMsg(`Saved sponsor: ${saved.name}`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckin(e: React.FormEvent) {
    e.preventDefault();
    setCheckinMsg('');
    const res = await fetch('/api/admin/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({ ticketCode }),
    });
    const data = await res.json();
    setCheckinMsg(
      res.ok ? `VERIFIED ML-DSA PASS: ${data.participant} (${data.game})` : `REJECTED: ${data.error}`
    );
  }

  async function handleSaveGameSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGame) return;
    const res = await fetch('/api/admin/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({
        ...selectedGame,
        venue: venue || null,
        time: time || null,
        date: date || null,
        organizersInfo: organizersInfo || null,
        winnerInfo: winnerInfo || null,
        imageUrl: gameImageUrl || null,
      }),
    });
    const data = await res.json();
    setStatusMsg(res.ok ? `Updated schedule for ${selectedGame.name}` : data.error);
    if (res.ok) router.refresh();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({
        copyright_holder: copyrightHolder,
        credit_text: creditText,
        college_address: collegeAddress,
      }),
    });
    setStatusMsg(res.ok ? 'Footer & site settings updated.' : 'Failed to update settings');
    if (res.ok) router.refresh();
  }

  async function handleLogout() {
    await fetch('/api/auth/logout?portal=ADMIN', { method: 'POST' });
    router.push('/admin/login');
  }

  return (
    <div className="min-h-screen bg-[#050A08] text-[#F2F7F4]">
      {/* Bunker Top Header */}
      <header className="sticky top-0 z-30 border-b border-[rgba(34,240,140,0.18)] bg-[#050A08]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <AyaschyaHexLogo />
            <div>
              <div className="font-sans text-base font-bold tracking-tight text-[#F2F7F4]">
                AYASCHYA <span className="text-[#22F08C]">27</span> {'//'} ADMIN DESK
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#98ABA2]">
                GCETTS &bull; TEXAVISION 2K27 &bull; STUDENT REGISTRATION &amp; TREASURY DESK
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-[rgba(34,240,140,0.2)] bg-[#08110D] px-3 py-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(34,240,140,0.4)] bg-[rgba(34,240,140,0.12)] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#22F08C]">
                <Shield className="h-3 w-3" /> Admin
              </span>
              <span className="text-xs font-semibold text-[#F2F7F4]">{userName}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(34,240,140,0.3)] bg-[#050A08] px-3.5 py-2 font-mono text-xs font-semibold text-[#F2F7F4] transition-colors hover:border-[#22F08C] hover:text-[#22F08C]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
        <div className="hazard-stripe" aria-hidden="true" />
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {statusMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[rgba(34,240,140,0.45)] bg-[rgba(34,240,140,0.1)] p-3.5 font-mono text-xs text-[#22F08C]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* 4 Glowing Overview Stat Cards */}
        <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[14px] border border-[rgba(34,240,140,0.35)] bg-[#08110D]/90 p-5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#98ABA2]">
              Registered Students
            </span>
            <p className="mt-1.5 font-sans text-3xl font-bold text-[#F2F7F4]">{overview.totalStudents}</p>
            <span className="text-xs text-[#98ABA2]">Active participants</span>
          </div>
          <div className="rounded-[14px] border border-[rgba(34,240,140,0.18)] bg-[#08110D]/90 p-5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#98ABA2]">
              Total Game Entries
            </span>
            <p className="mt-1.5 font-sans text-3xl font-bold text-[#F2F7F4]">{overview.totalRegistrations}</p>
            <span className="text-xs text-[#98ABA2]">Across {overview.totalGames} arenas</span>
          </div>
          <div className="rounded-[14px] border border-[rgba(34,240,140,0.35)] bg-[#08110D]/90 p-5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#98ABA2]">
              Total Amount Paid
            </span>
            <p className="mt-1.5 font-mono text-3xl font-bold text-[#22F08C]">
              {formatInr(overview.totalPaidPaise)}
            </p>
            <span className="text-xs text-[#98ABA2]">Verified desk collections</span>
          </div>
          <div className="rounded-[14px] border border-[rgba(34,240,140,0.18)] bg-[#08110D]/90 p-5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#98ABA2]">
              Cash vs QR / Online
            </span>
            <p className="mt-2 font-mono text-xl font-bold text-[#F2F7F4]">
              {formatInr(overview.cashPaise)} <span className="text-[#98ABA2]">/</span>{' '}
              <span className="text-[#22F08C]">{formatInr(overview.qrPaise)}</span>
            </p>
            <span className="text-xs text-[#98ABA2]">Cash &bull; QR Split</span>
          </div>
        </section>

        {/* Tab Switcher */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('students')}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'students'
                ? 'border-[#22F08C] bg-[#22F08C] text-[#050A08]'
                : 'border-[rgba(34,240,140,0.2)] bg-[#08110D] text-[#C2D4CA] hover:border-[#22F08C]'
            }`}
          >
            <GraduationCap className="h-4 w-4" /> Students &amp; Registrations
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('games')}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'games'
                ? 'border-[#22F08C] bg-[#22F08C] text-[#050A08]'
                : 'border-[rgba(34,240,140,0.2)] bg-[#08110D] text-[#C2D4CA] hover:border-[#22F08C]'
            }`}
          >
            <Gamepad2 className="h-4 w-4" /> {games.length} Games Roster
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'team'
                ? 'border-[#22F08C] bg-[#22F08C] text-[#050A08]'
                : 'border-[rgba(34,240,140,0.2)] bg-[#08110D] text-[#C2D4CA] hover:border-[#22F08C]'
            }`}
          >
            <Users className="h-4 w-4" /> Team &amp; Sponsors
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('desk')}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'desk'
                ? 'border-[#22F08C] bg-[#22F08C] text-[#050A08]'
                : 'border-[rgba(34,240,140,0.2)] bg-[#08110D] text-[#C2D4CA] hover:border-[#22F08C]'
            }`}
          >
            <QrCode className="h-4 w-4" /> Check-In &amp; Settings
          </button>
        </div>

        {/* TAB 1: STUDENTS & REGISTRATIONS LEDGER */}
        {activeTab === 'students' && (
          <section className="rounded-[14px] border border-[rgba(34,240,140,0.22)] bg-[#08110D]/90 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#22F08C]">
                  SECTOR 01 // PARTICIPANT LEDGER
                </span>
                <h2 className="mt-1 font-sans text-xl font-bold text-[#F2F7F4]">
                  Students, Registered Games &amp; Total Amount Paid ({filteredStudents.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#98ABA2]" />
                  <input
                    type="search"
                    aria-label="Search students"
                    placeholder="Search Unique ID (AY27-...), name, email, game..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-64 rounded-lg border border-[rgba(34,240,140,0.22)] bg-[#050A08] py-2 pl-9 pr-3 text-xs text-[#F2F7F4] placeholder:text-[#98ABA2]/70 focus:border-[#22F08C] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={exportFilteredCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(34,240,140,0.35)] bg-[#050A08] px-3.5 py-2 font-mono text-xs font-semibold text-[#22F08C] hover:bg-[#22F08C] hover:text-[#050A08]"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 font-mono text-[11px]">
              {(
                [
                  { id: 'ALL', label: 'All Students' },
                  { id: 'PENDING', label: 'Pending Payment' },
                  { id: 'PAID_CASH', label: 'Paid (Cash)' },
                  { id: 'PAID_ONLINE', label: 'Paid (QR / Online)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-md border px-3 py-1 uppercase transition-colors ${
                    filter === f.id
                      ? 'border-[#22F08C] bg-[#22F08C] font-bold text-[#050A08]'
                      : 'border-[rgba(34,240,140,0.2)] bg-[#050A08] text-[#98ABA2] hover:text-[#F2F7F4]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[rgba(34,240,140,0.18)] font-mono text-[11px] uppercase tracking-wider text-[#22F08C]">
                  <tr>
                    <th className="py-3 pr-4">Student Info</th>
                    <th className="py-3 pr-4">College &amp; Dept</th>
                    <th className="py-3 pr-4">Registered Games</th>
                    <th className="py-3 pr-4">Total Paid</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(34,240,140,0.12)]">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="transition-colors hover:bg-[#050A08]/60">
                      <td className="py-3.5 pr-4 align-top">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-sans text-sm font-bold text-[#F2F7F4]">{s.name}</span>
                          <span className="rounded border border-[rgba(34,240,140,0.3)] bg-[#050A08] px-1.5 py-0.5 font-mono text-[10px] text-[#22F08C]">
                            {s.id}
                          </span>
                        </div>
                        <div className="text-xs text-[#98ABA2]">{s.email}</div>
                        <div className="font-mono text-[11px] text-[#98ABA2]">{s.phone}</div>
                        {s.receiptNo && (
                          <div className="mt-1 font-mono text-[10px] text-[#22F08C]">
                            {s.receiptNo} {s.method ? `• ${s.method === 'ONLINE' ? 'QR' : 'CASH'}` : ''}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 pr-4 align-top">
                        <div className="font-medium text-[#F2F7F4]">{s.college || 'GCETTS'}</div>
                        <div className="text-xs text-[#C2D4CA]">
                          {s.department} &bull; {s.year}
                        </div>
                        <span
                          className={`mt-1.5 inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            s.status === 'PAID'
                              ? 'bg-[rgba(34,240,140,0.16)] text-[#22F08C]'
                              : 'border border-[rgba(245,158,11,0.4)] bg-[rgba(245,158,11,0.12)] text-[#fcd34d]'
                          }`}
                        >
                          {s.status === 'PAID' ? `PAID (${s.method === 'ONLINE' ? 'QR' : 'CASH'})` : s.status}
                        </span>
                      </td>

                      <td className="py-3.5 pr-4 align-top">
                        {s.games.length === 0 ? (
                          <span className="text-xs text-[#98ABA2]">No games registered yet</span>
                        ) : (
                          <div className="flex max-w-md flex-wrap gap-1.5">
                            {s.games.map((g) => (
                              <span
                                key={g.ticketCode}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] ${
                                  g.paymentStatus === 'PAID' || g.paymentStatus === 'FREE'
                                    ? 'border-[rgba(34,240,140,0.3)] bg-[#050A08] text-[#F2F7F4]'
                                    : 'border-[rgba(245,158,11,0.35)] bg-[#050A08] text-[#fcd34d]'
                                }`}
                              >
                                <span>{g.name}</span>
                                <span className="font-mono text-[#C2D4CA]">{formatInr(g.pricePaise)}</span>
                                <span
                                  className={`rounded px-1 py-0.5 font-mono text-[9px] font-bold uppercase ${
                                    g.paymentStatus === 'PAID' || g.paymentStatus === 'FREE'
                                      ? 'bg-[rgba(34,240,140,0.16)] text-[#22F08C]'
                                      : 'bg-[rgba(245,158,11,0.16)] text-[#fcd34d]'
                                  }`}
                                >
                                  {g.paymentStatus}
                                </span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 pr-4 align-top">
                        <div className="font-mono text-base font-bold text-[#22F08C]">
                          {formatInr(s.paidTotalPaise)}
                        </div>
                        <div className="text-[11px] text-[#98ABA2]">{s.games.length} games</div>
                        {s.totalPaise > s.paidTotalPaise && (
                          <div className="font-mono text-[10px] text-[#fcd34d]">
                            Pending: {formatInr(s.totalPaise - s.paidTotalPaise)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 align-top text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          {s.status !== 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => openAddGamesModal(s.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(34,240,140,0.5)] bg-[rgba(34,240,140,0.12)] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#22F08C] transition-all hover:bg-[#22F08C] hover:text-[#050A08]"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add Games
                            </button>
                          )}

                          {s.status === 'PENDING' && s.games.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPendingPayStudentId(s.id);
                                setPendingMethod('CASH');
                                setPendingRef('');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[rgba(245,158,11,0.45)] bg-[rgba(245,158,11,0.12)] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#fcd34d] hover:bg-[#f59e0b] hover:text-[#050A08]"
                            >
                              Pay Pending
                            </button>
                          )}

                          {s.status === 'PAID' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleResendEmail(s.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[rgba(34,240,140,0.2)] px-2.5 py-1 font-mono text-[10px] text-[#C2D4CA] hover:border-[#22F08C] hover:text-[#22F08C]"
                            >
                              <Mail className="h-3 w-3" /> Resend Mail
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setResetStudentId(s.id);
                              setAdminNewPassword('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[rgba(34,240,140,0.22)] px-2.5 py-1 font-mono text-[10px] text-[#98ABA2] hover:border-[#22F08C] hover:text-[#22F08C]"
                          >
                            Reset Pass
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-[#98ABA2]">
                        No matching students found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: 19 GAMES ROSTER & SCHEDULE */}
        {activeTab === 'games' && (
          <section className="space-y-6">
            <div className="rounded-[14px] border border-[rgba(34,240,140,0.22)] bg-[#08110D]/90 p-6 space-y-4">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#22F08C]">
                  SECTOR 02 // COMPETITION ROSTER
                </span>
                <h2 className="mt-1 font-sans text-xl font-bold text-[#F2F7F4]">
                  Ayaschya 27 — All {games.length} Games &amp; Entry Fees
                </h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {games.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border border-[rgba(34,240,140,0.18)] bg-[#050A08]/80 p-4 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="uppercase text-[#22F08C]">
                          {g.minTeamSize === g.maxTeamSize
                            ? g.minTeamSize === 1
                              ? 'Solo'
                              : `${g.minTeamSize} Players`
                            : `${g.minTeamSize}-${g.maxTeamSize} Players`}
                        </span>
                        <span className="font-bold text-[#F2F7F4]">{formatInr(g.entryFeePaise)}</span>
                      </div>
                      <h3 className="mt-1.5 font-sans text-base font-bold text-[#F2F7F4]">{g.name}</h3>
                    </div>
                    <div className="flex items-center justify-between border-t border-[rgba(34,240,140,0.12)] pt-2 font-mono text-[11px] text-[#98ABA2]">
                      <span>{g.venue || 'Venue TBA'}</span>
                      <span className="text-[#22F08C]">{g.registeredCount ?? 0} registered</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[14px] border border-[rgba(34,240,140,0.22)] bg-[#08110D]/90 p-6 space-y-4">
              <h3 className="font-sans text-lg font-bold text-[#F2F7F4]">
                Edit Game Schedule, Coordinators &amp; Winner
              </h3>
              <form onSubmit={handleSaveGameSchedule} className="space-y-3">
                <select
                  value={selectedGameId}
                  onChange={(e) => {
                    const g = games.find((item) => item.id === e.target.value);
                    setSelectedGameId(e.target.value);
                    setVenue(g?.venue || '');
                    setTime(g?.time || '');
                    setDate(g?.date || '');
                    setOrganizersInfo(g?.organizersInfo || '');
                    setWinnerInfo(g?.winnerInfo || '');
                    setGameImageUrl(g?.imageUrl || '');
                  }}
                  className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-sm text-[#F2F7F4]"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    placeholder="Venue (blank = TBA)"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <input
                    placeholder="Time (blank = TBA)"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <input
                    placeholder="Date (blank = TBA)"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Game Coordinators & Contact Numbers (e.g. Rahul Roy (+91 98...), ...)"
                  value={organizersInfo}
                  onChange={(e) => setOrganizersInfo(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                />
                <input
                  placeholder="Official Winner / Results (leave blank until announced)"
                  value={winnerInfo}
                  onChange={(e) => setWinnerInfo(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                />
                <input
                  placeholder="Dynamic Cover Image URL (Google Drive share link or HTTPS)"
                  value={gameImageUrl}
                  onChange={(e) => setGameImageUrl(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#22F08C] px-5 py-2 font-mono text-xs font-bold uppercase text-[#050A08]"
                >
                  Save Game Details
                </button>
              </form>
            </div>
          </section>
        )}

        {/* TAB 3: TEAM PHOTOS & SPONSORS */}
        {activeTab === 'team' && (
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Dynamic Team / Organizers Editor */}
            <div className="rounded-[14px] border border-[rgba(34,240,140,0.22)] bg-[#08110D]/90 p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#22F08C]">
                    TEAM PHOTOS // /ABOUT PAGE
                  </span>
                  <h2 className="mt-1 font-sans text-xl font-bold text-[#F2F7F4]">
                    Organizers &amp; Class Reps
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => selectOrganizerForEdit('NEW')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[rgba(34,240,140,0.3)] px-3 py-1.5 font-mono text-[11px] uppercase text-[#22F08C]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Member
                </button>
              </div>

              <select
                value={selectedOrgId}
                onChange={(e) => selectOrganizerForEdit(e.target.value)}
                aria-label="Select team member to edit"
                className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
              >
                <option value="NEW">+ New Team Member</option>
                {orgList.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.wing})
                  </option>
                ))}
              </select>

              <form onSubmit={handleSaveOrganizer} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Full Name"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <input
                    required
                    placeholder="Role Title"
                    value={orgRoleTitle}
                    onChange={(e) => setOrgRoleTitle(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <select
                    value={orgWing}
                    onChange={(e) => setOrgWing(e.target.value as Wing)}
                    aria-label="Committee wing"
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  >
                    <option value={Wing.GENERAL}>General</option>
                    <option value={Wing.FINANCE}>Finance</option>
                    <option value={Wing.GAMES}>Games</option>
                    <option value={Wing.CULTURAL}>Cultural</option>
                    <option value={Wing.CLASS_REP}>Class Rep</option>
                    <option value={Wing.DEVELOPER}>Developer</option>
                  </select>
                  <input
                    placeholder="Class (if CR)"
                    value={orgClassName}
                    onChange={(e) => setOrgClassName(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <input
                    type="number"
                    placeholder="Sort"
                    value={orgSort}
                    onChange={(e) => setOrgSort(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Phone"
                    value={orgPhone}
                    onChange={(e) => setOrgPhone(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <input
                    placeholder="Email"
                    value={orgEmail}
                    onChange={(e) => setOrgEmail(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <input
                    placeholder="Photo URL (/asset/... or https://...)"
                    value={orgImageUrl}
                    onChange={(e) => setOrgImageUrl(e.target.value)}
                    className="flex-1 rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <label className="cursor-pointer rounded-lg border border-[rgba(34,240,140,0.3)] bg-[#050A08] px-3 py-2 font-mono text-[11px] text-[#C2D4CA] hover:border-[#22F08C]">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleAvatarUpload(e, setOrgImageUrl)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <input
                  placeholder="LinkedIn URL (https://linkedin.com/in/...)"
                  value={orgLinkedinUrl}
                  onChange={(e) => setOrgLinkedinUrl(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                />
                {orgImageUrl && (
                  <div className="flex items-center gap-3 rounded-lg border border-[rgba(34,240,140,0.16)] bg-[#050A08] p-2">
                    <img
                      src={orgImageUrl}
                      alt={orgName || 'Team preview'}
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span className="font-mono text-[11px] text-[#98ABA2]">Dynamic profile preview</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-[#22F08C] px-5 py-2 font-mono text-xs font-bold uppercase text-[#050A08]"
                >
                  Save Team Member
                </button>
              </form>
            </div>

            {/* Dynamic Sponsorship Manager */}
            <div className="rounded-[14px] border border-[rgba(34,240,140,0.22)] bg-[#08110D]/90 p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#22F08C]">
                    SPONSORS // HOMEPAGE SECTION
                  </span>
                  <h2 className="mt-1 font-sans text-xl font-bold text-[#F2F7F4]">
                    Sponsors &amp; Partners
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => selectSponsorForEdit('NEW')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[rgba(34,240,140,0.3)] px-3 py-1.5 font-mono text-[11px] uppercase text-[#22F08C]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Sponsor
                </button>
              </div>

              <select
                value={selectedSponsorId}
                onChange={(e) => selectSponsorForEdit(e.target.value)}
                aria-label="Select sponsor to edit"
                className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
              >
                <option value="NEW">+ New Sponsor</option>
                {sponsorList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.tier}
                  </option>
                ))}
              </select>

              <form onSubmit={handleSaveSponsor} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Sponsor Name"
                    value={spName}
                    onChange={(e) => setSpName(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <input
                    required
                    placeholder="Tier (e.g. Title, Gold, Media)"
                    value={spTier}
                    onChange={(e) => setSpTier(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    placeholder="Website URL (optional)"
                    value={spWebsiteUrl}
                    onChange={(e) => setSpWebsiteUrl(e.target.value)}
                    className="col-span-2 rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <input
                    type="number"
                    placeholder="Sort"
                    value={spSort}
                    onChange={(e) => setSpSort(e.target.value)}
                    className="rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <input
                    placeholder="Logo URL (/asset/... or https://...)"
                    value={spLogoUrl}
                    onChange={(e) => setSpLogoUrl(e.target.value)}
                    className="flex-1 rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                  <label className="cursor-pointer rounded-lg border border-[rgba(34,240,140,0.3)] bg-[#050A08] px-3 py-2 font-mono text-[11px] text-[#C2D4CA] hover:border-[#22F08C]">
                    Upload Logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleAvatarUpload(e, setSpLogoUrl)}
                      className="sr-only"
                    />
                  </label>
                </div>
                {spLogoUrl && (
                  <div className="flex items-center gap-3 rounded-lg border border-[rgba(34,240,140,0.16)] bg-[#050A08] p-2">
                    <img
                      src={spLogoUrl}
                      alt={spName || 'Sponsor logo'}
                      className="h-10 w-10 rounded object-contain"
                    />
                    <span className="font-mono text-[11px] text-[#98ABA2]">Sponsor logo preview</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-[#22F08C] px-5 py-2 font-mono text-xs font-bold uppercase text-[#050A08]"
                >
                  Save Sponsor
                </button>
              </form>
            </div>
          </section>
        )}

        {/* TAB 4: QR CHECK-IN & SITE SETTINGS */}
        {activeTab === 'desk' && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-[14px] border border-[rgba(34,240,140,0.22)] bg-[#08110D]/90 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#22F08C]" />
                <h2 className="font-sans text-xl font-bold text-[#F2F7F4]">ML-DSA QR Check-In</h2>
              </div>
              <form onSubmit={handleCheckin} className="space-y-3">
                <input
                  required
                  placeholder="AY27-..."
                  value={ticketCode}
                  onChange={(e) => setTicketCode(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2.5 font-mono text-sm text-[#F2F7F4]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#22F08C] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#050A08]"
                >
                  <CheckCircle2 className="h-4 w-4" /> Verify &amp; Check In
                </button>
              </form>
              {checkinMsg && <p className="font-mono text-xs text-[#C2D4CA]">{checkinMsg}</p>}
            </div>

            <div className="rounded-[14px] border border-[rgba(34,240,140,0.22)] bg-[#08110D]/90 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-[#22F08C]" />
                <h2 className="font-sans text-xl font-bold text-[#F2F7F4]">
                  Footer, Copyright &amp; Payment QR Settings
                </h2>
              </div>
              <form onSubmit={handleSaveSettings} className="space-y-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-[#98ABA2]">
                    Copyright Holder
                  </label>
                  <input
                    value={copyrightHolder}
                    onChange={(e) => setCopyrightHolder(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-[#98ABA2]">
                    Credit Text
                  </label>
                  <input
                    value={creditText}
                    onChange={(e) => setCreditText(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-[#98ABA2]">
                    College Address
                  </label>
                  <input
                    value={collegeAddress}
                    onChange={(e) => setCollegeAddress(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#22F08C] px-5 py-2 font-mono text-xs font-bold uppercase text-[#050A08]"
                  >
                    Update Site Settings
                  </button>
                  <span className="font-mono text-[11px] text-[#98ABA2]">
                    Active Desk QR ({QR_OWNERS[activeQrSlot].label}) is managed in Master Control.
                  </span>
                </div>
              </form>
            </div>
          </section>
        )}
      </main>

      {/* ADD MORE GAMES + CASH / QR PAYMENT MODAL */}
      {modalStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-games-modal-title"
        >
          <div className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-[rgba(34,240,140,0.4)] bg-[#07110D] p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[rgba(34,240,140,0.16)] pb-4">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#22F08C]">
                  SECTOR // EVENT REGISTRATION DESK
                </span>
                <h2 id="add-games-modal-title" className="mt-1 font-sans text-xl font-bold text-[#F2F7F4]">
                  {addGamesReceipt ? 'Registration Successful!' : `Add More Games — ${modalStudent.name}`}
                </h2>
                <p className="text-xs text-[#98ABA2]">
                  {modalStudent.email} &bull; {modalStudent.phone} &bull; Paid so far:{' '}
                  <strong className="font-mono text-[#22F08C]">
                    {formatInr(addGamesReceipt ? addGamesReceipt.totalPaidPaise : modalStudent.paidTotalPaise)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={closeAddGamesModal}
                aria-label="Close modal"
                className="rounded-lg border border-[rgba(34,240,140,0.2)] p-2 text-[#98ABA2] hover:border-[#22F08C] hover:text-[#22F08C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {addGamesReceipt ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4 rounded-xl border border-[rgba(34,240,140,0.4)] bg-[rgba(34,240,140,0.1)] p-4">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[rgba(34,240,140,0.18)] text-[#22F08C]">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="font-sans text-lg font-bold text-[#22F08C]">Registration Successful!</h3>
                    <p className="text-xs text-[#C2D4CA]">
                      Added <strong>{addGamesReceipt.addedGames.length}</strong> game
                      {addGamesReceipt.addedGames.length > 1 ? 's' : ''} under{' '}
                      <strong>{modalStudent.name}</strong> via{' '}
                      <strong>{addGamesReceipt.method === 'ONLINE' ? 'QR / ONLINE' : 'CASH'}</strong>.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 rounded-xl border border-[rgba(34,240,140,0.2)] bg-[#050A08] p-4 sm:grid-cols-4">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#98ABA2]">Receipt ID</span>
                    <p className="mt-1 font-mono text-xs font-bold text-[#F2F7F4]">
                      {addGamesReceipt.receiptNo}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#98ABA2]">Payment Ref</span>
                    <p className="mt-1 font-mono text-xs text-[#F2F7F4]">
                      {addGamesReceipt.reference || 'Desk Confirmed'}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#98ABA2]">Paid Now</span>
                    <p className="mt-1 font-mono text-sm font-bold text-[#22F08C]">
                      {formatInr(addGamesReceipt.addedPaise)}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#98ABA2]">Total Paid</span>
                    <p className="mt-1 font-mono text-sm font-bold text-[#22F08C]">
                      {formatInr(addGamesReceipt.totalPaidPaise)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="font-mono text-[10px] uppercase text-[#98ABA2]">
                    Newly Registered Games &amp; ML-DSA Pass Codes
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {addGamesReceipt.addedGames.map((g) => (
                      <span
                        key={g.ticketCode}
                        className="rounded-lg border border-[rgba(34,240,140,0.3)] bg-[#050A08] px-3 py-1.5 font-mono text-xs text-[#F2F7F4]"
                      >
                        {g.name} ({formatInr(g.pricePaise)}) &bull;{' '}
                        <span className="text-[#22F08C]">{g.ticketCode}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-dashed border-[rgba(34,240,140,0.45)] bg-[#050A08] p-4 font-mono text-xs text-[#22F08C]">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span>
                    Confirmation mail sent to <strong>{addGamesReceipt.studentEmail}</strong> (Status:{' '}
                    <strong>{addGamesReceipt.emailStatus}</strong>)
                  </span>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeAddGamesModal}
                    className="rounded-xl bg-[#22F08C] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#050A08]"
                  >
                    Done &amp; Return to Students
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmAddGames} className="space-y-4">
                {addGamesError && (
                  <div className="rounded-lg border border-red-500/50 bg-red-950/40 p-3 font-mono text-xs text-red-200">
                    {addGamesError}
                  </div>
                )}

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#98ABA2]" />
                  <input
                    type="search"
                    placeholder="Filter games..."
                    value={modalGameSearch}
                    onChange={(e) => setModalGameSearch(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] py-2 pl-9 pr-3 text-xs text-[#F2F7F4]"
                  />
                </div>

                <div className="grid max-h-64 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 md:grid-cols-3">
                  {modalFilteredGames.map((game) => {
                    const isRegistered = modalRegisteredGameIds.has(game.id);
                    const isSelected = addGameIds.includes(game.id);
                    return (
                      <button
                        key={game.id}
                        type="button"
                        disabled={isRegistered}
                        onClick={() => toggleAddGame(game.id)}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-all ${
                          isRegistered
                            ? 'cursor-not-allowed border-[rgba(34,240,140,0.1)] bg-[#050A08]/40 opacity-45'
                            : isSelected
                              ? 'border-[#22F08C] bg-[rgba(34,240,140,0.14)] shadow-[0_0_16px_rgba(34,240,140,0.16)]'
                              : 'border-[rgba(34,240,140,0.18)] bg-[#050A08] hover:border-[#22F08C]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between font-mono text-[10px]">
                          <span className="uppercase text-[#22F08C]">
                            {game.minTeamSize === game.maxTeamSize
                              ? game.minTeamSize === 1
                                ? 'Solo'
                                : `${game.minTeamSize}P`
                              : `${game.minTeamSize}-${game.maxTeamSize}P`}
                          </span>
                          <span className="font-bold text-[#F2F7F4]">{formatInr(game.entryFeePaise)}</span>
                        </div>
                        <strong className="text-sm text-[#F2F7F4]">{game.name}</strong>
                        <span className="font-mono text-[10px] text-[#98ABA2]">
                          {isRegistered ? 'Already Registered' : isSelected ? 'Selected ✓' : '+ Add Game'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Payment Method: Cash or QR */}
                <div className="grid gap-4 rounded-xl border border-[rgba(34,240,140,0.2)] bg-[#050A08]/85 p-4 md:grid-cols-[1fr_auto]">
                  <div className="space-y-3">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#98ABA2]">
                      Select Payment Option
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAddPayMethod('CASH')}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all ${
                          addPayMethod === 'CASH'
                            ? 'border-[#22F08C] bg-[rgba(34,240,140,0.14)] text-[#22F08C]'
                            : 'border-[rgba(34,240,140,0.18)] bg-[#07110D] text-[#F2F7F4]'
                        }`}
                      >
                        <Banknote className="h-5 w-5 shrink-0" />
                        <div>
                          <div className="text-xs font-bold">Pay by Cash</div>
                          <div className="text-[11px] text-[#98ABA2]">Collect at desk</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAddPayMethod('ONLINE')}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all ${
                          addPayMethod === 'ONLINE'
                            ? 'border-[#22F08C] bg-[rgba(34,240,140,0.14)] text-[#22F08C]'
                            : 'border-[rgba(34,240,140,0.18)] bg-[#07110D] text-[#F2F7F4]'
                        }`}
                      >
                        <QrCode className="h-5 w-5 shrink-0" />
                        <div>
                          <div className="text-xs font-bold">Pay by QR</div>
                          <div className="text-[11px] text-[#98ABA2]">Scan UPI QR code</div>
                        </div>
                      </button>
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-[#98ABA2]">
                        {addPayMethod === 'ONLINE'
                          ? 'UPI Transaction / UTR Reference (Optional)'
                          : 'Cash Slip / Desk Note (Optional)'}
                      </label>
                      <input
                        value={addPayRef}
                        onChange={(e) => setAddPayRef(e.target.value)}
                        placeholder={addPayMethod === 'ONLINE' ? 'e.g. UTR 41892031982' : 'e.g. Desk Counter #1'}
                        className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#07110D] px-3 py-2 text-xs text-[#F2F7F4]"
                      />
                    </div>
                  </div>

                  {addPayMethod === 'ONLINE' && (
                    <PaymentQrPanel
                      amountPaise={addGamesSubtotalPaise}
                      note={`${modalStudent.name} Games`}
                      activeQrSlot={activeQrSlot}
                      customQrSrc={activeCustomQrSrc}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(34,240,140,0.16)] pt-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Receipt className="h-4 w-4 text-[#22F08C]" />
                    <span>
                      {selectedAddGames.length} game{selectedAddGames.length === 1 ? '' : 's'} selected &bull;
                      Payable:{' '}
                      <strong className="font-mono text-[#22F08C]">
                        {formatInr(addGamesSubtotalPaise)}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={closeAddGamesModal}
                      className="rounded-lg border border-[rgba(34,240,140,0.25)] px-4 py-2 font-mono text-xs text-[#C2D4CA]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busy || selectedAddGames.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#22F08C] px-4 py-2 font-mono text-xs font-bold uppercase text-[#050A08] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {busy
                        ? 'Registering & Sending Mail...'
                        : `Confirm ${addPayMethod === 'ONLINE' ? 'QR' : 'Cash'} & Register (${formatInr(addGamesSubtotalPaise)})`}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PENDING STUDENT PAYMENT MODAL */}
      {resetStudentId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[rgba(34,240,140,0.4)] bg-[#07110D] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-[rgba(34,240,140,0.16)] pb-3">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#22F08C]">
                  ADMIN DESK // PASSWORD RESET
                </span>
                <h2 className="mt-1 font-sans text-lg font-bold text-[#F2F7F4]">
                  {students.find((s) => s.id === resetStudentId)?.name || 'Student'}
                </h2>
                <p className="text-xs text-[#98ABA2]">
                  {students.find((s) => s.id === resetStudentId)?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetStudentId(null)}
                className="rounded-lg border border-[rgba(34,240,140,0.2)] p-1.5 text-[#98ABA2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdminResetStudentPassword} className="space-y-3">
              <label className="block font-mono text-[11px] uppercase text-[#98ABA2]">
                New Password (min 8 chars)
                <input
                  type="text"
                  required
                  minLength={8}
                  value={adminNewPassword}
                  onChange={(e) => setAdminNewPassword(e.target.value)}
                  placeholder="Enter new password for student"
                  className="mt-1 w-full rounded-lg border border-[rgba(34,240,140,0.25)] bg-[#050A08] px-3 py-2 text-sm text-[#F2F7F4]"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetStudentId(null)}
                  className="rounded-lg border border-[rgba(34,240,140,0.2)] px-4 py-2 font-mono text-xs text-[#98ABA2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-[#22F08C] px-4 py-2 font-mono text-xs font-bold uppercase text-[#050A08] disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingPayStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto max-h-[92vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-[rgba(34,240,140,0.4)] bg-[#07110D] p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#22F08C]">
                  CONFIRM PENDING PAYMENT
                </span>
                <h2 className="mt-1 font-sans text-xl font-bold text-[#F2F7F4]">
                  {pendingPayStudent.name}
                </h2>
                <p className="text-xs text-[#98ABA2]">
                  Total Due:{' '}
                  <strong className="font-mono text-[#22F08C]">
                    {formatInr(pendingPayStudent.totalPaise)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingPayStudentId(null)}
                className="rounded-lg border border-[rgba(34,240,140,0.2)] p-2 text-[#98ABA2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 rounded-xl border border-[rgba(34,240,140,0.2)] bg-[#050A08] p-3">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[#98ABA2]">
                Itemized Bill Summary ({pendingPayStudent.games.length} Games)
              </p>
              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {pendingPayStudent.games.map((g) => (
                  <div key={g.gameId} className="flex items-center justify-between gap-2 text-[#F2F7F4]">
                    <span className="truncate">{g.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[#22F08C]">{formatInr(g.pricePaise)}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRemovePendingGame(pendingPayStudent.id, g.gameId, g.name)}
                        title={`Remove ${g.name} from student`}
                        aria-label={`Remove ${g.name}`}
                        className="rounded border border-red-500/35 px-1.5 py-0.5 font-mono text-[10px] text-red-300 hover:bg-red-500/20 disabled:opacity-40"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-[rgba(34,240,140,0.16)] pt-2 font-mono text-xs font-bold">
                <span className="text-[#98ABA2]">TOTAL</span>
                <span className="text-[#22F08C]">{formatInr(pendingPayStudent.totalPaise)}</span>
              </div>
            </div>

            <form onSubmit={confirmPendingPayment} className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingMethod('CASH')}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 font-mono text-xs font-bold uppercase ${
                    pendingMethod === 'CASH'
                      ? 'border-[#22F08C] bg-[#22F08C] text-[#050A08]'
                      : 'border-[rgba(34,240,140,0.2)] bg-[#050A08] text-[#C2D4CA]'
                  }`}
                >
                  <Banknote className="h-4 w-4" /> Pay by Cash
                </button>
                <button
                  type="button"
                  onClick={() => setPendingMethod('ONLINE')}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 font-mono text-xs font-bold uppercase ${
                    pendingMethod === 'ONLINE'
                      ? 'border-[#22F08C] bg-[#22F08C] text-[#050A08]'
                      : 'border-[rgba(34,240,140,0.2)] bg-[#050A08] text-[#C2D4CA]'
                  }`}
                >
                  <QrCode className="h-4 w-4" /> Pay by QR
                </button>
              </div>

              {pendingMethod === 'ONLINE' && (
                <PaymentQrPanel
                  amountPaise={pendingPayStudent.totalPaise}
                  note={`${pendingPayStudent.name} Fest`}
                  activeQrSlot={activeQrSlot}
                  customQrSrc={activeCustomQrSrc}
                />
              )}

              <input
                value={pendingRef}
                onChange={(e) => setPendingRef(e.target.value)}
                placeholder="UTR / Cash slip reference (optional)"
                className="w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08] px-3 py-2 text-xs text-[#F2F7F4]"
              />

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#22F08C] py-2.5 font-mono text-xs font-bold uppercase text-[#050A08]"
              >
                {busy
                  ? 'Confirming...'
                  : `Done — Confirm ${pendingMethod === 'ONLINE' ? 'QR' : 'Cash'} Paid`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
