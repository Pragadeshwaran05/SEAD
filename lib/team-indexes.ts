import crypto from "crypto";
import type { ClientSession, Db, MongoClient } from "mongodb";

let indexesEnsured = false;

export async function ensureTeamIndexes(db: Db): Promise<void> {
  if (indexesEnsured) return;
  try {
    await Promise.all([
      db
        .collection("teams")
        .createIndex({ teamCode: 1 }, { unique: true, sparse: true }),
      db
        .collection("team_members")
        .createIndex({ teamId: 1, email: 1 }, { unique: true }),
      db.collection("team_members").createIndex({ teamId: 1, userId: 1 }),
      db
        .collection("team_join_requests")
        .createIndex({ teamId: 1, userId: 1, status: 1 }),
      db
        .collection("team_invitations")
        .createIndex({ invitationCodeHash: 1 }, { unique: true }),
    ]);
    indexesEnsured = true;
  } catch (err) {
    // Non-fatal if duplicate legacy data exists before cleanup; log and continue
    console.warn("ensureTeamIndexes warning:", err);
  }
}

export function generateTeamCode(): string {
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TEAM-${randomPart}`;
}

export function generateInvitationCode(): string {
  const partA = crypto.randomBytes(2).toString("hex").toUpperCase();
  const partB = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `SEAD-${partA}-${partB}`;
}

export function hashInvitationCode(rawCode: string): string {
  return crypto
    .createHash("sha256")
    .update(rawCode.trim().toUpperCase())
    .digest("hex");
}

export async function runWithTransaction<T>(
  client: MongoClient,
  work: (session: ClientSession | undefined) => Promise<T>
): Promise<T> {
  const session = client.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "";
    const isUnsupportedStandalone =
      message.includes("Transaction numbers are only allowed") ||
      message.includes("replica set");
    if (isUnsupportedStandalone) {
      return work(undefined);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
