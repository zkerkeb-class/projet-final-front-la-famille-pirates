// NVD (National Vulnerability Database) API — free, no auth required
// https://nvd.nist.gov/developers/vulnerabilities

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ cveId: string }> }
) {
  const { cveId } = await params;

  try {
    const res = await fetch(
      `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(cveId)}`,
      {
        headers: { Accept: "application/json" },
        next: { revalidate: 86400 }, // cache 24h
      }
    );

    if (!res.ok) {
      return Response.json(
        { error: `NVD API error: ${res.status}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const vuln = data.vulnerabilities?.[0]?.cve;

    if (!vuln) {
      return Response.json({ error: "CVE not found in NVD" }, { status: 404 });
    }

    // Extract English description (longest one)
    const descriptions: { lang: string; value: string }[] =
      vuln.descriptions ?? [];
    const engDesc =
      descriptions
        .filter((d) => d.lang === "en")
        .sort((a, b) => b.value.length - a.value.length)[0]?.value ?? "";

    // CVSS v3.1 metrics
    const cvssV31 = vuln.metrics?.cvssMetricV31?.[0]?.cvssData;
    const cvssV30 = vuln.metrics?.cvssMetricV30?.[0]?.cvssData;
    const cvss = cvssV31 ?? cvssV30 ?? null;

    // CWE weakness
    const weaknesses: { description: { lang: string; value: string }[] }[] =
      vuln.weaknesses ?? [];
    const cwes = weaknesses
      .flatMap((w) => w.description)
      .filter((d) => d.lang === "en")
      .map((d) => d.value);

    // References
    const refs: { url: string; source?: string; tags?: string[] }[] =
      vuln.references ?? [];

    return Response.json({
      cveId: vuln.id,
      description: engDesc,
      cvss: cvss
        ? {
            score: cvss.baseScore,
            severity: cvss.baseSeverity,
            vector: cvss.attackVector,
            complexity: cvss.attackComplexity,
            privileges: cvss.privilegesRequired,
            userInteraction: cvss.userInteraction,
          }
        : null,
      cwes,
      published: vuln.published,
      lastModified: vuln.lastModified,
      references: refs.slice(0, 8).map((r) => ({ url: r.url, tags: r.tags })),
    });
  } catch (err: unknown) {
    const e = err as Error;
    return Response.json({ error: e.message }, { status: 500 });
  }
}
