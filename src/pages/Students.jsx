import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "../context/DataContext";
import { useTheme } from "../context/ThemeContext";
import { MobileHeaderActions } from "../components/layout/MobileHeader";
import { getBatchAccent } from "../lib/utils";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/Table";
import { Badge } from "../components/ui/Badge";
import { SwipeToConfirm } from "../components/ui/SwipeToConfirm";
import { getStudentBillingCycle } from "../lib/feeCycles";
import {
  Search,
  Plus,
  Download,
  Filter,
  Edit2,
  Trash2,
  X,
  Eye,
  EyeOff,
  Key,
  Phone,
  Mail,
  GraduationCap,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  Sun,
  Moon,
  Bell,
  Users,
  User,
  UserX,
  TrendingUp,
  Calendar,
  CreditCard,
  Award,
  Lock,
  BookOpen,
  Copy,
  Check,
  Sparkles,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Card, CardContent } from "../components/ui/Card";
import { TableSkeleton, CardGridSkeleton } from "../components/ui/Skeleton";
import { useFeedback } from "../context/FeedbackContext";

export default function Students() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { toast, confirm } = useFeedback();
  const {
    students,
    feePayments,
    addStudent,
    updateStudent,
    deleteStudent,
    batches,
    realNotifications,
    isLoading,
  } = useData();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBatchFilter, setSelectedBatchFilter] = useState("all");
  const [showPasswordMap, setShowPasswordMap] = useState({});
  const [copiedStudentId, setCopiedStudentId] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formStep, setFormStep] = useState(1);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    parentName: "",
    parentPhone: "",
    address: "",
    dob: "",
    admissionDate: "",
    fees: "",
    batchId: "",
    status: "Active",
    feeStatus: "Pending",
  });

  const activeStudents = students.filter((s) => s.status === "Active").length;
  const inactiveStudents = students.filter(
    (s) => s.status === "Inactive",
  ).length;
  const avgAttendance =
    students.length > 0
      ? Math.round(
          students.reduce((acc, s) => acc + (s.attendance || 0), 0) /
            students.length,
        )
      : 0;
  const unreadNotificationsCount = (realNotifications || []).filter(
    (n) => !n.isRead,
  ).length;

  const togglePasswordVisibility = (studentId) => {
    setShowPasswordMap((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const handleCopyCredentials = (student) => {
    const text = `Login ID: ${student.phone || student.email || "N/A"}\nPassword: ${student.password || "1234567"}`;
    navigator.clipboard.writeText(text);
    setCopiedStudentId(student.id);
    setTimeout(() => setCopiedStudentId(null), 2000);
  };

  const getInitials = (name) => {
    if (!name) return "ST";
    const parts = name.trim().split(" ").filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.phone && s.phone.includes(searchTerm));
    const sBatchId = s.batchId?._id || s.batchId;
    const matchesBatch =
      selectedBatchFilter === "all" || sBatchId === selectedBatchFilter;
    return matchesSearch && matchesBatch;
  });

  const handleOpenModal = (student = null) => {
    if (student) {
      setEditingId(student.id);
      setFormData({
        name: student.name || "",
        phone: student.phone || "",
        email: student.email || "",
        parentName: student.parentName || "",
        parentPhone: student.parentPhone || "",
        address: student.address || "",
        dob: student.dob
          ? new Date(student.dob).toISOString().split("T")[0]
          : "",
        admissionDate: student.admissionDate
          ? new Date(student.admissionDate).toISOString().split("T")[0]
          : "",
        fees: student.fees || "",
        batchId: student.batchId?._id || student.batchId || "",
        status: student.status || "Active",
        feeStatus: student.feeStatus || "Pending",
      });
    } else {
      setEditingId(null);
      setFormData({
        name: "",
        phone: "",
        email: "",
        password: "",
        parentName: "",
        parentPhone: "",
        address: "",
        dob: "",
        admissionDate: "",
        fees: "",
        batchId: "",
        status: "Active",
        feeStatus: "Pending",
      });
    }
    setFormStep(1);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormStep(1);
  };

  const handleNextStep = () => {
    if (formStep === 1) {
      if (!formData.name?.trim()) {
        toast.warning("Please enter the student's name");
        return;
      }
      if (!formData.phone?.trim()) {
        toast.warning("Please enter the student's phone number");
        return;
      }
    }
    setFormStep((s) => Math.min(3, s + 1));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.batchId) {
      toast.warning("Please select a batch.");
      return;
    }
    const batchName =
      batches.find((b) => b.id === formData.batchId)?.name || "Unknown Batch";

    setIsSubmitting(true);
    try {
      if (editingId) {
        await updateStudent(editingId, { ...formData, batchName });
      } else {
        await addStudent({
          ...formData,
          batchName,
          attendance: 100,
          averageScore: 100,
          joiningDate: new Date().toISOString(),
        });
      }
      toast.success(editingId ? "Student updated!" : "Student added!");
      handleCloseModal();
    } catch (error) {
      console.error("Error saving student:", error);
      toast.error("Failed to save student. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this student?",
      message: "This will remove the student and their profile from your roster.",
      confirmText: "Delete Student",
    });
    if (ok) {
      deleteStudent(id);
      toast.success("Student deleted.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 animate-in fade-in duration-200">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-7 w-36 rounded-lg bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
            <div className="h-4 w-52 rounded-md bg-zinc-200 dark:bg-zinc-800 animate-pulse opacity-60" />
          </div>
          <div className="h-10 w-28 rounded-xl bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
        </div>
        <CardGridSkeleton count={6} />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-36">
      {/* ========================================================================= */}
      {/* MOBILE SPECIFIC VIEW (< md) - Matched to provided screenshot */}
      {/* ========================================================================= */}
      <div className="block md:hidden space-y-3.5 px-1">
        {/* 1. Top Header Row */}
        <div className="flex items-center justify-between relative z-40 pt-1">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              onClick={() => navigate("/dashboard", { replace: true })}
              className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#141824]/90 border border-zinc-200/80 dark:border-white/[0.09] shadow-sm flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:text-red-500 active:scale-90 transition-all cursor-pointer flex-shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
            <div className="min-w-0 truncate">
              <h1 className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight leading-tight truncate">
                Students List
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-tight truncate mt-0.5">
                Manage and track all your students.
              </p>
            </div>
          </div>

          <MobileHeaderActions />
        </div>

        {/* 2. Batch Selector Box */}
        <div className="relative">
          <div className="w-full bg-white dark:bg-[#101420] border border-zinc-200/80 dark:border-zinc-800/90 rounded-2xl px-3.5 py-3 flex items-center justify-between shadow-sm">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center flex-shrink-0 border border-red-500/20">
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-200 truncate">
                {selectedBatchFilter === "all"
                  ? "All Batches"
                  : batches.find((b) => b.id === selectedBatchFilter)?.name ||
                    "Selected Batch"}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-zinc-400 pointer-events-none flex-shrink-0" />
          </div>
          <select
            value={selectedBatchFilter}
            onChange={(e) => setSelectedBatchFilter(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Search Bar with Filter Icon */}
        <div className="relative flex items-center bg-white dark:bg-[#101420] border border-zinc-200/80 dark:border-zinc-800/90 rounded-2xl px-3.5 py-2.5 shadow-sm">
          <Search className="w-4 h-4 text-zinc-400 flex-shrink-0 mr-2.5" />
          <input
            type="text"
            placeholder="Search students by name or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent text-xs text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="p-1 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white mr-1"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <div className="h-4 w-[1px] bg-zinc-200 dark:bg-zinc-800 mx-1.5 flex-shrink-0" />
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            className="text-red-500 hover:text-red-400 flex-shrink-0 p-1"
            title="Filter"
          >
            <Filter className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4. 2x2 Top Metrics Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Card 1: Total Students */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-600 dark:text-red-500 flex items-center justify-center flex-shrink-0 border border-red-500/20">
              <Users className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block leading-tight">
                Total Students
              </span>
              <span className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white block mt-0.5 leading-none">
                {students.length}
              </span>
            </div>
          </div>

          {/* Card 2: Active */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 flex items-center justify-center flex-shrink-0 border border-emerald-500/20">
                <User className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block leading-tight">
                  Active
                </span>
                <span className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white block mt-0.5 leading-none">
                  {activeStudents}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-extrabold text-emerald-500 flex items-center gap-0.5 self-end mb-0.5">
              <TrendingUp className="w-3 h-3" />{" "}
              {students.length > 0
                ? Math.round((activeStudents / students.length) * 100)
                : 100}
              %
            </span>
          </div>

          {/* Card 3: Inactive */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-500 flex items-center justify-center flex-shrink-0 border border-amber-500/20">
                <UserX className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block leading-tight">
                  Inactive
                </span>
                <span className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white block mt-0.5 leading-none">
                  {inactiveStudents}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-zinc-400 self-end mb-0.5">
              {students.length > 0
                ? Math.round((inactiveStudents / students.length) * 100)
                : 0}
              %
            </span>
          </div>

          {/* Card 4: Avg Attendance */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-500 flex items-center justify-center flex-shrink-0 border border-blue-500/20">
                <TrendingUp className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block leading-tight">
                  Avg Attendance
                </span>
                <span className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white block mt-0.5 leading-none">
                  {avgAttendance}%
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-blue-500 self-end mb-0.5">
              {avgAttendance}%
            </span>
          </div>
        </div>

        {/* 5. Student Cards List */}
        <div className="space-y-3.5 pt-1">
          {filteredStudents.map((student) => {
            const cycleInfo = getStudentBillingCycle(student, feePayments);
            const isCopied = copiedStudentId === student.id;

            return (
              <div
                key={student.id}
                onClick={() => navigate(`/students/${student.id}`)}
                className="bg-white dark:bg-[#111522] rounded-[24px] border border-zinc-200/80 dark:border-zinc-800/80 p-3 shadow-sm hover:shadow-md hover:border-red-500/25 transition-all group overflow-hidden cursor-pointer press-scale"
              >
                <div className="flex items-center justify-between gap-2.5">
                  {/* Left: Avatar & Info */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Glowing Ring Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-11 h-11 rounded-2xl p-[2px] bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 flex items-center justify-center shadow-sm">
                        <div className="w-full h-full rounded-[14px] bg-zinc-900 flex items-center justify-center font-heading font-black text-white text-xs tracking-wider">
                          {getInitials(student.name)}
                        </div>
                      </div>
                      {student.status === "Active" && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#111522]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-heading font-extrabold text-zinc-900 dark:text-white capitalize truncate tracking-tight">
                        {student.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold truncate max-w-[110px] ${getBatchAccent(student.batchName).bg} ${getBatchAccent(student.batchName).border} ${getBatchAccent(student.batchName).text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getBatchAccent(student.batchName).dot}`} />
                          <span className="truncate">{student.batchName || "General"}</span>
                        </span>
                        <span className="text-[11px] num-hero font-bold text-emerald-600 dark:text-emerald-400">
                          ₹{student.monthlyFee || student.fees || 0}/mo
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Spaced Actions (Call | Edit | Open Profile) */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {(student.phone || student.parentPhone) && (() => {
                      const callNumber = String(student.phone || student.parentPhone).replace(/[^0-9+]/g, "");
                      if (!callNumber) return null;
                      return (
                        <a
                          href={`tel:${callNumber}`}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const telUrl = `tel:${callNumber}`;
                            try {
                              window.location.assign(telUrl);
                            } catch {
                              window.open(telUrl, "_self");
                            }
                            toast.info(`Dialing ${callNumber}...`);
                          }}
                          className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                          title={`Call ${student.name}`}
                          aria-label={`Call ${student.name}`}
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenModal(student);
                      }}
                      className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 border border-zinc-200/70 dark:border-white/[0.08] flex items-center justify-center transition-all active:scale-90"
                      title="Edit Student"
                      aria-label={`Edit ${student.name}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="h-5 w-px bg-zinc-200 dark:bg-white/[0.08]" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/students/${student.id}?tab=profile`);
                      }}
                      className="w-9 h-9 rounded-full bg-red-500/10 text-red-600 dark:text-rose-400 border border-red-500/25 flex items-center justify-center transition-all active:scale-90 group-hover:bg-red-600 group-hover:text-white group-hover:border-red-600"
                      title={`View ${student.name}'s profile`}
                      aria-label={`View ${student.name}'s profile`}
                    >
                      <User className="w-4 h-4 stroke-[2.2]" />
                    </button>
                  </div>
                </div>

                {/* App Credentials Pass - Ultra Compact */}
              </div>
            );
          })}

          {filteredStudents.length === 0 && (
            <div className="text-center py-12 bg-white dark:bg-[#101420] rounded-[28px] border border-zinc-200/80 dark:border-zinc-800/80 p-6">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                No students found matching your search.
              </p>
              <Button
                onClick={() => handleOpenModal()}
                className="mt-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs"
              >
                Add First Student
              </Button>
            </div>
          )}
        </div>

        {/* Showing students count */}
        <div className="text-center py-2 pb-10 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Showing {filteredStudents.length}{" "}
          {filteredStudents.length === 1 ? "student" : "students"}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP VIEW (Visible on md: and up) */}
      {/* ========================================================================= */}
      <div className="hidden md:block space-y-6">
        {/* Desktop Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-zinc-900 dark:text-white tracking-tight">
              Students
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Manage all your students in one place.
            </p>
          </div>
          <div className="flex space-x-3">
            <Button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white shadow-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Student</span>
            </Button>
          </div>
        </div>

        {/* Batch Selector & Search Bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <Input
                type="text"
                placeholder="Search students by name or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 bg-white dark:bg-zinc-900"
              />
            </div>
          </div>

          <div className="w-64">
            <select
              value={selectedBatchFilter}
              onChange={(e) => setSelectedBatchFilter(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white font-medium text-sm rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500/20 shadow-sm cursor-pointer"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Desktop Table View */}
        <Card className="overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Phone / Login ID</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map((student) => {
                const cycleInfo = getStudentBillingCycle(student, feePayments);
                return (
                  <TableRow key={student.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center font-bold text-xs">
                          {getInitials(student.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-white capitalize">
                            {student.name}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {student.email || "No email"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {student.batchName || "General"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs">
                        {student.phone || "N/A"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/students/${student.id}`)}
                        >
                          <Eye className="w-4 h-4 text-emerald-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenModal(student)}
                        >
                          <Edit2 className="w-4 h-4 text-blue-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(student.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Mobile Floating Action Pill Button */}
      <button
        type="button"
        onClick={() => handleOpenModal()}
        style={{
          bottom: "calc(5rem + env(safe-area-inset-bottom, 0px))",
          right: "1.25rem",
        }}
        className="md:hidden fixed z-40 flex items-center space-x-2 px-5 py-3.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-xl shadow-red-950/40 font-bold text-sm active:scale-95 transition-all cursor-pointer"
      >
        <Plus className="h-5 w-5 stroke-[2.5]" />
        <span>Add Student</span>
      </button>

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div
            className="bg-white dark:bg-zinc-900 border-t sm:border border-zinc-200 dark:border-zinc-800 rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto"
            style={{
              paddingBottom: "calc(4rem + env(safe-area-inset-bottom, 0px))",
            }}
          >
            <div className="w-12 h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-full mx-auto mb-6 sm:hidden" />
            <button
              onClick={handleCloseModal}
              className="absolute top-6 right-6 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white mb-1">
              {editingId ? "Edit Student" : "Add Student"}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-5">
              Step {formStep} of 3 —{" "}
              {formStep === 1
                ? "Student Details"
                : formStep === 2
                  ? "Parent & Admission"
                  : "Batch & Fees"}
            </p>

            {/* Stepper Progress Header */}
            <div className="mb-5">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { num: 1, label: "Student" },
                  { num: 2, label: "Parent" },
                  { num: 3, label: "Fees" },
                ].map((s) => {
                  const isActive = formStep === s.num;
                  const isDone = formStep > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => {
                        if (s.num < formStep || formStep === 1) {
                          if (s.num > 1 && (!formData.name?.trim() || !formData.phone?.trim())) {
                            toast.warning("Fill student name & phone first");
                            return;
                          }
                          setFormStep(s.num);
                        } else {
                          setFormStep(s.num);
                        }
                      }}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-red-500/12 border-red-500/40 text-red-600 dark:text-red-400 shadow-sm"
                          : isDone
                            ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
                            : "bg-zinc-100/80 dark:bg-white/[0.04] border-zinc-200/70 dark:border-white/[0.06] text-zinc-500 dark:text-zinc-400"
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                          isActive
                            ? "bg-red-600 text-white"
                            : isDone
                              ? "bg-emerald-500 text-white"
                              : "bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : s.num}
                      </span>
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 h-1 w-full bg-zinc-200/80 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-rose-500 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${(formStep / 3) * 100}%` }}
                />
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {/* STEP 1: STUDENT DETAILS */}
              {formStep === 1 && (
                <div className="space-y-3.5 animate-in fade-in slide-in-from-right-2 duration-200">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Student Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      name="name"
                      placeholder="e.g. Aarav Kumar"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="tel"
                      name="phone"
                      placeholder="e.g. 9876543210"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      name="dob"
                      value={formData.dob}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Address
                    </label>
                    <input
                      type="text"
                      name="address"
                      placeholder="House / Street / Area"
                      value={formData.address}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: PARENT & ADMISSION */}
              {formStep === 2 && (
                <div className="space-y-3.5 animate-in fade-in slide-in-from-right-2 duration-200">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Parent / Guardian Name
                    </label>
                    <input
                      type="text"
                      name="parentName"
                      placeholder="e.g. Rajesh Kumar"
                      value={formData.parentName}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Parent Phone Number
                    </label>
                    <input
                      type="tel"
                      name="parentPhone"
                      placeholder="e.g. 9876543210"
                      value={formData.parentPhone}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Admission Date
                    </label>
                    <input
                      type="date"
                      name="admissionDate"
                      value={formData.admissionDate}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: BATCH & FEES */}
              {formStep === 3 && (
                <div className="space-y-3.5 animate-in fade-in slide-in-from-right-2 duration-200">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Batch <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      name="batchId"
                      value={formData.batchId}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    >
                      <option value="" disabled>
                        Select a batch
                      </option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Monthly Fee (₹)
                    </label>
                    <input
                      type="number"
                      name="fees"
                      placeholder="e.g. 1200"
                      value={formData.fees}
                      onChange={handleChange}
                      className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Status
                      </label>
                      <select
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-3.5 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Fee Status
                      </label>
                      <select
                        name="feeStatus"
                        value={formData.feeStatus}
                        onChange={handleChange}
                        className="w-full bg-gray-100 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-2xl px-3.5 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Overdue">Overdue</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Step Navigation Footer */}
              <div className="pt-4 pb-4 sm:pb-0 flex items-center gap-2.5">
                {formStep === 1 ? (
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="h-[52px] px-5 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-sm font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/[0.1] active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFormStep((s) => Math.max(1, s - 1))}
                    className="h-[52px] px-5 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-sm font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/[0.1] active:scale-95 transition-all cursor-pointer shrink-0 flex items-center gap-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                )}

                {formStep < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="h-[52px] flex-1 px-5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-sm font-heading font-extrabold text-white shadow-lg shadow-red-600/25 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Next Step</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                ) : (
                  <SwipeToConfirm
                    variant="red"
                    label={editingId ? "Slide to Save Changes" : "Slide to Add Student"}
                    loadingLabel="Saving..."
                    confirmedLabel={editingId ? "Saved!" : "Student Added!"}
                    disabled={isSubmitting}
                    isLoading={isSubmitting}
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
