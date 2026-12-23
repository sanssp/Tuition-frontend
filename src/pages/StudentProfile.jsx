import React, { useState, useEffect } from "react";
import { User, Mail, Phone, Lock, Eye, EyeOff, Save } from "lucide-react";
import { studentApi } from "../lib/api";
import { useFeedback } from "../context/FeedbackContext";
import { LanguageSwitcher } from "../components/common/LanguageSwitcher";
import { SwipeToConfirm } from "../components/ui/SwipeToConfirm";

export default function StudentProfile() {
  const { toast } = useFeedback();
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const savedProfile = localStorage.getItem("studentProfile");
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile);
        setProfile({
          name: parsed.name || "",
          email: parsed.email || "",
          phone: parsed.phone || "",
          password: "",
        });
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  const initials = (profile.name || "ST")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updateData = {
        name: profile.name.trim(),
        phone: profile.phone.trim(),
      };
      if (profile.password.trim()) {
        updateData.password = profile.password.trim();
      }

      const response = await studentApi.put("/student-auth/profile", updateData);
      const oldProfileStr = localStorage.getItem("studentProfile");
      const oldProfile = oldProfileStr ? JSON.parse(oldProfileStr) : {};
      const newProfile = {
        ...oldProfile,
        name: response.data?.name || updateData.name,
        phone: response.data?.phone || updateData.phone,
      };
      localStorage.setItem("studentProfile", JSON.stringify(newProfile));
      setProfile((prev) => ({ ...prev, password: "" }));
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 pb-28 space-y-5">
      {/* Hero Avatar Card */}
      <div className="surface-card rounded-3xl p-5 shadow-md relative overflow-hidden flex items-center gap-4">
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-red-500/10 rounded-full blur-2xl pointer-events-none" />
        <div translate="no" className="notranslate w-16 h-16 rounded-full bg-gradient-to-br from-red-500 via-red-600 to-rose-700 text-white font-heading font-extrabold text-xl flex items-center justify-center shadow-lg shadow-red-600/25 border-2 border-white/20 flex-shrink-0">
          {initials}
        </div>
        <div className="min-w-0 relative z-10">
          <h1 translate="no" className="notranslate text-xl font-heading font-extrabold text-zinc-900 dark:text-white tracking-tight truncate">
            {profile.name || "Student"}
          </h1>
          <p translate="no" className="notranslate text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
            {profile.email || profile.phone || "Student Account"}
          </p>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSave}
        className="surface-card rounded-3xl p-5 shadow-md space-y-4"
      >
        <h2 className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white">
          Account Details
        </h2>

        <div className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-zinc-50 dark:bg-[#0f131d] border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                placeholder="Enter your name"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800/70 text-sm text-zinc-500 dark:text-zinc-400 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-zinc-50 dark:bg-[#0f131d] border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                placeholder="Phone number"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              New Password (Optional)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                value={profile.password}
                onChange={(e) => setProfile((p) => ({ ...p, password: e.target.value }))}
                className="w-full pl-10 pr-11 py-2.5 rounded-2xl bg-zinc-50 dark:bg-[#0f131d] border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/30"
                placeholder="Leave blank to keep current"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex">
          <SwipeToConfirm
            variant="red"
            label="Slide to Save Changes"
            loadingLabel="Saving..."
            confirmedLabel="Saved!"
            disabled={saving}
            isLoading={saving}
          />
        </div>
      </form>

      {/* Quick Language Switcher */}
      <LanguageSwitcher variant="card" />
    </div>
  );
}
