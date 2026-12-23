"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { AuthenticatedAdmin } from "@/lib/admin-types";

interface AdminUserContextValue {
  admin: AuthenticatedAdmin;
  setAdmin: (next: AuthenticatedAdmin) => void;
}

const AdminUserContext = createContext<AdminUserContextValue | null>(null);

export function AdminUserProvider({
  initialAdmin,
  children,
}: {
  initialAdmin: AuthenticatedAdmin;
  children: ReactNode;
}) {
  const [admin, setAdmin] = useState<AuthenticatedAdmin>(initialAdmin);
  return (
    <AdminUserContext.Provider value={{ admin, setAdmin }}>
      {children}
    </AdminUserContext.Provider>
  );
}

export function useAdminUser(): AdminUserContextValue {
  const ctx = useContext(AdminUserContext);
  if (!ctx) {
    throw new Error("useAdminUser must be used within AdminUserProvider");
  }
  return ctx;
}
