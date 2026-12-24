"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

interface ResearcherSidebarContextValue {
  isMobileOpen: boolean;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
}

const ResearcherSidebarContext = createContext<ResearcherSidebarContextValue | null>(null);

export function ResearcherSidebarProvider({ children }: { children: ReactNode }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const openMobileMenu = useCallback(() => setIsMobileOpen(true), []);
  const closeMobileMenu = useCallback(() => setIsMobileOpen(false), []);

  return (
    <ResearcherSidebarContext.Provider value={{ isMobileOpen, openMobileMenu, closeMobileMenu }}>
      {children}
    </ResearcherSidebarContext.Provider>
  );
}

export function useResearcherSidebar(): ResearcherSidebarContextValue {
  const ctx = useContext(ResearcherSidebarContext);
  if (!ctx) throw new Error("useResearcherSidebar must be used within ResearcherSidebarProvider");
  return ctx;
}
