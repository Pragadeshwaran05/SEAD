import type { Db } from "mongodb";

declare global {
  var _seadResearcherIndexesEnsured: boolean | undefined;
}

export async function ensureResearcherIndexes(db: Db): Promise<void> {
  if (global._seadResearcherIndexesEnsured) return;
  try {
    await Promise.all([
      db.collection("projects").createIndex({ ownerId: 1, updatedAt: -1 }),
      db.collection("projects").createIndex({ memberIds: 1 }),
      db.collection("papers").createIndex({ authorId: 1, updatedAt: -1 }),
      db.collection("datasets").createIndex({ ownerId: 1, updatedAt: -1 }),
      db.collection("datasets").createIndex({ visibility: 1 }),
      db.collection("research_submissions").createIndex({ researcherId: 1, updatedAt: -1 }),
      db.collection("collaboration_invitations").createIndex({ toUserId: 1, status: 1 }),
      db.collection("collaboration_invitations").createIndex({ teamId: 1 }),
      db.collection("reviewer_feedback").createIndex({ submissionId: 1, createdAt: -1 }),
      db.collection("mentor_messages").createIndex({ researcherId: 1, createdAt: 1 }),
      db.collection("researcher_profiles").createIndex({ userId: 1 }, { unique: true }),
      db.collection("notifications").createIndex({ userId: 1, createdAt: -1 }),
    ]);
    global._seadResearcherIndexesEnsured = true;
  } catch (err) {
    console.warn("Researcher index creation skipped:", err);
  }
}
