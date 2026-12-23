import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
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
  Mail,
  MapPin,
  Phone,
  QrCode,
  Settings as SettingsIcon,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useData } from "../context/DataContext";
import { useTheme } from "../context/ThemeContext";
import { useFeedback } from "../context/FeedbackContext";
import { MobileHeaderActions } from "../components/layout/MobileHeader";
import { LanguageSwitcher } from "../components/common/LanguageSwitcher";
import { SlidingTabs } from "../components/ui/SlidingTabs";
import { SwipeToConfirm } from "../components/ui/SwipeToConfirm";
import { getBatchAccent } from "../lib/utils";
import { fireConfetti } from "../lib/confetti";
import {
  buildUpiLink,
  buildUpiQrUrl,
  getTutorProfile,
  getTutorUpiQrImage,
  saveTutorUpiQrImage,
} from "../lib/upi";

const SUGGESTED_SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Computer Science",
  "History",
  "Geography",
  "Economics",
  "Accountancy",
];

function getInitials(name) {
  if (!name) return "TR";
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

function normalizeTel(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 7) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (String(phone).trim().startsWith("+")) return `+${digits}`;
  return `+91${digits.slice(-10)}`;
}

export default function Profile() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useFeedback();
  const { students = [], batches = [], feePayments = [], unpaidStudents = [] } = useData();

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = getTutorProfile();
    return {
      name: saved.name || "Tutor",
      email: saved.email || "",
      phone: saved.phone || "",
      tuitionName: saved.tuitionName || "Setupclass Tuition Hub",
      upiId: saved.upiId || "",
      bio: saved.bio || "",
      city: saved.city || "",
      experience: saved.experience || "",
      subjects: Array.isArray(saved.subjects) ? saved.subjects : [],
      upiQrImage: saved.upiQrImage || "",
    };
  });

  const [activeTab, setActiveTab] = useState("overview");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editStep, setEditStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [customSubject, setCustomSubject] = useState("");
  const [copiedField, setCopiedField] = useState("");
  const qrInputRef = useRef(null);

  const [formData, setFormData] = useState(currentUser);

  const activeStudents = useMemo(
    () => students.filter((s) => (s.status || "Active") === "Active"),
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

  const totalPendingCount = unpaidStudents.length;

  const profileChecks = useMemo(() => {
    return [
      { key: "name", label: "Full Name", done: Boolean(currentUser.name?.trim() && currentUser.name !== "Tutor"), step: 1 },
      { key: "phone", label: "Add Phone", done: Boolean(currentUser.phone?.trim()), step: 1 },
      { key: "bio", label: "Add Bio", done: Boolean(currentUser.bio?.trim()), step: 1 },
      { key: "tuitionName", label: "Tuition Name", done: Boolean(currentUser.tuitionName?.trim()), step: 2 },
      { key: "subjects", label: "Add Subjects", done: (currentUser.subjects || []).length > 0, step: 2 },
      { key: "upiId", label: "Add UPI ID", done: Boolean(currentUser.upiId?.trim()), step: 2 },
      { key: "upiQrImage", label: "Upload QR", done: Boolean(currentUser.upiQrImage || getTutorUpiQrImage()), step: 2, tab: "payments" },
    ];
  }, [currentUser]);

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
        note: "Tuition Fee Payment",
      }),
    [currentUser.upiId, currentUser.tuitionName, currentUser.name]
  );

  const qrPreviewUrl = currentUser.upiQrImage || buildUpiQrUrl(upiLink, 240);

  const handleCopy = (label, value) => {
    if (!value) return;
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopiedField(label);
        toast.success(`${label} copied!`);
        setTimeout(() => setCopiedField(""), 1800);
      })
      .catch(() => {
        toast.error(`Could not copy ${label}`);
      });
  };

  const handleShareProfile = async () => {
    const lines = [
      `*${currentUser.tuitionName || "Setupclass Tuition"}*`,
      `Tutor: ${currentUser.name}`,
      currentUser.subjects?.length ? `Subjects: ${currentUser.subjects.join(", ")}` : null,
      currentUser.experience ? `Experience: ${currentUser.experience}` : null,
      currentUser.city ? `Location: ${currentUser.city}` : null,
      currentUser.phone ? `Contact: ${currentUser.phone}` : null,
      currentUser.email ? `Email: ${currentUser.email}` : null,
      currentUser.upiId ? `UPI: ${currentUser.upiId}` : null,
      "",
      "Powered by Setupclass: https://play.google.com/store/apps/details?id=com.bindatech.setupclass",
    ].filter(Boolean);

    const shareText = lines.join("\n");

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
    handleCopy("Profile card", shareText);
  };

  const openEditModal = (initialStep = 1) => {
    setFormData({ ...currentUser, subjects: [...(currentUser.subjects || [])] });
    setEditStep(initialStep);
    setCustomSubject("");
    setIsEditOpen(true);
  };

  const toggleSubject = (subj) => {
    setFormData((prev) => {
      const list = prev.subjects || [];
      return list.includes(subj)
        ? { ...prev, subjects: list.filter((s) => s !== subj) }
        : { ...prev, subjects: [...list, subj] };
    });
  };

  const addCustomSubject = () => {
    const clean = customSubject.trim();
    if (!clean) return;
    if (!(formData.subjects || []).includes(clean)) {
      setFormData((prev) => ({
        ...prev,
        subjects: [...(prev.subjects || []), clean],
      }));
    }
    setCustomSubject("");
  };

  const handleSaveProfile = (e) => {
    if (e) e.preventDefault();
    if (!formData.name?.trim()) {
      toast.warning("Please enter your full name.");
      setEditStep(1);
      return;
    }
    setIsSaving(true);
    try {
      const existing = getTutorProfile();
      const updated = {
        ...existing,
        ...formData,
        name: formData.name.trim(),
        tuitionName: formData.tuitionName.trim() || "Setupclass Tuition Hub",
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        upiId: formData.upiId.trim(),
        bio: formData.bio.trim(),
        city: formData.city.trim(),
        experience: formData.experience.trim(),
        subjects: formData.subjects || [],
      };
      localStorage.setItem("tutorProfile", JSON.stringify(updated));
      setCurrentUser(updated);
      setIsEditOpen(false);
      toast.success("Tutor profile updated!");
      fireConfetti();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.warning("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.warning("Please upload a QR image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const updated = saveTutorUpiQrImage(dataUrl);
      if (updated) {
        setCurrentUser((prev) => ({ ...prev, upiQrImage: dataUrl }));
        toast.success("UPI QR image saved!");
        fireConfetti();
      } else {
        toast.error("Could not save QR image.");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemoveQr = () => {
    saveTutorUpiQrImage("");
    setCurrentUser((prev) => ({ ...prev, upiQrImage: "" }));
    toast.success("Custom QR removed.");
  };

  const telHref = normalizeTel(currentUser.phone);

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-36">
      {/* Top Header */}
      <div className="flex items-center justify-between pt-1 relative z-40">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="liquid-glass w-9 h-9 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:text-red-500 active:scale-90 transition-all cursor-pointer flex-shrink-0"
            title="Go Back"
          >
            <ArrowLeft className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>
          <div className="min-w-0 truncate">
            <h1 className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight leading-tight truncate">
              Tutor Profile
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-none mt-0.5 truncate">
              Educator identity, batches & UPI card
            </p>
          </div>
        </div>
        <MobileHeaderActions />
      </div>

      {/* Liquid Glass Hero Banner */}
      <section className="glass-hero relative overflow-hidden rounded-[30px] p-5 sm:p-6">
        {/* Ambient Refractive Glows */}
        <div className="pointer-events-none absolute -top-12 -right-10 w-52 h-52 rounded-full bg-red-500/20 dark:bg-red-500/22 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 w-48 h-48 rounded-full bg-indigo-500/14 dark:bg-indigo-500/18 blur-3xl" />

        <div className="relative z-10 space-y-4">
          {/* Top Action Row */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[10px] font-extrabold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Active Educator
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShareProfile}
                className="liquid-glass h-8 px-3 rounded-full text-[11px] font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                title="Share Tutor Profile"
              >
                <Share2 className="w-3.5 h-3.5 text-red-500" />
                <span className="hidden sm:inline">Share</span>
              </button>
              <button
                type="button"
                onClick={() => openEditModal(1)}
                className="liquid-glass-red h-8 px-3.5 rounded-full text-[11px] font-bold text-white inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>

          {/* Identity Row */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative flex-shrink-0 self-start">
              <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-full p-[3px] bg-gradient-to-tr from-red-600 via-rose-500 to-amber-400 shadow-lg shadow-red-600/25">
                <div
                  translate="no"
                  className="notranslate w-full h-full rounded-full bg-zinc-900 text-white font-heading font-extrabold text-2xl flex items-center justify-center shadow-inner"
                >
                  {getInitials(currentUser.name)}
                </div>
              </div>
              <span
                aria-hidden="true"
                className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#121622] flex items-center justify-center shadow-sm"
              >
                <BadgeCheck className="w-3 h-3 text-white" />
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  translate="no"
                  className="notranslate text-2xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight leading-tight"
                >
                  {currentUser.name}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/12 border border-red-500/25 text-[10px] font-extrabold text-red-600 dark:text-rose-300 uppercase tracking-wider">
                  Admin Tutor
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-600 dark:text-zinc-300">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Building2 className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                  <span translate="no" className="notranslate">
                    {currentUser.tuitionName}
                  </span>
                </span>
                {currentUser.city && (
                  <>
                    <span className="text-zinc-300 dark:text-zinc-600">•</span>
                    <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                      <span translate="no" className="notranslate">
                        {currentUser.city}
                      </span>
                    </span>
                  </>
                )}
              </div>

              {/* Quick 1-Tap Contact Pills */}
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {currentUser.email && (
                  <button
                    type="button"
                    onClick={() => handleCopy("Email", currentUser.email)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:border-red-500/35 active:scale-95 transition-all cursor-pointer max-w-full"
                  >
                    <Mail className="w-3 h-3 text-red-500 flex-shrink-0" />
                    <span translate="no" className="notranslate truncate max-w-[180px]">
                      {currentUser.email}
                    </span>
                    {copiedField === "Email" ? (
                      <Check className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 text-zinc-400 flex-shrink-0" />
                    )}
                  </button>
                )}

                {currentUser.phone && (
                  <div className="inline-flex items-center rounded-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleCopy("Phone", currentUser.phone)}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 text-[11px] font-mono font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] cursor-pointer"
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

                {currentUser.upiId && (
                  <button
                    type="button"
                    onClick={() => handleCopy("UPI ID", currentUser.upiId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 active:scale-95 transition-all cursor-pointer"
                  >
                    <Wallet className="w-3 h-3 flex-shrink-0" />
                    <span translate="no" className="notranslate truncate max-w-[160px]">
                      {currentUser.upiId}
                    </span>
                    {copiedField === "UPI ID" ? (
                      <Check className="w-3 h-3 flex-shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-70 flex-shrink-0" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Profile Completion Bar */}
          {completionPct < 100 && (
            <div className="pt-3 border-t border-zinc-200/70 dark:border-white/[0.07] space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Profile Strength
                </span>
                <span className="font-extrabold tabular-nums text-red-600 dark:text-rose-400">
                  {completionPct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-200/80 dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-500 via-rose-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {missingChecks.slice(0, 4).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      item.tab ? setActiveTab(item.tab) : openEditModal(item.step)
                    }
                    className="px-2.5 py-1 rounded-full bg-white/80 dark:bg-white/[0.06] border border-dashed border-red-400/50 text-[10px] font-bold text-red-600 dark:text-rose-300 hover:bg-red-50 dark:hover:bg-red-500/10 active:scale-95 transition-all cursor-pointer"
                  >
                    + {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4 Interactive Live KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate("/students")}
          className="surface-card press-scale rounded-2xl p-3.5 text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="mt-2.5 text-2xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none">
            {activeStudents.length}
          </p>
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Active Students
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/batches")}
          className="surface-card press-scale rounded-2xl p-3.5 text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-red-500/12 text-red-600 dark:text-rose-400 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="mt-2.5 text-2xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none">
            {batches.length}
          </p>
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Active Batches
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/fees")}
          className="surface-card press-scale rounded-2xl p-3.5 text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="mt-2.5 text-2xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none">
            ₹{monthlyCollected.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            This Month
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/fees")}
          className="surface-card press-scale rounded-2xl p-3.5 text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="mt-2.5 text-2xl font-heading font-extrabold tabular-nums tracking-tight text-zinc-900 dark:text-white leading-none">
            {totalPendingCount}
          </p>
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Pending Fees
          </p>
        </button>
      </div>

      {/* Sliding Pill Tabs */}
      <SlidingTabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: "overview", label: "Overview" },
          { value: "batches", label: `Batches (${batches.length})` },
          { value: "payments", label: "UPI & QR" },
          { value: "prefs", label: "Quick Prefs" },
        ]}
      />

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          {/* About / Bio Card */}
          <div className="surface-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
                About Tutor
              </h3>
              <button
                type="button"
                onClick={() => openEditModal(1)}
                className="text-xs font-bold text-red-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                {currentUser.bio ? "Edit" : "+ Add Bio"}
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

            {/* Experience & Location Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-zinc-200/70 dark:border-white/[0.07]">
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-zinc-50/80 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/[0.06]">
                <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Experience
                  </p>
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
                    {currentUser.experience || "Not added yet"}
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
                    {currentUser.city || "Not added yet"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Subjects Card */}
          <div className="surface-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white inline-flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-red-500" />
                Subjects & Specializations
              </h3>
              <button
                type="button"
                onClick={() => openEditModal(2)}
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
                  onClick={() => openEditModal(2)}
                  className="px-3 py-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
                >
                  + Add Subjects
                </button>
              </div>
            )}
          </div>

          {/* Quick Command Shortcuts */}
          <div className="surface-card rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: "Manage Students", icon: Users, to: "/students", color: "text-blue-600 dark:text-blue-400 bg-blue-500/10" },
                { label: "Take Attendance", icon: CheckCircle2, to: "/attendance", color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10" },
                { label: "Collect Fees", icon: IndianRupee, to: "/fees", color: "text-amber-600 dark:text-amber-400 bg-amber-500/10" },
                { label: "Class Schedule", icon: Calendar, to: "/schedule", color: "text-red-600 dark:text-rose-400 bg-red-500/10" },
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

      {/* TAB 2: TEACHING & BATCHES */}
      {activeTab === "batches" && (
        <div className="surface-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
              Your Active Batches
            </h3>
            <button
              type="button"
              onClick={() => navigate("/batches")}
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
                onClick={() => navigate("/batches")}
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
                    onClick={() => navigate("/batches")}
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
                          {count} student{count === 1 ? "" : "s"}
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

      {/* TAB 3: PAYMENTS & UPI QR */}
      {activeTab === "payments" && (
        <div className="surface-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white inline-flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-500" />
                UPI Payment Card & QR
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Used automatically in WhatsApp fee reminders and PDF receipts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openEditModal(2)}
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
            {/* QR Preview */}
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

            {/* Details & Controls */}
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
                      onClick={() => handleCopy("UPI ID", currentUser.upiId)}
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

      {/* TAB 4: QUICK PREFERENCES */}
      {activeTab === "prefs" && (
        <div className="space-y-4">
          <LanguageSwitcher variant="card" />

          <div className="surface-card rounded-3xl p-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
                Appearance Mode
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Currently using <strong className="capitalize">{theme}</strong> mode.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="liquid-glass px-4 py-2 rounded-full text-xs font-bold text-zinc-800 dark:text-zinc-100 active:scale-95 transition-all cursor-pointer"
            >
              Switch to {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate("/settings")}
            className="surface-card press-scale w-full rounded-3xl p-5 flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center border border-red-500/20">
                <SettingsIcon className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
                  Full Settings & Notifications
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Manage alerts, session security & logout
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-400" />
          </button>
        </div>
      )}

      {/* 2-STEP LIQUID GLASS EDIT PROFILE MODAL */}
      {isEditOpen && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
          <div
            className="w-full max-w-lg rounded-t-[32px] sm:rounded-3xl bg-white dark:bg-[#101420] border-t sm:border border-zinc-200 dark:border-white/[0.1] shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 duration-200"
            style={{
              paddingBottom: "calc(4rem + env(safe-area-inset-bottom, 0px))",
            }}
          >
            <div className="w-12 h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white">
                  Edit Tutor Profile
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Step {editStep} of 2 • {editStep === 1 ? "Personal & Bio" : "Institute & UPI"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-white/[0.06] flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stepper Pills */}
            <div className="grid grid-cols-2 gap-2 mb-5">
              {[
                { num: 1, label: "1. Personal & Bio" },
                { num: 2, label: "2. Institute & UPI" },
              ].map((s) => (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setEditStep(s.num)}
                  className={`py-2 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border ${
                    editStep === s.num
                      ? "bg-red-500/12 border-red-500/40 text-red-600 dark:text-rose-300"
                      : "bg-zinc-50 dark:bg-white/[0.03] border-zinc-200/80 dark:border-white/[0.07] text-zinc-500"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <form id="tutor-profile-form" onSubmit={handleSaveProfile} className="space-y-4">
              {editStep === 1 ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. 9876543210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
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
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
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
                      value={formData.tuitionName}
                      onChange={(e) => setFormData({ ...formData, tuitionName: e.target.value })}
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
                        value={formData.experience}
                        onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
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
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
                      UPI ID (for Reminders & QR)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. yourname@okaxis"
                      value={formData.upiId}
                      onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-white/[0.09] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      Subjects Taught
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {SUGGESTED_SUBJECTS.map((subj) => {
                        const selected = (formData.subjects || []).includes(subj);
                        return (
                          <button
                            key={subj}
                            type="button"
                            onClick={() => toggleSubject(subj)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                              selected
                                ? "bg-red-600 border-red-600 text-white"
                                : "bg-zinc-50 dark:bg-white/[0.04] border-zinc-200 dark:border-white/[0.1] text-zinc-600 dark:text-zinc-300"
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
                          if (e.key === "Enter") {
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

              {/* Footer Controls */}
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
                    onClick={() => setIsEditOpen(false)}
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
                    formId="tutor-profile-form"
                    variant="red"
                    label="Slide to Save Profile"
                    loadingLabel="Saving..."
                    confirmedLabel="Saved!"
                    disabled={isSaving}
                    isLoading={isSaving}
                  />
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
