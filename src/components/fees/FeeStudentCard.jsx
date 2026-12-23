import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IndianRupee, MessageCircle } from 'lucide-react';
import { WhatsAppShareSheet } from '../common/WhatsAppShareSheet';
import { buildFeeReminderMessage } from '../../lib/messageTemplates';
import { buildUpiLink, getTutorProfile, getTutorUpiId } from '../../lib/upi';

function getInitials(name) {
  if (!name) return 'ST';
  return name
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function FeeStudentCard({ student, onCollect, isSubmitting }) {
  const navigate = useNavigate();
  const [remindOpen, setRemindOpen] = useState(false);
  const remaining = student.remainingBalance || student.monthlyFee || 0;
  const isPartial = student.totalPaidThisMonth > 0 && student.computedFeeStatus !== 'Paid';
  const studentId = student._id || student.id;
  const contactPhone = student.parentPhone || student.phone || '';

  return (
    <div className="bg-white/80 dark:bg-zinc-900/40 backdrop-blur-xl rounded-xl border border-zinc-200/50 dark:border-white/5 shadow-md shadow-black/5 dark:shadow-black/40 p-4 flex items-center gap-3 sm:gap-4 transition-all hover:border-zinc-300 dark:hover:border-zinc-700">
      {/* Avatar + Student Info clickable */}
      <div
        onClick={() => navigate(`/students/${studentId}`)}
        className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0 cursor-pointer group"
      >
        <div translate="no" className="notranslate w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/20 font-bold text-xs sm:text-sm flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
          {getInitials(student.name)}
        </div>

        <div className="flex-1 min-w-0">
          <p translate="no" className="notranslate text-sm sm:text-base font-heading font-bold text-zinc-900 dark:text-white truncate group-hover:text-red-500 transition-colors">
            {student.name}
          </p>
          <p translate="no" className="notranslate text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
            {student.batchName || 'General'}
          </p>
          {isPartial && (
            <p className="text-[11px] mt-0.5 font-medium flex items-center gap-1 flex-wrap">
              <span className="text-emerald-600 dark:text-emerald-400">₹{student.totalPaidThisMonth} paid</span>
              <span className="text-zinc-400 dark:text-zinc-500">·</span>
              <span className="text-red-600 dark:text-red-400">₹{remaining} left</span>
            </p>
          )}
        </div>
      </div>

      {/* Amount */}
      <div className="text-right flex-shrink-0 mr-1 sm:mr-2">
        <p className="text-lg sm:text-xl font-heading font-bold text-zinc-900 dark:text-white">
          ₹{remaining.toLocaleString('en-IN')}
        </p>
      </div>

      {/* Actions: WhatsApp Remind + Collect */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
        {contactPhone && (
          <button
            type="button"
            onClick={() => setRemindOpen(true)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            title={`Send Fee Reminder to ${student.name}`}
            aria-label={`Send Fee Reminder to ${student.name}`}
          >
            <MessageCircle className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onCollect(student)}
          disabled={isSubmitting}
          className="flex-shrink-0 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 transition-all text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50 disabled:pointer-events-none flex items-center gap-1.5 cursor-pointer"
        >
          <IndianRupee className="w-3.5 h-3.5 hidden sm:block" />
          <span>Collect</span>
        </button>
      </div>

      <WhatsAppShareSheet
        isOpen={remindOpen}
        onClose={() => setRemindOpen(false)}
        title="Send Fee Reminder"
        subtitle={student.name || 'Student'}
        phone={contactPhone}
        upiId={getTutorUpiId()}
        upiLink={(() => {
          const tutor = getTutorProfile();
          const upiId = getTutorUpiId();
          return upiId
            ? buildUpiLink({
                upiId,
                name: tutor.tuitionName || tutor.name || 'Tuition',
                amount: remaining,
                note: `Fee for ${student.name}`,
              })
            : '';
        })()}
        buildMessage={(lang) => {
          const tutor = getTutorProfile();
          const upiId = getTutorUpiId();
          const upiLink = upiId
            ? buildUpiLink({
                upiId,
                name: tutor.tuitionName || tutor.name || 'Tuition',
                amount: remaining,
                note: `Fee for ${student.name}`,
              })
            : '';
          return buildFeeReminderMessage(lang, {
            parentName: student.parentName || student.name,
            studentName: student.name,
            amount: remaining,
            upiId,
            upiLink,
            tuitionName: tutor.tuitionName || tutor.name || 'Tuition',
          });
        }}
      />
    </div>
  );
}
