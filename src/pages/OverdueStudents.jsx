import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "../context/DataContext";
import {
  ArrowLeft,
  Search,
  Phone,
  MessageCircle,
  IndianRupee,
  ChevronRight,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Receipt,
  Users,
  X,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { CollectPaymentModal } from "../components/fees/CollectPaymentModal";
import { useFeedback } from "../context/FeedbackContext";
import { buildUpiLink, buildUpiQrUrl, getTutorProfile, getTutorUpiId } from "../lib/upi";
import { buildFeeReminderMessage, getSavedMessageLang } from "../lib/messageTemplates";
import { MessageLanguagePicker } from "../components/common/MessageLanguagePicker";

function getInitials(name) {
  if (!name) return "ST";
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function OverdueStudents() {
  const navigate = useNavigate();
  const { unpaidStudents, batches, recordFeePayment } = useData();
  const { toast } = useFeedback();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [collectingStudent, setCollectingStudent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bulkRemindOpen, setBulkRemindOpen] = useState(false);
  const [bulkIndex, setBulkIndex] = useState(0);
  const [msgLang, setMsgLang] = useState(getSavedMessageLang);
  const [customReminderText, setCustomReminderText] = useState("");

  // Filter overdue students
  const filteredOverdue = useMemo(() => {
    if (!Array.isArray(unpaidStudents)) return [];

    return unpaidStudents.filter((student) => {
      const nameMatch =
        student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.phone?.includes(searchTerm) ||
        student.parentName?.toLowerCase().includes(searchTerm.toLowerCase());

      let batchName = "General";
      if (student.batchId) {
        batchName =
          typeof student.batchId === "object"
            ? student.batchId.name
            : student.batchName || "General";
      }

      const batchMatch =
        selectedBatch === "All" || batchName === selectedBatch;

      return nameMatch && batchMatch;
    });
  }, [unpaidStudents, searchTerm, selectedBatch]);

  // Total pending amount calculation
  const totalOverdueAmount = useMemo(() => {
    return filteredOverdue.reduce((sum, s) => {
      const pending =
        s.feeStatus?.pendingAmount ||
        s.feeStatus?.balance ||
        s.monthlyFee ||
        s.fees ||
        0;
      return sum + Math.abs(pending);
    }, 0);
  }, [filteredOverdue]);

  const handleCollectSubmit = async (paymentData) => {
    setIsSubmitting(true);
    try {
      await recordFeePayment({
        ...paymentData,
        batchId: collectingStudent?.batchId?._id || collectingStudent?.batchId || paymentData.batchId,
        month: paymentData.month || selectedMonth || new Date().toISOString().slice(0, 7)
      });
      setCollectingStudent(null);
      toast.success("Payment recorded!");
    } catch (err) {
      console.error("Failed to record payment", err);
      toast.error("Failed to record payment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFeeReminderBody = (student, pendingAmount, lang = msgLang) => {
    const tutor = getTutorProfile();
    const upiId = getTutorUpiId();
    const upiLink = upiId
      ? buildUpiLink({
          upiId,
          name: tutor.tuitionName || tutor.name || "Tuition",
          amount: pendingAmount,
          note: `Fee for ${student.name}`,
        })
      : "";
    return buildFeeReminderMessage(lang, {
      parentName: student.parentName || student.name,
      studentName: student.name,
      amount: pendingAmount,
      upiId,
      upiLink,
      tuitionName: tutor.tuitionName || tutor.name || "Tuition",
    });
  };

  const getWhatsAppLink = (student, pendingAmount, overrideText) => {
    const rawPhone = student.parentPhone || student.phone;
    if (!rawPhone) return "#";
    const cleanPhone = rawPhone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const message = overrideText ?? getFeeReminderBody(student, pendingAmount);
    return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
  };

  React.useEffect(() => {
    if (!bulkRemindOpen) return;
    const remindList = filteredOverdue.filter((s) => s.parentPhone || s.phone);
    if (remindList.length === 0) return;
    const current = remindList[Math.min(bulkIndex, remindList.length - 1)];
    const dueAmt = Math.abs(
      current.feeStatus?.pendingAmount ||
        current.feeStatus?.balance ||
        current.monthlyFee ||
        current.fees ||
        0
    );
    setCustomReminderText(getFeeReminderBody(current, dueAmt, msgLang));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulkRemindOpen, bulkIndex, msgLang, filteredOverdue]);

  return (
    <div className="min-h-screen pb-24 pt-1 px-3 sm:px-6 max-w-4xl mx-auto space-y-4 font-sans select-none">
      {/* App Top Bar */}
      <div className="flex items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/fees")}
            className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 transition-all active:scale-95 flex items-center justify-center border border-zinc-200/50 dark:border-zinc-700/50"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Overdue Defaulters
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                {unpaidStudents?.length || 0}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
              Students with unpaid multi-cycle dues
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/fees")}
          className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/70 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200/60 dark:border-zinc-700/50 text-xs font-bold text-zinc-700 dark:text-zinc-300 transition-all flex items-center gap-1.5 active:scale-95"
        >
          <Receipt className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Fee Records</span>
        </button>
      </div>

      {/* Hero Stat Banner (Mobile Glass Card) */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-950/70 via-zinc-900 to-zinc-950 border border-rose-500/30 p-4 sm:p-5 shadow-xl shadow-rose-950/30">
        <div className="absolute top-0 right-0 -mr-6 -mt-6 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/30 text-rose-400 flex items-center justify-center flex-shrink-0 shadow-inner">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-400/90">
                Total Overdue Defaulter Dues
              </span>
              <h2 className="text-2xl sm:text-3xl font-heading font-black text-white tracking-tight mt-0.5">
                ₹{totalOverdueAmount.toLocaleString("en-IN")}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-rose-500/20 text-xs">
            <div className="bg-zinc-900/80 rounded-xl px-3 py-1.5 border border-zinc-800 flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-rose-400" />
              <span className="font-bold text-zinc-200">
                {filteredOverdue.length} Student{filteredOverdue.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative w-full">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder="Search by student, parent name or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40 shadow-sm transition-all"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Batch Filter Horizontal Scrollable Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setSelectedBatch("All")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex-shrink-0 active:scale-95 ${
            selectedBatch === "All"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-md"
              : "bg-zinc-100 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800"
          }`}
        >
          All Batches
        </button>
        {batches?.map((b) => (
          <button
            type="button"
            key={b._id || b.id}
            onClick={() => setSelectedBatch(b.name)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex-shrink-0 active:scale-95 ${
              selectedBatch === b.name
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-md"
                : "bg-zinc-100 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            }`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {/* Bulk Reminder Trigger Bar */}
      {filteredOverdue.some((s) => s.parentPhone || s.phone) && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/8 border border-emerald-500/20">
          <div className="flex items-center gap-2 min-w-0">
            <MessageCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
              Send fee reminders in 1 flow
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setBulkIndex(0);
              setBulkRemindOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
          >
            Remind All ({filteredOverdue.filter((s) => s.parentPhone || s.phone).length})
          </button>
        </div>
      )}

      {/* Defaulter Student List */}
      {filteredOverdue.length === 0 ? (
        <div className="p-10 text-center bg-white/60 dark:bg-zinc-900/40 backdrop-blur-xl rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 my-4">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 mx-auto flex items-center justify-center mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-heading font-bold text-zinc-900 dark:text-white">
            No Overdue Defaulters
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs mx-auto">
            {searchTerm || selectedBatch !== "All"
              ? "No overdue students matched your active filters."
              : "All student tuition fee balances are up to date."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOverdue.map((student) => {
            const studentId = student._id || student.id;
            const overdueMonths =
              student.feeStatus?.overdueMonths ||
              (student.feeStatus?.status === "Overdue" ? 1 : 0);

            const pendingAmount = Math.abs(
              student.feeStatus?.pendingAmount ||
                student.feeStatus?.balance ||
                student.fees ||
                0
            );

            const monthlyFee = student.fees || student.feeStatus?.monthlyFee || 0;
            const batchName =
              typeof student.batchId === "object"
                ? student.batchId?.name
                : student.batchName || "General";

            const whatsappUrl = getWhatsAppLink(student, pendingAmount);
            const parentContact = student.parentPhone || student.phone;

            return (
              <div
                key={studentId}
                className="bg-white/90 dark:bg-zinc-900/60 backdrop-blur-xl rounded-2xl border border-rose-500/25 dark:border-rose-500/20 p-4 shadow-md shadow-black/5 dark:shadow-black/30 transition-all hover:border-rose-500/40 space-y-3"
              >
                {/* Header Row */}
                <div className="flex items-center justify-between gap-3">
                  <div
                    onClick={() => navigate(`/students/${studentId}`)}
                    className="flex items-center gap-3 min-w-0 cursor-pointer group flex-1"
                  >
                    <div translate="no" className="notranslate w-11 h-11 rounded-full bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20 font-heading font-bold text-xs flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                      {getInitials(student.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p translate="no" className="notranslate text-sm font-heading font-bold text-zinc-900 dark:text-white truncate group-hover:text-rose-500 transition-colors">
                          {student.name}
                        </p>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          {overdueMonths > 0
                            ? `${overdueMonths} Month${overdueMonths > 1 ? "s" : ""} Overdue`
                            : "Overdue"}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium truncate">
                        {batchName} · Fee: ₹{monthlyFee}/mo
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/students/${studentId}`)}
                    className="p-2 rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all flex-shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Amount & Parent Dues Row */}
                <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-xl p-3 border border-zinc-200/60 dark:border-zinc-700/40 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                      Total Overdue Dues
                    </span>
                    <p className="text-lg font-heading font-black text-rose-600 dark:text-rose-400">
                      ₹{pendingAmount.toLocaleString("en-IN")}
                    </p>
                  </div>

                  {student.parentName && (
                    <div className="text-right min-w-0">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                        Parent Contact
                      </span>
                      <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate max-w-[130px]">
                        {student.parentName}
                      </p>
                    </div>
                  )}
                </div>

                {/* Mobile Touch Bar Actions */}
                <div className="flex items-center gap-2 pt-0.5">
                  {/* Collect Fee Button */}
                  <button
                    type="button"
                    onClick={() => setCollectingStudent(student)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 transition-all text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <IndianRupee className="w-3.5 h-3.5" />
                    <span>Collect Fee</span>
                  </button>

                  {/* WhatsApp Reminder Button */}
                  {parentContact && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-bold text-xs transition-all active:scale-95 flex items-center gap-1.5"
                      title="Send WhatsApp Reminder"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-500" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </a>
                  )}

                  {/* Call Button */}
                  {parentContact && (() => {
                    const digits = String(parentContact).replace(/\D/g, "");
                    if (digits.length < 7) return null;
                    const telNumber = digits.length === 10 ? `+91${digits}` : `+${digits}`;
                    return (
                      <a
                        href={`tel:${telNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-all active:scale-95 flex items-center justify-center flex-shrink-0 border border-zinc-200/60 dark:border-zinc-700/50"
                        title={`Call Parent (${telNumber})`}
                      >
                        <Phone className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                      </a>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Collect Fee Modal */}
      {collectingStudent && (
        <CollectPaymentModal
          student={collectingStudent}
          onClose={() => setCollectingStudent(null)}
          onConfirm={handleCollectSubmit}
          onSubmit={handleCollectSubmit}
          isSubmitting={isSubmitting}
        />
      )}

      {/* Bulk Fee Reminder Stepper Bottom Sheet */}
      {bulkRemindOpen && (() => {
        const remindList = filteredOverdue.filter((s) => s.parentPhone || s.phone);
        const current = remindList[bulkIndex];
        if (!current) {
          return null;
        }
        const dueAmt = Math.abs(
          current.feeStatus?.pendingAmount ||
            current.feeStatus?.balance ||
            current.fees ||
            0
        );
        const waUrl = getWhatsAppLink(current, dueAmt, customReminderText);
        const isLast = bulkIndex >= remindList.length - 1;
        return (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setBulkRemindOpen(false)}
            />
            <div
              className="relative w-full sm:max-w-md bg-white dark:bg-[#121622] rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] sm:pb-5 space-y-4 sheet-spring"
            >
              <div className="sm:hidden flex justify-center -mt-2 pb-1">
                <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Bulk Reminder • {bulkIndex + 1} of {remindList.length}
                  </span>
                  <h3 className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white mt-0.5">
                    {current.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBulkRemindOpen(false)}
                  className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                  style={{ width: `${Math.round(((bulkIndex + 1) / remindList.length) * 100)}%` }}
                />
              </div>

              <div className="surface-elevated rounded-2xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                    Pending Due
                  </span>
                  <span className="text-xl font-heading font-black text-rose-500 dark:text-rose-400">
                    ₹{dueAmt.toLocaleString("en-IN")}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-zinc-600 dark:text-zinc-300">
                  {current.parentPhone || current.phone}
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
                  Message Style
                </span>
                <MessageLanguagePicker value={msgLang} onChange={setMsgLang} compact />
                <textarea
                  rows={3}
                  value={customReminderText}
                  onChange={(e) => setCustomReminderText(e.target.value)}
                  className="w-full rounded-2xl bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 leading-relaxed focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 resize-none"
                />
              </div>

              {(() => {
                const upiId = getTutorUpiId();
                if (!upiId) return null;
                const tutor = getTutorProfile();
                const link = buildUpiLink({
                  upiId,
                  name: tutor.tuitionName || tutor.name || "Tuition",
                  amount: dueAmt,
                  note: `Fee for ${current.name}`,
                });
                const qrUrl = buildUpiQrUrl(link, 240);
                return (
                  <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-emerald-500/[0.06] dark:bg-emerald-500/10 border border-emerald-500/25">
                    <img
                      src={qrUrl}
                      alt="UPI Payment QR"
                      className="w-14 h-14 rounded-xl bg-white p-1 border border-zinc-200/80 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                        UPI Scanner Ready
                      </span>
                      <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white truncate block">
                        {upiId}
                      </span>
                    </div>
                    <a
                      href={qrUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-600/12 border border-emerald-500/25 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20 flex-shrink-0"
                    >
                      Open QR
                    </a>
                  </div>
                );
              })()}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (isLast) setBulkRemindOpen(false);
                    else setBulkIndex((i) => i + 1);
                  }}
                  className="h-[52px] px-5 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-300 font-bold text-sm hover:bg-zinc-200 dark:hover:bg-white/[0.1] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  {isLast ? "Close" : "Skip"}
                </button>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setTimeout(() => {
                      if (isLast) setBulkRemindOpen(false);
                      else setBulkIndex((i) => i + 1);
                    }, 350);
                  }}
                  className="h-[52px] flex-1 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-heading font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-[0.98] transition-all"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{isLast ? "Send & Finish" : "Send on WhatsApp →"}</span>
                </a>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
