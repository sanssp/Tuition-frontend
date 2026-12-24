import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { MobileHeaderActions } from '../components/layout/MobileHeader';
import { useFeedback } from '../context/FeedbackContext';
import { SlidingTabs } from '../components/ui/SlidingTabs';
import { SwipeToConfirm } from '../components/ui/SwipeToConfirm';
import { getBatchAccent } from '../lib/utils';
import { fireConfetti } from '../lib/confetti';
import {
  buildUpiLink,
  buildUpiQrUrl,
  getTutorProfile,
  getTutorUpiQrImage,
  saveTutorUpiQrImage,
} from '../lib/upi';
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Edit2,
  GraduationCap,
  IndianRupee,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Moon,
  Palette,
  Phone,
  QrCode,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';

const SUGGESTED_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Computer Science',
  'History',
  'Geography',
  'Economics',
  'Accountancy',
];

function Toggle({ enabled, onChange, label }) {
  return (
    <button
      type="button"
      className={`${
        enabled
          ? 'bg-red-600 shadow-[0_0_14px_rgba(239,68,68,0.6)]'
          : 'bg-zinc-200 dark:bg-zinc-800/90'
      } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#101420]`}
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={() => onChange(!enabled)}
    >
      <span
        aria-hidden="true"
        className={`${
          enabled ? 'translate-x-5 shadow-md' : 'translate-x-0'
        } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out`}
      />
    </button>
  );
}

function getInitials(name) {
  if (!name) return 'TR';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

function normalizeTel(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 7) return '';
  if (digits.length === 10) return `+91${digits}`;
  if (String(phone).trim().startsWith('+')) return `+${digits}`;
  return `+91${digits.slice(-10)}`;
}

export default function Settings({ initialTab = 'profile' }) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { batches = [], students = [], feePayments = [], unpaidStudents = [] } = useData();
  const { toast } = useFeedback();

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = getTutorProfile();
    return {
      name: saved.name || 'Tutor',
      email: saved.email || '',
      phone: saved.phone || '',
      tuitionName: saved.tuitionName || 'Setupclass Tuition Hub',
      upiId: saved.upiId || '',
      bio: saved.bio || '',
      city: saved.city || '',
      experience: saved.experience || '',
      subjects: Array.isArray(saved.subjects) ? saved.subjects : [],
      upiQrImage: saved.upiQrImage || '',
    };
  });

  const [activeTab, setActiveTab] = useState(initialTab);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStep, setEditStep] = useState(1);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState(currentUser);
  const [customSubject, setCustomSubject] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const qrInputRef = useRef(null);

  const [settings, setSettings] = useState({
    attendanceReminders: true,
    feeReminders: true,
    classReminders: true,
    noticeAlerts: true,
  });

  const handleToggle = (key) => (value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const activeStudentsCount = useMemo(
    () => students.filter((s) => (s.status || 'Active') === 'Active').length,
    [students]
  );

  const monthlyCollected = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    return feePayments.reduce((sum, p) => {
      const dt = p.date || p.paidDate || p.createdAt;
      if (!dt) return sum;
      const d = new Date(dt);
      if (Number.isNaN(d.getTime())) return sum;
      if (d.getFullYear() === y && d.getMonth() === m) {
        return sum + (Number(p.amount) || 0);
      }
      return sum;
    }, 0);
  }, [feePayments]);

  const profileChecks = useMemo(
    () => [
      { key: 'name', label: 'Full Name', done: Boolean(currentUser.name?.trim() && currentUser.name !== 'Tutor'), step: 1 },
      { key: 'phone', label: 'Add Phone', done: Boolean(currentUser.phone?.trim()), step: 1 },
      { key: 'bio', label: 'Add Bio', done: Boolean(currentUser.bio?.trim()), step: 1 },
      { key: 'tuitionName', label: 'Tuition Name', done: Boolean(currentUser.tuitionName?.trim()), step: 2 },
      { key: 'subjects', label: 'Add Subjects', done: (currentUser.subjects || []).length > 0, step: 2 },
      { key: 'upiId', label: 'Add UPI ID', done: Boolean(currentUser.upiId?.trim()), step: 2 },
      { key: 'upiQrImage', label: 'Upload QR', done: Boolean(currentUser.upiQrImage || getTutorUpiQrImage()), tab: 'upi' },
    ],
    [currentUser]
  );

  const completionPct = useMemo(() => {
    const done = profileChecks.filter((c) => c.done).length;
    return Math.round((done / profileChecks.length) * 100);
  }, [profileChecks]);

  const missingChecks = profileChecks.filter((c) => !c.done);

  const upiLink = useMemo(
    () =>
      buildUpiLink({
        upiId: currentUser.upiId,
        name: currentUser.tuitionName || currentUser.name,
        note: 'Tuition Fee Payment',
      }),
    [currentUser.upiId, currentUser.tuitionName, currentUser.name]
  );

  const qrPreviewUrl = currentUser.upiQrImage || buildUpiQrUrl(upiLink, 240);
  const telHref = normalizeTel(currentUser.phone);

  const handleCopy = (label, value) => {
    if (!value) return;
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopiedField(label);
        toast.success(`${label} copied!`);
        setTimeout(() => setCopiedField(''), 1800);
      })
      .catch(() => {
        toast.error(`Could not copy ${label}`);
      });
  };

  const handleShareProfile = async () => {
    const lines = [
      `*${currentUser.tuitionName || 'Setupclass Tuition'}*`,
      `Tutor: ${currentUser.name}`,
      currentUser.subjects?.length ? `Subjects: ${currentUser.subjects.join(', ')}` : null,
      currentUser.experience ? `Experience: ${currentUser.experience}` : null,
      currentUser.city ? `Location: ${currentUser.city}` : null,
      currentUser.phone ? `Contact: ${currentUser.phone}` : null,
      currentUser.email ? `Email: ${currentUser.email}` : null,
      currentUser.upiId ? `UPI: ${currentUser.upiId}` : null,
      '',
      'Powered by Setupclass: https://play.google.com/store/apps/details?id=com.bindatech.setupclass',
    ].filter(Boolean);

    const shareText = lines.join('\n');
    if (navigator.share) {
      try {
        await navigator.share({
          title: currentUser.tuitionName || currentUser.name,
          text: shareText,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    handleCopy('Profile card', shareText);
  };

  const handleOpenEditModal = (initialStep = 1) => {
    setEditFormData({ ...currentUser, subjects: [...(currentUser.subjects || [])] });
    setEditStep(initialStep);
    setCustomSubject('');
    setIsEditModalOpen(true);
  };

  const toggleSubject = (subj) => {
    setEditFormData((prev) => {
      const list = prev.subjects || [];
      return list.includes(subj)
        ? { ...prev, subjects: list.filter((s) => s !== subj) }
        : { ...prev, subjects: [...list, subj] };
    });
  };

  const addCustomSubject = () => {
    const clean = customSubject.trim();
    if (!clean) return;
    if (!(editFormData.subjects || []).includes(clean)) {
      setEditFormData((prev) => ({
        ...prev,
        subjects: [...(prev.subjects || []), clean],
      }));
    }
    setCustomSubject('');
  };

  const handleSaveProfile = (e) => {
    if (e) e.preventDefault();
    if (!editFormData.name?.trim()) {
      toast.warning('Please enter your full name.');
      setEditStep(1);
      return;
    }
    setIsSavingProfile(true);
    try {
      const existing = getTutorProfile();
      const updatedProfile = {
        ...existing,
        ...editFormData,
        name: editFormData.name.trim(),
        tuitionName: editFormData.tuitionName.trim() || 'Setupclass Tuition Hub',
        email: editFormData.email.trim(),
        phone: editFormData.phone.trim(),
        upiId: editFormData.upiId.trim(),
        bio: editFormData.bio.trim(),
        city: editFormData.city.trim(),
        experience: editFormData.experience.trim(),
        subjects: editFormData.subjects || [],
      };
      localStorage.setItem('tutorProfile', JSON.stringify(updatedProfile));
      setCurrentUser(updatedProfile);
      setIsEditModalOpen(false);
      toast.success('Profile updated!');
      fireConfetti();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.warning('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.warning('Please upload a QR image under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const updated = saveTutorUpiQrImage(dataUrl);
      if (updated) {
        setCurrentUser((prev) => ({ ...prev, upiQrImage: dataUrl }));
        toast.success('UPI QR image saved!');
        fireConfetti();
      } else {
        toast.error('Could not save QR image.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveQr = () => {
    saveTutorUpiQrImage('');
    setCurrentUser((prev) => ({ ...prev, upiQrImage: '' }));
    toast.success('Custom QR removed.');
  };

  const confirmLogout = () => {
    localStorage.removeItem('tutorToken');
    localStorage.removeItem('tutorProfile');
    localStorage.removeItem('studentToken');
    localStorage.removeItem('studentProfile');
    setIsLogoutModalOpen(false);
    window.location.href = '/login';
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-36">
      {/* 1. Top Mobile App Header */}
      <div className="flex items-center justify-between gap-2 relative z-40 pt-1 px-0.5">
        <div className="flex items-center space-x-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="liquid-glass w-9 h-9 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:text-red-500 active:scale-90 transition-all cursor-pointer flex-shrink-0"
            title="Back to Home"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
          </button>
          <div className="min-w-0 truncate">
            <h1 className="text-lg sm:text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight leading-tight truncate">
              Profile & Settings
            </h1>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-none mt-0.5 truncate">
              Profile, UPI & preferences
            </p>
          </div>
        </div>
        <MobileHeaderActions />
      </div>

      {/* 2. Liquid Glass Educator Hero Card (Compact, Balanced, High-Contrast) */}
      <section
        aria-label="Tutor profile"
        className="glass-hero relative overflow-hidden rounded-[28px] p-4 sm:p-5 space-y-3.5"
      >
        <div className="pointer-events-none absolute -top-10 -right-8 w-44 h-44 rounded-full bg-red-500/22 dark:bg-red-500/24 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-14 -left-8 w-44 h-44 rounded-full bg-indigo-500/14 dark:bg-indigo-500/18 blur-3xl" />

        <div className="relative z-10 space-y-3.5">
          {/* Horizontal Identity Row (Avatar + Name/Info + Actions) */}
          <div className="flex items-start gap-3.5">
            <div className="relative flex-shrink-0">
              <div className="w-15 h-15 sm:w-18 sm:h-18 rounded-full p-[2.5px] bg-gradient-to-tr from-red-600 via-rose-500 to-amber-400 shadow-lg shadow-red-600/25">
                <div
                  translate="no"
                  className="notranslate w-full h-full rounded-full bg-zinc-900 text-white font-heading font-extrabold text-lg sm:text-xl flex items-center justify-center shadow-inner"
                >
                  {getInitials(currentUser.name)}
                </div>
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#121622] flex items-center justify-center shadow-sm"
              >
                <BadgeCheck className="w-3 h-3 text-white" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    translate="no"
                    className="notranslate text-lg sm:text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight leading-tight truncate"
                  >
                    {currentUser.name}
                  </h2>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                      <Building2 className="w-3 h-3 text-red-500 flex-shrink-0" />
                      <span translate="no" className="notranslate truncate max-w-[140px]">
                        {currentUser.tuitionName}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[9px] font-extrabold uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </span>
                  </div>
                </div>

                {/* Compact Top-Right Actions */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={handleShareProfile}
                    className="liquid-glass w-8 h-8 rounded-full text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                    title="Share Tutor Profile"
                  >
                    <Share2 className="w-3.5 h-3.5 text-red-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(1)}
                    className="liquid-glass-red h-8 px-3 rounded-full text-[11px] font-bold text-white inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>

              {/* 1-Tap Copy & Call Contact Pills */}
              <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                {currentUser.email && (
                  <button
                    type="button"
                    onClick={() => handleCopy('Email', currentUser.email)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-[10.5px] font-medium text-zinc-700 dark:text-zinc-300 hover:border-red-500/35 active:scale-95 transition-all cursor-pointer max-w-full"
                  >
                    <Mail className="w-3 h-3 text-red-500 flex-shrink-0" />
                    <span translate="no" className="notranslate truncate max-w-[165px]">
                      {currentUser.email}
                    </span>
                    {copiedField === 'Email' ? (
                      <Check className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <Copy className="w-2.5 h-2.5 text-zinc-400 flex-shrink-0" />
                    )}
                  </button>
                )}

                {currentUser.phone && (
                  <div className="inline-flex items-center rounded-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleCopy('Phone', currentUser.phone)}
                      className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 text-[10.5px] font-mono font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Phone className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                      <span translate="no" className="notranslate">
                        {currentUser.phone}
                      </span>
                    </button>
                    {telHref && (
                      <a
                        href={`tel:${telHref}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 border-l border-zinc-200/80 dark:border-white/[0.09] text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                      >
                        Call
                      </a>
                    )}
                  </div>
                )}

                {currentUser.city && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-100/90 dark:bg-white/[0.05] border border-zinc-200/70 dark:border-white/[0.07] text-[10.5px] font-medium text-zinc-600 dark:text-zinc-300">
                    <MapPin className="w-3 h-3 text-rose-400 flex-shrink-0" />
                    <span translate="no" className="notranslate">
                      {currentUser.city}
                    </span>
                  </span>
                )}

                {currentUser.upiId && (
                  <button
                    type="button"
                    onClick={() => handleCopy('UPI ID', currentUser.upiId)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10.5px] font-mono font-bold text-emerald-700 dark:text-emerald-400 active:scale-95 transition-all cursor-pointer"
                  >
                    <Wallet className="w-3 h-3 flex-shrink-0" />
                    <span translate="no" className="notranslate truncate max-w-[140px]">
                      {currentUser.upiId}
                    </span>
                    {copiedField === 'UPI ID' ? (
                      <Check className="w-3 h-3 flex-shrink-0" />
                    ) : (
                      <Copy className="w-2.5 h-2.5 opacity-70 flex-shrink-0" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sleek Single-Row Profile Strength Bar */}
          {completionPct < 100 && (
            <div className="pt-3 border-t border-zinc-200/70 dark:border-white/[0.07] space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Profile Strength
                </span>
                <span className="font-extrabold tabular-nums text-red-600 dark:text-rose-400">
                  {completionPct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-200/80 dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-500 via-rose-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <div className="relative min-w-0 w-full">
                <div
                  className="flex flex-nowrap items-center gap-1.5 w-full max-w-full overflow-x-auto overscroll-x-contain touch-pan-x scroll-smooth pb-1 pr-6"
                  style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}
                >
                  {missingChecks.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        item.tab ? setActiveTab(item.tab) : handleOpenEditModal(item.step)
                      }
                      className="flex-shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full bg-red-500/12 border border-red-500/30 text-[10.5px] font-bold text-red-600 dark:text-rose-200 hover:bg-red-500/20 active:scale-95 transition-all cursor-pointer"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 bottom-1 w-8 bg-gradient-to-l from-white/95 dark:from-[#121622]/95 to-transparent"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. Compact 2x2 Interactive Live KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => navigate('/students')}
          className="surface-card press-scale rounded-2xl p-3 text-left cursor-pointer group flex items-center gap-3 relative overflow-hidden"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-500/14 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none">
              {activeStudentsCount}
            </p>
            <p className="text-[10.5px] font-semibold text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              Students
            </p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-400/70 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/batches')}
          className="surface-card press-scale rounded-2xl p-3 text-left cursor-pointer group flex items-center gap-3 relative overflow-hidden"
        >
          <div className="w-10 h-10 rounded-xl bg-red-500/14 border border-red-500/20 text-red-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none">
              {batches.length}
            </p>
            <p className="text-[10.5px] font-semibold text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              Batches
            </p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-400/70 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/fees')}
          className="surface-card press-scale rounded-2xl p-3 text-left cursor-pointer group flex items-center gap-3 relative overflow-hidden"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/14 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
            <IndianRupee className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none truncate">
              ₹{monthlyCollected.toLocaleString('en-IN')}
            </p>
            <p className="text-[10.5px] font-semibold text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              Collected
            </p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-400/70 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/fees')}
          className="surface-card press-scale rounded-2xl p-3 text-left cursor-pointer group flex items-center gap-3 relative overflow-hidden"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/14 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
            <Clock className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none">
              {unpaidStudents.length}
            </p>
            <p className="text-[10.5px] font-semibold text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              Pending
            </p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-400/70 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
        </button>
      </div>

      {/* 4. Sliding Pill Tabs (Short labels so zero truncation in BN / HI / EN) */}
      <SlidingTabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: 'profile', label: 'Profile' },
          { value: 'batches', label: 'Batches' },
          { value: 'upi', label: 'UPI' },
          { value: 'settings', label: 'Settings' },
        ]}
      />

      {/* TAB: PROFILE */}
      {activeTab === 'profile' && (
        <div className="space-y-4">
          <div className="surface-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
                About Tutor
              </h3>
              <button
                type="button"
                onClick={() => handleOpenEditModal(1)}
                className="text-xs font-bold text-red-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                {currentUser.bio ? 'Edit' : '+ Add Bio'}
              </button>
            </div>
            {currentUser.bio ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {currentUser.bio}
              </p>
            ) : (
              <p className="text-xs text-zinc-400 dark:text-zinc-500 italic">
                Add a short introduction about your teaching style and experience. It also appears when you share your profile card with parents.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-zinc-200/70 dark:border-white/[0.07]">
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-zinc-50/80 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/[0.06]">
                <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Experience
                  </p>
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
                    {currentUser.experience || 'Not added yet'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-zinc-50/80 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/[0.06]">
                <MapPin className="w-4 h-4 text-red-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Location
                  </p>
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
                    {currentUser.city || 'Not added yet'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="surface-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white inline-flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-red-500" />
                Subjects & Specializations
              </h3>
              <button
                type="button"
                onClick={() => handleOpenEditModal(2)}
                className="text-xs font-bold text-red-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            {(currentUser.subjects || []).length > 0 ? (
              <div className="flex items-center gap-2 flex-wrap">
                {currentUser.subjects.map((subj) => (
                  <span
                    key={subj}
                    className="px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-600 dark:text-rose-300"
                  >
                    {subj}
                  </span>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-zinc-50/80 dark:bg-white/[0.03] border border-dashed border-zinc-300/70 dark:border-white/[0.12]">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No subjects selected yet.
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(2)}
                  className="px-3 py-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
                >
                  + Add Subjects
                </button>
              </div>
            )}
          </div>

          <div className="surface-card rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Manage Students', icon: Users, to: '/students', color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10' },
                { label: 'Take Attendance', icon: CheckCircle2, to: '/attendance', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10' },
                { label: 'Collect Fees', icon: IndianRupee, to: '/fees', color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10' },
                { label: 'Class Schedule', icon: Calendar, to: '/schedule', color: 'text-red-600 dark:text-rose-400 bg-red-500/10' },
              ].map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => navigate(action.to)}
                  className="p-3 rounded-2xl bg-zinc-50/80 dark:bg-white/[0.04] border border-zinc-200/70 dark:border-white/[0.07] hover:border-red-500/30 active:scale-95 transition-all flex flex-col items-start gap-2 cursor-pointer"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${action.color}`}>
                    <action.icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 text-left leading-tight">
                    {action.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: BATCHES */}
      {activeTab === 'batches' && (
        <div className="surface-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
              Your Active Batches
            </h3>
            <button
              type="button"
              onClick={() => navigate('/batches')}
              className="text-xs font-bold text-red-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Manage All →
            </button>
          </div>

          {batches.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/20 flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
                  No Batches Yet
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Create your first batch to organize students and classes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/batches')}
                className="liquid-glass-red px-4 py-2 rounded-full text-xs font-bold text-white cursor-pointer"
              >
                + Add First Batch
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-200/70 dark:divide-white/[0.06] rounded-2xl border border-zinc-200/70 dark:border-white/[0.07] overflow-hidden">
              {batches.map((batch) => {
                const accent = getBatchAccent(batch.name);
                const count = students.filter(
                  (s) => s.batchId === batch.id || s.batchName === batch.name
                ).length;
                return (
                  <div
                    key={batch.id || batch._id}
                    onClick={() => navigate('/batches')}
                    className="p-3.5 bg-white/60 dark:bg-white/[0.02] hover:bg-zinc-50 dark:hover:bg-white/[0.05] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          translate="no"
                          className={`notranslate inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${accent.pill}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${accent.dot}`} />
                          {batch.name}
                        </span>
                        {batch.subject && (
                          <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 truncate">
                            {batch.subject}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {count} student{count === 1 ? '' : 's'}
                        </span>
                        {batch.time && (
                          <span translate="no" className="notranslate inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {batch.time}
                          </span>
                        )}
                        {batch.monthlyFee ? (
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            ₹{batch.monthlyFee}/mo
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: UPI & QR */}
      {activeTab === 'upi' && (
        <div className="surface-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white inline-flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-500" />
                UPI Payment Card & QR
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Automatically included in WhatsApp fee reminders & PDF receipts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpenEditModal(2)}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer flex-shrink-0"
            >
              Edit UPI
            </button>
          </div>

          <input
            ref={qrInputRef}
            type="file"
            accept="image/*"
            onChange={handleQrUpload}
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-zinc-50/90 dark:bg-[#0d111a] border border-zinc-200/80 dark:border-white/[0.08]">
            <div className="w-44 h-44 rounded-2xl bg-white p-2.5 shadow-md border border-zinc-200 flex items-center justify-center flex-shrink-0">
              {qrPreviewUrl ? (
                <img
                  src={qrPreviewUrl}
                  alt="Tutor UPI QR Code"
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <div className="text-center text-zinc-400 space-y-1.5 px-2">
                  <QrCode className="w-10 h-10 mx-auto opacity-50" />
                  <p className="text-[10px] font-semibold leading-tight">
                    Add a UPI ID or upload your QR image
                  </p>
                </div>
              )}
            </div>

            <div className="flex-1 w-full space-y-3 text-center sm:text-left">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Saved UPI ID
                </p>
                {currentUser.upiId ? (
                  <div className="mt-1 inline-flex items-center gap-2">
                    <span
                      translate="no"
                      className="notranslate text-sm font-mono font-extrabold text-zinc-900 dark:text-white"
                    >
                      {currentUser.upiId}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('UPI ID', currentUser.upiId)}
                      className="p-1 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-white/[0.08] cursor-pointer"
                      title="Copy UPI ID"
                    >
                      <Copy className="w-3.5 h-3.5 text-emerald-500" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 mt-1">
                    No UPI ID added yet.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => qrInputRef.current?.click()}
                  className="liquid-glass-emerald px-3.5 py-2 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                >
                  {currentUser.upiQrImage ? (
                    <>
                      <Camera className="w-3.5 h-3.5" />
                      <span>Change QR</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload QR Image</span>
                    </>
                  )}
                </button>

                {currentUser.upiQrImage && (
                  <button
                    type="button"
                    onClick={handleRemoveQr}
                    className="liquid-glass px-3 py-2 rounded-full text-xs font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}

                {upiLink && (
                  <a
                    href={upiLink}
                    className="liquid-glass px-3.5 py-2 rounded-full text-xs font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <Wallet className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Test UPI Link</span>
                  </a>
                )}
              </div>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
                Supports PhonePe, GPay, Paytm, BHIM QR screenshots (PNG/JPG up to 2 MB).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SETTINGS (All Preferences, Theme, Security & Logout) */}
      {activeTab === 'settings' && (
        <div className="space-y-5">
          <LanguageSwitcher variant="card" />

          {/* Notification Preferences */}
          <section
            aria-labelledby="notification-preferences-title"
            className="surface-card rounded-[28px] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-500/20 shadow-sm">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <h3 id="notification-preferences-title" className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
                Notification Preferences
              </h3>
            </div>

            <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 overflow-hidden bg-zinc-50/70 dark:bg-[#151a26]/60">
              <div className="px-3 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#101420] text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0 border border-zinc-200/80 dark:border-zinc-800">
                    <Calendar className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-zinc-900 dark:text-white leading-tight">
                      Attendance Reminders
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                      Get notified when attendance is not marked for a class.
                    </p>
                  </div>
                </div>
                <Toggle label="Attendance reminders" enabled={settings.attendanceReminders} onChange={handleToggle('attendanceReminders')} />
              </div>

              <div className="px-3 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#101420] text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 border border-zinc-200/80 dark:border-zinc-800">
                    <IndianRupee className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-zinc-900 dark:text-white leading-tight">
                      Fee Reminders
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                      Automatic notifications for pending and overdue tuition fees.
                    </p>
                  </div>
                </div>
                <Toggle label="Fee reminders" enabled={settings.feeReminders} onChange={handleToggle('feeReminders')} />
              </div>

              <div className="px-3 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#101420] text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0 border border-zinc-200/80 dark:border-zinc-800">
                    <Clock className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-zinc-900 dark:text-white leading-tight">
                      Class Reminders
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                      Receive an alert 15 minutes before scheduled lectures.
                    </p>
                  </div>
                </div>
                <Toggle label="Class reminders" enabled={settings.classReminders} onChange={handleToggle('classReminders')} />
              </div>

              <div className="px-3 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#101420] text-purple-600 dark:text-purple-400 flex items-center justify-center flex-shrink-0 border border-zinc-200/80 dark:border-zinc-800">
                    <Megaphone className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-zinc-900 dark:text-white leading-tight">
                      Notice & Broadcast Alerts
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                      Notify immediately when an announcement is sent.
                    </p>
                  </div>
                </div>
                <Toggle label="Notice and broadcast alerts" enabled={settings.noticeAlerts} onChange={handleToggle('noticeAlerts')} />
              </div>
            </div>
          </section>

          {/* Appearance & Theme */}
          <div className="surface-card rounded-[28px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-500/20 shadow-sm">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white leading-none">
                    Appearance & Theme
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                    Customize your interface visual style
                  </p>
                </div>
              </div>

              <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 uppercase tracking-wider">
                {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div
                onClick={() => setTheme('light')}
                className={`relative p-3.5 rounded-2xl border-2 cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden ${
                  theme === 'light'
                    ? 'border-red-600 bg-red-50/40 dark:bg-zinc-800/90 shadow-md shadow-red-600/10'
                    : 'border-zinc-200/80 dark:border-zinc-800/90 bg-zinc-50/80 dark:bg-[#151a26]/80'
                }`}
              >
                {theme === 'light' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md z-10">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <div className="w-full h-16 rounded-xl bg-white border border-zinc-200 p-2 shadow-inner flex flex-col justify-between mb-3 pointer-events-none">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-600" />
                      <div className="w-8 h-1.5 rounded-full bg-zinc-200" />
                    </div>
                    <div className="w-3 h-3 rounded bg-zinc-100" />
                  </div>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    <div className="h-4 rounded bg-red-50 border border-red-100" />
                    <div className="h-4 rounded bg-zinc-100" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-heading font-extrabold text-zinc-900 dark:text-white block">Light Mode</span>
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium block">Clean & Bright</span>
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20">
                    <Sun className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div
                onClick={() => setTheme('dark')}
                className={`relative p-3.5 rounded-2xl border-2 cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden ${
                  theme === 'dark'
                    ? 'border-red-600 bg-[#121622] shadow-[0_0_24px_rgba(239,68,68,0.25)]'
                    : 'border-zinc-200/80 dark:border-zinc-800/90 bg-zinc-50/80 dark:bg-[#151a26]/80'
                }`}
              >
                {theme === 'dark' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md z-10 shadow-red-600/50">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <div className="w-full h-16 rounded-xl bg-[#090c14] border border-zinc-800 p-2 shadow-inner flex flex-col justify-between mb-3 pointer-events-none">
                  <div className="flex items-center justify-between border-b border-zinc-800/80 pb-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                      <div className="w-8 h-1.5 rounded-full bg-zinc-700" />
                    </div>
                    <div className="w-3 h-3 rounded bg-zinc-800" />
                  </div>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    <div className="h-4 rounded bg-red-950/40 border border-red-500/30" />
                    <div className="h-4 rounded bg-zinc-800/80" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-heading font-extrabold text-zinc-900 dark:text-white block">Dark Mode</span>
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium block">OLED Deep Dark</span>
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                    <Moon className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Account & Security */}
          <div className="surface-card rounded-[28px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-500/20 shadow-sm">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white leading-none">
                    Account & Security
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                    Session credentials & app controls
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active Session
              </span>
            </div>

            <div className="bg-zinc-50/90 dark:bg-[#151a26]/90 rounded-2xl border border-zinc-200/70 dark:border-zinc-800/80 divide-y divide-zinc-200/60 dark:divide-zinc-800/80 overflow-hidden">
              <button
                type="button"
                onClick={() => handleOpenEditModal(2)}
                className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0 border border-red-500/20">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p translate="no" className="notranslate text-xs font-extrabold text-zinc-900 dark:text-white truncate leading-tight">
                      {currentUser.tuitionName || 'Setupclass Tuition Hub'}
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate leading-tight">
                      Role: Master Administrator
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 flex-shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenEditModal(1)}
                className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0 border border-blue-500/20">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-zinc-900 dark:text-white truncate leading-tight">
                      Account Details & Contact
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate leading-tight">
                      Update email, phone & tutor bio
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 flex-shrink-0" />
              </button>

              <div className="w-full p-3.5 flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center flex-shrink-0 border border-purple-500/20">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-zinc-900 dark:text-white truncate leading-tight">
                      Current Device Session
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate leading-tight">
                      Mobile App Client • Active
                    </p>
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)] flex-shrink-0" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              className="w-full py-3.5 px-4 rounded-2xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/30 text-red-600 dark:text-red-400 font-heading font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4 stroke-[2.4]" />
              <span>Log Out of Dashboard</span>
            </button>

            <div className="text-center pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-800/80 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <span>Setupclass Tuition Hub • v2.4.0</span>
              </div>
              <p className="text-[9px] text-zinc-400 dark:text-zinc-600 mt-1.5 font-medium">
                © 2026 Setupclass. All rights reserved.
              </p>
            </div>
          </div>

          <section aria-labelledby="developer-contact-title" className="surface-card rounded-[28px] p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 id="developer-contact-title" className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
                  Contact Developer
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Need help or have feedback? Reach out directly.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-50 dark:bg-[#151a26] border border-zinc-200/70 dark:border-zinc-800/80 px-4 py-3">
              <p className="text-sm font-bold text-zinc-900 dark:text-white">Sanjit Pal</p>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 font-mono">
                +91 83920 56130
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href="tel:+918392056130"
                aria-label="Call developer Sanjit Pal"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-white/[0.04] text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:border-emerald-500/40 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
              >
                <Phone className="w-4 h-4" />
                Call
              </a>
              <a
                href="https://wa.me/918392056130?text=Hi%20Sanjit%2C%20I%20need%20help%20with%20Setupclass."
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Message developer Sanjit Pal on WhatsApp"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            </div>
          </section>
        </div>
      )}

      {/* 2-STEP EDIT PROFILE MODAL */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
          <div
            className="w-full max-w-lg rounded-t-[32px] sm:rounded-3xl bg-white dark:bg-[#101420] border-t sm:border border-zinc-200 dark:border-white/[0.1] shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 duration-200"
            style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="w-12 h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white">
                  Edit Teacher Profile
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Step {editStep} of 2 • {editStep === 1 ? 'Personal & Bio' : 'Institute, Subjects & UPI'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-white/[0.06] flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-5">
              {[
                { num: 1, label: '1. Personal & Bio' },
                { num: 2, label: '2. Institute & UPI' },
              ].map((s) => (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setEditStep(s.num)}
                  className={`py-2 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border ${
                    editStep === s.num
                      ? 'bg-red-500/12 border-red-500/40 text-red-600 dark:text-rose-300'
                      : 'bg-zinc-50 dark:bg-white/[0.03] border-zinc-200/80 dark:border-white/[0.07] text-zinc-500'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <form id="settings-profile-form" onSubmit={handleSaveProfile} className="space-y-4">
              {editStep === 1 ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                      Teacher Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editFormData.name}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={editFormData.email}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. 9876543210"
                        value={editFormData.phone}
                        onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                      Short Bio / Introduction
                    </label>
                    <textarea
                      rows={3}
                      placeholder="e.g. 6+ years helping Class 9–12 students excel in Mathematics & Physics."
                      value={editFormData.bio}
                      onChange={(e) => setEditFormData({ ...editFormData, bio: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30 resize-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                      Tuition / Coaching Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editFormData.tuitionName}
                      onChange={(e) => setEditFormData({ ...editFormData, tuitionName: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Experience
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 5 Years"
                        value={editFormData.experience}
                        onChange={(e) => setEditFormData({ ...editFormData, experience: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        City / Locality
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Kolkata"
                        value={editFormData.city}
                        onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                      UPI ID (for Fee Reminders & QR)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. yourname@okaxis"
                      value={editFormData.upiId}
                      onChange={(e) => setEditFormData({ ...editFormData, upiId: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      Subjects Taught
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {SUGGESTED_SUBJECTS.map((subj) => {
                        const selected = (editFormData.subjects || []).includes(subj);
                        return (
                          <button
                            key={subj}
                            type="button"
                            onClick={() => toggleSubject(subj)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                              selected
                                ? 'bg-red-600 border-red-600 text-white'
                                : 'bg-zinc-50 dark:bg-white/[0.04] border-zinc-200 dark:border-white/[0.1] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            {subj}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add custom subject..."
                        value={customSubject}
                        onChange={(e) => setCustomSubject(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addCustomSubject();
                          }
                        }}
                        className="flex-1 bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={addCustomSubject}
                        className="px-3 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="pt-3 flex items-center gap-2.5">
                {editStep === 2 ? (
                  <button
                    type="button"
                    onClick={() => setEditStep(1)}
                    className="h-[52px] px-5 rounded-full bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-sm font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer shrink-0"
                  >
                    Back
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="h-[52px] px-5 rounded-full bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-sm font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                )}

                {editStep === 1 ? (
                  <button
                    type="button"
                    onClick={() => setEditStep(2)}
                    className="liquid-glass-red flex-1 h-[52px] rounded-full text-sm font-heading font-extrabold text-white active:scale-[0.98] transition-all cursor-pointer"
                  >
                    Next: Institute & UPI →
                  </button>
                ) : (
                  <SwipeToConfirm
                    formId="settings-profile-form"
                    variant="red"
                    label="Slide to Save Profile"
                    loadingLabel="Saving..."
                    confirmedLabel="Saved!"
                    disabled={isSavingProfile}
                    isLoading={isSavingProfile}
                  />
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOGOUT CONFIRMATION BOTTOM SHEET */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div
            className="bg-white dark:bg-[#101420] border-t sm:border border-zinc-200 dark:border-zinc-800 rounded-t-[32px] sm:rounded-2xl shadow-2xl w-full max-w-sm p-6 relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 duration-200"
            style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="w-12 h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full mx-auto mb-5 sm:hidden" />

            <div className="text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-red-500/15 text-red-500 border border-red-500/30 flex items-center justify-center mx-auto shadow-inner">
                <LogOut className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white">
                  Log Out of Dashboard?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed px-2">
                  You will be signed out of your tutor dashboard on this device. You will need your login credentials to sign back in.
                </p>
              </div>
              <div className="pt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="h-[52px] px-5 rounded-full bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-sm font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer shrink-0"
                >
                  Cancel
                </button>
                <SwipeToConfirm
                  variant="red"
                  label="Slide to Log Out"
                  loadingLabel="Logging out..."
                  confirmedLabel="Logged Out!"
                  onConfirm={confirmLogout}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
