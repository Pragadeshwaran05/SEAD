"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AuthenticatedStudent } from "@/lib/student-types";

const StudentUserContext = createContext<AuthenticatedStudent | null>(null);

export function StudentUserProvider({
  student,
  children,
}: {
  student: AuthenticatedStudent;
  children: ReactNode;
}) {
  return (
    <StudentUserContext.Provider value={student}>
      {children}
    </StudentUserContext.Provider>
  );
}

export function useStudentUser(): AuthenticatedStudent {
  const user = useContext(StudentUserContext);
  if (!user) {
    throw new Error("useStudentUser must be used within a StudentUserProvider");
  }
  return user;
}
