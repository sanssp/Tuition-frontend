import React, { createContext, useContext, useRef, useCallback } from "react";
import { studentApi } from "../lib/api";

const StudentDataContext = createContext(null);

export function StudentDataProvider({ children }) {
  const cacheRef = useRef({});

  const getCached = useCallback((tuitionId = "default") => {
    return cacheRef.current[tuitionId || "default"] || null;
  }, []);

  const fetchStudentDashboard = useCallback(async (tuitionId = "", { force = false } = {}) => {
    const key = tuitionId || "default";
    if (!force && cacheRef.current[key]) {
      return cacheRef.current[key];
    }
    const url = tuitionId
      ? `/student-auth/dashboard?tuitionId=${tuitionId}`
      : "/student-auth/dashboard";
    const { data } = await studentApi.get(url);
    cacheRef.current[key] = data;
    return data;
  }, []);

  const clearCache = useCallback(() => {
    cacheRef.current = {};
  }, []);

  return (
    <StudentDataContext.Provider value={{ getCached, fetchStudentDashboard, clearCache }}>
      {children}
    </StudentDataContext.Provider>
  );
}

export function useStudentData() {
  return useContext(StudentDataContext);
}
