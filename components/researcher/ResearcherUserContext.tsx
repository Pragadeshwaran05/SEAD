"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { AuthenticatedResearcher } from "@/lib/researcher-types";

interface ResearcherUserContextValue {
  researcher: AuthenticatedResearcher;
  setResearcher: (next: AuthenticatedResearcher) => void;
}

const ResearcherUserContext = createContext<ResearcherUserContextValue | null>(null);

export function ResearcherUserProvider({
  initialResearcher,
  children,
}: {
  initialResearcher: AuthenticatedResearcher;
  children: ReactNode;
}) {
  const [researcher, setResearcher] = useState<AuthenticatedResearcher>(initialResearcher);
  return (
    <ResearcherUserContext.Provider value={{ researcher, setResearcher }}>
      {children}
    </ResearcherUserContext.Provider>
  );
}

export function useResearcherUser(): ResearcherUserContextValue {
  const ctx = useContext(ResearcherUserContext);
  if (!ctx) throw new Error("useResearcherUser must be used within ResearcherUserProvider");
  return ctx;
}
