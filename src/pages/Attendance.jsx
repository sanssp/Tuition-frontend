import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { MobileHeaderActions } from '../components/layout/MobileHeader';
import { getBatchAccent } from '../lib/utils';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Eye, 
  ArrowLeft, 
  Sun, 
  Moon, 
  Bell, 
  Users, 
  UserX, 
  UserCheck, 
  Percent, 
  Save,
  MessageCircle,
  X
} from 'lucide-react';
import { getTutorProfile } from '../lib/upi';
import { buildAbsentMessage, getSavedMessageLang } from '../lib/messageTemplates';
import { MessageLanguagePicker } from '../components/common/MessageLanguagePicker';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import api from '../lib/api';
import { AttendanceSkeleton } from '../components/ui/Skeleton';
import { useFeedback } from '../context/FeedbackContext';

export default function Attendance() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useFeedback();
  const { batches, students, refreshData, realNotifications, scheduleClasses, isLoading } = useData();
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [absentAlertOpen, setAbsentAlertOpen] = useState(false);
  const [absentAlertIdx, setAbsentAlertIdx] = useState(0);
  const [msgLang, setMsgLang] = useState(getSavedMessageLang);
  const [customAbsentText, setCustomAbsentText] = useState('');

  const unreadNotificationsCount = (realNotifications || []).filter(n => !n.isRead).length;

  const isCurrentDateScheduled = React.useMemo(() => {
    if (!selectedBatch || !batches) return false;
    const batch = batches.find(b => b.id === selectedBatch);
    if (!batch) return false;

    const dayOfWeek = format(currentDate, 'EEEE');
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    
    // Check if it's explicitly scheduled
    const hasExplicitClass = scheduleClasses?.some(c => 
      (c.batchId === selectedBatch || c.batchId?._id === selectedBatch) && 
      c.date && c.date.startsWith(dateStr)
    );

    // Or if it's a regular batch schedule day
    const isRegularDay = batch.schedule?.days?.includes(dayOfWeek);

    return hasExplicitClass || isRegularDay;
  }, [selectedBatch, currentDate, batches, scheduleClasses]);

  const handleOpenViewModal = (student) => {
    navigate(`/students/${student.id}`);
  };

  // State for attendance form: { studentId: { tuition: 'present' | 'absent' | 'late', school: 'yes' | 'no' } }
  const [attendanceState, setAttendanceState] = useState({});

  useEffect(() => {
    const fetchExistingAttendance = async () => {
      if (!selectedBatch) return;
      try {
        const dateStr = format(currentDate, 'yyyy-MM-dd');
        const { data } = await api.get(`/attendance/batch/${selectedBatch}?date=${dateStr}`);
        
        const newState = {};
        data.forEach(record => {
          let tuition = 'present';
          if (record.tution_present === 'Absent') tuition = 'absent';
          if (record.tution_present === 'Late') tuition = 'late';
          
          let school = record.School_status === 'No' ? 'no' : 'yes';
          
          newState[record.studentId] = { tuition, school };
        });
        setAttendanceState(newState);
      } catch (err) {
        console.error('Failed to fetch existing attendance', err);
      }
    };
    
    fetchExistingAttendance();
  }, [selectedBatch, currentDate]);

  const handleSave = async () => {
    try {
      setIsSubmitting(true);
      
      // Transform local state to backend schema
      const records = Object.entries(attendanceState).map(([studentId, data]) => {
        let tution_present = 'Present';
        if (data.tuition === 'absent') tution_present = 'Absent';
        if (data.tuition === 'late') tution_present = 'Late';
        
        const School_status = data.school === 'no' ? 'No' : 'Yes';
        
        return { studentId, tution_present, School_status };
      });

      if (records.length === 0) return;

      const payload = {
        batchId: selectedBatch,
        date: format(currentDate, 'yyyy-MM-dd'),
        records
      };

      await api.post('/attendance', payload);
      toast.success(`Attendance saved for ${records.length} student${records.length === 1 ? '' : 's'}!`);
      // Refresh global state so batches page updates its average
      refreshData();
    } catch (error) {
      console.error('Error saving attendance:', error);
      const errorMsg = error.response?.data?.message || error.message;
      toast.error(`Failed to save attendance: ${errorMsg}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const batchStudents = selectedBatch ? students.filter(s => {
    const sBatchId = s.batchId?._id || s.batchId;
    return sBatchId === selectedBatch;
  }).slice(0, 25) : [];
  
  const handleMarkAllPresent = () => {
    const newState = {};
    batchStudents.forEach(s => {
      newState[s.id] = { tuition: 'present', school: 'yes' };
    });
    setAttendanceState(newState);
  };
  
  const handleClearAll = () => {
    setAttendanceState({});
  };
  
  const setStatus = (studentId, type, status) => {
    setAttendanceState(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [type]: status
      }
    }));
  };

  const getInitials = (name) => {
    if (!name) return 'ST';
    return name
      .split(' ')
      .filter(Boolean)
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const presentCount = Object.values(attendanceState).filter(s => s?.tuition === 'present').length;
  const absentCount = Object.values(attendanceState).filter(s => s?.tuition === 'absent').length;
  const lateCount = Object.values(attendanceState).filter(s => s?.tuition === 'late').length;
  const totalPresentCount = presentCount + lateCount;
  const totalMarked = presentCount + absentCount + lateCount;
  const attendancePercentage = totalMarked > 0 ? Math.round((totalPresentCount / totalMarked) * 100) : 0;

  const absentStudents = React.useMemo(
    () => batchStudents.filter((s) => attendanceState[s.id]?.tuition === 'absent'),
    [batchStudents, attendanceState]
  );

  const getAbsentWhatsAppUrl = (student, overrideText) => {
    const rawPhone = student?.parentPhone || student?.phone || '';
    const digits = String(rawPhone).replace(/\D/g, '');
    if (!digits) return '#';
    const formatted = digits.length === 10 ? `91${digits}` : digits;
    const tutor = getTutorProfile();
    const batchName = batches.find((b) => b.id === selectedBatch)?.name || 'tuition';
    const dateLabel = format(currentDate, 'dd MMM yyyy');
    const body =
      overrideText ??
      buildAbsentMessage(msgLang, {
        parentName: student.parentName || 'Parent',
        studentName: student.name,
        batchName,
        dateLabel,
        tuitionName: tutor.tuitionName || tutor.name || 'Tuition',
      });
    return `https://wa.me/${formatted}?text=${encodeURIComponent(body)}`;
  };

  useEffect(() => {
    if (!absentAlertOpen || absentStudents.length === 0) return;
    const safeIdx = Math.min(absentAlertIdx, absentStudents.length - 1);
    const current = absentStudents[safeIdx];
    const tutor = getTutorProfile();
    const batchName = batches.find((b) => b.id === selectedBatch)?.name || 'tuition';
    const dateLabel = format(currentDate, 'dd MMM yyyy');
    setCustomAbsentText(
      buildAbsentMessage(msgLang, {
        parentName: current.parentName || 'Parent',
        studentName: current.name,
        batchName,
        dateLabel,
        tuitionName: tutor.tuitionName || tutor.name || 'Tuition',
      })
    );
  }, [absentAlertOpen, absentAlertIdx, msgLang, absentStudents, batches, selectedBatch, currentDate]);

  const handlePrevDay = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() - 1);
    setCurrentDate(newDate);
  };

  const handleNextDay = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + 1);
    setCurrentDate(newDate);
  };

  if (isLoading) {
    return <AttendanceSkeleton />;
  }

  return (
    <div className="max-w-5xl mx-auto">
      
      {/* ========================================================================= */}
      {/* MOBILE VIEW (Visible on md:hidden) */}
      {/* ========================================================================= */}
      <div className="md:hidden space-y-4 pb-28">

        {/* 1. Mobile Top Header Bar */}
        <div className="flex items-center justify-between pt-1 relative z-40">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/dashboard', { replace: true })}
              className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#141824]/90 border border-zinc-200/80 dark:border-white/[0.09] flex items-center justify-center text-zinc-900 dark:text-white shadow-sm active:scale-90 transition-all flex-shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
            <div className="min-w-0">
              <h1 className="text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight leading-none truncate">
                Attendance
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-none truncate">
                Track and manage attendance
              </p>
            </div>
          </div>

          <MobileHeaderActions />
        </div>

        {/* 2. Attendance Actions Row */}
        <div className="flex items-center justify-between gap-2 pt-1 px-0.5">
          <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            ATTENDANCE ACTIONS
          </span>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleClearAll}
              className="px-3.5 py-1.5 rounded-xl border border-red-500/30 dark:border-red-500/30 bg-transparent hover:bg-red-500/10 text-xs font-bold text-red-600 dark:text-red-400 active:scale-95 transition-all"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleMarkAllPresent}
              className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-sm shadow-red-600/30 active:scale-95 transition-all"
            >
              Mark All Present
            </button>
          </div>
        </div>

        {/* 3. Batch Selector & Date Picker Card */}
        <div className="bg-white dark:bg-[#101420] border border-zinc-200/80 dark:border-zinc-800/90 rounded-2xl p-3 space-y-2.5 shadow-sm">
          {/* Batch Selector Dropdown */}
          <div className="relative">
            <div className="w-full bg-zinc-50 dark:bg-[#0c0f17] border border-zinc-200/60 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-200 truncate">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${getBatchAccent(batches.find(b => b.id === selectedBatch)?.name).dot}`} />
                <span className="truncate">{batches.find(b => b.id === selectedBatch)?.name || 'Select Batch'}</span>
              </span>
              <ChevronDown className="w-4 h-4 text-zinc-400 pointer-events-none flex-shrink-0" />
            </div>
            <select
              value={selectedBatch || ''}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              <option value="" disabled>Select Batch</option>
              {batches.map(batch => (
                <option key={batch.id} value={batch.id}>{batch.name}</option>
              ))}
            </select>
          </div>

          {/* Date Picker Bar */}
          <div className="bg-zinc-50 dark:bg-[#0c0f17] border border-zinc-200/60 dark:border-zinc-800 rounded-xl px-2 py-1.5 flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevDay}
              className="w-8 h-8 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 active:scale-90 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-200 cursor-pointer">
              <Calendar className="w-4 h-4 text-zinc-400" />
              <span>{format(currentDate, 'MMM dd, yyyy')}</span>
              <input
                type="date"
                value={format(currentDate, 'yyyy-MM-dd')}
                onChange={(e) => {
                  if (e.target.value) {
                    setCurrentDate(new Date(e.target.value + 'T00:00:00'));
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={handleNextDay}
              className="w-8 h-8 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 active:scale-90 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Absent Auto-Alert Broadcast Banner */}
        {absentStudents.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setAbsentAlertIdx(0);
              setAbsentAlertOpen(true);
            }}
            className="w-full press-scale flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl bg-gradient-to-r from-red-500/15 via-rose-500/10 to-transparent border border-red-500/30 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-red-500/20 text-red-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                <MessageCircle className="w-4 h-4 stroke-[2.3]" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-zinc-900 dark:text-white truncate">
                  {absentStudents.length} absent today — notify {absentStudents.length === 1 ? 'parent' : `all ${absentStudents.length} parents`}?
                </p>
                <p className="text-[11px] font-medium text-red-600 dark:text-rose-400 truncate">
                  1-tap WhatsApp alert broadcast
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-red-600 dark:text-rose-400 flex-shrink-0" />
          </button>
        )}

        {/* 4. 2x2 Stats Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Card 1: Present */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[94px]">
            <div className="flex items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Present</span>
            </div>
            <div className="mt-2 text-2xl font-heading font-extrabold text-emerald-600 dark:text-emerald-400 leading-none relative z-10">
              {totalPresentCount}
            </div>
            <Users className="w-14 h-14 text-zinc-200/70 dark:text-zinc-800/30 absolute -right-2 -bottom-2 pointer-events-none select-none" />
          </div>

          {/* Card 2: Absent */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[94px]">
            <div className="flex items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center justify-center flex-shrink-0">
                <UserX className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-red-600 dark:text-red-400">Absent</span>
            </div>
            <div className="mt-2 text-2xl font-heading font-extrabold text-red-600 dark:text-red-400 leading-none relative z-10">
              {absentCount}
            </div>
            <Users className="w-14 h-14 text-zinc-200/70 dark:text-zinc-800/30 absolute -right-2 -bottom-2 pointer-events-none select-none" />
          </div>

          {/* Card 3: Late */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[94px]">
            <div className="flex items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">Late</span>
            </div>
            <div className="mt-2 text-2xl font-heading font-extrabold text-amber-600 dark:text-amber-400 leading-none relative z-10">
              {lateCount}
            </div>
            <Users className="w-14 h-14 text-zinc-200/70 dark:text-zinc-800/30 absolute -right-2 -bottom-2 pointer-events-none select-none" />
          </div>

          {/* Card 4: Attendance Percentage */}
          <div className="bg-white dark:bg-[#101420] rounded-2xl p-3.5 border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[94px]">
            <div className="flex items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center flex-shrink-0">
                <Percent className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400">Attendance</span>
            </div>
            <div className="mt-2 text-2xl font-heading font-extrabold text-rose-600 dark:text-rose-400 leading-none relative z-10">
              {attendancePercentage}%
            </div>
            <Users className="w-14 h-14 text-zinc-200/70 dark:text-zinc-800/30 absolute -right-2 -bottom-2 pointer-events-none select-none" />
          </div>
        </div>

        {/* 5. Student List Cards */}
        <div className="space-y-3">
          {isCurrentDateScheduled && batchStudents.map((student, index) => {
            const status = attendanceState[student.id];
            const studentCode = student.studentId || student.id || student.phone;

            return (
              <div
                key={student.id}
                className="bg-white dark:bg-[#101420] border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-3.5 space-y-3 shadow-sm"
              >
                {/* Student Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <span className="text-xs font-extrabold text-zinc-400 dark:text-zinc-500 w-4 flex-shrink-0">
                      {index + 1}.
                    </span>
                    <div translate="no" className="notranslate w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold text-xs flex items-center justify-center flex-shrink-0 border border-zinc-200 dark:border-zinc-700">
                      {getInitials(student.name)}
                    </div>
                    <div className="min-w-0">
                      <p translate="no" className="notranslate text-sm font-heading font-bold text-zinc-900 dark:text-white truncate leading-snug">
                        {student.name}
                      </p>
                      <p translate="no" className="notranslate text-[10px] font-mono text-zinc-400 dark:text-zinc-500 truncate">
                        {studentCode}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenViewModal(student)}
                    className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-[#0c0f17] border border-zinc-200/80 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center active:scale-95 transition-all flex-shrink-0"
                    title="View Student"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>

                {/* Tuition Attendance Options: Present / Absent / Late */}
                <div className="grid grid-cols-3 gap-2">
                  {/* Present Button */}
                  <button
                    type="button"
                    onClick={() => setStatus(student.id, 'tuition', 'present')}
                    className={cn(
                      "py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border",
                      status?.tuition === 'present'
                        ? "bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/60 text-emerald-600 dark:text-emerald-400 shadow-sm"
                        : "bg-zinc-50 dark:bg-[#0c0f17] border-zinc-200/70 dark:border-zinc-800/80 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    )}
                  >
                    <span className={cn(
                      "w-3.5 h-3.5 rounded-full border flex items-center justify-center flex-shrink-0",
                      status?.tuition === 'present'
                        ? "border-emerald-500"
                        : "border-zinc-400 dark:border-zinc-600"
                    )}>
                      {status?.tuition === 'present' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      )}
                    </span>
                    <span>Present</span>
                  </button>

                  {/* Absent Button */}
                  <button
                    type="button"
                    onClick={() => setStatus(student.id, 'tuition', 'absent')}
                    className={cn(
                      "py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border",
                      status?.tuition === 'absent'
                        ? "bg-red-500/10 dark:bg-red-500/15 border-red-500/60 text-red-600 dark:text-red-400 shadow-sm"
                        : "bg-zinc-50 dark:bg-[#0c0f17] border-zinc-200/70 dark:border-zinc-800/80 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    )}
                  >
                    <span className={cn(
                      "w-3.5 h-3.5 rounded-full border flex items-center justify-center flex-shrink-0",
                      status?.tuition === 'absent'
                        ? "border-red-500"
                        : "border-zinc-400 dark:border-zinc-600"
                    )}>
                      {status?.tuition === 'absent' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      )}
                    </span>
                    <span>Absent</span>
                  </button>

                  {/* Late Button */}
                  <button
                    type="button"
                    onClick={() => setStatus(student.id, 'tuition', 'late')}
                    className={cn(
                      "py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border",
                      status?.tuition === 'late'
                        ? "bg-amber-500/10 dark:bg-amber-500/15 border-amber-500/60 text-amber-600 dark:text-amber-400 shadow-sm"
                        : "bg-zinc-50 dark:bg-[#0c0f17] border-zinc-200/70 dark:border-zinc-800/80 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    )}
                  >
                    <span className={cn(
                      "w-3.5 h-3.5 rounded-full border flex items-center justify-center flex-shrink-0",
                      status?.tuition === 'late'
                        ? "border-amber-500"
                        : "border-zinc-400 dark:border-zinc-600"
                    )}>
                      {status?.tuition === 'late' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                    </span>
                    <span>Late</span>
                  </button>
                </div>

                {/* School Attendance Options: Went to School / Did not Go */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus(student.id, 'school', 'yes')}
                    className={cn(
                      "py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border",
                      status?.school === 'yes'
                        ? "bg-blue-500/10 dark:bg-blue-500/15 border-blue-500/50 text-blue-600 dark:text-blue-400 shadow-sm"
                        : "bg-zinc-50 dark:bg-[#0c0f17] border-zinc-200/70 dark:border-zinc-800/80 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    )}
                  >
                    <span className={cn(
                      "w-3.5 h-3.5 rounded-full border flex items-center justify-center flex-shrink-0",
                      status?.school === 'yes'
                        ? "border-blue-500"
                        : "border-zinc-400 dark:border-zinc-600"
                    )}>
                      {status?.school === 'yes' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                      )}
                    </span>
                    <span>Went to School</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatus(student.id, 'school', 'no')}
                    className={cn(
                      "py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border",
                      status?.school === 'no'
                        ? "bg-amber-500/10 dark:bg-amber-500/15 border-amber-500/50 text-amber-600 dark:text-amber-400 shadow-sm"
                        : "bg-zinc-50 dark:bg-[#0c0f17] border-zinc-200/70 dark:border-zinc-800/80 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    )}
                  >
                    <span className={cn(
                      "w-3.5 h-3.5 rounded-full border flex items-center justify-center flex-shrink-0",
                      status?.school === 'no'
                        ? "border-amber-500"
                        : "border-zinc-400 dark:border-zinc-600"
                    )}>
                      {status?.school === 'no' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                    </span>
                    <span>Did not Go</span>
                  </button>
                </div>

              </div>
            );
          })}

          {!selectedBatch ? (
            <div className="text-center py-12 bg-white dark:bg-[#101420] rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 p-6">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                Please select a class (batch) to view students and mark attendance.
              </p>
            </div>
          ) : !isCurrentDateScheduled ? (
            <div className="text-center py-12 bg-white dark:bg-[#101420] rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 p-6">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                There is no class scheduled for this batch on {format(currentDate, 'MMMM d, yyyy')}.
              </p>
            </div>
          ) : batchStudents.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-[#101420] rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 p-6">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                No students found in this batch.
              </p>
            </div>
          ) : null}
        </div>

        {/* 6. Save Attendance Button (Mobile) */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSubmitting || totalMarked === 0}
            className={cn(
              "w-full py-3.5 px-4 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-600/25 active:scale-98 transition-all",
              isSubmitting || totalMarked === 0
                ? "bg-red-600/60 opacity-80 cursor-not-allowed"
                : "bg-red-600 hover:bg-red-500 cursor-pointer"
            )}
          >
            <Save className="w-4.5 h-4.5" />
            <span>
              {isSubmitting ? 'Saving...' : `Save Attendance (${totalMarked}/${batchStudents.length})`}
            </span>
          </button>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* DESKTOP VIEW (Visible on md: and up) */}
      {/* ========================================================================= */}
      <div className="hidden md:block space-y-6 pb-20">
        {/* Desktop Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-zinc-900 dark:text-white tracking-tight">Attendance</h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Take attendance for your classes.</p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={handleClearAll}>Clear</Button>
            <Button onClick={handleMarkAllPresent} className="bg-red-600 hover:bg-red-500 text-white font-semibold">
              Mark All Present
            </Button>
          </div>
        </div>

        {/* Selectors */}
        <Card className="border border-zinc-200 dark:border-zinc-800">
          <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 justify-between items-center bg-gray-50/80 dark:bg-[#030303]/80 backdrop-blur-2xl">
            {/* Desktop Selector */}
            <div className="flex items-center space-x-2 bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl border border-black/5 dark:border-white/5 rounded-lg p-1 w-auto">
              {batches.slice(0, 4).map(batch => (
                <button
                  key={batch.id}
                  onClick={() => setSelectedBatch(batch.id)}
                  className={cn(
                    "px-4 py-2 text-sm font-medium rounded-md whitespace-nowrap transition-colors",
                    selectedBatch === batch.id 
                      ? "bg-gradient-to-br from-red-500 to-red-700 text-white shadow-md" 
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800/50"
                  )}
                >
                  {batch.name}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-4 bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl border border-black/5 dark:border-white/5 rounded-lg p-1.5 px-3">
              <button 
                onClick={handlePrevDay}
                className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full text-zinc-400 dark:text-zinc-500">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center font-medium text-zinc-900 dark:text-zinc-100 min-w-[120px] justify-center relative">
                <Calendar className="w-4 h-4 mr-2 text-zinc-400 dark:text-zinc-500" />
                <span>{format(currentDate, 'MMM dd, yyyy')}</span>
                <input 
                  type="date"
                  value={format(currentDate, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    if (e.target.value) {
                      setCurrentDate(new Date(e.target.value + 'T00:00:00'));
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
              <button 
                onClick={handleNextDay}
                className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full text-zinc-400 dark:text-zinc-500">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Summary 4-grid */}
        <div className="grid grid-cols-4 gap-4">
          <Card className="bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl border-t-2 border-t-green-500">
            <CardContent className="p-4 text-center">
              <p className="text-sm font-medium text-green-500 mb-1">Present</p>
              <p className="text-3xl font-bold text-green-500">{totalPresentCount}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl border-t-2 border-t-red-500">
            <CardContent className="p-4 text-center">
              <p className="text-sm font-medium text-red-500 mb-1">Absent</p>
              <p className="text-3xl font-bold text-red-500">{absentCount}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl border-t-2 border-t-amber-500">
            <CardContent className="p-4 text-center">
              <p className="text-sm font-medium text-amber-500 mb-1">Late</p>
              <p className="text-3xl font-bold text-amber-500">{lateCount}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl border-t-2 border-t-indigo-500">
            <CardContent className="p-4 text-center">
              <p className="text-sm font-medium text-indigo-400 mb-1">Attendance</p>
              <p className="text-3xl font-bold text-indigo-500">{attendancePercentage}%</p>
            </CardContent>
          </Card>
        </div>

        {/* Student Table / List */}
        <Card className="border border-zinc-200 dark:border-zinc-800">
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {isCurrentDateScheduled && batchStudents.map((student, index) => {
              const status = attendanceState[student.id];
              return (
                <div key={student.id} className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-gray-50/80 dark:hover:bg-zinc-900/50 transition-colors">
                  <div className="flex items-center">
                    <div className="text-sm font-medium text-zinc-400 dark:text-zinc-500 w-6">{index + 1}.</div>
                    <Avatar fallback={student.name} size="sm" className="ml-2" />
                    <div className="ml-3 flex items-center space-x-2">
                      <div>
                        <p className="text-sm font-heading font-semibold text-zinc-900 dark:text-white tracking-tight">{student.name}</p>
                        <p className="text-xs text-zinc-400 dark:text-zinc-500">{student.id.toUpperCase()}</p>
                      </div>
                      <button 
                        onClick={() => handleOpenViewModal(student)} 
                        className="text-zinc-400 hover:text-green-500 p-1 bg-gray-100 dark:bg-zinc-800 rounded transition-colors"
                        title="View Student"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {/* Tuition Attendance */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 w-16 uppercase tracking-wider">Tuition</span>
                      <div className="flex bg-gray-100 dark:bg-zinc-800 p-1 rounded-lg">
                        <button
                          onClick={() => setStatus(student.id, 'tuition', 'present')}
                          className={cn(
                            "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                            status?.tuition === 'present' ? "bg-green-500/10 text-green-500 ring-1 ring-green-500/50" : "text-zinc-400 hover:text-zinc-200"
                          )}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Present</span>
                        </button>
                        <button
                          onClick={() => setStatus(student.id, 'tuition', 'absent')}
                          className={cn(
                            "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                            status?.tuition === 'absent' ? "bg-red-500/10 text-red-500 ring-1 ring-red-500/50" : "text-zinc-400 hover:text-zinc-200"
                          )}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Absent</span>
                        </button>
                        <button
                          onClick={() => setStatus(student.id, 'tuition', 'late')}
                          className={cn(
                            "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                            status?.tuition === 'late' ? "bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/50" : "text-zinc-400 hover:text-zinc-200"
                          )}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Late</span>
                        </button>
                      </div>
                    </div>

                    {/* School Attendance */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 w-16 uppercase tracking-wider">School</span>
                      <div className="flex bg-gray-100 dark:bg-zinc-800 p-1 rounded-lg">
                        <button
                          onClick={() => setStatus(student.id, 'school', 'yes')}
                          className={cn(
                            "flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                            status?.school === 'yes' ? "bg-indigo-500/10 text-indigo-400 ring-1 ring-indigo-500/50" : "text-zinc-400 hover:text-zinc-200"
                          )}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Went to School</span>
                        </button>
                        <button
                          onClick={() => setStatus(student.id, 'school', 'no')}
                          className={cn(
                            "flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                            status?.school === 'no' ? "bg-orange-500/10 text-orange-400 ring-1 ring-orange-500/50" : "text-zinc-400 hover:text-zinc-200"
                          )}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Did not Go</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Desktop Save Action */}
        <div className="flex items-center justify-between gap-3">
          {absentStudents.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setAbsentAlertIdx(0);
                setAbsentAlertOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/30 text-red-600 dark:text-rose-400 text-xs font-bold transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Notify {absentStudents.length} Absent {absentStudents.length === 1 ? 'Parent' : 'Parents'} on WhatsApp</span>
            </button>
          ) : (
            <span />
          )}
          <Button 
            size="lg" 
            onClick={handleSave}
            disabled={!isCurrentDateScheduled || isSubmitting || totalMarked === 0}
            className="bg-red-600 hover:bg-red-500 text-white font-bold px-8 shadow-md"
          >
            {isSubmitting ? 'Saving...' : `Save Attendance (${totalMarked}/${batchStudents.length})`}
          </Button>
        </div>
      </div>

      {/* Bulk Absent WhatsApp Alert Stepper Sheet */}
      {absentAlertOpen && absentStudents.length > 0 && (() => {
        const safeIdx = Math.min(absentAlertIdx, absentStudents.length - 1);
        const current = absentStudents[safeIdx];
        const isLast = safeIdx >= absentStudents.length - 1;
        const waUrl = getAbsentWhatsAppUrl(current, customAbsentText);
        const hasPhone = waUrl !== '#';
        return (
          <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setAbsentAlertOpen(false)}
            />
            <div className="relative w-full sm:max-w-md bg-white dark:bg-[#121622] rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] sm:pb-5 space-y-4 sheet-spring">
              <div className="sm:hidden flex justify-center -mt-2 pb-1">
                <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-600 dark:text-rose-400">
                    Absent Alert • {safeIdx + 1} of {absentStudents.length}
                  </span>
                  <h3 className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white mt-0.5">
                    {current.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAbsentAlertOpen(false)}
                  className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-600 to-rose-500 transition-all duration-300"
                  style={{ width: `${Math.round(((safeIdx + 1) / absentStudents.length) * 100)}%` }}
                />
              </div>

              <div className="surface-elevated rounded-2xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                    Parent / Contact
                  </span>
                  <span className="text-sm font-bold text-zinc-900 dark:text-white">
                    {current.parentName || current.name}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-zinc-600 dark:text-zinc-300">
                  {current.parentPhone || current.phone || 'No phone'}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Message Style
                  </span>
                </div>
                <MessageLanguagePicker value={msgLang} onChange={setMsgLang} compact />
                <textarea
                  rows={3}
                  value={customAbsentText}
                  onChange={(e) => setCustomAbsentText(e.target.value)}
                  className="w-full rounded-2xl bg-zinc-50 dark:bg-[#0c0f18] border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 leading-relaxed focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 resize-none"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (isLast) setAbsentAlertOpen(false);
                    else setAbsentAlertIdx((i) => i + 1);
                  }}
                  className="h-[52px] px-5 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-300 font-bold text-sm hover:bg-zinc-200 dark:hover:bg-white/[0.1] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  {isLast ? 'Close' : 'Skip'}
                </button>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (!hasPhone) {
                      e.preventDefault();
                      toast.warning('No phone number saved for this student');
                      return;
                    }
                    setTimeout(() => {
                      if (isLast) setAbsentAlertOpen(false);
                      else setAbsentAlertIdx((i) => i + 1);
                    }, 350);
                  }}
                  className={`h-[52px] flex-1 px-4 rounded-2xl text-white font-heading font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
                    hasPhone
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 shadow-emerald-600/25 active:scale-[0.98]'
                      : 'bg-zinc-400 cursor-not-allowed'
                  }`}
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{isLast ? 'Send & Finish' : 'Send on WhatsApp →'}</span>
                </a>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
