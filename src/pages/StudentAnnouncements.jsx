import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { studentApi } from '../lib/api';
import { useStudentData } from '../context/StudentDataContext';
import { Card } from '../components/ui/Card';
import { Megaphone, AlertCircle, Calendar, Building, BellRing } from 'lucide-react';
import { AnnouncementsSkeleton } from '../components/ui/Skeleton';
import { formatRelativeTime } from '../lib/utils';

export default function StudentAnnouncements() {
  const navigate = useNavigate();
  const { getCached, fetchStudentDashboard } = useStudentData();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTuitionId = searchParams.get('tuitionId');
  const [data, setData] = useState(() => getCached(selectedTuitionId));
  const [loading, setLoading] = useState(() => !getCached(selectedTuitionId));
  const [error, setError] = useState('');

  const loadAnnouncements = async (force = false) => {
    try {
      if (force || !getCached(selectedTuitionId)) setLoading(true);
      setError('');
      const resData = await fetchStudentDashboard(selectedTuitionId, { force });
      setData(resData);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch announcements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements(false);
  }, [selectedTuitionId]);

  const handleSelectTuition = (tuitionId) => {
    setSearchParams(tuitionId ? { tuitionId } : {}, { replace: true });
  };

  if (loading) {
    return <AnnouncementsSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="p-6 max-w-lg mx-auto text-center">
        <Card className="p-6 border-red-200 dark:border-red-900/40 bg-white dark:bg-zinc-900">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-500 opacity-80" />
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white mb-1">Error Loading Notices</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">{error || 'Something went wrong.'}</p>
          <button 
            onClick={() => loadAnnouncements(true)} 
            className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors text-xs"
          >
            Try Again
          </button>
        </Card>
      </div>
    );
  }

  const tuitions = data?.tuitions || [];
  const activeTuition = tuitions.find(t => t.id === selectedTuitionId) || tuitions[0] || null;
  const announcements = data.announcements || [];

  return (
    <div className="px-3.5 sm:px-6 py-3 pb-24 max-w-5xl mx-auto space-y-4 font-sans">

      {/* Tuition Selector Chips */}
      {tuitions.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex-shrink-0 mr-1 flex items-center gap-1.5">
            <Building size={13} /> Tuition:
          </span>
          {tuitions.map((t) => {
            const isActive = (selectedTuitionId ? t.id === selectedTuitionId : t.id === activeTuition?.id);
            return (
              <button
                key={t.id}
                onClick={() => handleSelectTuition(t.id)}
                type="button"
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex-shrink-0 transition-all ${
                  isActive
                    ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-800/80'
                }`}
              >
                {t.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Announcements List */}
      <div className="space-y-3">
        {announcements.length === 0 ? (
          <div className="surface-card rounded-3xl border-dashed py-12 px-6 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-3.5 shadow-inner">
              <Megaphone className="w-6.5 h-6.5 text-amber-500 dark:text-amber-400" />
            </div>
            <h3 className="font-heading font-extrabold text-base text-zinc-900 dark:text-white">No Notice Broadcasts</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
              Your tutor hasn't posted any notices for this tuition yet.
            </p>
          </div>
        ) : (
          announcements.map((announcement, idx) => (
            <div 
              key={announcement._id || idx} 
              className="surface-card press-scale rounded-3xl p-4 sm:p-5 relative overflow-hidden space-y-2.5"
            >
              <div className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-gradient-to-b from-amber-400 to-orange-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
              <div className="flex items-start justify-between gap-3 pl-1.5">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Megaphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading font-extrabold text-sm sm:text-base text-zinc-900 dark:text-white leading-snug">
                      {announcement.title}
                    </h3>
                    <p className="text-zinc-600 dark:text-zinc-300 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap mt-1.5">
                      {announcement.message}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full font-bold flex-shrink-0 whitespace-nowrap">
                  <Calendar size={10} />
                  {announcement.createdAt ? formatRelativeTime(announcement.createdAt) : 'Recent'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
