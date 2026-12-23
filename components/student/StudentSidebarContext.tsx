"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

interface StudentSidebarContextValue {
  isMobileOpen: boolean;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
  toggleMobileMenu: () => void;
}

const StudentSidebarContext = createContext<StudentSidebarContextValue | null>(
  null
);

export function StudentSidebarProvider({ children }: { children: ReactNode }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const openMobileMenu = useCallback(() => setIsMobileOpen(true), []);
  const closeMobileMenu = useCallback(() => setIsMobileOpen(false), []);
  const toggleMobileMenu = useCallback(
    () => setIsMobileOpen((prev) => !prev),
    []
  );

  return (
    <StudentSidebarContext.Provider
      value={{
        isMobileOpen,
        openMobileMenu,
        closeMobileMenu,
        toggleMobileMenu,
      }}
    >
      {children}
    </StudentSidebarContext.Provider>
  );
}

export function useStudentSidebar(): StudentSidebarContextValue {
  const context = useContext(StudentSidebarContext);
  if (!context) {
    throw new Error(
      "useStudentSidebar must be used within a StudentSidebarProvider"
    );
  }
  return context;
}
