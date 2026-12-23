import React, { useState, useEffect } from 'react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, parseISO, getDay, isBefore, startOfToday, getDaysInMonth, isValid } from 'date-fns';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useFeedback } from '../context/FeedbackContext';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SwipeToConfirm } from '../components/ui/SwipeToConfirm';
import { buildProgressReportMessage, buildCredentialsMessage, getSavedMessageLang } from '../lib/messageTemplates';
import { WhatsAppShareSheet } from '../components/common/WhatsAppShareSheet';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { StudentViewSkeleton } from '../components/ui/Skeleton';
import { getStudentBillingCycle } from '../lib/feeCycles';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  MapPin,
  CalendarDays,
  CreditCard,
  School,
  BookOpen,
  CheckCircle2,
  XCircle,
  Clock,
  Key,
  Edit2,
  Trash2,
  ChevronRight,
  MessageSquare,
  MessageCircle,
  Send,
  Printer,
  Copy,
  Check,
  X,
  IndianRupee,
  Plus,
  IdCard as IdCardIcon,
  ShieldCheck,
  GraduationCap,
  AlertTriangle,
  Receipt,
  Calendar,
  Wallet
} from 'lucide-react';
import api from '../lib/api';

export default function StudentView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast, confirm } = useFeedback();
  const [reportSheetOpen, setReportSheetOpen] = useState(false);
  const [credSheetOpen, setCredSheetOpen] = useState(false);
  const [editStep, setEditStep] = useState(1);
  const [searchParams] = useSearchParams();
  const {
    students,
    batches,
    scheduleClasses,
    feePayments,
    recordFeePayment,
    updateStudent,
    deleteStudent,
    refreshData,
    isLoading: isDataLoading
  } = useData();

  const currentUser = JSON.parse(localStorage.getItem('tutorProfile') || '{"tuitionName":"Setupclass"}');
  const student = students.find(s => s.id === id || s._id === id);

  useEffect(() => {
    console.log("All Students List:", students);
    console.log("Current Student View Data:", student);
  }, [students, student]);

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'fees'); // Default to 'fees' tab

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);
  const [stats, setStats] = useState(null);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  // Calculate non-Sunday working school days in selected month
  const schoolWorkingDays = React.useMemo(() => {
    if (!selectedMonth) return 26;
    const [year, month] = selectedMonth.split('-').map(Number);
    const totalDays = new Date(year, month, 0).getDate();
    let sundays = 0;
    for (let day = 1; day <= totalDays; day++) {
      if (new Date(year, month - 1, day).getDay() === 0) {
        sundays++;
      }
    }
    return Math.max(1, totalDays - sundays);
  }, [selectedMonth]);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Record Payment Modal State
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMonth, setPaymentMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);



  // Copy Feedback
  const [copiedKey, setCopiedKey] = useState(false);

  // Monthly Tuition Classes Count
  const totalTuitionClassesThisMonth = React.useMemo(() => {
    if (!student || !scheduleClasses) return 0;

    let sBatchId = null;
    if (student.batchId) {
      sBatchId = typeof student.batchId === 'object' ? (student.batchId._id || student.batchId.id) : student.batchId;
    }
    if (!sBatchId && student.batchName && batches) {
      const found = batches.find(b => b.name === student.batchName);
      if (found) sBatchId = found._id || found.id;
    }
    sBatchId = sBatchId ? String(sBatchId) : null;

    return scheduleClasses.filter(c => {
      let cBatchId = c.batchId;
      if (cBatchId && typeof cBatchId === 'object') {
        cBatchId = cBatchId._id || cBatchId.id;
      }
      cBatchId = cBatchId ? String(cBatchId) : null;

      if (!sBatchId || !cBatchId || cBatchId !== sBatchId) return false;
      if (!c.date) return false;
      return c.date.startsWith(selectedMonth);
    }).length;
  }, [student, scheduleClasses, batches, selectedMonth]);

  // Fetch Attendance stats for the selected month
  useEffect(() => {
    const fetchStats = async () => {
      if (!student) return;
      try {
        setIsStatsLoading(true);
        const res = await api.get(`/attendance/student/${student.id || student._id}/stats?month=${selectedMonth}`);
        setStats(res.data);
      } catch (err) {
        console.error('Failed to fetch stats', err);
      } finally {
        setIsStatsLoading(false);
      }
    };

    fetchStats();
  }, [student, selectedMonth]);


  // Filter student fee payments
  const studentFeeHistory = React.useMemo(() => {
    if (!student || !feePayments) return [];
    const sId = student._id || student.id;
    return feePayments.filter(p => {
      const pStudentId = p.studentId?._id || p.studentId;
      return pStudentId === sId;
    }).sort((a, b) => new Date(b.createdAt || b.paymentDate || b.month) - new Date(a.createdAt || a.paymentDate || a.month));
  }, [student, feePayments]);

  const monthlyTuitionFee = Number(student?.fees || student?.monthlyFee || 0);

  // Group fee payments by month and calculate totals, pending, or extra
  const monthlyFeeGroups = React.useMemo(() => {
    if (!studentFeeHistory || studentFeeHistory.length === 0) return [];

    const groups = {};

    studentFeeHistory.forEach(payment => {
      let monthKey = payment.month;
      if (!monthKey && payment.paymentDate) {
        monthKey = String(payment.paymentDate).slice(0, 7);
      } else if (!monthKey && payment.createdAt) {
        monthKey = String(payment.createdAt).slice(0, 7);
      }
      monthKey = monthKey || 'Unspecified';

      if (!groups[monthKey]) {
        groups[monthKey] = {
          monthKey,
          totalPaid: 0,
          payments: []
        };
      }
      groups[monthKey].totalPaid += Number(payment.amount) || 0;
      groups[monthKey].payments.push(payment);
    });

    return Object.values(groups).map(group => {
      const diff = group.totalPaid - monthlyTuitionFee;
      let status = 'Paid';
      let statusText = 'Paid in Full';
      let variant = 'success';
      let balanceAmount = 0;

      if (monthlyTuitionFee > 0) {
        if (group.totalPaid < monthlyTuitionFee) {
          status = 'Pending';
          balanceAmount = monthlyTuitionFee - group.totalPaid;
          statusText = `₹${balanceAmount} Pending`;
          variant = 'warning';
        } else if (group.totalPaid > monthlyTuitionFee) {
          status = 'Extra';
          balanceAmount = group.totalPaid - monthlyTuitionFee;
          statusText = `+₹${balanceAmount} Extra Paid`;
          variant = 'success';
        }
      }

      return {
        ...group,
        monthlyTuitionFee,
        diff,
        balanceAmount,
        status,
        statusText,
        variant
      };
    }).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [studentFeeHistory, monthlyTuitionFee]);

  const currentMonthKey = format(new Date(), 'yyyy-MM');
  const currentMonthGroup = monthlyFeeGroups.find(g => g.monthKey === currentMonthKey);
  const currentMonthPaid = currentMonthGroup ? currentMonthGroup.totalPaid : 0;
  const currentMonthPending = monthlyTuitionFee > 0 ? Math.max(0, monthlyTuitionFee - currentMonthPaid) : 0;
  const currentMonthExtra = monthlyTuitionFee > 0 ? Math.max(0, currentMonthPaid - monthlyTuitionFee) : 0;
  const totalAllTimePaid = studentFeeHistory.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const billingCycle = React.useMemo(() => {
    return getStudentBillingCycle(student, feePayments);
  }, [student, feePayments]);

  const feeTimeline = React.useMemo(() => {
    if (!student) return { nodes: [], totalPaid: 0, totalExpected: 0, totalDuesLeft: 0, monthsStudied: 0, admissionDateFormatted: '' };

    const monthlyFee = Number(student.fees || student.monthlyFee || 0);

    let admDate = student.admissionDate ? new Date(student.admissionDate) : (student.createdAt ? new Date(student.createdAt) : new Date());
    if (!isValid(admDate)) admDate = new Date();

    const admYear = admDate.getFullYear();
    const admMonth = admDate.getMonth();

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const sId = student._id || student.id;
    const payments = (feePayments || []).filter(p => {
      const pStudentId = p.studentId?._id || p.studentId;
      return pStudentId === sId;
    }).sort((a, b) => new Date(b.createdAt || b.paymentDate || 0) - new Date(a.createdAt || a.paymentDate || 0));

    // Helper to get standard YYYY-MM key for any payment record
    const getPaymentMonthKey = (p) => {
      if (p.month && /^\d{4}-\d{2}$/.test(p.month)) return p.month;
      if (p.paymentDate && /^\d{4}-\d{2}$/.test(String(p.paymentDate).slice(0, 7))) return String(p.paymentDate).slice(0, 7);
      if (p.createdAt && /^\d{4}-\d{2}$/.test(String(p.createdAt).slice(0, 7))) return String(p.createdAt).slice(0, 7);
      return format(now, 'yyyy-MM');
    };

    // Collect all month keys that should be in the timeline:
    // 1) All months from admission date to current month
    const monthKeysSet = new Set();
    let y = admYear;
    let m = admMonth;

    while (y < currentYear || (y === currentYear && m <= currentMonth)) {
      monthKeysSet.add(`${y}-${String(m + 1).padStart(2, '0')}`);
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
    }

    // 2) Plus any month that has a recorded payment for this student
    payments.forEach(p => {
      monthKeysSet.add(getPaymentMonthKey(p));
    });

    if (monthKeysSet.size === 0) {
      monthKeysSet.add(format(now, 'yyyy-MM'));
    }

    // Sort month keys chronologically
    const sortedMonthKeys = Array.from(monthKeysSet).sort();

    const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const monthsStudied = sortedMonthKeys.length;
    const totalExpected = monthsStudied * monthlyFee;

    const rawNodes = sortedMonthKeys.map((mKey, index) => {
      const dateObj = new Date(mKey + '-01');
      const monthName = isValid(dateObj) ? format(dateObj, 'MMMM yyyy') : mKey;
      const monthShort = isValid(dateObj) ? format(dateObj, 'MMM yyyy') : mKey;

      // Filter payments explicitly recorded for this month key
      const mPayments = payments.filter(p => getPaymentMonthKey(p) === mKey);

      const paidForMonth = mPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const dueForMonth = monthlyFee > 0 ? Math.max(0, monthlyFee - paidForMonth) : 0;

      const isCurrentMonth = mKey === format(now, 'yyyy-MM');
      const isPastMonth = isValid(dateObj) && dateObj < new Date(now.getFullYear(), now.getMonth(), 1);

      let status = 'Paid';
      if (monthlyFee > 0) {
        if (paidForMonth >= monthlyFee) {
          status = 'Paid';
        } else if (paidForMonth > 0) {
          status = 'Partial';
        } else if (isPastMonth) {
          status = 'Overdue';
        } else {
          status = 'Pending';
        }
      }

      return {
        monthKey: mKey,
        dateObj,
        year: isValid(dateObj) ? dateObj.getFullYear() : currentYear,
        month: isValid(dateObj) ? dateObj.getMonth() : currentMonth,
        monthName,
        monthShort,
        cycleIndex: index + 1,
        payments: mPayments,
        paidForMonth,
        dueForMonth,
        monthlyFee,
        status,
        isCurrentMonth
      };
    });

    const totalDuesLeft = rawNodes.reduce((sum, node) => sum + node.dueForMonth, 0);

    // Reverse so latest month is on top
    const timelineNodes = [...rawNodes].reverse();

    return {
      nodes: timelineNodes,
      totalPaid,
      totalExpected,
      totalDuesLeft,
      monthsStudied,
      admissionDateFormatted: format(admDate, 'dd MMM yyyy')
    };
  }, [student, feePayments]);

  if (isDataLoading) {
    return <StudentViewSkeleton />;
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center p-6">
        <p className="text-zinc-500 dark:text-zinc-400 mb-4 font-medium">Student not found or may have been deleted.</p>
        <Button onClick={() => navigate('/students')}>Return to Students List</Button>
      </div>
    );
  }

  // Communication Handlers
  const cleanPhone = (student.phone || '').replace(/\D/g, '');
  const telPhone = cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone ? `+${cleanPhone}` : '';
  const handleCall = () => {
    if (!telPhone) {
      toast.warning("No phone number registered for this student.");
      return;
    }
    window.location.href = `tel:${telPhone}`;
  };

  const handleSMS = () => {
    if (!cleanPhone) {
      toast.warning("No phone number registered for this student.");
      return;
    }
    window.location.href = `sms:${cleanPhone}`;
  };

  const handleWhatsApp = () => {
    if (!cleanPhone) {
      toast.warning("No phone number registered for this student.");
      return;
    }
    const formattedPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    window.open(`https://wa.me/${formattedPhone}`, '_blank');
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete ${student.name}?`,
      message: "This will permanently remove all of their records.",
      confirmText: "Delete Student",
    });
    if (ok) {
      try {
        await deleteStudent(student.id || student._id);
        toast.success("Student deleted.");
        navigate('/students');
      } catch (err) {
        toast.error("Failed to delete student.");
      }
    }
  };

  // Edit Handlers
  const handleOpenEditModal = () => {
    setEditFormData({
      name: student.name || '',
      phone: student.phone || '',
      email: student.email || '',
      password: student.password || '',
      parentName: student.parentName || '',
      parentPhone: student.parentPhone || '',
      address: student.address || '',
      admissionDate: student.admissionDate ? new Date(student.admissionDate).toISOString().split('T')[0] : '',
      fees: student.fees || student.monthlyFee || '',
      batchId: student.batchId?._id || student.batchId || '',
      status: student.status || 'Active',
      feeStatus: student.feeStatus || 'Pending'
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      setIsSavingEdit(true);
      const batchName = batches.find(b => b.id === editFormData.batchId || b._id === editFormData.batchId)?.name || student.batchName;
      await updateStudent(student.id || student._id, { ...editFormData, batchName });
      setIsEditModalOpen(false);
      refreshData();
      toast.success("Student profile updated!");
    } catch (err) {
      toast.error("Failed to update student profile.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Payment Recording
  const handleRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsRecordingPayment(true);
      await recordFeePayment({
        studentId: student.id || student._id,
        batchId: student.batchId?._id || student.batchId,
        amount: Number(paymentAmount) || student.monthlyFee || 0,
        month: paymentMonth
      });
      setIsPayModalOpen(false);
      refreshData();
      toast.success("Fee payment recorded!");
    } catch (err) {
      toast.error("Failed to record fee payment.");
    } finally {
      setIsRecordingPayment(false);
    }
  };



  const copyCredentials = () => {
    const text = `Login Email: ${student.email || student.phone}\nPassword: ${student.password || 'Not set'}`;
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const shareCredentialsUrl = (() => {
    const rawPhone = String(student?.parentPhone || student?.phone || '').replace(/[^0-9]/g, '');
    if (!rawPhone) return '';
    const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const tuitionName = (() => {
      try {
        return JSON.parse(localStorage.getItem('tutorProfile') || '{}').tuitionName || 'our Tuition';
      } catch {
        return 'our Tuition';
      }
    })();
    const msg = encodeURIComponent(
      `Hello! Here are the Student Portal login details for ${student?.name || 'Student'} (${tuitionName}):\nEmail: ${student?.email || student?.phone || 'N/A'}\nPassword: ${student?.password || 'Not set'}\nLink: ${window.location.origin}/login`
    );
    return `https://wa.me/${waPhone}?text=${msg}`;
  })();

  const renderCalendar = (type = 'tuition') => {
    if (!selectedMonth || !stats || !stats.records) return null;

    try {
      const monthDate = parseISO(selectedMonth + '-01');
      const start = startOfMonth(monthDate);
      const end = endOfMonth(monthDate);
      const days = eachDayOfInterval({ start, end });
      const firstDayOfWeek = getDay(start); // 0 = Sunday, 1 = Monday

      const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

      return (
        <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <h4 className="text-xs font-semibold text-zinc-500 mb-3 uppercase tracking-wider text-center">Monthly Calendar</h4>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] mb-1">
            {weekdays.map(day => (
              <div key={day} className="text-zinc-400 font-medium py-1">{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="p-1"></div>
            ))}

            {days.map(day => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const record = stats.records.find(r => r.date === dateStr);
              const isPast = isBefore(day, startOfToday());
              const dayOfWeekName = format(day, 'EEEE');

              let bgColor = "bg-zinc-100 dark:bg-zinc-800/50 text-zinc-400 dark:text-zinc-600";

              if (record) {
                if (type === 'tuition') {
                  if (record.tution_present === 'Present') {
                    bgColor = "bg-emerald-500 text-white font-bold shadow-sm shadow-emerald-500/20";
                  } else if (record.tution_present === 'Absent') {
                    bgColor = "bg-red-500 text-white font-bold shadow-sm shadow-red-500/20";
                  } else if (record.tution_present === 'Late') {
                    bgColor = "bg-amber-500 text-white font-bold shadow-sm shadow-amber-500/20";
                  }
                } else if (type === 'school') {
                  if (record.School_status === 'Yes') {
                    bgColor = "bg-emerald-500 text-white font-bold shadow-sm shadow-emerald-500/20";
                  } else if (record.School_status === 'No') {
                    bgColor = "bg-red-500 text-white font-bold shadow-sm shadow-red-500/20";
                  }
                }
              } else if (isPast) {
                // If it's a past day and there's no data
                if (type === 'tuition') {
                  // Only mark absent if it's a scheduled batch day
                  const batch = batches.find(b => b.id === (student.batchId?._id || student.batchId) || b._id === (student.batchId?._id || student.batchId));
                  const scheduledDays = batch?.schedule?.days || [];

                  if (scheduledDays.includes(dayOfWeekName)) {
                    bgColor = "bg-red-500 text-white font-bold shadow-sm shadow-red-500/20";
                  }
                } else if (type === 'school') {
                  // For school, assume Monday-Saturday are school days (exclude Sunday)
                  if (getDay(day) !== 0) {
                    bgColor = "bg-red-500 text-white font-bold shadow-sm shadow-red-500/20";
                  }
                }
              }

              return (
                <div key={dateStr} className={`p-1.5 rounded-md text-xs flex items-center justify-center transition-all ${bgColor}`}>
                  {format(day, 'd')}
                </div>
              );
            })}
          </div>

          {type === 'tuition' ? (
            <div className="flex items-center justify-center gap-3 mt-4 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-emerald-500"></div> Present</div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-red-500"></div> Absent</div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-amber-500"></div> Late</div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 mt-4 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-emerald-500"></div> Went to School</div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-red-500"></div> Did Not Go</div>
            </div>
          )}
        </div>
      );
    } catch (e) {
      return null;
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-20">

      {/* Desktop Header */}
      <div className="hidden sm:flex items-center space-x-4 mb-2">
        <button
          onClick={() => navigate('/students')}
          className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl text-zinc-500 dark:text-zinc-400 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-zinc-900 dark:text-white tracking-tight">
            Student Management
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            View and manage student profile, attendance, payments, and ID card.
          </p>
        </div>
      </div>

      {/* Top Student Identity Hero Card (Liquid Glass Redesign) */}
      <div className="glass-hero rounded-3xl overflow-hidden relative p-4 sm:p-6 space-y-4">
        {/* Ambient refractive glows */}
        <div className="pointer-events-none absolute -top-10 -left-10 w-44 h-44 rounded-full bg-red-500/18 dark:bg-red-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -right-8 w-44 h-44 rounded-full bg-indigo-500/14 dark:bg-indigo-500/18 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            {/* Circular Avatar with Status Dot */}
            <div className="relative flex-shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-[2.5px] bg-gradient-to-tr from-red-600 via-rose-500 to-amber-400 shadow-lg shadow-red-600/20">
                <div className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-[#121622] flex items-center justify-center">
                  <Avatar fallback={student.name} size="lg" className="w-full h-full text-xl sm:text-2xl rounded-full" />
                </div>
              </div>
              {student.status === 'Active' && (
                <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-[#121622] shadow-sm" title="Active" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 translate="no" className="notranslate text-xl sm:text-2xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight truncate capitalize">
                  {student.name}
                </h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                    student.status === 'Active'
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                      : 'bg-zinc-200/70 dark:bg-white/[0.08] text-zinc-600 dark:text-zinc-300 border-zinc-300/60 dark:border-white/[0.12]'
                  }`}
                >
                  {student.status}
                </span>
              </div>

              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-[11px] font-bold text-red-600 dark:text-rose-300">
                  <GraduationCap className="w-3 h-3" />
                  <span translate="no" className="notranslate">{student.batchName || 'General'}</span>
                </span>
                {student.class && (
                  <span translate="no" className="notranslate text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    {student.class}
                  </span>
                )}
                <span className="notranslate text-[10px] font-mono font-bold text-zinc-400 dark:text-zinc-500 px-2 py-0.5 rounded-full bg-zinc-100/80 dark:bg-white/[0.05] border border-zinc-200/60 dark:border-white/[0.07]">
                  ID: {(student.id || student._id || '').slice(-6).toUpperCase()}
                </span>
              </div>

              {(student.phone || student.parentPhone) && (() => {
                const displayPhone = String(student.phone || student.parentPhone).trim();
                const rawDigits = displayPhone.replace(/\D/g, '');
                if (rawDigits.length < 7) return null;
                const telNumber = rawDigits.length === 10
                  ? `+91${rawDigits}`
                  : displayPhone.startsWith('+')
                    ? `+${rawDigits}`
                    : `+91${rawDigits.slice(-10)}`;
                return (
                  <div className="mt-2.5 inline-flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(displayPhone).then(() => {
                          toast.success(`Copied ${displayPhone}`);
                        }).catch(() => {
                          toast.info(displayPhone);
                        });
                      }}
                      className="liquid-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold text-zinc-800 dark:text-zinc-100 cursor-pointer"
                      title="Tap to copy phone number"
                    >
                      <span>{displayPhone}</span>
                      <Copy className="w-3 h-3 text-zinc-500 dark:text-zinc-400" />
                    </button>
                    <a
                      href={`tel:${telNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="liquid-glass-emerald inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white"
                      title={`Call ${student.name} (${telNumber})`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:flex-shrink-0">
            <button
              type="button"
              onClick={handleOpenEditModal}
              className="liquid-glass flex-1 sm:flex-none h-10 px-4 rounded-full text-xs font-bold text-zinc-800 dark:text-zinc-100 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-500" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => { setPaymentAmount(student.monthlyFee || ''); setIsPayModalOpen(true); }}
              className="liquid-glass-red flex-1 sm:flex-none h-10 px-4 rounded-full text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <IndianRupee className="w-3.5 h-3.5" />
              <span>Record Fee</span>
            </button>
          </div>
        </div>

        {/* Mini Glanceable Stats Strip */}
        <div className="relative z-10 grid grid-cols-3 gap-2 pt-3 border-t border-zinc-200/70 dark:border-white/[0.08]">
          <div className="surface-elevated rounded-2xl px-3 py-2 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              Attendance
            </span>
            <span className="text-sm sm:text-base num-hero font-heading font-extrabold text-zinc-900 dark:text-white mt-0.5 block">
              {student.attendance || 0}%
            </span>
          </div>
          <div className="surface-elevated rounded-2xl px-3 py-2 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              Monthly Fee
            </span>
            <span className="text-sm sm:text-base num-hero font-heading font-extrabold text-zinc-900 dark:text-white mt-0.5 block">
              ₹{Number(student.monthlyFee || student.fees || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="surface-elevated rounded-2xl px-3 py-2 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              Fee Status
            </span>
            {(() => {
              const rawFeeStatus =
                typeof student.feeStatus === 'string'
                  ? student.feeStatus
                  : typeof student.feeStatus === 'object' && student.feeStatus !== null
                    ? student.feeStatus.status || (Number(student.feeStatus.pendingAmount || student.feeStatus.balance || 0) > 0 ? 'Pending' : 'Paid')
                    : '';
              const statusLabel = billingCycle?.isCurrentPaid
                ? 'Paid'
                : rawFeeStatus || 'Pending';
              const isPaid = String(statusLabel).toLowerCase() === 'paid';
              return (
                <span
                  className={`text-xs sm:text-sm font-heading font-extrabold mt-0.5 block ${
                    isPaid
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-500 dark:text-rose-400'
                  }`}
                >
                  {statusLabel}
                </span>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Main Navigation Segmented Tabs (Profile / Tuition / School / Fees / ID Card) */}
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5 surface-card p-1.5 rounded-2xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('profile')}
          className={`py-2 px-1 sm:py-2.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 ${activeTab === 'profile'
            ? 'bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('attendance')}
          className={`py-2 px-1 sm:py-2.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 ${activeTab === 'attendance'
            ? 'bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Tuition</span>
        </button>

        <button
          onClick={() => setActiveTab('school')}
          className={`py-2 px-1 sm:py-2.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 ${activeTab === 'school'
            ? 'bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          <School className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>School</span>
        </button>

        <button
          onClick={() => setActiveTab('fees')}
          className={`py-2 px-1 sm:py-2.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 ${activeTab === 'fees'
            ? 'bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Fees</span>
        </button>

        <button
          onClick={() => setActiveTab('idcard')}
          className={`py-2 px-1 sm:py-2.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 ${activeTab === 'idcard'
            ? 'bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          <IdCardIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>ID Card</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. PROFILE SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'profile' && (
        <div className="space-y-4 animate-in fade-in duration-200">

          {/* App Access Credentials Box - Liquid Glass */}
          <div className="surface-card rounded-3xl p-4 relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
                  <Key className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">App Login Credentials</h3>
              </div>
              <div className="flex items-center gap-1.5">
                {shareCredentialsUrl && (
                  <button
                    type="button"
                    onClick={() => setCredSheetOpen(true)}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 transition-colors cursor-pointer"
                    title="Preview & share login on WhatsApp"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>Share</span>
                  </button>
                )}
                <Button size="sm" variant="ghost" onClick={copyCredentials} className="text-[11px] h-7 px-2 flex items-center gap-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
                  {copiedKey ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 surface-elevated p-2.5 rounded-2xl flex items-center justify-between gap-2 min-w-0">
                <span className="notranslate text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex-shrink-0">Email</span>
                <span className="notranslate text-xs font-mono font-bold text-zinc-900 dark:text-white truncate">{student.email || student.phone || 'N/A'}</span>
              </div>
              <div className="flex-1 surface-elevated p-2.5 rounded-2xl flex items-center justify-between">
                <span className="notranslate text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Password</span>
                <span className="notranslate text-xs font-mono font-bold text-zinc-900 dark:text-white">{student.password || 'Not set'}</span>
              </div>
            </div>

            <WhatsAppShareSheet
              isOpen={credSheetOpen}
              onClose={() => setCredSheetOpen(false)}
              title="Share Login Credentials"
              subtitle={student.name || 'Student'}
              phone={student.parentPhone || student.phone || ''}
              buildMessage={(lang) => {
                const tuitionName = (() => {
                  try {
                    return JSON.parse(localStorage.getItem('tutorProfile') || '{}').tuitionName || 'our Tuition';
                  } catch {
                    return 'our Tuition';
                  }
                })();
                return buildCredentialsMessage(lang, {
                  studentName: student.name || 'Student',
                  loginId: student.email || student.phone || 'N/A',
                  password: student.password || 'Not set',
                  tuitionName,
                  appName: 'Setup Class',
                });
              }}
            />
          </div>

          {/* 30-Day Attendance Heatmap + Share Monthly Report */}
          {(() => {
            const recordMap = new Map();
            (stats?.records || []).forEach((rec) => {
              if (!rec?.date) return;
              const dKey = String(rec.date).split('T')[0];
              recordMap.set(dKey, String(rec.status || '').toLowerCase());
            });
            const last30 = [];
            for (let i = 29; i >= 0; i--) {
              const d = new Date();
              d.setDate(d.getDate() - i);
              const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
              last30.push({
                key,
                label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
                status: recordMap.get(key) || 'none',
              });
            }
            const present30 = last30.filter((x) => x.status === 'present').length;
            const absent30 = last30.filter((x) => x.status === 'absent').length;
            const marked30 = present30 + absent30;
            const pct30 = marked30 > 0 ? Math.round((present30 / marked30) * 100) : (student?.attendance || 0);
            const rawPhone = String(student?.parentPhone || student?.phone || '').replace(/[^0-9]/g, '');
            const tuitionName = (() => {
              try {
                return JSON.parse(localStorage.getItem('tutorProfile') || '{}').tuitionName || 'our Tuition';
              } catch {
                return 'our Tuition';
              }
            })();
            const reportData = {
              studentName: student?.name || 'Student',
              batchName: student?.batchName || 'General',
              monthLabel: 'Last 30 Days',
              attendancePct: pct30,
              presentDays: present30,
              absentDays: absent30,
              pendingAmount:
                String(student?.feeStatus || '').toLowerCase() === 'paid'
                  ? 0
                  : Number(student?.monthlyFee || student?.fees || 0),
              tuitionName,
            };

            return (
              <>
                <div className="surface-card rounded-[20px] p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight">
                      Last 30 Days Attendance
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{present30} Present</span>
                      {' · '}
                      <span className="text-rose-500 dark:text-rose-400 font-bold">{absent30} Absent</span>
                      {' · '}
                      <span className="font-bold text-zinc-700 dark:text-zinc-200">{pct30}%</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportSheetOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Share Report</span>
                  </button>
                </div>

                <div className="grid grid-cols-10 gap-1.5">
                  {last30.map((day) => (
                    <div
                      key={day.key}
                      title={`${day.label}: ${day.status === 'none' ? 'No record' : day.status}`}
                      className={`h-4 rounded-md transition-transform hover:scale-110 ${
                        day.status === 'present'
                          ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.45)]'
                          : day.status === 'absent'
                            ? 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.45)]'
                            : 'bg-zinc-200/80 dark:bg-white/[0.06]'
                      }`}
                    />
                  ))}
                </div>
                </div>
                <WhatsAppShareSheet
                  isOpen={reportSheetOpen}
                  onClose={() => setReportSheetOpen(false)}
                  title="Share Progress Report"
                  subtitle={student?.name || 'Student'}
                  phone={rawPhone}
                  buildMessage={(lang) => buildProgressReportMessage(lang, reportData)}
                />
              </>
            );
          })()}

          {/* Detailed Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Academic & Enrollment Info */}
            <Card>
              <CardHeader className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <CardTitle className="text-base flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-red-500" />
                  Academic & Enrollment
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-sm">
                <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                  <span className="text-zinc-500 dark:text-zinc-400">Assigned Batch</span>
                  <span className="font-semibold text-zinc-900 dark:text-white">{student.batchName || 'Unassigned'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                  <span className="text-zinc-500 dark:text-zinc-400">Enrollment Status</span>
                  <Badge variant={student.status === 'Active' ? 'default' : 'secondary'}>
                    {student.status || 'Active'}
                  </Badge>
                </div>
                <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                  <span className="text-zinc-500 dark:text-zinc-400">Admission Date</span>
                  <span className="font-semibold text-zinc-900 dark:text-white">
                    {billingCycle?.admissionDateFormatted || (student.admissionDate ? new Date(student.admissionDate).toLocaleDateString() : 'N/A')}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-zinc-500 dark:text-zinc-400">Student ID / Roll</span>
                  <span className="font-mono text-zinc-900 dark:text-white text-xs">
                    {(student.id || student._id || '').substring(0, 10) || 'N/A'}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Contact & Parent Info */}
            <Card>
              <CardHeader className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="w-4 h-4 text-red-500" />
                  Contact & Guardian Info
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-sm">
                <div className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                  <span className="text-zinc-500 dark:text-zinc-400">Student Phone</span>
                  <span className="font-semibold text-zinc-900 dark:text-white">{student.phone || 'No phone'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                  <span className="text-zinc-500 dark:text-zinc-400">Email</span>
                  <span className="font-medium text-zinc-900 dark:text-white truncate max-w-[180px]">{student.email || 'No email'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                  <span className="text-zinc-500 dark:text-zinc-400">Parent / Guardian</span>
                  <span className="font-semibold text-zinc-900 dark:text-white">{student.parentName || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                  <span className="text-zinc-500 dark:text-zinc-400">Parent Phone</span>
                  <span className="font-medium text-zinc-900 dark:text-white">{student.parentPhone || 'N/A'}</span>
                </div>
                <div className="flex items-start justify-between py-1.5">
                  <span className="text-zinc-500 dark:text-zinc-400">Address</span>
                  <span className="font-medium text-zinc-900 dark:text-white text-right max-w-[200px]">{student.address || 'N/A'}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. TUITION ATTENDANCE SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'attendance' && (
        <div className="space-y-4 animate-in fade-in duration-200">

          {/* Month Selector Bar */}
          <div className="flex items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <span className="text-sm font-semibold text-zinc-900 dark:text-white">Select Month:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-sm font-medium text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          {/* Stats Breakdown */}
          {isStatsLoading ? (
            <div className="flex justify-center p-12">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : stats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white dark:bg-zinc-900 border border-green-500/30 p-4 rounded-2xl text-center shadow-sm">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">Present</p>
                  <p className="text-2xl sm:text-3xl font-bold text-green-500 mt-1">
                    {stats.tuitionPresent + stats.tuitionLate} <span className="text-sm text-zinc-400 font-normal">/ {totalTuitionClassesThisMonth}</span>
                  </p>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-red-500/30 p-4 rounded-2xl text-center shadow-sm">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">Absent</p>
                  <p className="text-2xl sm:text-3xl font-bold text-red-500 mt-1">
                    {stats.tuitionAbsent} <span className="text-sm text-zinc-400 font-normal">/ {totalTuitionClassesThisMonth}</span>
                  </p>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-amber-500/30 p-4 rounded-2xl text-center shadow-sm">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">Late</p>
                  <p className="text-2xl sm:text-3xl font-bold text-amber-500 mt-1">
                    {stats.tuitionLate} <span className="text-sm text-zinc-400 font-normal">/ {totalTuitionClassesThisMonth}</span>
                  </p>
                </div>
              </div>

              {/* Tuition Attendance Overview Card */}
              <Card>
                <CardHeader className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
                  <CardTitle className="text-base flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-red-500" />
                    Tuition Batch Attendance Summary ({selectedMonth})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-sm">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                    <span className="text-zinc-500 dark:text-zinc-400">Total Tuition Classes Scheduled</span>
                    <span className="font-bold text-zinc-900 dark:text-white">{totalTuitionClassesThisMonth} Classes</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                    <span className="text-zinc-500 dark:text-zinc-400">Classes Attended</span>
                    <span className="font-semibold text-green-500">{stats.tuitionPresent + stats.tuitionLate} Classes</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Tuition Attendance Rate</span>
                    <span className="font-bold text-red-500">
                      {totalTuitionClassesThisMonth > 0
                        ? Math.round(((stats.tuitionPresent + stats.tuitionLate) / totalTuitionClassesThisMonth) * 100)
                        : 0}%
                    </span>
                  </div>
                  {renderCalendar('tuition')}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center p-8 bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-500">
              No tuition attendance recorded for this month.
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. SCHOOL ATTENDANCE SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'school' && (
        <div className="space-y-4 animate-in fade-in duration-200">

          {/* Month Selector Bar */}
          <div className="flex items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <span className="text-sm font-semibold text-zinc-900 dark:text-white">Select Month:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-sm font-medium text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          {/* Stats Breakdown */}
          {isStatsLoading ? (
            <div className="flex justify-center p-12">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : stats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white dark:bg-zinc-900 border border-indigo-500/30 p-5 rounded-2xl text-center shadow-sm">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">Went to School</p>
                  <p className="text-3xl sm:text-4xl font-bold text-indigo-500 mt-1">
                    {stats.schoolYes} <span className="text-sm text-zinc-400 font-normal">Days</span>
                  </p>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-orange-500/30 p-5 rounded-2xl text-center shadow-sm">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">Did Not Go</p>
                  <p className="text-3xl sm:text-4xl font-bold text-orange-500 mt-1">
                    {stats.schoolNo} <span className="text-sm text-zinc-400 font-normal">Days</span>
                  </p>
                </div>
              </div>

              {/* School Attendance Summary Card */}
              <Card>
                <CardHeader className="pb-3 border-b border-zinc-100 dark:border-zinc-800">
                  <CardTitle className="text-base flex items-center gap-2">
                    <School className="w-4 h-4 text-indigo-500" />
                    Regular School Attendance Record ({selectedMonth})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-sm">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                    <span className="text-zinc-500 dark:text-zinc-400">Total Marked Days</span>
                    <span className="font-bold text-zinc-900 dark:text-white">{stats.schoolYes + stats.schoolNo} Days</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
                    <span className="text-zinc-500 dark:text-zinc-400">School Regularity Rate</span>
                    <span className="font-bold text-indigo-500">
                      {schoolWorkingDays > 0 && stats?.schoolYes !== undefined
                        ? Math.round((stats.schoolYes / schoolWorkingDays) * 100)
                        : 0}%
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 pt-1">
                    * School attendance is recorded daily alongside tuition attendance during batch sessions.
                  </p>
                  {renderCalendar('school')}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center p-8 bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-500">
              No school attendance recorded for this month.
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. FEES & PAYMENT HISTORY SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'fees' && (
        <div className="space-y-5 animate-in fade-in duration-200">

          {/* Top Summary Banner Card */}
          <div className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 dark:from-zinc-950 dark:via-zinc-900 dark:to-black text-white rounded-3xl p-5 sm:p-6 border border-zinc-800 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Total Fee Collection Progress</span>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                  Collected - <span className="text-emerald-400">₹{feeTimeline.totalPaid.toLocaleString()}</span> / <span className="text-zinc-300">₹{feeTimeline.totalExpected.toLocaleString()}</span>
                </h3>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setPaymentMonth(new Date().toISOString().slice(0, 7));
                  setPaymentAmount(student.monthlyFee || student.fees || '');
                  setIsPayModalOpen(true);
                }}
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20"
              >
                <IndianRupee className="w-4 h-4 mr-1" />
                Record Fee Payment
              </Button>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-zinc-700/50">
              <div
                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                style={{
                  width: `${feeTimeline.totalExpected > 0 ? Math.min(100, Math.round((feeTimeline.totalPaid / feeTimeline.totalExpected) * 100)) : 0}%`
                }}
              />
            </div>

            {/* 4 Summary Cards Grid (Admission Date, Months Studied, Total Paid, Dues Left) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {/* Admission Date */}
              <div className="bg-zinc-800/80 dark:bg-zinc-900/80 p-3.5 rounded-2xl border border-zinc-700/60">
                <div className="flex items-center gap-1.5 text-zinc-400 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Admission Date</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white truncate">
                  {feeTimeline.admissionDateFormatted || 'N/A'}
                </p>
              </div>

              {/* Months Studied */}
              <div className="bg-zinc-800/80 dark:bg-zinc-900/80 p-3.5 rounded-2xl border border-zinc-700/60">
                <div className="flex items-center gap-1.5 text-zinc-400 mb-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Months Studied</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white">
                  {feeTimeline.monthsStudied} {feeTimeline.monthsStudied === 1 ? 'Month' : 'Months'}
                </p>
              </div>

              {/* Total Paid Till Now (Green) */}
              <div className="bg-emerald-950/40 border border-emerald-500/30 p-3.5 rounded-2xl">
                <div className="flex items-center gap-1.5 text-emerald-400 mb-1">
                  <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Total Paid</span>
                </div>
                <p className="text-base sm:text-lg font-extrabold text-emerald-400">
                  ₹{feeTimeline.totalPaid.toLocaleString()}
                </p>
              </div>

              {/* Dues Left (Red) */}
              <div className="bg-rose-950/40 border border-rose-500/30 p-3.5 rounded-2xl">
                <div className="flex items-center gap-1.5 text-rose-400 mb-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Dues Left</span>
                </div>
                <p className="text-base sm:text-lg font-extrabold text-rose-400">
                  ₹{feeTimeline.totalDuesLeft.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Vertical Fee Payment Schedule Timeline */}
          <Card className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
            <CardHeader className="pb-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2 font-bold text-zinc-900 dark:text-white">
                  <CreditCard className="w-4 h-4 text-rose-500" />
                  Fee Payment Schedule Timeline
                </span>
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  Monthly Tuition: ₹{monthlyTuitionFee}
                </span>
              </CardTitle>
            </CardHeader>

            <CardContent className="p-4 sm:p-6">
              {feeTimeline.nodes.length === 0 ? (
                <div className="text-center py-10 text-zinc-500 dark:text-zinc-400 text-sm">
                  No billing timeline generated for this student.
                </div>
              ) : (
                <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-zinc-200 dark:before:bg-zinc-800">
                  {feeTimeline.nodes.map((node) => {
                    const isPaid = node.status === 'Paid';
                    const isPartial = node.status === 'Partial';
                    const isOverdue = node.status === 'Overdue';
                    const isPending = node.status === 'Pending';

                    return (
                      <div key={node.monthKey} className="relative group">
                        {/* Timeline Icon Node Badge */}
                        <div className={`absolute -left-[27px] sm:-left-[35px] top-1 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2 border-white dark:border-zinc-900 shadow-sm z-10 transition-transform group-hover:scale-110 ${
                          isPaid ? 'bg-emerald-500 text-white' :
                          isPartial ? 'bg-amber-500 text-white' :
                          isOverdue ? 'bg-rose-500 text-white' :
                          'bg-zinc-400 dark:bg-zinc-700 text-white'
                        }`}>
                          {isPaid && <CheckCircle2 className="w-4 h-4" />}
                          {isPartial && <Clock className="w-4 h-4" />}
                          {isOverdue && <AlertTriangle className="w-4 h-4" />}
                          {isPending && <Clock className="w-4 h-4" />}
                        </div>

                        {/* Month Card */}
                        <div className={`p-4 rounded-2xl border transition-all ${
                          node.isCurrentMonth
                            ? 'bg-zinc-50/80 dark:bg-zinc-900/90 border-rose-500/40 shadow-sm'
                            : 'bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                        }`}>
                          {/* Header: Month Name & Status Badge */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-base font-bold text-zinc-900 dark:text-white">
                                  {node.monthName}
                                </h4>
                                {node.isCurrentMonth && (
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/10 text-rose-500 px-2 py-0.5 rounded-full">
                                    Current Month
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                                Cycle #{node.cycleIndex} • Standard Fee: ₹{node.monthlyFee}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              {isPaid && (
                                <Badge variant="success" className="bg-emerald-500 text-white px-3 py-1 font-bold text-xs flex items-center gap-1 shadow-sm shadow-emerald-500/20">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                                </Badge>
                              )}
                              {isPartial && (
                                <Badge variant="warning" className="bg-amber-500 text-white px-3 py-1 font-bold text-xs flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" /> Partial (₹{node.dueForMonth} Due)
                                </Badge>
                              )}
                              {isOverdue && (
                                <Badge variant="destructive" className="bg-rose-500 text-white px-3 py-1 font-bold text-xs flex items-center gap-1 shadow-sm shadow-rose-500/20">
                                  <AlertTriangle className="w-3.5 h-3.5" /> Overdue (₹{node.dueForMonth})
                                </Badge>
                              )}
                              {isPending && (
                                <Badge variant="secondary" className="px-3 py-1 font-bold text-xs text-zinc-600 dark:text-zinc-300">
                                  Pending (₹{node.dueForMonth})
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Amount breakdown */}
                          <div className="grid grid-cols-3 gap-2 bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800/80 text-center mb-3">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Monthly Fee</span>
                              <span className="text-sm font-bold text-zinc-900 dark:text-white">₹{node.monthlyFee}</span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Amount Paid</span>
                              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹{node.paidForMonth}</span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Remaining Dues</span>
                              <span className={`text-sm font-bold ${node.dueForMonth > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500 dark:text-zinc-400'}`}>
                                ₹{node.dueForMonth}
                              </span>
                            </div>
                          </div>

                          {/* Payment History Receipts for this month */}
                          {node.payments.length > 0 && (
                            <div className="space-y-1.5 mb-3">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Payment Receipts ({node.payments.length})
                              </p>
                              <div className="space-y-1">
                                {node.payments.map((pmt, pIdx) => (
                                  <div key={pmt._id || pmt.id || pIdx} className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-zinc-100/80 dark:bg-zinc-800/60 border border-zinc-200/50 dark:border-zinc-700/50">
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                      <Receipt className="w-3 h-3" /> ₹{pmt.amount}
                                    </span>
                                    <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                                      {new Date(pmt.createdAt || pmt.paymentDate || Date.now()).toLocaleDateString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Action button if month is not fully paid */}
                          {!isPaid && (
                            <div className="flex justify-end pt-1">
                              <Button
                                size="sm"
                                onClick={() => {
                                  setPaymentMonth(node.monthKey);
                                  setPaymentAmount(String(node.dueForMonth > 0 ? node.dueForMonth : node.monthlyFee));
                                  setIsPayModalOpen(true);
                                }}
                                className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 px-4 py-1.5 shadow-sm"
                              >
                                <IndianRupee className="w-3.5 h-3.5" />
                                <span>Collect Fee ({node.monthShort})</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. DIGITAL ID CARD SECTION */}
      {/* ========================================================================= */}
      {activeTab === 'idcard' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex justify-center">
            {/* Student ID Card Badge */}
            <div
              id="student-id-card"
              className="w-full max-w-sm bg-gradient-to-br from-zinc-900 via-zinc-950 to-black text-white rounded-3xl p-6 border-2 border-red-500/30 shadow-2xl relative overflow-hidden"
            >
              {/* Decorative top glow */}
              <div className="absolute top-0 right-0 w-36 h-36 bg-red-600/20 rounded-full blur-2xl pointer-events-none" />

              {/* ID Card Header */}
              <div className="text-center pb-4 border-b border-zinc-800">
                <span className="text-lg font-heading font-black text-red-500 tracking-wider uppercase">
                  {currentUser.tuitionName || "Setupclass Tuition Hub"}
                </span>
                <p className="text-[10px] text-zinc-400 uppercase tracking-widest mt-0.5">Student Identity Card</p>
              </div>

              {/* ID Card Body */}
              <div className="flex flex-col items-center text-center mt-5">
                <div className="w-20 h-20 rounded-full bg-red-500/20 border-2 border-red-500 p-1 mb-3">
                  <Avatar fallback={student.name} size="xl" className="w-full h-full text-2xl rounded-full" />
                </div>
                <h3 className="text-xl font-bold tracking-tight text-white">{student.name}</h3>
                <p className="text-xs text-red-400 font-semibold mt-0.5">{student.batchName} {student.class ? `(${student.class})` : ''}</p>
              </div>

              {/* ID Card Meta Fields */}
              <div className="mt-5 space-y-2 text-xs bg-zinc-900/80 p-3.5 rounded-2xl border border-zinc-800">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Roll / ID:</span>
                  <span className="font-mono font-bold text-zinc-200">{(student.id || student._id || '').slice(-8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Phone:</span>
                  <span className="font-medium text-zinc-200">{student.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Parent:</span>
                  <span className="font-medium text-zinc-200">{student.parentName || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Status:</span>
                  <span className="font-bold text-emerald-400">{student.status}</span>
                </div>
              </div>

              {/* ID Card Footer */}
              <div className="mt-5 pt-3 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-500">
                <span>Authorized Card</span>
                <span>Setupclass System</span>
              </div>
            </div>
          </div>

          <div className="flex justify-center mt-4">
            <Button onClick={() => window.print()} className="flex items-center gap-2">
              <Printer className="w-4 h-4" />
              <span>Print / Save ID Card</span>
            </Button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. DIRECT COMMUNICATION ACTIONS (Matching Reference Screen List) */}
      {/* ========================================================================= */}
      <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-800">
        <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3 px-1">
          Direct Communication & Actions
        </h4>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden shadow-sm">
          {/* Call Action */}
          <button
            onClick={handleCall}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors group"
          >
            <div className="flex items-center space-x-3.5">
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-white">Call Student</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{student.phone || 'No number'}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* SMS Action */}
          <button
            onClick={handleSMS}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors group"
          >
            <div className="flex items-center space-x-3.5">
              <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 group-hover:scale-105 transition-transform">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-white">Text Message (SMS)</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Send direct SMS reminder</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* WhatsApp Action */}
          <button
            onClick={handleWhatsApp}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors group"
          >
            <div className="flex items-center space-x-3.5">
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-white">WhatsApp Chat</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Open WhatsApp conversation</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* Delete Student Action */}
          <button
            onClick={handleDelete}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-red-50/50 dark:hover:bg-red-950/20 transition-colors group"
          >
            <div className="flex items-center space-x-3.5">
              <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 group-hover:scale-105 transition-transform">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-red-600 dark:text-red-400">Delete Student</p>
                <p className="text-xs text-red-400/80">Permanently remove student record</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-red-400 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* EDIT PROFILE MODAL (3-Step Liquid Glass Stepper) */}
      {/* ========================================================================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div
            className="bg-white/92 dark:bg-[#121622]/90 backdrop-blur-2xl border-t sm:border border-white/70 dark:border-white/[0.14] rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md p-6 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] sm:pb-6 relative sheet-spring max-h-[92vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-4 sm:hidden" />
            <button
              type="button"
              onClick={() => {
                setIsEditModalOpen(false);
                setEditStep(1);
              }}
              className="w-8 h-8 rounded-full liquid-glass absolute top-5 right-5 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white pr-10">
              Edit Student Profile
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 mb-4">
              Step {editStep} of 3 — {editStep === 1 ? 'Student & Login' : editStep === 2 ? 'Parent Contact' : 'Batch & Fees'}
            </p>

            {/* Stepper Progress Header */}
            <div className="mb-5">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { num: 1, label: 'Student' },
                  { num: 2, label: 'Parent' },
                  { num: 3, label: 'Fees' },
                ].map((s) => {
                  const isActive = editStep === s.num;
                  const isDone = editStep > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => {
                        if (s.num > 1 && (!editFormData.name?.trim() || !editFormData.phone?.trim())) {
                          toast.warning('Fill name & phone first');
                          return;
                        }
                        setEditStep(s.num);
                      }}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-full border text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-red-500/12 border-red-500/40 text-red-600 dark:text-rose-300'
                          : isDone
                            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                            : 'bg-zinc-100/80 dark:bg-white/[0.04] border-zinc-200/70 dark:border-white/[0.08] text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                          isActive
                            ? 'bg-red-600 text-white'
                            : isDone
                              ? 'bg-emerald-500 text-white'
                              : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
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
                  style={{ width: `${(editStep / 3) * 100}%` }}
                />
              </div>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              {editStep === 1 && (
                <div className="space-y-3.5 animate-in fade-in slide-in-from-right-2 duration-200">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      value={editFormData.name}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Phone (Student Login ID) <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      value={editFormData.phone}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      App Login Password
                    </label>
                    <input
                      type="text"
                      value={editFormData.password}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, password: e.target.value }))}
                      className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                    />
                  </div>
                </div>
              )}

              {editStep === 2 && (
                <div className="space-y-3.5 animate-in fade-in slide-in-from-right-2 duration-200">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Parent Name
                    </label>
                    <input
                      type="text"
                      value={editFormData.parentName}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, parentName: e.target.value }))}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Parent Phone
                    </label>
                    <input
                      type="tel"
                      value={editFormData.parentPhone}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, parentPhone: e.target.value }))}
                      placeholder="e.g. 9876543210"
                      className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                    />
                  </div>
                </div>
              )}

              {editStep === 3 && (
                <div className="space-y-3.5 animate-in fade-in slide-in-from-right-2 duration-200">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Batch
                    </label>
                    <select
                      value={editFormData.batchId}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, batchId: e.target.value }))}
                      className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                    >
                      {batches.map(b => (
                        <option key={b.id || b._id} value={b.id || b._id}>{b.name} ({b.class || 'Class'})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Monthly Fee (₹)
                    </label>
                    <input
                      type="number"
                      value={editFormData.fees}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, fees: e.target.value }))}
                      className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Status
                      </label>
                      <select
                        value={editFormData.status}
                        onChange={(e) => setEditFormData(prev => ({ ...prev, status: e.target.value }))}
                        className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-3.5 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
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
                        value={editFormData.feeStatus}
                        onChange={(e) => setEditFormData(prev => ({ ...prev, feeStatus: e.target.value }))}
                        className="w-full bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/[0.1] rounded-2xl px-3.5 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Overdue">Overdue</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 flex items-center gap-2.5">
                {editStep === 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditModalOpen(false);
                      setEditStep(1);
                    }}
                    className="liquid-glass h-[52px] px-5 rounded-full text-sm font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditStep((s) => Math.max(1, s - 1))}
                    className="liquid-glass h-[52px] px-5 rounded-full text-sm font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                )}

                {editStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (editStep === 1 && (!editFormData.name?.trim() || !editFormData.phone?.trim())) {
                        toast.warning('Please enter name & phone number');
                        return;
                      }
                      setEditStep((s) => Math.min(3, s + 1));
                    }}
                    className="liquid-glass-red h-[52px] flex-1 px-5 rounded-full text-sm font-heading font-extrabold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Next Step</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                ) : (
                  <SwipeToConfirm
                    variant="red"
                    label="Slide to Save Changes"
                    loadingLabel="Saving..."
                    confirmedLabel="Saved!"
                    disabled={isSavingEdit}
                    isLoading={isSavingEdit}
                  />
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* RECORD PAYMENT MODAL */}
      {/* ========================================================================= */}
      {isPayModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div
            className="bg-white dark:bg-zinc-900 border-t sm:border border-zinc-200 dark:border-zinc-800 rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 duration-200 max-h-[90vh] overflow-y-auto"
            style={{
              paddingBottom: 'calc(2.5rem + env(safe-area-inset-bottom, 0px))'
            }}
          >
            <button onClick={() => setIsPayModalOpen(false)} className="absolute top-6 right-6 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors">
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-1">Record Fee Payment</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-5">
              Student: <strong className="text-zinc-800 dark:text-zinc-200">{student.name}</strong> ({student.batchName})
            </p>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Fee Month</label>
                <input
                  type="month"
                  value={paymentMonth}
                  onChange={(e) => setPaymentMonth(e.target.value)}
                  className="w-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl px-3.5 py-2.5 text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 text-sm font-medium"
                />
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-950 p-3.5 rounded-2xl border border-zinc-200/70 dark:border-zinc-800 grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Monthly Fee</span>
                  <span className="text-sm font-extrabold text-zinc-900 dark:text-white">₹{monthlyTuitionFee}</span>
                </div>
                <div className="p-2 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Paid ({paymentMonth})</span>
                  <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    ₹{studentFeeHistory.filter(p => p.month === paymentMonth).reduce((s, p) => s + (Number(p.amount) || 0), 0)}
                  </span>
                </div>
                <div className="p-2 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Remaining</span>
                  <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    ₹{Math.max(0, monthlyTuitionFee - studentFeeHistory.filter(p => p.month === paymentMonth).reduce((s, p) => s + (Number(p.amount) || 0), 0))}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Amount to Add (₹)</label>
                  {Math.max(0, monthlyTuitionFee - studentFeeHistory.filter(p => p.month === paymentMonth).reduce((s, p) => s + (Number(p.amount) || 0), 0)) > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentAmount(String(Math.max(0, monthlyTuitionFee - studentFeeHistory.filter(p => p.month === paymentMonth).reduce((s, p) => s + (Number(p.amount) || 0), 0))))}
                      className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline"
                    >
                      Set Remaining (₹{Math.max(0, monthlyTuitionFee - studentFeeHistory.filter(p => p.month === paymentMonth).reduce((s, p) => s + (Number(p.amount) || 0), 0))})
                    </button>
                  )}
                </div>
                <input
                  required
                  type="number"
                  min="1"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Enter installment amount..."
                  className="w-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl px-3.5 py-2.5 text-zinc-900 dark:text-white focus:outline-none focus:border-red-500 font-bold text-base"
                />
              </div>

              <div className="pt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(false)}
                  className="h-[52px] px-5 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-sm font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/[0.1] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  Cancel
                </button>
                <SwipeToConfirm
                  variant="emerald"
                  label={`Slide to Pay ₹${paymentAmount || 0}`}
                  loadingLabel="Recording..."
                  confirmedLabel="Recorded!"
                  disabled={isRecordingPayment || !paymentAmount}
                  isLoading={isRecordingPayment}
                />
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
