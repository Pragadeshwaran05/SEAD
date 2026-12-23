import clientPromise from "@/lib/mongodb";
import { DEFAULT_RESEARCH_DOMAINS } from "@/lib/research-config";

/**
 * Loads active research domains from MongoDB (`research_domains` collection)
 * when configured by platform admins, falling back to the central platform config.
 */
export async function getConfiguredResearchDomains(): Promise<string[]> {
  try {
    const client = await clientPromise;
    const db = client.db("sead");
    const collections = await db
      .listCollections({ name: "research_domains" }, { nameOnly: true })
      .toArray();

    if (collections.length === 0) {
      return [...DEFAULT_RESEARCH_DOMAINS];
    }

    const docs = await db
      .collection("research_domains")
      .find({ isActive: { $ne: false } })
      .sort({ order: 1, name: 1 })
      .toArray();

    const domains = docs
      .map((doc) => (typeof doc.name === "string" ? doc.name.trim() : ""))
      .filter(Boolean);

    return domains.length > 0 ? domains : [...DEFAULT_RESEARCH_DOMAINS];
  } catch {
    return [...DEFAULT_RESEARCH_DOMAINS];
  }
}
