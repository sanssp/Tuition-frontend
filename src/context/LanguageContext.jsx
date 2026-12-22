import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { applyGoogleTranslation } from "../components/common/GoogleTranslateEngine";

export const LANGUAGES = [
  { code: "en", label: "English", nativeLabel: "English", short: "EN" },
  { code: "bn", label: "Bengali", nativeLabel: "বাংলা", short: "বা" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी", short: "हि" },
];

// Clean English source strings — Google Translate translates the entire DOM dynamically
// without double-translating hardcoded strings.
const sourceLabels = {
  dashboard: "Dashboard",
  students: "Students",
  studentsList: "Students List",
  batches: "Batches",
  schedule: "Schedule",
  classSchedule: "Class Schedule",
  attendance: "Attendance",
  fees: "Fees",
  feeRecords: "Fee Records",
  homework: "Homework",
  homeworkTasks: "Homework & Tasks",
  announcements: "Announcements",
  notice: "Notice",
  notifications: "Notifications",
  settings: "Settings",
  profileSettings: "Profile & Settings",
  profile: "Profile",
  more: "More",
  overdueStudents: "Overdue Students",
  classes: "Classes",
  language: "Language",
  chooseLanguage: "Choose Language",
  languageSubtitle: "Translate the entire app instantly for students, parents, and tutors.",
  languageSaved: "Powered by Google Translate • Saved on this device.",
  heresWhatsHappening: "Here's what's happening today",
  active: "active",
  enrolled: "enrolled",
  avg: "avg",
  todaysClasses: "Today's Classes",
  classSingular: "Class",
  classPlural: "Classes",
  left: "left",
  done: "done",
  upcoming: "Upcoming",
  completed: "Done",
  viewAll: "View All",
  noClassesToday: "No Classes Today",
  noClassesSubtitle: "Your schedule is clear for today. Tap below to plan a session.",
  openSchedule: "Open Schedule",
  moreClassesToday: "more today",
  mainFunctions: "Main Functions",
  manageClasses: "Manage your classes",
  viewStudentProfiles: "View student profiles",
  markTodaysStatus: "Mark today's status",
  viewScheduledSessions: "View scheduled sessions",
  viewFeeDefaulters: "View fee defaulters list",
  quickActions: "Quick Actions",
  manageFees: "Manage fees",
  viewTimetable: "View timetable",
  assignments: "Assignments",
  markAllRead: "Mark all as read",
  noNotifications: "No notifications yet.",
  stayUpdated: "Stay updated on important activities.",
  welcomeBack: "Welcome back",
  back: "Back",
  comingSoonHint: "Personalize your experience.",
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem("appLanguage");
      if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return "en";
  });

  useEffect(() => {
    try {
      localStorage.setItem("appLanguage", language);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((code) => {
    if (!LANGUAGES.some((l) => l.code === code)) return;
    setLanguageState(code);
    try {
      localStorage.setItem("appLanguage", code);
    } catch {
      // ignore storage errors
    }
    applyGoogleTranslation(code);
  }, []);

  const t = useCallback((key, fallback) => {
    return sourceLabels[key] || fallback || key;
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
