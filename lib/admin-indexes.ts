import type { Db } from "mongodb";

declare global {
  var _seadAdminIndexesEnsured: boolean | undefined;
}

export async function ensureAdminIndexes(db: Db): Promise<void> {
  if (global._seadAdminIndexesEnsured) return;

  try {
    await Promise.all([
      db.collection("users").createIndex({ role: 1, isActive: 1 }),
      db.collection("users").createIndex({ createdAt: -1 }),
      db.collection("users").createIndex({ institution: 1 }),
      db.collection("research_submissions").createIndex({ status: 1, submittedAt: -1 }),
      db.collection("research_submissions").createIndex({ submittedAt: -1 }),
      db.collection("projects").createIndex({ status: 1, updatedAt: -1 }),
      db.collection("papers").createIndex({ status: 1, submittedAt: -1 }),
      db.collection("papers").createIndex({ submissionId: 1 }),
      db.collection("institutions").createIndex({ normalizedName: 1 }),
      db.collection("reviewers").createIndex({ email: 1 }),
      db.collection("audit_logs").createIndex({ createdAt: -1 }),
      db.collection("audit_logs").createIndex({ entityId: 1, createdAt: -1 }),
      db.collection("notifications").createIndex({ audience: 1, createdAt: -1 }),
      db.collection("notifications").createIndex({ read: 1, createdAt: -1 }),
    ]);
    global._seadAdminIndexesEnsured = true;
  } catch (error) {
    console.warn("Admin index creation skipped:", error);
  }
}
