import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "../context/DataContext";
import { useTheme } from "../context/ThemeContext";
import { useLanguage } from "../context/LanguageContext";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import {
  Users,
  BookOpen,
  Clock,
  IndianRupee,
  Activity,
  TrendingUp,
  Calendar as CalendarIcon,
  ArrowRight,
  CheckSquare,
  Award,
  GraduationCap,
  ChevronRight,
  Lock,
  CheckCircle2,
  Megaphone,
  Sun,
  Moon,
  Bell,
  AlertTriangle,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { DashboardSkeleton } from "../components/ui/Skeleton";
import { MobileHeaderActions } from "../components/layout/MobileHeader";
import { toLocalDateStr, getBatchAccent } from "../lib/utils";
import api from "../lib/api";

function StatCard({ title, value, icon: Icon, trend, subtext, isClickable = false, onClick }) {
  return (
    <Card 
      onClick={onClick}
      className={isClickable ? "group cursor-pointer hover:border-red-500/50 hover:shadow-lg transition-all active:scale-[0.99]" : ""}
    >
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-start sm:items-center justify-between">
          <div>
            <p className="text-xs sm:text-sm font-medium text-zinc-500 dark:text-zinc-400">
              {title}
            </p>
            <p className="mt-1 sm:mt-2 text-2xl sm:text-4xl font-heading font-bold text-zinc-900 dark:text-white tracking-tight">
              {value}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-2 sm:p-3 bg-red-100 dark:bg-red-950/30 rounded-lg">
              <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 dark:text-red-500" />
            </div>
            {isClickable && (
              <div className="w-7 h-7 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 group-hover:bg-red-600 group-hover:text-white flex items-center justify-center transition-all">
                <ChevronRight className="w-4 h-4 stroke-[2.5] transform group-hover:translate-x-0.5 transition-transform" />
              </div>
            )}
          </div>
        </div>
        {(trend || subtext) && (
          <div className="mt-3 sm:mt-4 flex items-center text-xs sm:text-sm">
            {trend && (
              <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 mr-1" />
            )}
            <span
              className={
                trend
                  ? "text-green-600 font-medium"
                  : "text-zinc-500 dark:text-zinc-400"
              }
            >
              {trend || subtext}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const {
    students,
    scheduleClasses,
    recentActivity,
    batches,
    feePayments,
    realNotifications,
    unpaidStudents,
    isLoading,
  } = useData();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const currentUser = JSON.parse(
    localStorage.getItem("tutorProfile") || '{"name":"Tutor"}',
  );

  const { pendingAmount, pendingCount, collectedAmount, totalFeeAmount, collectionPct } = useMemo(() => {
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    let pendingAmt = 0;
    let pendingCnt = 0;
    let collectedAmt = 0;

    (students || []).forEach((s) => {
      const joinDateStr = s.admissionDate || s.joiningDate || s.createdAt;
      if (joinDateStr) {
        const joinDate = new Date(joinDateStr);
        if (!isNaN(joinDate.getTime())) {
          if (joinDate.getFullYear() > now.getFullYear()) return;
          if (
            joinDate.getFullYear() === now.getFullYear() &&
            joinDate.getMonth() > now.getMonth()
          ) {
            return;
          }
        }
      }

      const sId = s._id || s.id;
      const monthlyFee = Number(s.monthlyFee || s.fees || 0);
      const totalPaidThisMonth = (feePayments || [])
        .filter((p) => {
          const pStudentId = p.studentId?._id || p.studentId;
          return pStudentId === sId && p.month === currentMonthKey;
        })
        .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

      const remaining = Math.max(0, monthlyFee - totalPaidThisMonth);
      collectedAmt += totalPaidThisMonth;
      if (remaining > 0) {
        pendingAmt += remaining;
        pendingCnt++;
      }
    });

    const total = collectedAmt + pendingAmt;
    const pct = total > 0 ? Math.min(100, Math.round((collectedAmt / total) * 100)) : 0;
    return {
      pendingAmount: pendingAmt,
      pendingCount: pendingCnt,
      collectedAmount: collectedAmt,
      totalFeeAmount: total,
      collectionPct: pct,
    };
  }, [students, feePayments]);

  const todayStr = toLocalDateStr();
  const [homeworkList, setHomeworkList] = useState(() => {
    try {
      const cached = localStorage.getItem("tutor_homework_cache");
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;
    api
      .get("/homework")
      .then((res) => {
        if (active && res && Array.isArray(res.data)) {
          setHomeworkList(res.data);
          localStorage.setItem("tutor_homework_cache", JSON.stringify(res.data));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const { homeworkCount, homeworkDueToday } = useMemo(() => {
    const list = Array.isArray(homeworkList) ? homeworkList : [];
    const dueToday = list.filter((hw) => {
      if (!hw?.dueDate) return false;
      const d = new Date(hw.dueDate);
      return !isNaN(d.getTime()) && toLocalDateStr(d) === todayStr;
    }).length;
    return { homeworkCount: list.length, homeworkDueToday: dueToday };
  }, [homeworkList, todayStr]);
  const getComparableDate = (cls) => {
    const d = new Date(cls.date);
    if (isNaN(d.getTime())) return new Date(0);
    let h = 0,
      m = 0;
    if (cls.time) {
      const timeParts = cls.time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (timeParts) {
        h = parseInt(timeParts[1], 10);
        m = parseInt(timeParts[2], 10);
        const ampm = timeParts[3]?.toUpperCase();
        if (ampm === "PM" && h < 12) h += 12;
        if (ampm === "AM" && h === 12) h = 0;
      }
    }
    d.setHours(h, m, 0, 0);
    return d;
  };

  const todaysClasses = useMemo(() => {
    return scheduleClasses
      .filter((c) => {
        if (!c.date) return false;
        return toLocalDateStr(c.date) === todayStr;
      })
      .sort((a, b) => getComparableDate(a) - getComparableDate(b));
  }, [scheduleClasses, todayStr]);

  const normalizeClassStatus = (cls) => {
    const raw = String(cls?.status || "").trim().toLowerCase();
    if (raw === "completed" || raw === "done") return "completed";
    if (raw === "cancelled" || raw === "canceled") return "cancelled";
    if (raw === "rescheduled") return "rescheduled";
    const start = getComparableDate(cls);
    const durationMin = Number(cls?.duration) || 60;
    if (!isNaN(start.getTime()) && nowTs > start.getTime() + durationMin * 60 * 1000) {
      return "completed";
    }
    return "upcoming";
  };

  const todaysCount = todaysClasses.length;
  const todaysCompletedCount = todaysClasses.filter(
    (c) => normalizeClassStatus(c) === "completed",
  ).length;
  const todaysCancelledCount = todaysClasses.filter(
    (c) => normalizeClassStatus(c) === "cancelled",
  ).length;
  const todaysUpcomingCount = Math.max(
    0,
    todaysCount - todaysCompletedCount - todaysCancelledCount,
  );
  const formattedToday = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const getBatchName = (cls) => {
    if (cls.batchId && typeof cls.batchId === "object") {
      return cls.batchId.name || cls.batchId.class || "General";
    }
    if (cls.batchId) {
      const foundBatch = batches.find(
        (b) => b.id === cls.batchId || b._id === cls.batchId,
      );
      if (foundBatch) return foundBatch.name;
    }
    return "General";
  };

  const getClassCountdown = (cls) => {
    const status = normalizeClassStatus(cls);
    if (status === "completed" || status === "cancelled") return null;
    const start = getComparableDate(cls);
    if (isNaN(start.getTime())) return null;
    const durationSec = (Number(cls?.duration) || 60) * 60;
    const diffSec = Math.floor((start.getTime() - nowTs) / 1000);
    if (diffSec >= -durationSec && diffSec <= 0) {
      return { label: "Live Now", isLive: true };
    }
    if (diffSec > 0 && diffSec < 3600) {
      const mins = Math.floor(diffSec / 60);
      const secs = String(diffSec % 60).padStart(2, "0");
      return { label: `In ${mins}:${secs}`, isLive: false };
    }
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin >= 60 && diffMin < 1440) {
      const hrs = Math.floor(diffMin / 60);
      const mins = diffMin % 60;
      return { label: mins > 0 ? `In ${hrs}h ${mins}m` : `In ${hrs}h`, isLive: false };
    }
    return null;
  };

  const upcomingClasses = scheduleClasses
    .filter((c) => {
      if (!c.date) return false;
      return getComparableDate(c) >= new Date();
    })
    .sort((a, b) => getComparableDate(a) - getComparableDate(b))
    .slice(0, 3);

  const firstName = currentUser.name ? currentUser.name.split(" ")[0] : "Tutor";
  const avatarInitial = currentUser.name
    ? currentUser.name.charAt(0).toUpperCase()
    : "T";

  const currentHour = new Date(nowTs).getHours();
  const timeGreeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 17
        ? "Good afternoon"
        : "Good evening";
  const timeGlowClass =
    currentHour < 12
      ? "from-amber-500/18 via-rose-900/6 to-transparent"
      : currentHour < 17
        ? "from-red-600/16 via-rose-900/6 to-transparent"
        : "from-indigo-500/18 via-rose-900/6 to-transparent";

  // Compute 100% real dynamic metrics from live database state
  const { attendanceRate } = useMemo(() => {
    if (!students || students.length === 0) {
      return { attendanceRate: 0 };
    }

    const present = batches.reduce((acc, b) => acc + (b.presentCount || 0), 0);
    const absent = batches.reduce((acc, b) => acc + (b.absentCount || 0), 0);

    const totalToday = present + absent;
    const rate = totalToday > 0 ? Math.round((present / totalToday) * 100) : 0;

    return { attendanceRate: rate };
  }, [students, batches]);

  const unreadNotificationsCount = (realNotifications || []).filter(
    (n) => !n.isRead,
  ).length;

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6 md:space-y-8">
      {/* ========================================================================= */}
      {/* MOBILE SPECIFIC VIEW (< md) - Matched pixel-perfect to provided screenshot */}
      {/* ========================================================================= */}
      <div
        className="block md:hidden pb-36 px-4 space-y-4"
        style={{
          paddingTop: "calc(1.5rem + env(safe-area-inset-top, 0px))",
        }}
      >
        {/* Dynamic Time-of-Day Ambient Glow in Dark Mode */}
        <div className={`absolute top-0 left-0 right-0 h-72 bg-gradient-to-b ${timeGlowClass} pointer-events-none dark:block hidden transition-colors duration-700`} />

        {/* Top Header Row */}
        <div className="flex items-center justify-between pt-1 relative z-40">
          <div
            onClick={() => navigate("/settings")}
            className="flex items-center space-x-3 min-w-0 cursor-pointer active:opacity-80 transition-opacity"
          >
            {/* Avatar Circle with red gradient & initial */}
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-red-500 via-red-600 to-rose-700 text-white font-heading font-extrabold text-lg flex items-center justify-center shadow-lg shadow-red-600/25 border-2 border-white/20 dark:border-red-400/30 flex-shrink-0">
              {avatarInitial}
            </div>
            <div className="min-w-0 truncate">
              <h2 className="text-[17px] font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight flex items-center gap-1 leading-tight truncate">
                <span>{firstName}</span>
                <span className="text-base">👋</span>
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-tight truncate mt-0.5">
                {timeGreeting} • {t("heresWhatsHappening")}
              </p>
            </div>
          </div>

          {/* Header Action Buttons (Language, Sun/Moon, Notifications) */}
          <MobileHeaderActions />
        </div>

        {/* 1. Top 3 Metric Cards Grid (Batches, Students, Attendance) */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          {/* Batches Card */}
          <div
            onClick={() => navigate("/batches")}
            className="bg-white dark:bg-[#131722] hover:bg-zinc-50 dark:hover:bg-[#181d2b] active:scale-95 transition-all rounded-2xl p-3 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0">
                <GraduationCap className="w-4.5 h-4.5" />
              </div>
              <span className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white leading-none">
                {batches.length}
              </span>
            </div>
            <div className="mt-2">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {t("batches")}
              </p>
              <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 mt-0.5 truncate">
                <TrendingUp className="w-3 h-3 inline flex-shrink-0" />{" "}
                {batches.length} {t("active")}
              </p>
            </div>
          </div>

          {/* Students Card */}
          <div
            onClick={() => navigate("/students")}
            className="bg-white dark:bg-[#131722] hover:bg-zinc-50 dark:hover:bg-[#181d2b] active:scale-95 transition-all rounded-2xl p-3 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0">
                <Users className="w-4.5 h-4.5" />
              </div>
              <span className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white leading-none">
                {students.length}
              </span>
            </div>
            <div className="mt-2">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {t("students")}
              </p>
              <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 mt-0.5 truncate">
                <TrendingUp className="w-3 h-3 inline flex-shrink-0" />{" "}
                {students.length} {t("enrolled")}
              </p>
            </div>
          </div>

          {/* Homework Card */}
          <div
            onClick={() => navigate("/homework")}
            className="bg-white dark:bg-[#131722] hover:bg-zinc-50 dark:hover:bg-[#181d2b] active:scale-95 transition-all rounded-2xl p-3 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-4.5 h-4.5" />
              </div>
              <span className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white leading-none">
                {homeworkCount}
              </span>
            </div>
            <div className="mt-2">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Homework
              </p>
              <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 mt-0.5 truncate">
                <TrendingUp className="w-3 h-3 inline flex-shrink-0" />{" "}
                {homeworkDueToday > 0
                  ? `${homeworkDueToday} due today`
                  : homeworkCount > 0
                    ? `${homeworkCount} assigned`
                    : "Tap to add"}
              </p>
            </div>
          </div>
        </div>

        {/* 1.2 New-Tutor Onboarding Checklist (auto-hides once all 3 steps are complete) */}
        {(batches.length === 0 || students.length === 0 || scheduleClasses.length === 0) && (
          <div className="surface-card rounded-3xl p-4 shadow-md space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Quick Setup Guide
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 dark:text-rose-400">
                {[batches.length > 0, students.length > 0, scheduleClasses.length > 0].filter(Boolean).length}/3 done
              </span>
            </div>
            <div className="space-y-2">
              {[
                { done: batches.length > 0, label: "Create your first batch", to: "/batches" },
                { done: students.length > 0, label: "Add students to a batch", to: "/students" },
                { done: scheduleClasses.length > 0, label: "Schedule a class", to: "/schedule" },
              ].map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => navigate(step.to)}
                  className={`w-full press-scale flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border text-left cursor-pointer ${
                    step.done
                      ? "bg-emerald-500/8 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                      : "surface-elevated text-zinc-800 dark:text-zinc-200 hover:border-red-500/35"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2
                      className={`w-4 h-4 flex-shrink-0 ${
                        step.done ? "text-emerald-500" : "text-zinc-400 dark:text-zinc-600"
                      }`}
                    />
                    <span className={`text-xs font-bold truncate ${step.done ? "line-through opacity-80" : ""}`}>
                      {step.label}
                    </span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 opacity-60" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 1.5 Smart Contextual Action Banner (only shows when action is needed) */}
        {unpaidStudents && unpaidStudents.length > 0 && (
          <button
            type="button"
            onClick={() => navigate("/overduestudents")}
            className="w-full press-scale flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-red-500/12 via-rose-500/8 to-transparent border border-red-500/25 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-red-500/20 text-red-500 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                {unpaidStudents.length} overdue {unpaidStudents.length === 1 ? "student" : "students"} — send fee reminders
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-red-500 dark:text-rose-400 flex-shrink-0" />
          </button>
        )}

        {/* 2. Today's Classes Hero Card (Mobile) */}
        <div className="bg-white dark:bg-gradient-to-br dark:from-[#151924] dark:to-[#0f131d] rounded-3xl p-4 sm:p-5 border border-zinc-200/80 dark:border-zinc-800/90 dark:border-t-white/[0.12] shadow-md dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_14px_34px_-14px_rgba(0,0,0,0.55)] relative overflow-hidden">
          {/* Background Ambient Glows (matching same color palette) */}
          <div className="absolute -top-6 -left-6 w-36 h-36 bg-red-500/12 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-8 -right-6 w-36 h-36 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />

          {/* Header */}
          <div className="flex items-center justify-between gap-2 relative z-10 mb-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-500/15 to-rose-500/10 dark:from-red-500/20 dark:to-rose-500/10 border border-red-500/25 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0 shadow-sm shadow-red-500/10">
                <CalendarIcon className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight truncate">
                    {t("todaysClasses")}
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold text-[10px] leading-none flex-shrink-0">
                    {todaysCount} {todaysCount === 1 ? t("classSingular") : t("classPlural")}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 leading-tight mt-0.5">
                  {formattedToday}
                  {todaysCount > 0 && (
                    <>
                      <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">•</span>
                      <span className="text-rose-500 dark:text-rose-400 font-semibold">
                        {todaysUpcomingCount} {t("left")}
                      </span>
                      {todaysCompletedCount > 0 && (
                        <>
                          <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">•</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            {todaysCompletedCount} {t("done")}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/schedule?tab=list&filter=today")}
              className="flex items-center gap-0.5 px-2.5 py-1.5 rounded-full bg-zinc-100/90 dark:bg-[#1a1f2e] hover:bg-red-500/10 dark:hover:bg-red-500/15 border border-zinc-200/70 dark:border-zinc-700/60 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 hover:text-red-600 dark:hover:text-red-400 active:scale-95 transition-all cursor-pointer flex-shrink-0"
            >
              <span>{t("viewAll")}</span>
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>

          {/* Content: Class List or Empty State */}
          <div className="relative z-10">
            {todaysClasses.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-5 px-3 rounded-2xl bg-zinc-50/80 dark:bg-[#10141e]/70 border border-dashed border-zinc-200 dark:border-zinc-800/90">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500/15 to-rose-500/10 border border-red-500/20 flex items-center justify-center mb-2.5 shadow-inner">
                  <Clock className="w-5.5 h-5.5 text-red-500 dark:text-red-400" />
                </div>
                <p className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight">
                  {t("noClassesToday")}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 max-w-[220px]">
                  {t("noClassesSubtitle")}
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/schedule")}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-red-500 via-red-600 to-rose-600 text-white text-[11px] font-bold shadow-md shadow-red-600/25 active:scale-95 transition-all cursor-pointer"
                >
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>{t("openSchedule")}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {todaysClasses.slice(0, 3).map((cls) => {
                  const statusKey = normalizeClassStatus(cls);
                  const isCompleted = statusKey === "completed";
                  const isCancelled = statusKey === "cancelled";
                  const isRescheduled = statusKey === "rescheduled";
                  const batchName = getBatchName(cls);
                  const countdown = getClassCountdown(cls);
                  const rawTime = (cls.time || "TBA").trim();
                  const timeMatch = rawTime.match(/^(\d{1,2}:\d{2})\s*(AM|PM)?$/i);
                  const timeMain = timeMatch ? timeMatch[1] : rawTime;
                  const timePeriod = timeMatch && timeMatch[2] ? timeMatch[2].toUpperCase() : "";

                  const barClass = isCompleted
                    ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]"
                    : isCancelled
                      ? "bg-zinc-500/70"
                      : isRescheduled
                        ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]"
                        : "bg-gradient-to-b from-red-500 to-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.75)]";

                  const timeClass = isCompleted
                    ? "text-emerald-600 dark:text-emerald-400"
                    : isCancelled
                      ? "text-zinc-400 dark:text-zinc-500 line-through"
                      : isRescheduled
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-red-600 dark:text-rose-400";

                  const badgeClass = isCompleted
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                    : isCancelled
                      ? "bg-zinc-500/15 text-zinc-500 dark:text-zinc-400 border-zinc-500/25"
                      : isRescheduled
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                        : "bg-red-500/10 text-red-600 dark:text-rose-400 border-red-500/25";

                  const dotClass = isCompleted
                    ? "bg-emerald-500"
                    : isCancelled
                      ? "bg-zinc-400"
                      : isRescheduled
                        ? "bg-amber-500"
                        : "bg-red-500 animate-pulse";

                  const badgeLabel = isCompleted
                    ? t("completed")
                    : isCancelled
                      ? "Cancelled"
                      : isRescheduled
                        ? "Rescheduled"
                        : t("upcoming");

                  return (
                    <div
                      key={cls.id || cls._id}
                      onClick={() => navigate("/schedule?tab=list&filter=today")}
                      className={`relative flex items-center justify-between gap-2.5 p-2.5 pl-3.5 rounded-2xl bg-zinc-50/90 dark:bg-[#181d2a]/90 hover:bg-zinc-100/90 dark:hover:bg-[#1e2436] border border-zinc-200/70 dark:border-zinc-800/80 active:scale-[0.985] transition-all cursor-pointer overflow-hidden ${isCancelled ? "opacity-75" : ""}`}
                    >
                      {/* Left Accent Glow Bar */}
                      <div
                        className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full ${barClass}`}
                      />

                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {/* Time Pill */}
                        <div className="notranslate min-w-[58px] px-2 py-1.5 rounded-xl bg-white dark:bg-[#0f131d] border border-zinc-200/80 dark:border-zinc-800 text-center flex-shrink-0 shadow-sm">
                          <span
                            className={`block text-[13px] font-heading font-extrabold leading-none ${timeClass}`}
                          >
                            {timeMain}
                          </span>
                          {timePeriod && (
                            <span className="block text-[9px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mt-0.5 leading-none">
                              {timePeriod}
                            </span>
                          )}
                        </div>

                        {/* Subject & Batch Info */}
                        <div className="min-w-0 flex-1">
                          <h4 className={`text-[13px] font-heading font-extrabold text-zinc-900 dark:text-white leading-tight truncate ${isCancelled ? "line-through opacity-75" : ""}`}>
                            {cls.subject || cls.title || "Class"}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 min-w-0">
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-bold leading-none max-w-[120px] ${getBatchAccent(batchName).bg} ${getBatchAccent(batchName).border} ${getBatchAccent(batchName).text}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getBatchAccent(batchName).dot}`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{batchName}</span>
                            </span>
                            {countdown && (
                              <span
                                className={`ml-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold leading-none flex-shrink-0 tabular-nums ${
                                  countdown.isLive
                                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
                                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                }`}
                              >
                                {countdown.isLive && (
                                  <span className="relative flex h-1.5 w-1.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                                  </span>
                                )}
                                {countdown.label}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Status Badge + 1-tap Attendance */}
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          {badgeLabel}
                        </span>
                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate("/attendance");
                            }}
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            <span>{t("attendance")}</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {todaysClasses.length > 3 && (
                  <button
                    type="button"
                    onClick={() => navigate("/schedule?tab=list&filter=today")}
                    className="w-full py-2 mt-1 rounded-xl bg-red-500/5 hover:bg-red-500/10 dark:bg-red-500/10 dark:hover:bg-red-500/15 border border-red-500/20 text-[11px] font-bold text-red-600 dark:text-rose-400 flex items-center justify-center gap-1 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <span>
                      +{todaysClasses.length - 3} {t("moreClassesToday")}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 2.5 Fees Snapshot Card (Mobile) */}
        <div
          onClick={() => navigate("/fees")}
          className="surface-card press-scale rounded-3xl p-4 shadow-md relative overflow-hidden cursor-pointer"
        >
          <div className="absolute -top-8 -right-8 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between gap-2 relative z-10 mb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                <IndianRupee className="w-4.5 h-4.5 stroke-[2.3]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight truncate">
                  Fees Overview
                </h3>
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 leading-tight mt-0.5">
                  {collectionPct}% collected
                  {pendingCount > 0 && (
                    <>
                      <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">•</span>
                      <span className="text-rose-500 dark:text-rose-400 font-semibold">
                        {pendingCount} pending
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex-shrink-0">
              <span>{t("fees")}</span>
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 relative z-10 mb-3">
            <div className="surface-elevated rounded-2xl px-3 py-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                Collected
              </span>
              <span className="text-xl num-hero font-heading font-extrabold text-zinc-900 dark:text-white block mt-0.5 leading-none">
                ₹{collectedAmount.toLocaleString("en-IN")}
              </span>
            </div>
            <div
              onClick={(e) => {
                if (unpaidStudents && unpaidStudents.length > 0) {
                  e.stopPropagation();
                  navigate("/overduestudents");
                }
              }}
              className="surface-elevated rounded-2xl px-3 py-2.5"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500 dark:text-rose-400 block">
                Pending
              </span>
              <span className="text-xl num-hero font-heading font-extrabold text-zinc-900 dark:text-white block mt-0.5 leading-none">
                ₹{pendingAmount.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Collection Progress Bar */}
          <div className="relative z-10 h-2 w-full rounded-full bg-zinc-200/80 dark:bg-zinc-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700"
              style={{ width: `${Math.min(100, Math.max(totalFeeAmount > 0 ? 4 : 0, collectionPct))}%` }}
            />
          </div>
        </div>

        {/* 3. Main Functions Section Card */}
        <div className="bg-white dark:bg-[#121622] rounded-[28px] p-4 sm:p-5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm space-y-3">
          {/* Header Row inside the card */}
          <div className="px-1">
            <h3 className="text-base font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight">
              {t("mainFunctions")}
            </h3>
          </div>

          <div className="space-y-2.5">
            {/* 1. Batches Item */}
            <div
              onClick={() => navigate("/batches")}
              className="relative flex items-center justify-between p-3.5 pl-4 rounded-2xl bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] active:scale-[0.98] transition-all cursor-pointer border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm overflow-hidden"
            >
              {/* Left Glowing Accent Bar */}
              <div className="absolute left-0 top-2.5 bottom-2.5 w-1 bg-red-500 rounded-r-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" />

              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0 shadow-sm border border-red-500/25">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="truncate">
                  <h4 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white truncate">
                    Batches
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    Manage your classes
                  </p>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-white dark:bg-[#202738] border border-zinc-200/60 dark:border-zinc-700/50 flex items-center justify-center text-zinc-400 dark:text-zinc-400 shadow-sm flex-shrink-0 ml-2">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>

            {/* 2. Students Item */}
            <div
              onClick={() => navigate("/students")}
              className="relative flex items-center justify-between p-3.5 pl-4 rounded-2xl bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] active:scale-[0.98] transition-all cursor-pointer border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm overflow-hidden"
            >
              {/* Left Glowing Accent Bar */}
              <div className="absolute left-0 top-2.5 bottom-2.5 w-1 bg-red-500 rounded-r-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" />

              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0 shadow-sm border border-red-500/25">
                  <Users className="w-6 h-6" />
                </div>
                <div className="truncate">
                  <h4 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white truncate">
                    Students
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    View student profiles
                  </p>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-white dark:bg-[#202738] border border-zinc-200/60 dark:border-zinc-700/50 flex items-center justify-center text-zinc-400 dark:text-zinc-400 shadow-sm flex-shrink-0 ml-2">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>

            {/* 3. Attendance Item */}
            <div
              onClick={() => navigate("/attendance")}
              className="relative flex items-center justify-between p-3.5 pl-4 rounded-2xl bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] active:scale-[0.98] transition-all cursor-pointer border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm overflow-hidden"
            >
              {/* Left Glowing Accent Bar */}
              <div className="absolute left-0 top-2.5 bottom-2.5 w-1 bg-red-500 rounded-r-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" />

              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0 shadow-sm border border-red-500/25">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="truncate">
                  <h4 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white truncate">
                    Attendance
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    Mark today's status
                  </p>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-white dark:bg-[#202738] border border-zinc-200/60 dark:border-zinc-700/50 flex items-center justify-center text-zinc-400 dark:text-zinc-400 shadow-sm flex-shrink-0 ml-2">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>

            {/* 4. Classes Item */}
            <div
              onClick={() => navigate("/schedule?tab=list")}
              className="relative flex items-center justify-between p-3.5 pl-4 rounded-2xl bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] active:scale-[0.98] transition-all cursor-pointer border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm overflow-hidden"
            >
              {/* Left Glowing Accent Bar */}
              <div className="absolute left-0 top-2.5 bottom-2.5 w-1 bg-red-500 rounded-r-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" />

              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0 shadow-sm border border-red-500/25">
                  <CalendarIcon className="w-6 h-6" />
                </div>
                <div className="truncate">
                  <h4 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white truncate">
                    Classes
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    View scheduled sessions
                  </p>
                </div>
              </div>
              <div className="w-7 h-7 rounded-full bg-white dark:bg-[#202738] border border-zinc-200/60 dark:border-zinc-700/50 flex items-center justify-center text-zinc-400 dark:text-zinc-400 shadow-sm flex-shrink-0 ml-2">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>

            {/* 5. Overdue Defaulters Item */}
            <div
              onClick={() => navigate("/overduestudents")}
              className="relative flex items-center justify-between p-3.5 pl-4 rounded-2xl bg-red-500/5 dark:bg-rose-950/20 hover:bg-red-500/10 dark:hover:bg-rose-950/30 active:scale-[0.98] transition-all cursor-pointer border border-red-500/30 dark:border-red-500/30 shadow-sm overflow-hidden group"
            >
              {/* Left Glowing Accent Bar */}
              <div className="absolute left-0 top-2.5 bottom-2.5 w-1 bg-red-500 rounded-r-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" />

              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-red-500/15 dark:bg-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0 shadow-sm border border-red-500/30">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="truncate">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white truncate">
                      Overdue Students
                    </h4>
                    {unpaidStudents && unpaidStudents.length > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-extrabold text-white bg-red-600 rounded-full animate-pulse">
                        {unpaidStudents.length}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-red-600/90 dark:text-red-400/90 truncate mt-0.5 font-medium">
                    View fee defaulters list
                  </p>
                </div>
              </div>
              <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-600/25 flex-shrink-0 ml-2 group-hover:translate-x-0.5 transition-transform">
                <ChevronRight className="w-4.5 h-4.5 stroke-[2.5]" />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Quick Actions Section Card */}
        <div className="bg-white dark:bg-[#121622] rounded-[28px] p-4 sm:p-5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm space-y-3">
          <h3 className="text-base font-heading font-extrabold text-zinc-900 dark:text-white px-1 tracking-tight">
            {t("quickActions")}
          </h3>

          <div className="grid grid-cols-4 gap-2 text-center">
            {/* 1. Fees Button */}
            <div
              onClick={() => navigate("/fees")}
              className="bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] rounded-2xl p-2.5 py-3 border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400 group-hover:bg-emerald-500/20 flex items-center justify-center shadow-sm border border-emerald-500/25 transition-all">
                <IndianRupee className="w-6 h-6 stroke-[2.3] drop-shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
              </div>
              <span className="text-xs font-heading font-bold text-zinc-900 dark:text-white block leading-tight mt-2">
                Fees
              </span>
              <span className="text-[9px] font-medium text-zinc-500 dark:text-zinc-400 block leading-tight mt-0.5 truncate w-full">
                Manage fees
              </span>
            </div>

            {/* 2. Schedule Button */}
            <div
              onClick={() => navigate("/schedule")}
              className="bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] rounded-2xl p-2.5 py-3 border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 dark:bg-blue-950/40 text-blue-500 dark:text-blue-400 group-hover:bg-blue-500/20 flex items-center justify-center shadow-sm border border-blue-500/25 transition-all">
                <CalendarIcon className="w-6 h-6 stroke-[2.3] drop-shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
              </div>
              <span className="text-xs font-heading font-bold text-zinc-900 dark:text-white block leading-tight mt-2">
                Schedule
              </span>
              <span className="text-[9px] font-medium text-zinc-500 dark:text-zinc-400 block leading-tight mt-0.5 truncate w-full">
                View timetable
              </span>
            </div>

            {/* 3. Notice Button */}
            <div
              onClick={() => navigate("/announcements")}
              className="bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] rounded-2xl p-2.5 py-3 border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 group-hover:bg-amber-500/20 flex items-center justify-center shadow-sm border border-amber-500/25 transition-all">
                <Megaphone className="w-6 h-6 stroke-[2.3] drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]" />
              </div>
              <span className="text-xs font-heading font-bold text-zinc-900 dark:text-white block leading-tight mt-2">
                Notice
              </span>
              <span className="text-[9px] font-medium text-zinc-500 dark:text-zinc-400 block leading-tight mt-0.5 truncate w-full">
                Announcements
              </span>
            </div>

            {/* 4. Homework Button */}
            <div
              onClick={() => navigate("/homework")}
              className="bg-zinc-50 dark:bg-[#181d2a] hover:bg-zinc-100/80 dark:hover:bg-[#1e2436] rounded-2xl p-2.5 py-3 border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 dark:bg-purple-950/40 text-purple-500 dark:text-purple-400 group-hover:bg-purple-500/20 flex items-center justify-center shadow-sm border border-purple-500/25 transition-all">
                <BookOpen className="w-6 h-6 stroke-[2.3] drop-shadow-[0_0_8px_rgba(168,85,247,0.4)]" />
              </div>
              <span className="text-xs font-heading font-bold text-zinc-900 dark:text-white block leading-tight mt-2">
                Homework
              </span>
              <span className="text-[9px] font-medium text-zinc-500 dark:text-zinc-400 block leading-tight mt-0.5 truncate w-full">
                Assignments
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP VIEW (hidden on mobile, visible on md: and up) */}
      {/* ========================================================================= */}
      <div className="hidden md:block space-y-8">
        {/* Header */}
        <div>
            <h1 className="text-3xl font-heading font-bold text-zinc-900 dark:text-white tracking-tight">
              Welcome back, {firstName} 👋
            </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Here's what's happening with your tuition today.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          <div
            onClick={() => navigate("/students")}
            className="cursor-pointer transition-transform hover:scale-[1.02]"
          >
            <StatCard
              title="Total Students"
              value={students.length}
              icon={Users}
              trend="Active roster"
            />
          </div>
          <div
            onClick={() => navigate("/schedule")}
            className="cursor-pointer transition-transform hover:scale-[1.02]"
          >
            <StatCard
              title="Classes"
              value={todaysCount}
              icon={Clock}
              subtext="Today's Classes"
            />
          </div>
          <div
            onClick={() => navigate("/fees")}
            className="cursor-pointer transition-transform hover:scale-[1.02]"
          >
            <StatCard
              title="Pending Fees"
              value={`₹${pendingAmount.toLocaleString()}`}
              icon={IndianRupee}
              subtext={`${pendingCount} pending`}
            />
          </div>
          <div>
            <StatCard
              title="Overdue Students"
              value={unpaidStudents ? unpaidStudents.length : 0}
              icon={AlertTriangle}
              subtext="Fee defaulters"
              isClickable={true}
              onClick={() => navigate("/overduestudents")}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Today's Classes */}
          <div className="xl:col-span-2 space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Upcoming Classes</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-500"
                  onClick={() => navigate("/schedule")}
                >
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {upcomingClasses.length === 0 && (
                    <p className="text-zinc-400 dark:text-zinc-500 text-sm">
                      No upcoming classes.
                    </p>
                  )}
                  {upcomingClasses.map((c) => {
                    let batchName = "N/A";
                    if (c.batchId && typeof c.batchId === "object") {
                      batchName = c.batchId.name || c.batchId.class || "N/A";
                    } else if (c.batchId) {
                      const foundBatch = batches.find(
                        (b) => b.id === c.batchId || b._id === c.batchId,
                      );
                      if (foundBatch) batchName = foundBatch.name;
                    }
                    return (
                      <div
                        key={c.id || c._id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 bg-gray-50/80 dark:bg-[#030303]/80 backdrop-blur-2xl rounded-lg border border-black/5 dark:border-white/5"
                      >
                        <div className="flex items-start sm:items-center space-x-3 sm:space-x-4">
                          <div className="p-2 sm:p-3 bg-white dark:bg-zinc-900/40 backdrop-blur-xl rounded-md shadow-sm dark:shadow-md shadow-black/5 dark:shadow-black/40 border border-zinc-100 dark:border-white/5 text-center min-w-[65px] sm:min-w-[70px]">
                            <div className="text-[10px] sm:text-xs font-semibold text-red-500 uppercase">
                              TIME
                            </div>
                            <div className="text-sm font-heading font-bold text-zinc-900 dark:text-white tracking-tight">
                              {c.time || "N/A"}
                            </div>
                            <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                              {new Date(c.date).toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                              })}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm sm:text-base font-heading font-semibold text-zinc-900 dark:text-white tracking-tight truncate">
                              {c.subject || c.title || "Class"}
                            </h4>
                            <div className="flex flex-wrap items-center mt-1 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 gap-x-3 gap-y-1">
                              <span className="flex items-center whitespace-nowrap">
                                <BookOpen className="w-3 h-3 mr-1" /> Batch:{" "}
                                {batchName}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex sm:flex-col gap-2">
                          {(() => {
                            const statusKey = normalizeClassStatus(c);
                            if (statusKey === "completed") {
                              return (
                                <Badge
                                  variant="success"
                                  className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 justify-center"
                                >
                                  Completed
                                </Badge>
                              );
                            }
                            if (statusKey === "cancelled") {
                              return (
                                <Badge
                                  variant="secondary"
                                  className="bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 justify-center"
                                >
                                  Cancelled
                                </Badge>
                              );
                            }
                            if (statusKey === "rescheduled") {
                              return (
                                <Badge
                                  variant="secondary"
                                  className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 justify-center"
                                >
                                  Rescheduled
                                </Badge>
                              );
                            }
                            return (
                              <Badge
                                variant="secondary"
                                className="bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300 justify-center"
                              >
                                Upcoming
                              </Badge>
                            );
                          })()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flow-root">
                  <ul className="-mb-8">
                    {recentActivity.length === 0 && (
                      <p className="text-zinc-400 dark:text-zinc-500 text-sm">
                        No recent activity.
                      </p>
                    )}
                    {recentActivity.slice(0, 5).map((activity, activityIdx) => (
                      <li key={activity._id || activityIdx}>
                        <div className="relative pb-8">
                          {activityIdx !==
                          Math.min(recentActivity.length, 5) - 1 ? (
                            <span
                              className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-zinc-700"
                              aria-hidden="true"
                            />
                          ) : null}
                          <div className="relative flex space-x-3">
                            <div>
                              <span className="bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-500 h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white dark:ring-zinc-900">
                                <Activity className="w-4 h-4" />
                              </span>
                            </div>
                            <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                              <div>
                                <p className="text-sm font-medium text-zinc-900 dark:text-white capitalize">
                                  {activity.type}
                                </p>
                                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                  {activity.text}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
