// CISA Known Exploited Vulnerabilities — public feed, no API key required
const CISA_KEV_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

// VULNERABILITY: No authentication check — any visitor can call this endpoint
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "60"), 200);
    const search = searchParams.get("q") || "";

    const res = await fetch(CISA_KEV_URL, {
      next: { revalidate: 3600 }, // cache 1 hour
    });

    if (!res.ok) {
      throw new Error(`CISA API responded with status ${res.status}`);
    }

    const data = await res.json();
    let vulns = data.vulnerabilities as CisaVuln[];

    // Most recent first
    vulns.sort(
      (a, b) =>
        new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
    );

    // Simple keyword filter
    if (search) {
      const q = search.toLowerCase();
      vulns = vulns.filter(
        (v) =>
          v.cveID?.toLowerCase().includes(q) ||
          v.vendorProject?.toLowerCase().includes(q) ||
          v.product?.toLowerCase().includes(q) ||
          v.vulnerabilityName?.toLowerCase().includes(q)
      );
    }

    return Response.json({
      vulnerabilities: vulns.slice(0, limit),
      total: data.count,
    });
  } catch (err: unknown) {
    const e = err as Error;
    return Response.json({ error: e.message }, { status: 500 });
  }
}

interface CisaVuln {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  knownRansomwareCampaignUse: string;
  notes: string;
}
