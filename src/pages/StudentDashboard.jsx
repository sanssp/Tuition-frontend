import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { studentApi } from "../lib/api";
import { useStudentData } from "../context/StudentDataContext";
import { getStudentBillingCycle } from "../lib/feeCycles";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import {
  BookOpen,
  Wallet,
  GraduationCap,
  BellRing,
  Calendar,
  AlertCircle,
  Clock,
  MapPin,
  BookText,
  ArrowRight,
  Sparkles,
  Maximize2,
  Download,
  X,
  CreditCard,
  ChevronRight,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { StudentDashboardSkeleton } from "../components/ui/Skeleton";

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { getCached, fetchStudentDashboard } = useStudentData();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTuitionId = searchParams.get("tuitionId");
  const [data, setData] = useState(() => getCached(selectedTuitionId));
  const [loading, setLoading] = useState(() => !getCached(selectedTuitionId));
  const [error, setError] = useState("");

  const [viewingImage, setViewingImage] = useState(null);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const loadDashboard = async (force = false) => {
    try {
      if (force || !getCached(selectedTuitionId)) setLoading(true);
      setError("");
      const resData = await fetchStudentDashboard(selectedTuitionId, { force });
      setData(resData);

      // Keep local storage tuitions in sync
      if (resData?.tuitions) {
        const profile = JSON.parse(
          localStorage.getItem("studentProfile") || "{}",
        );
        profile.tuitions = resData.tuitions;
        localStorage.setItem("studentProfile", JSON.stringify(profile));
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to fetch dashboard data",
      );
      if (err.response?.status === 401) {
        localStorage.removeItem("studentToken");
        localStorage.removeItem("studentProfile");
        localStorage.removeItem("tutorToken");
        localStorage.removeItem("tutorProfile");
        window.location.href = "/login";
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(false);
  }, [navigate, selectedTuitionId]);

  const tuitions = data?.tuitions || [];
  const activeTuition =
    tuitions.find((t) => t.id === selectedTuitionId) || tuitions[0] || null;
  const attendance = data?.attendance || {
    totalAttended: 0,
    totalClasses: 0,
    records: [],
  };
  const attendancePercentage =
    attendance.totalClasses > 0
      ? Math.round((attendance.totalAttended / attendance.totalClasses) * 100)
      : 0;
  const absentDays = Math.max(
    0,
    (attendance.totalClasses || 0) - (attendance.totalAttended || 0),
  );

  const todaysClass = data?.todaysClass || null;
  const homeworkList = Array.isArray(data?.homework || data?.homeworks)
    ? data?.homework || data?.homeworks
    : [];
  const announcementsList = Array.isArray(data?.announcements)
    ? data.announcements
    : [];
  const feeHistory = Array.isArray(data?.fees?.history || data?.feeHistory)
    ? data?.fees?.history || data?.feeHistory
    : [];
  const classesList = Array.isArray(data?.classes) ? data.classes : [];

  // Calculate billing cycle derived from student admission date
  const billingCycle = React.useMemo(() => {
    if (!data?.student) return null;
    return getStudentBillingCycle(data.student, feeHistory);
  }, [data?.student, feeHistory]);

  const monthlyTuitionFee =
    billingCycle?.monthlyFee ??
    Number(
      data?.student?.batch?.fee ||
        data?.student?.fees ||
        data?.student?.monthlyFee ||
        0,
    );

  const tuitionQuery = selectedTuitionId
    ? `?tuitionId=${selectedTuitionId}`
    : "";
  const studentFirstName = data?.student?.name
    ? data.student.name.split(" ")[0]
    : "Student";

  // Compute fallback schedule days if no database class records
  const batchScheduleDays = React.useMemo(() => {
    if (classesList.length > 0) return [];
    const rawSchedule = data?.student?.batch?.schedule;
    if (Array.isArray(rawSchedule) && rawSchedule.length > 0)
      return rawSchedule;
    return ["Mon", "Wed", "Fri"];
  }, [classesList, data?.student?.batch?.schedule]);

  if (loading) {
    return <StudentDashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center shadow-xl border-red-200 dark:border-red-900/40 bg-white dark:bg-zinc-900">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">
            Unable to Load Dashboard
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 mb-6 text-sm">
            {error}
          </p>
          <button
            onClick={() => loadDashboard(true)}
            className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors"
          >
            Retry
          </button>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="px-3.5 sm:px-6 md:px-8 py-3 max-w-7xl mx-auto space-y-4 sm:space-y-6 font-sans">
      {/* 1. Native Mobile Header Greeting */}
      <div className="surface-card rounded-3xl p-4 sm:p-5 relative overflow-hidden flex items-center justify-between gap-3">
        <div className="absolute -top-8 -left-8 w-32 h-32 bg-red-500/12 rounded-full blur-2xl pointer-events-none" />
        <div className="min-w-0 relative z-10">
          <h1 className="text-lg sm:text-2xl font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-1.5">
            Hi,{" "}
            <span className="text-red-600 dark:text-red-500">
              {studentFirstName}
            </span>{" "}
            👋
          </h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 truncate">
              {activeTuition?.name || "Your Tuition"}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
              {data.student?.batch?.name || "Batch"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Animated SVG Mini Attendance Ring */}
          <div className="relative w-12 h-12 flex items-center justify-center flex-shrink-0" title="Attendance">
            <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
              <circle
                cx="22"
                cy="22"
                r="17"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-zinc-200 dark:text-white/10"
              />
              <circle
                cx="22"
                cy="22"
                r="17"
                fill="none"
                stroke={
                  attendancePercentage >= 75
                    ? "#10b981"
                    : attendancePercentage >= 50
                      ? "#f59e0b"
                      : "#f43f5e"
                }
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 17}
                strokeDashoffset={2 * Math.PI * 17 * (1 - attendancePercentage / 100)}
                className="transition-all duration-700"
              />
            </svg>
            <span className="absolute text-[10px] num-hero font-extrabold text-zinc-900 dark:text-white">
              {attendancePercentage}%
            </span>
          </div>

          <div className="text-right flex flex-col items-end gap-1">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                billingCycle?.isCurrentPaid || data?.student?.feeStatus === "Paid"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
              }`}
            >
              {billingCycle?.isCurrentPaid || data?.student?.feeStatus === "Paid"
                ? "Fees Paid ✓"
                : `Due ₹${(monthlyTuitionFee || 0).toLocaleString("en-IN")}`}
            </span>
            <span className="text-[11px] font-bold text-red-500">
              {data.student?.batch?.subject || "All Classes"}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Sleek "Today's Class" Native App Widget */}
      {todaysClass && (() => {
        const rawStatus = String(todaysClass.status || "").trim().toLowerCase();
        const isCancelled = rawStatus === "cancelled" || rawStatus === "canceled";
        const isRescheduled = rawStatus === "rescheduled";
        let isCompleted = rawStatus === "completed" || rawStatus === "done";
        let countdownLabel = null;
        let isLive = false;
        if (!isCancelled && !isCompleted && todaysClass.time) {
          const m = String(todaysClass.time).match(/(\d+):(\d+)\s*(AM|PM)?/i);
          if (m) {
            let h = parseInt(m[1], 10);
            const min = parseInt(m[2], 10);
            const ampm = m[3]?.toUpperCase();
            if (ampm === "PM" && h < 12) h += 12;
            if (ampm === "AM" && h === 12) h = 0;
            const start = new Date();
            start.setHours(h, min, 0, 0);
            const durationSec = (Number(todaysClass?.duration) || 120) * 60;
            const diffSec = Math.floor((start.getTime() - nowTs) / 1000);
            if (diffSec < -durationSec && !isRescheduled) {
              isCompleted = true;
            } else if (diffSec >= -durationSec && diffSec <= 0) {
              countdownLabel = "Live";
              isLive = true;
            } else if (diffSec > 0 && diffSec < 3600) {
              const mins = Math.floor(diffSec / 60);
              const secs = String(diffSec % 60).padStart(2, "0");
              countdownLabel = `In ${mins}:${secs}`;
            } else {
              const diffMin = Math.floor(diffSec / 60);
              if (diffMin >= 60 && diffMin < 1440) {
                const hrs = Math.floor(diffMin / 60);
                const rem = diffMin % 60;
                countdownLabel = rem > 0 ? `In ${hrs}h ${rem}m` : `In ${hrs}h`;
              }
            }
          }
        }
        return (
          <section
            className={`bg-gradient-to-br from-[#161a26] via-[#121622] to-[#0d1018] text-white rounded-3xl p-4 sm:p-5 border border-white/[0.09] border-t-white/15 border-l-4 ${
              isCancelled
                ? "border-l-zinc-500 opacity-80"
                : isRescheduled
                  ? "border-l-amber-500"
                  : isCompleted
                    ? "border-l-emerald-500"
                    : "border-l-red-500"
            } border-zinc-800/80 shadow-lg relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
          >
            <div className="space-y-1">
              <div className="flex items-center flex-wrap gap-2">
                <span
                  className={`px-2.5 py-0.5 text-white rounded-md text-[10px] font-black uppercase tracking-wider ${
                    isCancelled
                      ? "bg-zinc-600"
                      : isRescheduled
                        ? "bg-amber-600"
                        : isCompleted
                          ? "bg-emerald-600"
                          : "bg-red-600"
                  }`}
                >
                  {isCancelled
                    ? "CANCELLED"
                    : isRescheduled
                      ? "RESCHEDULED"
                      : isCompleted
                        ? "COMPLETED"
                        : "TODAY'S CLASS"}
                </span>
                <span className="notranslate text-xs font-semibold text-zinc-300 flex items-center gap-1">
                  <Clock size={12} className="text-amber-400" />{" "}
                  {todaysClass.time}
                </span>
                {countdownLabel && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                      isLive
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {isLive && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                      </span>
                    )}
                    {countdownLabel}
                  </span>
                )}
              </div>
              <h2 className={`text-base sm:text-lg font-black tracking-tight text-white ${isCancelled ? "line-through opacity-75" : ""}`}>
                {todaysClass.subject ||
                  data.student?.batch?.name ||
                  "Batch Session"}
              </h2>
              <p className="text-xs text-zinc-300 font-medium">
                {todaysClass.topic || "Regular Session"}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs bg-zinc-800/80 px-3 py-2 rounded-xl border border-zinc-700/60 self-start sm:self-auto">
              <MapPin size={14} className="text-red-400 flex-shrink-0" />
              <span className="font-bold text-zinc-200">
                {todaysClass.room || "Main Room"}
              </span>
            </div>
          </section>
        );
      })()}

      {/* 3. 1-Tap Mobile Quick Action Buttons (Horizontal Chips) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <Link
          to={`/student/fees${tuitionQuery}`}
          replace
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all flex-shrink-0 active:scale-95"
        >
          <CreditCard size={14} /> Pay Fee
        </Link>
        <Link
          to={`/student/homework${tuitionQuery}`}
          replace
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-all flex-shrink-0 active:scale-95"
        >
          <BookText size={14} /> View Homework
        </Link>
        <Link
          to={`/student/attendance${tuitionQuery}`}
          replace
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-all flex-shrink-0 active:scale-95"
        >
          <GraduationCap size={14} /> Attendance Log
        </Link>
        <Link
          to={`/student/announcements${tuitionQuery}`}
          replace
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-all flex-shrink-0 active:scale-95"
        >
          <BellRing size={14} /> Notices
        </Link>
      </div>

      {/* 4. Native Mobile 2x2 App Grid (2 Columns on Mobile screens) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1: Attendance */}
        <Link
          to={`/student/attendance${tuitionQuery}`}
          replace
          className="block group"
        >
          <Card className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-2xs hover:border-blue-400 dark:hover:border-blue-900/60 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                  {attendancePercentage}%
                </span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                ATTENDANCE
              </p>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                  {attendance.totalAttended}
                </span>
                <span className="text-xs text-zinc-400">
                  /{attendance.totalClasses}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-bold text-red-500 group-hover:translate-x-0.5 transition-transform">
              <span>{absentDays} absent</span>
              <ChevronRight size={13} />
            </div>
          </Card>
        </Link>

        {/* Metric 2: Monthly Fee */}
        <Link
          to={`/student/fees${tuitionQuery}`}
          replace
          className="block group"
        >
          <Card className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-2xs hover:border-emerald-400 dark:hover:border-emerald-900/60 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <Badge
                  variant={
                    billingCycle?.status === "Pending" ? "warning" : "success"
                  }
                  className="text-[9px] font-black uppercase px-1.5 py-0.5"
                >
                  {billingCycle?.status === "Extra"
                    ? `+₹${billingCycle.extraAmount}`
                    : billingCycle?.status || "Paid"}
                </Badge>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                MONTHLY FEE
              </p>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                  ₹{monthlyTuitionFee}
                </span>
                <span className="text-[10px] text-zinc-400">/mo</span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-bold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
              <span className="truncate">History</span>
              <ChevronRight size={13} />
            </div>
          </Card>
        </Link>

        {/* Metric 3: Assignments */}
        <Link
          to={`/student/homework${tuitionQuery}`}
          replace
          className="block group"
        >
          <Card className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-2xs hover:border-purple-400 dark:hover:border-purple-900/60 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <BookText className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400">
                  {homeworkList.length} Tasks
                </span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                HOMEWORK
              </p>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                  {homeworkList.length}
                </span>
                <span className="text-xs text-zinc-400">active</span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-bold text-purple-600 dark:text-purple-400 group-hover:translate-x-0.5 transition-transform">
              <span>View Tasks</span>
              <ChevronRight size={13} />
            </div>
          </Card>
        </Link>

        {/* Metric 4: Notices */}
        <Link
          to={`/student/announcements${tuitionQuery}`}
          replace
          className="block group"
        >
          <Card className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-2xs hover:border-amber-400 dark:hover:border-amber-900/60 transition-all h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <BellRing className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  {announcementsList.length} Total
                </span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                NOTICES
              </p>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                  {announcementsList.length}
                </span>
                <span className="text-xs text-zinc-400">posts</span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-bold text-amber-600 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
              <span>Notice Board</span>
              <ChevronRight size={13} />
            </div>
          </Card>
        </Link>
      </section>

      {/* 5. Class Routine & Schedule List View */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-red-500/10 text-red-500">
              <Calendar size={16} />
            </div>
            <h2 className="text-sm font-extrabold text-zinc-900 dark:text-white">
              Class Schedule & Routine
            </h2>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
            {classesList.length > 0
              ? `${classesList.length} Scheduled`
              : `${data.student?.batch?.name || "Batch"} Routine`}
          </span>
        </div>

        {classesList.length > 0 ? (
          <div className="space-y-2">
            {classesList.map((cls, idx) => {
              const classDateStr = cls.date
                ? new Date(cls.date).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Scheduled";

              const classTime = cls.time || data.student?.batch?.time;

              // Combine date and time to get the actual class start time
              let classDateTime = null;

              if (cls.date) {
                const date = new Date(cls.date);

                if (classTime) {
                  const match = classTime.match(
                    /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i,
                  );

                  if (match) {
                    let hours = Number(match[1]);
                    const minutes = Number(match[2]);
                    const period = match[3].toUpperCase();

                    if (period === "PM" && hours !== 12) hours += 12;
                    if (period === "AM" && hours === 12) hours = 0;

                    date.setHours(hours, minutes, 0, 0);
                  }
                }

                classDateTime = date;
              }

              const durationMs = (Number(cls?.duration) || 120) * 60 * 1000;
              const isUpcoming =
                classDateTime &&
                !Number.isNaN(classDateTime.getTime()) &&
                nowTs <= classDateTime.getTime() + durationMs;

              // Explicit Completed, Cancelled, and Rescheduled statuses take priority
              const rawClsStatus = String(cls.status || "").trim().toLowerCase();
              const status =
                rawClsStatus === "cancelled" || rawClsStatus === "canceled"
                  ? "Cancelled"
                  : rawClsStatus === "completed" || rawClsStatus === "done"
                    ? "Completed"
                    : rawClsStatus === "rescheduled"
                      ? "Rescheduled"
                      : isUpcoming
                        ? "Upcoming"
                        : "Completed";

              const isCompleted = status === "Completed";
              const isCancelled = status === "Cancelled";
              const isRescheduled = status === "Rescheduled";

              const dateObj = cls.date ? new Date(cls.date) : null;
              const isValidDate = dateObj && !Number.isNaN(dateObj.getTime());
              const dayNum = isValidDate ? dateObj.getDate() : "—";
              const monthShort = isValidDate
                ? dateObj.toLocaleDateString("en-IN", { month: "short" }).toUpperCase()
                : "DAY";
              const weekdayShort = isValidDate
                ? dateObj.toLocaleDateString("en-IN", { weekday: "short" })
                : "";

              const todayStart = new Date();
              todayStart.setHours(0, 0, 0, 0);
              const clsDayStart = isValidDate ? new Date(dateObj) : null;
              if (clsDayStart) clsDayStart.setHours(0, 0, 0, 0);
              const diffDays = clsDayStart
                ? Math.round((clsDayStart.getTime() - todayStart.getTime()) / 86400000)
                : null;

              const barClass = isCompleted
                ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]"
                : isCancelled
                  ? "bg-zinc-500/60"
                  : isRescheduled
                    ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.65)]"
                    : "bg-gradient-to-b from-red-500 to-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]";

              const pillClass = isCompleted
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

              const tileAccent = isCompleted
                ? "text-emerald-600 dark:text-emerald-400"
                : isCancelled
                  ? "text-zinc-400 dark:text-zinc-500"
                  : isRescheduled
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-red-500 dark:text-rose-400";

              return (
                <div
                  key={cls._id || idx}
                  className={`surface-card press-scale relative flex items-center justify-between gap-3 p-3 pl-4 rounded-2xl overflow-hidden ${
                    isCancelled ? "opacity-75" : ""
                  }`}
                >
                  {/* Left Status Glow Bar */}
                  <div className={`absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full ${barClass}`} />

                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Calendar Date Tile */}
                    <div className="w-12 py-1.5 rounded-xl bg-zinc-100/90 dark:bg-[#0c1019] border border-zinc-200/80 dark:border-white/[0.07] text-center flex-shrink-0 shadow-inner">
                      <span className={`block text-[9px] font-extrabold tracking-widest leading-none ${tileAccent}`}>
                        {monthShort}
                      </span>
                      <span className={`block text-lg num-hero font-heading font-black leading-tight mt-0.5 ${isCancelled ? "text-zinc-400 line-through" : "text-zinc-900 dark:text-white"}`}>
                        {dayNum}
                      </span>
                    </div>

                    {/* Subject & Time Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className={`font-heading font-extrabold text-[14px] leading-tight truncate ${isCancelled ? "text-zinc-400 line-through" : "text-zinc-900 dark:text-white"}`}>
                          {cls.subject ||
                            data.student?.batch?.subject ||
                            "Class Session"}
                        </h3>
                        {diffDays === 0 && !isCancelled && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-red-500/15 text-red-500 dark:text-rose-400 border border-red-500/20">
                            Today
                          </span>
                        )}
                        {diffDays === 1 && !isCancelled && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            Tomorrow
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} className="text-amber-500 flex-shrink-0" />
                          <span translate="no" className="notranslate font-bold text-zinc-700 dark:text-zinc-300">{classTime || "TBA"}</span>
                        </span>
                        {weekdayShort && (
                          <>
                            <span className="text-zinc-300 dark:text-zinc-700">•</span>
                            <span>{weekdayShort}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status Pill */}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold flex-shrink-0 ${pillClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                    {status}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            {batchScheduleDays.map((day, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 shadow-2xs text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0">
                    <Calendar size={16} />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-zinc-900 dark:text-white text-xs sm:text-sm">
                      {data.student?.batch?.subject ||
                        data.student?.batch?.name ||
                        "Class Session"}
                    </h3>

                    <span className="text-zinc-400 text-[11px] font-medium flex items-center gap-1 mt-0.5">
                      <Clock size={11} className="text-amber-500" />
                      Every {day} •{" "}
                      {data.student?.batch?.time || "As Scheduled"}
                    </span>
                  </div>
                </div>

                <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase">
                  Regular
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Compact Native Activity Feed (Homework & Notices) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
        {/* Panel 1: Homework Tasks */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <BookOpen size={16} className="text-purple-500" />
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Active Assignments
              </h2>
            </div>
            <Link
              to={`/student/homework${tuitionQuery}`}
              replace
              className="text-xs font-bold text-red-500 hover:underline"
            >
              See all ({homeworkList.length})
            </Link>
          </div>

          {homeworkList.length === 0 ? (
            <Card className="p-5 text-center bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl">
              <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                No active homework assigned
              </p>
            </Card>
          ) : (
            <div className="space-y-2">
              {homeworkList.slice(0, 2).map((hw, idx) => (
                <Card
                  key={hw._id || hw.id || idx}
                  className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl shadow-2xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[9px] font-extrabold uppercase text-purple-500 bg-purple-500/10 px-1.5 py-0.5 rounded">
                        {hw.subject || "Assignment"}
                      </span>
                      <h3 className="text-xs font-bold text-zinc-900 dark:text-white mt-1">
                        {hw.title}
                      </h3>
                    </div>
                    <Badge
                      variant="warning"
                      className="text-[9px] font-extrabold uppercase px-1.5 py-0.5"
                    >
                      Pending
                    </Badge>
                  </div>

                  {hw.imageUrl && (
                    <div
                      className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 relative group cursor-pointer max-h-28"
                      onClick={() =>
                        setViewingImage({ url: hw.imageUrl, title: hw.title })
                      }
                    >
                      <img
                        src={hw.imageUrl}
                        alt="Homework Task"
                        className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Panel 2: Announcements */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <BellRing size={16} className="text-amber-500" />
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Recent Notices
              </h2>
            </div>
            <Link
              to={`/student/announcements${tuitionQuery}`}
              replace
              className="text-xs font-bold text-red-500 hover:underline"
            >
              See all ({announcementsList.length})
            </Link>
          </div>

          {announcementsList.length === 0 ? (
            <Card className="p-5 text-center bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl">
              <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                No notice broadcasts yet
              </p>
            </Card>
          ) : (
            <div className="space-y-2">
              {announcementsList.slice(0, 2).map((ann, idx) => (
                <Card
                  key={ann._id || idx}
                  className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl shadow-2xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                      {ann.title}
                    </h3>
                    <span className="text-[9px] text-zinc-400 font-bold">
                      {ann.createdAt
                        ? new Date(ann.createdAt).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric" },
                          )
                        : "Recent"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                    {ann.message}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Full screen Lightbox viewer for Homework Images */}
      {viewingImage && (
        <div
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex flex-col items-center justify-between p-4 animate-in fade-in duration-200"
          onClick={() => setViewingImage(null)}
        >
          <div
            className="w-full max-w-4xl flex items-center justify-between text-white px-2 pt-2"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-sm font-bold truncate max-w-[220px]">
              {viewingImage.title || "Homework Image"}
            </span>
            <div className="flex items-center gap-2">
              <a
                href={viewingImage.url}
                download={viewingImage.title || "homework-image"}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5 text-xs font-semibold"
              >
                <Download className="w-4 h-4" /> Save
              </a>
              <button
                type="button"
                onClick={() => setViewingImage(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="relative max-w-4xl max-h-[78vh] w-full flex-1 flex items-center justify-center overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={viewingImage.url}
              alt={viewingImage.title || "Homework Image"}
              className="max-h-[75vh] w-auto max-w-full object-contain rounded-2xl shadow-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </div>
  );
}
