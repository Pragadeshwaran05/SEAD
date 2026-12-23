import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import { getExistingCollections, str, strOrNull } from "@/lib/admin-dashboard";
import { ROLE_LABELS, type AdminSearchResult } from "@/lib/admin-types";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim();

    if (query.length < 2) {
      return NextResponse.json({ success: true, results: [] });
    }

    const regex = new RegExp(escapeRegex(query), "i");
    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    const results: AdminSearchResult[] = [];

    const tasks: Array<Promise<void>> = [];

    if (existing.has("users")) {
      tasks.push(
        db
          .collection("users")
          .find(
            {
              $or: [
                { fullName: regex },
                { email: regex },
                { institution: regex },
                { role: regex },
              ],
            },
            { projection: { fullName: 1, email: 1, role: 1 } }
          )
          .limit(5)
          .toArray()
          .then((docs) => {
            for (const d of docs) {
              const role = str(d.role);
              results.push({
                id: `user-${d._id.toString()}`,
                type: "user",
                title: str(d.fullName) || str(d.email),
                subtitle: `${ROLE_LABELS[role] ?? role} · ${str(d.email)}`,
                href: `/admin/users?q=${encodeURIComponent(str(d.email) || str(d.fullName))}`,
              });
            }
          })
      );
    }

    if (existing.has("projects")) {
      tasks.push(
        db
          .collection("projects")
          .find(
            {
              $or: [
                { title: regex },
                { domain: regex },
                { researchDomain: regex },
                { status: regex },
              ],
            },
            { projection: { title: 1, domain: 1, researchDomain: 1, status: 1 } }
          )
          .limit(4)
          .toArray()
          .then((docs) => {
            for (const d of docs) {
              results.push({
                id: `project-${d._id.toString()}`,
                type: "project",
                title: str(d.title) || "Untitled Project",
                subtitle: `${str(d.domain) || str(d.researchDomain) || "Research"} · ${str(d.status) || "Ongoing"}`,
                href: `/admin/projects?q=${encodeURIComponent(str(d.title))}`,
              });
            }
          })
      );
    }

    if (existing.has("papers")) {
      tasks.push(
        db
          .collection("papers")
          .find(
            {
              $or: [{ title: regex }, { authors: regex }, { domain: regex }, { journal: regex }],
            },
            { projection: { title: 1, authors: 1, status: 1 } }
          )
          .limit(4)
          .toArray()
          .then((docs) => {
            for (const d of docs) {
              results.push({
                id: `paper-${d._id.toString()}`,
                type: "paper",
                title: str(d.title) || "Untitled Paper",
                subtitle: `${strOrNull(d.authors) ?? "Author"} · ${str(d.status) || "Submitted"}`,
                href: `/admin/papers?q=${encodeURIComponent(str(d.title))}`,
              });
            }
          })
      );
    }

    if (existing.has("research_submissions")) {
      tasks.push(
        db
          .collection("research_submissions")
          .find(
            {
              status: { $ne: "draft" },
              $or: [
                { projectTitle: regex },
                { researchDomain: regex },
                { referenceId: regex },
              ],
            },
            { projection: { projectTitle: 1, researchDomain: 1, referenceId: 1, status: 1 } }
          )
          .limit(4)
          .toArray()
          .then((docs) => {
            for (const d of docs) {
              results.push({
                id: `sub-${d._id.toString()}`,
                type: "submission",
                title: str(d.projectTitle) || "Research Submission",
                subtitle: `${strOrNull(d.referenceId) ?? str(d.researchDomain) ?? "Proposal"} · ${str(d.status)}`,
                href: `/admin/submissions/${d._id.toString()}?source=research_submission`,
              });
            }
          })
      );
    }

    if (existing.has("institutions")) {
      tasks.push(
        db
          .collection("institutions")
          .find(
            { $or: [{ name: regex }, { location: regex }] },
            { projection: { name: 1, location: 1 } }
          )
          .limit(3)
          .toArray()
          .then((docs) => {
            for (const d of docs) {
              results.push({
                id: `inst-${d._id.toString()}`,
                type: "institution",
                title: str(d.name),
                subtitle: strOrNull(d.location) ?? "Institution",
                href: `/admin/institutions?q=${encodeURIComponent(str(d.name))}`,
              });
            }
          })
      );
    }

    await Promise.all(tasks);

    return NextResponse.json({
      success: true,
      results: results.slice(0, 15),
    });
  } catch (error) {
    console.error("Admin search API error:", error);
    return NextResponse.json(
      { success: false, message: "Search failed." },
      { status: 500 }
    );
  }
}
