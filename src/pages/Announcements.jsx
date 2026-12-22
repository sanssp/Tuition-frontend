import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { SwipeToConfirm } from '../components/ui/SwipeToConfirm';
import { Input } from '../components/ui/Input';
import { Megaphone, Plus, Search, Users, X, Send } from 'lucide-react';
import api from '../lib/api';
import { format } from 'date-fns';
import { AnnouncementsSkeleton } from '../components/ui/Skeleton';
import { useFeedback } from '../context/FeedbackContext';
import { formatRelativeTime } from '../lib/utils';

export default function Announcements() {
  const { batches, students, notifications: announcements, refreshData, isLoading } = useData();
  const { toast } = useFeedback();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    targetType: 'all',
    targetId: '',
    audience: 'both'
  });

  const filteredAnnouncements = announcements.filter(a => 
    a.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenModal = () => {
    setFormData({ title: '', message: '', targetType: 'all', targetId: '', audience: 'both' });
    setIsModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'targetType') {
      setFormData(prev => ({ ...prev, targetId: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const payload = { ...formData };
      if (!payload.targetId) {
        delete payload.targetId;
      }
      await api.post('/announcements', payload);
      await refreshData();
      setIsModalOpen(false);
      toast.success('Announcement sent!');
    } catch (err) {
      console.error('Failed to create announcement:', err);
      toast.error('Failed to send announcement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTargetName = (a) => {
    if (a.targetType === 'all') return 'All Students';
    if (a.targetType === 'batch') {
      return batches.find(b => b.id === a.targetId || b._id === a.targetId)?.name || 'Batch';
    }
    if (a.targetType === 'student') {
      return students.find(s => s.id === a.targetId || s._id === a.targetId)?.name || 'Student';
    }
    return 'Unknown';
  };

  const getAudienceName = (a) => {
    if (a.audience === 'students') return 'Students';
    if (a.audience === 'parents') return 'Parents';
    return 'Students & Parents';
  };

  if (isLoading) {
    return <AnnouncementsSkeleton />;
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-32">
      {/* Header */}
      <div className="hidden sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight">Announcements</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Broadcast messages to students, parents, or specific batches.</p>
        </div>
        <Button onClick={handleOpenModal} className="flex items-center">
          <Plus className="w-4 h-4 mr-2" />
          New Announcement
        </Button>
      </div>

      {/* Mobile Floating Action Pill Button */}
      <button
        type="button"
        onClick={handleOpenModal}
        style={{
          bottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))',
          right: '1.25rem'
        }}
        className="sm:hidden fixed z-40 flex items-center space-x-2 px-5 py-3.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-xl shadow-red-950/40 font-bold text-sm active:scale-95 transition-all cursor-pointer"
      >
        <Plus className="h-5 w-5 stroke-[2.5]" />
        <span>New Notice</span>
      </button>

      <div className="relative w-full sm:w-96">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
        <Input 
          type="text" 
          placeholder="Search announcements..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 pr-9 w-full"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="space-y-4">
        {filteredAnnouncements.length === 0 ? (
          <div className="surface-card rounded-3xl border-dashed py-12 px-6 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-3.5">
              <Megaphone className="w-6.5 h-6.5 text-red-500 dark:text-rose-400" />
            </div>
            <h3 className="text-base font-heading font-extrabold text-zinc-900 dark:text-white mb-1">No announcements found</h3>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-md mb-5">
              Keep everyone in the loop! Send your first announcement to students or parents.
            </p>
            <Button onClick={handleOpenModal} className="bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold">Create Announcement</Button>
          </div>
        ) : (
          filteredAnnouncements.map((announcement) => (
            <div
              key={announcement._id || announcement.id}
              className="surface-card rounded-3xl p-4 sm:p-5 shadow-sm hover:border-red-500/25 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="flex mt-0.5 w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 items-center justify-center shrink-0">
                    <Megaphone className="w-4.5 h-4.5 text-red-500 dark:text-rose-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-heading font-extrabold text-zinc-900 dark:text-white leading-snug">{announcement.title}</h3>
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 mt-1.5 leading-relaxed whitespace-pre-wrap">{announcement.message}</p>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <Badge variant="secondary" className="flex items-center bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 border border-zinc-200/60 dark:border-white/[0.08]">
                        <Users className="w-3 h-3 mr-1 text-red-500" />
                        {getTargetName(announcement)}
                      </Badge>
                      <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                        To: {getAudienceName(announcement)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    {formatRelativeTime(announcement.createdAt || new Date())}
                  </p>
                  <p className="hidden sm:block text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                    {format(new Date(announcement.createdAt || new Date()), 'hh:mm a')}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150" onClick={() => setIsModalOpen(false)}></div>
          <div
            className="relative bg-white dark:bg-[#121622] border-t sm:border border-zinc-200 dark:border-zinc-800 rounded-t-3xl sm:rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            <div className="sm:hidden flex justify-center pt-2.5">
              <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            </div>
            <div className="flex items-center justify-between p-5 sm:p-6 pb-4 border-b border-zinc-100 dark:border-white/[0.07] shrink-0">
              <h2 className="text-lg font-heading font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                <Send className="w-4.5 h-4.5 text-red-500" />
                Send Announcement
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="announcement-form" onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Announcement Title</label>
                  <Input 
                    name="title" 
                    required 
                    placeholder="e.g. Test Tomorrow, Class Cancelled"
                    value={formData.title}
                    onChange={handleChange}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Message</label>
                  <textarea 
                    name="message"
                    required
                    rows={4}
                    placeholder="Type your message here..."
                    className="w-full bg-white/50 dark:bg-zinc-950/50 border border-black/10 dark:border-white/10 rounded-lg px-4 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                    value={formData.message}
                    onChange={handleChange}
                  ></textarea>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Target</label>
                    <select
                      name="targetType"
                      className="w-full bg-white/50 dark:bg-zinc-950/50 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.targetType}
                      onChange={handleChange}
                    >
                      <option value="all">All Students</option>
                      <option value="batch">Specific Batch</option>
                      <option value="student">Specific Student</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Audience</label>
                    <select
                      name="audience"
                      className="w-full bg-white/50 dark:bg-zinc-950/50 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.audience}
                      onChange={handleChange}
                    >
                      <option value="both">Students & Parents</option>
                      <option value="students">Only Students</option>
                      <option value="parents">Only Parents</option>
                    </select>
                  </div>
                </div>

                {formData.targetType === 'batch' && (
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Select Batch</label>
                    <select
                      name="targetId"
                      required
                      className="w-full bg-white/50 dark:bg-zinc-950/50 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.targetId}
                      onChange={handleChange}
                    >
                      <option value="">Select a batch...</option>
                      {batches.map(b => (
                        <option key={b.id || b._id} value={b.id || b._id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {formData.targetType === 'student' && (
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Select Student</label>
                    <select
                      name="targetId"
                      required
                      className="w-full bg-white/50 dark:bg-zinc-950/50 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.targetId}
                      onChange={handleChange}
                    >
                      <option value="">Select a student...</option>
                      {students.map(s => (
                        <option key={s.id || s._id} value={s.id || s._id}>{s.name} ({s.batchName})</option>
                      ))}
                    </select>
                  </div>
                )}
              </form>
            </div>
            
            <div className="p-5 border-t border-black/5 dark:border-white/5 flex items-center gap-2.5 bg-white/50 dark:bg-zinc-900/50 shrink-0 rounded-b-2xl">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="h-[52px] px-5 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.09] text-sm font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/[0.1] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                Cancel
              </button>
              <SwipeToConfirm
                variant="red"
                formId="announcement-form"
                label="Slide to Send"
                loadingLabel="Sending..."
                confirmedLabel="Sent!"
                disabled={isSubmitting}
                isLoading={isSubmitting}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
