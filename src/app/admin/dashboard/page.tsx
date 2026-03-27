"use client";

import { useState, useEffect, useCallback } from "react";

// Country lookup with coordinates for the approval form
const COUNTRIES: { name: string; lat: number; lng: number }[] = [
  { name: "États-Unis", lat: 37.09, lng: -95.71 },
  { name: "Chine", lat: 35.86, lng: 104.19 },
  { name: "Russie", lat: 61.52, lng: 105.31 },
  { name: "Royaume-Uni", lat: 55.37, lng: -3.43 },
  { name: "Allemagne", lat: 51.16, lng: 10.45 },
  { name: "France", lat: 46.22, lng: 2.21 },
  { name: "Japon", lat: 36.20, lng: 138.25 },
  { name: "Corée du Sud", lat: 35.90, lng: 127.76 },
  { name: "Australie", lat: -25.27, lng: 133.77 },
  { name: "Canada", lat: 56.13, lng: -106.34 },
  { name: "Brésil", lat: -14.23, lng: -51.92 },
  { name: "Inde", lat: 20.59, lng: 78.96 },
  { name: "Pays-Bas", lat: 52.13, lng: 5.29 },
  { name: "Israël", lat: 31.04, lng: 34.85 },
  { name: "Ukraine", lat: 48.37, lng: 31.16 },
  { name: "Iran", lat: 32.42, lng: 53.68 },
  { name: "Italie", lat: 41.87, lng: 12.56 },
  { name: "Espagne", lat: 40.46, lng: -3.74 },
  { name: "Suède", lat: 60.12, lng: 18.64 },
  { name: "Singapour", lat: 1.35, lng: 103.81 },
];

const ATTACK_TYPES = [
  "Ransomware",
  "Data Breach",
  "Phishing",
  "DDoS",
  "Supply Chain",
];

interface CisaVuln {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  knownRansomwareCampaignUse: string;
  notes: string;
}

interface NvdDetail {
  cveId: string;
  description: string;
  cvss: {
    score: number;
    severity: string;
    vector: string;
    complexity: string;
    privileges: string;
    userInteraction: string;
  } | null;
  cwes: string[];
  published: string;
  lastModified: string;
  references: { url: string; tags?: string[] }[];
}

interface FormData {
  title: string;
  company: string;
  industry: string;
  country: string;
  city: string;
  lat: string;
  lng: string;
  attackType: string;
  summary: string;
  sourceUrl: string;
  publishedAt: string;
}

function guessAttackType(desc: string): string {
  const d = desc.toLowerCase();
  if (d.includes("ransomware")) return "Ransomware";
  if (d.includes("phish")) return "Phishing";
  if (d.includes("supply chain")) return "Supply Chain";
  if (d.includes("denial") || d.includes("ddos")) return "DDoS";
  return "Data Breach";
}

function getCisaUrl(cveID: string): string {
  return `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext=${cveID}`;
}

interface AttackRecord {
  _id: string;
  title: string;
  company: string;
  country: string;
  city?: string;
  attackType: string;
  industry?: string;
  summary: string;
  sourceUrl: string;
  publishedAt: string;
  coordinates: { lat: number; lng: number };
}

export default function DashboardPage() {
  const [username, setUsername] = useState("...");
  const [cves, setCves] = useState<CisaVuln[]>([]);
  const [filtered, setFiltered] = useState<CisaVuln[]>([]);
  const [selectedCve, setSelectedCve] = useState<CisaVuln | null>(null);
  const [nvdDetail, setNvdDetail] = useState<NvdDetail | null>(null);
  const [nvdLoading, setNvdLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [flashMsg, setFlashMsg] = useState("");
  const [approveStatus, setApproveStatus] = useState<{
    type: "success" | "error" | "";
    msg: string;
  }>({ type: "", msg: "" });
  const [formData, setFormData] = useState<FormData>({
    title: "",
    company: "",
    industry: "",
    country: "",
    city: "",
    lat: "",
    lng: "",
    attackType: "Data Breach",
    summary: "",
    sourceUrl: "",
    publishedAt: "",
  });

  // Attack management state
  const [view, setView] = useState<"cves" | "attacks">("cves");
  const [publishedAttacks, setPublishedAttacks] = useState<AttackRecord[]>([]);
  const [attacksLoading, setAttacksLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormData>({
    title: "", company: "", industry: "", country: "", city: "",
    lat: "", lng: "", attackType: "Data Breach", summary: "", sourceUrl: "", publishedAt: "",
  });

  // VULNERABILITY: Auth check is client-side only — can be bypassed with devtools
  // VULNERABILITY: Cookie has no HttpOnly so JS can read it
  // VULNERABILITY: Session is just base64(username) — no server-side validation
  useEffect(() => {
    const getCookie = (name: string) =>
      document.cookie
        .split("; ")
        .find((r) => r.startsWith(name + "="))
        ?.split("=")[1];

    const session = getCookie("admin_session");
    if (!session) {
      window.location.href = "/admin/login";
      return;
    }

    try {
      // VULNERABILITY: Decoded cookie value rendered via dangerouslySetInnerHTML below
      // Crafting: btoa('<img src=x onerror=alert(1)>') → set as admin_session cookie
      setUsername(atob(session));
    } catch {
      setUsername(session);
    }

    // VULNERABILITY: URL parameter reflected as raw HTML (Reflected XSS)
    // PoC: /admin/dashboard?msg=<img src=x onerror=alert(document.cookie)>
    const params = new URLSearchParams(window.location.search);
    setFlashMsg(params.get("msg") || "");

    fetchCves();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchCves = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/cves?limit=60");
      const data = await res.json();
      setCves(data.vulnerabilities || []);
      setFiltered(data.vulnerabilities || []);
    } catch {
      setFiltered([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = useCallback(
    (q: string) => {
      setSearch(q);
      if (!q.trim()) {
        setFiltered(cves);
        return;
      }
      const lower = q.toLowerCase();
      setFiltered(
        cves.filter(
          (v) =>
            v.cveID.toLowerCase().includes(lower) ||
            v.vendorProject.toLowerCase().includes(lower) ||
            v.product.toLowerCase().includes(lower)
        )
      );
    },
    [cves]
  );

  const handleSelectCve = async (cve: CisaVuln) => {
    setSelectedCve(cve);
    setNvdDetail(null);
    setApproveStatus({ type: "", msg: "" });
    const notesUrl = cve.notes?.startsWith("http") ? cve.notes.split(";")[0].trim() : getCisaUrl(cve.cveID);
    setFormData({
      title: cve.vulnerabilityName,
      company: cve.vendorProject,
      industry: cve.product,
      country: "",
      city: "",
      lat: "",
      lng: "",
      attackType: guessAttackType(cve.shortDescription + " " + cve.knownRansomwareCampaignUse),
      summary: cve.shortDescription,
      sourceUrl: notesUrl,
      publishedAt: cve.dateAdded,
    });

    // Fetch enriched details from NVD
    setNvdLoading(true);
    try {
      const res = await fetch(`/api/admin/cves/${encodeURIComponent(cve.cveID)}`);
      if (res.ok) {
        const detail: NvdDetail = await res.json();
        setNvdDetail(detail);
        // Use the longer NVD description in the form if available
        if (detail.description && detail.description.length > cve.shortDescription.length) {
          setFormData((prev) => ({ ...prev, summary: detail.description }));
        }
      }
    } catch {
      // NVD unavailable — keep CISA description
    } finally {
      setNvdLoading(false);
    }
  };

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.value;
    const country = COUNTRIES.find((c) => c.name === name);
    setFormData((prev) => ({
      ...prev,
      country: name,
      lat: country ? String(country.lat) : prev.lat,
      lng: country ? String(country.lng) : prev.lng,
    }));
  };

  const handleApprove = async () => {
    setApproveStatus({ type: "", msg: "" });
    try {
      const res = await fetch("/api/admin/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          // Include NVD enrichment data if available
          cveId: selectedCve?.cveID,
          cvssScore: nvdDetail?.cvss?.score,
          cvssSeverity: nvdDetail?.cvss?.severity,
          cvssVector: nvdDetail?.cvss?.vector,
          cvssComplexity: nvdDetail?.cvss?.complexity,
          cvssPrivileges: nvdDetail?.cvss?.privileges,
          cwes: nvdDetail?.cwes ?? [],
          references: nvdDetail?.references ?? [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApproveStatus({ type: "error", msg: data.error || "Erreur" });
        return;
      }
      setApproveStatus({
        type: "success",
        msg: `✓ Approuvé et publié sur la carte (ID: ${data.attackId})`,
      });
      setSelectedCve(null);
    } catch (err: unknown) {
      setApproveStatus({
        type: "error",
        msg: (err as Error).message,
      });
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };

  const fetchAttacks = async () => {
    setAttacksLoading(true);
    try {
      const res = await fetch("/api/admin/attacks");
      if (res.ok) setPublishedAttacks(await res.json());
    } catch {
      setPublishedAttacks([]);
    } finally {
      setAttacksLoading(false);
    }
  };

  const handleDeleteAttack = async (id: string) => {
    if (!confirm("Supprimer cette attaque définitivement ?")) return;
    const res = await fetch(`/api/admin/attacks/${id}`, { method: "DELETE" });
    if (res.ok) setPublishedAttacks((prev) => prev.filter((a) => a._id !== id));
  };

  const handleStartEdit = (attack: AttackRecord) => {
    setEditingId(attack._id);
    setEditForm({
      title: attack.title,
      company: attack.company,
      industry: attack.industry || "",
      country: attack.country,
      city: attack.city || "",
      lat: String(attack.coordinates.lat),
      lng: String(attack.coordinates.lng),
      attackType: attack.attackType,
      summary: attack.summary,
      sourceUrl: attack.sourceUrl,
      publishedAt: attack.publishedAt?.slice(0, 10) || "",
    });
  };

  const handleEditCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.value;
    const country = COUNTRIES.find((c) => c.name === name);
    setEditForm((prev) => ({
      ...prev,
      country: name,
      lat: country ? String(country.lat) : prev.lat,
      lng: country ? String(country.lng) : prev.lng,
    }));
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    const res = await fetch(`/api/admin/attacks/${editingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    if (res.ok) { setEditingId(null); fetchAttacks(); }
  };

  const tdStyle: React.CSSProperties = {
    padding: "4px 6px",
    fontSize: "12px",
    verticalAlign: "middle",
  };
  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "3px 5px",
    border: "1px solid #aaa",
    fontSize: "12px",
    boxSizing: "border-box",
    color: "#000",
    background: "#fff",
  };
  const labelStyle: React.CSSProperties = {
    fontSize: "12px",
    fontWeight: "bold",
    color: "#000",
  };

  return (
    <div style={{ fontFamily: "Arial, sans-serif", margin: 0, padding: 0, background: "#e8e8e8", minHeight: "100vh", color: "#000" }}>

      {/* Header */}
      <div style={{ background: "#1a3d6e", color: "white", padding: "8px 14px", borderBottom: "3px solid #ffa500" }}>
        <table width="100%" cellPadding={0} cellSpacing={0}>
          <tbody>
            <tr>
              <td>
                <span style={{ fontWeight: "bold", fontSize: "15px" }}>
                  🛡 CYBERATLAS — PANNEAU D&apos;ADMINISTRATION
                </span>
              </td>
              <td style={{ textAlign: "right", fontSize: "12px" }}>
                {/* VULNERABILITY: username from cookie decoded via atob() — XSS via cookie */}
                <span dangerouslySetInnerHTML={{ __html: `Connecté : <b>${username}</b>` }} />
                {" | "}
                <button
                  onClick={handleLogout}
                  style={{ background: "#c0392b", color: "white", border: "none", padding: "3px 10px", cursor: "pointer", fontSize: "12px" }}
                >
                  Déconnexion
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Flash message — VULNERABILITY: Reflected XSS via ?msg= parameter */}
      {flashMsg && (
        <div
          style={{ background: "#fffacd", border: "1px solid #ccc", padding: "6px 14px", fontSize: "13px" }}
          dangerouslySetInnerHTML={{ __html: flashMsg }}
        />
      )}

      {/* Sub-header with tabs */}
      <div style={{ background: "#d0d8e8", borderBottom: "1px solid #aab", padding: "5px 14px", fontSize: "12px", color: "#000", display: "flex", alignItems: "center", gap: "8px" }}>
        <button
          onClick={() => setView("cves")}
          style={{ background: view === "cves" ? "#1a3d6e" : "#b0b8c8", color: view === "cves" ? "white" : "#000", border: "none", padding: "3px 12px", fontSize: "12px", cursor: "pointer" }}
        >
          Modération CVE
        </button>
        <button
          onClick={() => { setView("attacks"); fetchAttacks(); }}
          style={{ background: view === "attacks" ? "#1a3d6e" : "#b0b8c8", color: view === "attacks" ? "white" : "#000", border: "none", padding: "3px 12px", fontSize: "12px", cursor: "pointer" }}
        >
          Gestion des attaques
        </button>
        <a href="/" style={{ marginLeft: "auto", color: "#1a3d6e" }} target="_blank" rel="noreferrer">
          ← Voir le site public
        </a>
      </div>

      {/* Main layout — CVE review */}
      <div style={{ display: view === "cves" ? "flex" : "none", height: "calc(100vh - 82px)", overflow: "hidden" }}>

        {/* Left panel — CVE list */}
        <div style={{ width: "380px", minWidth: "320px", borderRight: "1px solid #bbb", background: "#fff", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "8px", borderBottom: "1px solid #ccc", background: "#f0f0f0" }}>
            <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: "5px" }}>
              Vulnérabilités récentes (CISA KEV)
            </div>
            <input
              type="text"
              placeholder="Rechercher CVE, vendor, produit..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              style={{ ...inputStyle, marginBottom: "4px" }}
            />
            <div style={{ fontSize: "11px", color: "#111" }}>
              {filtered.length} résultat(s) — source : cisa.gov
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto" }}>
            {loading ? (
              <div style={{ padding: "20px", textAlign: "center", fontSize: "13px", color: "#111" }}>
                Chargement des données CISA...
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: "20px", fontSize: "13px", color: "#111" }}>
                Aucun résultat
              </div>
            ) : (
              <table width="100%" cellSpacing={0} cellPadding={0} style={{ borderCollapse: "collapse" }}>
                <tbody>
                  {filtered.map((cve) => {
                    const isSelected = selectedCve?.cveID === cve.cveID;
                    return (
                      <tr
                        key={cve.cveID}
                        onClick={() => handleSelectCve(cve)}
                        style={{
                          background: isSelected ? "#cfe0ff" : "white",
                          borderBottom: "1px solid #e0e0e0",
                          cursor: "pointer",
                        }}
                      >
                        <td style={{ padding: "7px 8px" }}>
                          <div style={{ fontFamily: "monospace", fontSize: "11px", color: "#c00", fontWeight: "bold" }}>
                            {cve.cveID}
                          </div>
                          <div style={{ fontSize: "12px", color: "#222", marginTop: "1px" }}>
                            {cve.vendorProject} — {cve.product}
                          </div>
                          <div style={{ fontSize: "10px", color: "#333", marginTop: "1px" }}>
                            Ajouté : {cve.dateAdded}
                            {cve.knownRansomwareCampaignUse === "Known" && (
                              <span style={{ marginLeft: "6px", background: "#ff1744", color: "white", padding: "1px 4px", fontSize: "9px" }}>
                                RANSOMWARE
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right panel — Detail + Approval form */}
        <div style={{ flex: 1, overflowY: "auto", padding: "14px 18px", background: "#fafafa" }}>
          {!selectedCve ? (
            <div style={{ textAlign: "center", paddingTop: "60px", color: "#111", fontSize: "13px" }}>
              ← Sélectionner une vulnérabilité dans la liste pour la valider
              <br /><br />
              {approveStatus.type === "success" && (
                <div style={{ background: "#e0ffe0", border: "1px solid #0a0", padding: "10px", color: "#060", fontSize: "13px", display: "inline-block" }}>
                  {approveStatus.msg}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div style={{ borderBottom: "2px solid #1a3d6e", paddingBottom: "8px", marginBottom: "14px" }}>
                <span style={{ fontFamily: "monospace", fontSize: "14px", color: "#c00", fontWeight: "bold" }}>
                  {selectedCve.cveID}
                </span>
                <span style={{ marginLeft: "12px", fontSize: "13px", color: "#000" }}>
                  {selectedCve.vendorProject}
                </span>
              </div>

              <div style={{ background: "#fffff0", border: "1px solid #ddd", padding: "8px 10px", marginBottom: "8px", fontSize: "12px", color: "#000" }}>
                <b>Description CISA :</b> {selectedCve.shortDescription}
              </div>

              {/* NVD enriched info */}
              {nvdLoading && (
                <div style={{ padding: "6px 10px", background: "#f0f4ff", border: "1px solid #aac", fontSize: "12px", color: "#333", marginBottom: "8px" }}>
                  ⏳ Chargement des données NVD...
                </div>
              )}
              {nvdDetail && !nvdLoading && (
                <div style={{ background: "#f0f8ff", border: "1px solid #99c", padding: "10px", marginBottom: "10px", fontSize: "12px" }}>
                  <div style={{ fontWeight: "bold", marginBottom: "6px", color: "#1a3d6e" }}>
                    📊 Données NVD enrichies
                  </div>
                  {nvdDetail.cvss && (
                    <div style={{ marginBottom: "6px" }}>
                      <span style={{
                        background: nvdDetail.cvss.score >= 9 ? "#c00" : nvdDetail.cvss.score >= 7 ? "#e64" : nvdDetail.cvss.score >= 4 ? "#fa0" : "#090",
                        color: "white", padding: "2px 7px", fontWeight: "bold", fontSize: "13px", marginRight: "8px"
                      }}>
                        CVSS {nvdDetail.cvss.score} — {nvdDetail.cvss.severity}
                      </span>
                      <span style={{ color: "#444", fontSize: "11px" }}>
                        Vecteur: {nvdDetail.cvss.vector} | Complexité: {nvdDetail.cvss.complexity} | Privs: {nvdDetail.cvss.privileges}
                      </span>
                    </div>
                  )}
                  {nvdDetail.cwes.length > 0 && (
                    <div style={{ marginBottom: "6px", color: "#333" }}>
                      <b>CWE :</b> {nvdDetail.cwes.join(", ")}
                    </div>
                  )}
                  <div style={{ marginBottom: "6px", color: "#000", lineHeight: "1.5" }}>
                    <b>Description complète :</b><br />
                    {nvdDetail.description}
                  </div>
                  {nvdDetail.references.length > 0 && (
                    <div>
                      <b>Références :</b>{" "}
                      {nvdDetail.references.slice(0, 4).map((r, i) => (
                        <a key={i} href={r.url} target="_blank" rel="noreferrer"
                          style={{ color: "#00c", marginRight: "8px", fontSize: "11px" }}>
                          [{i + 1}]
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Approval form */}
              <div style={{ background: "white", border: "1px solid #ccc", padding: "12px" }}>
                <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: "10px", color: "#1a3d6e" }}>
                  Formulaire de validation — publication sur la carte
                </div>

                <table width="100%" cellSpacing={4} cellPadding={2}>
                  <tbody>
                    <tr>
                      <td width="120" style={tdStyle}><label style={labelStyle}>Titre *</label></td>
                      <td style={tdStyle}>
                        <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} style={inputStyle} />
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Entreprise *</label></td>
                      <td style={tdStyle}>
                        <input type="text" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} style={inputStyle} />
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Secteur</label></td>
                      <td style={tdStyle}>
                        <input type="text" value={formData.industry} onChange={(e) => setFormData({ ...formData, industry: e.target.value })} style={inputStyle} placeholder="ex: Technology, Finance..." />
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Type d&apos;attaque *</label></td>
                      <td style={tdStyle}>
                        <select value={formData.attackType} onChange={(e) => setFormData({ ...formData, attackType: e.target.value })} style={inputStyle}>
                          {ATTACK_TYPES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2}><hr style={{ border: "none", borderTop: "1px solid #eee", margin: "4px 0" }} /></td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Pays *</label></td>
                      <td style={tdStyle}>
                        <select value={formData.country} onChange={handleCountryChange} style={inputStyle}>
                          <option value="">-- Sélectionner --</option>
                          {COUNTRIES.map((c) => (
                            <option key={c.name} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Ville</label></td>
                      <td style={tdStyle}>
                        <input type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} style={inputStyle} placeholder="optionnel" />
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Latitude</label></td>
                      <td style={tdStyle}>
                        <input type="number" step="any" value={formData.lat} onChange={(e) => setFormData({ ...formData, lat: e.target.value })} style={{ ...inputStyle, width: "120px" }} />
                        <span style={{ fontSize: "11px", color: "#333", marginLeft: "8px" }}>auto-rempli si pays sélectionné</span>
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Longitude</label></td>
                      <td style={tdStyle}>
                        <input type="number" step="any" value={formData.lng} onChange={(e) => setFormData({ ...formData, lng: e.target.value })} style={{ ...inputStyle, width: "120px" }} />
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2}><hr style={{ border: "none", borderTop: "1px solid #eee", margin: "4px 0" }} /></td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Résumé *</label></td>
                      <td style={tdStyle}>
                        <textarea
                          value={formData.summary}
                          onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                          rows={4}
                          style={{ ...inputStyle, resize: "vertical" }}
                        />
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Source URL *</label></td>
                      <td style={tdStyle}>
                        <input type="text" value={formData.sourceUrl} onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })} style={inputStyle} />
                      </td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><label style={labelStyle}>Date publication</label></td>
                      <td style={tdStyle}>
                        <input type="date" value={formData.publishedAt} onChange={(e) => setFormData({ ...formData, publishedAt: e.target.value })} style={{ ...inputStyle, width: "160px" }} />
                      </td>
                    </tr>
                    <tr>
                      <td />
                      <td style={{ paddingTop: "12px" }}>
                        <button
                          onClick={handleApprove}
                          style={{ background: "#1a7a1a", color: "white", border: "1px solid #145214", padding: "6px 20px", fontSize: "13px", cursor: "pointer", marginRight: "8px" }}
                        >
                          ✓ Approuver et publier
                        </button>
                        <button
                          onClick={() => setSelectedCve(null)}
                          style={{ background: "#aaa", color: "white", border: "1px solid #888", padding: "6px 14px", fontSize: "13px", cursor: "pointer" }}
                        >
                          Annuler
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {approveStatus.type && (
                  <div style={{
                    marginTop: "10px",
                    padding: "8px 10px",
                    background: approveStatus.type === "success" ? "#e0ffe0" : "#ffe0e0",
                    border: `1px solid ${approveStatus.type === "success" ? "#0a0" : "#c00"}`,
                    fontSize: "12px",
                    color: approveStatus.type === "success" ? "#060" : "#c00",
                  }}>
                    {approveStatus.msg}
                  </div>
                )}
              </div>

              {/* Raw CVE data — VULNERABILITY: information disclosure */}
              <details style={{ marginTop: "12px" }}>
                <summary style={{ fontSize: "12px", color: "#333", cursor: "pointer" }}>
                  Données brutes CISA (debug)
                </summary>
                <pre style={{ background: "#f0f0f0", border: "1px solid #ccc", padding: "8px", fontSize: "11px", overflowX: "auto", marginTop: "4px" }}>
                  {JSON.stringify(selectedCve, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>

      {/* Attack management — CRUD panel */}
      {view === "attacks" && (
        <div style={{ padding: "14px 18px", overflowY: "auto", height: "calc(100vh - 82px)", background: "#fafafa" }}>
          <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: "12px", color: "#1a3d6e" }}>
            Attaques publiées — {publishedAttacks.length} entrée(s)
          </div>

          {/* Inline edit form */}
          {editingId && (
            <div style={{ background: "white", border: "2px solid #1a3d6e", padding: "12px", marginBottom: "14px" }}>
              <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: "8px", color: "#1a3d6e" }}>
                Modifier l&apos;attaque
              </div>
              <table width="100%" cellSpacing={4} cellPadding={2}>
                <tbody>
                  <tr>
                    <td width="120" style={tdStyle}><label style={labelStyle}>Titre</label></td>
                    <td style={tdStyle}><input type="text" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} style={inputStyle} /></td>
                  </tr>
                  <tr>
                    <td style={tdStyle}><label style={labelStyle}>Entreprise</label></td>
                    <td style={tdStyle}><input type="text" value={editForm.company} onChange={(e) => setEditForm({ ...editForm, company: e.target.value })} style={inputStyle} /></td>
                  </tr>
                  <tr>
                    <td style={tdStyle}><label style={labelStyle}>Type</label></td>
                    <td style={tdStyle}>
                      <select value={editForm.attackType} onChange={(e) => setEditForm({ ...editForm, attackType: e.target.value })} style={inputStyle}>
                        {ATTACK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td style={tdStyle}><label style={labelStyle}>Pays</label></td>
                    <td style={tdStyle}>
                      <select value={editForm.country} onChange={handleEditCountryChange} style={inputStyle}>
                        <option value="">-- Sélectionner --</option>
                        {COUNTRIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td style={tdStyle}><label style={labelStyle}>Résumé</label></td>
                    <td style={tdStyle}><textarea value={editForm.summary} onChange={(e) => setEditForm({ ...editForm, summary: e.target.value })} rows={3} style={{ ...inputStyle, resize: "vertical" }} /></td>
                  </tr>
                  <tr>
                    <td style={tdStyle}><label style={labelStyle}>Source URL</label></td>
                    <td style={tdStyle}><input type="text" value={editForm.sourceUrl} onChange={(e) => setEditForm({ ...editForm, sourceUrl: e.target.value })} style={inputStyle} /></td>
                  </tr>
                  <tr>
                    <td />
                    <td style={{ paddingTop: "10px" }}>
                      <button onClick={handleSaveEdit} style={{ background: "#1a7a1a", color: "white", border: "1px solid #145214", padding: "5px 18px", fontSize: "12px", cursor: "pointer", marginRight: "8px" }}>
                        ✓ Sauvegarder
                      </button>
                      <button onClick={() => setEditingId(null)} style={{ background: "#aaa", color: "white", border: "none", padding: "5px 12px", fontSize: "12px", cursor: "pointer" }}>
                        Annuler
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Attacks table */}
          {attacksLoading ? (
            <div style={{ fontSize: "13px", color: "#666", padding: "20px" }}>Chargement...</div>
          ) : publishedAttacks.length === 0 ? (
            <div style={{ fontSize: "13px", color: "#666", padding: "20px" }}>Aucune attaque publiée.</div>
          ) : (
            <table width="100%" cellSpacing={0} cellPadding={0} style={{ borderCollapse: "collapse", background: "white", border: "1px solid #ccc", fontSize: "12px" }}>
              <thead>
                <tr style={{ background: "#1a3d6e", color: "white" }}>
                  <th style={{ padding: "6px 10px", textAlign: "left" }}>Titre</th>
                  <th style={{ padding: "6px 10px", textAlign: "left" }}>Entreprise</th>
                  <th style={{ padding: "6px 10px", textAlign: "left" }}>Pays</th>
                  <th style={{ padding: "6px 10px", textAlign: "left" }}>Type</th>
                  <th style={{ padding: "6px 10px", textAlign: "left" }}>Date</th>
                  <th style={{ padding: "6px 10px", textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {publishedAttacks.map((attack, i) => (
                  <tr key={attack._id} style={{ borderBottom: "1px solid #e0e0e0", background: editingId === attack._id ? "#cfe0ff" : i % 2 === 0 ? "#fff" : "#f8f8f8" }}>
                    <td style={{ padding: "6px 10px" }}>{attack.title}</td>
                    <td style={{ padding: "6px 10px" }}>{attack.company}</td>
                    <td style={{ padding: "6px 10px" }}>{attack.country}</td>
                    <td style={{ padding: "6px 10px" }}>{attack.attackType}</td>
                    <td style={{ padding: "6px 10px" }}>{attack.publishedAt?.slice(0, 10)}</td>
                    <td style={{ padding: "6px 10px", textAlign: "center", whiteSpace: "nowrap" }}>
                      <button
                        onClick={() => handleStartEdit(attack)}
                        style={{ background: "#1a3d6e", color: "white", border: "none", padding: "3px 10px", fontSize: "11px", cursor: "pointer", marginRight: "6px" }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => handleDeleteAttack(attack._id)}
                        style={{ background: "#c0392b", color: "white", border: "none", padding: "3px 10px", fontSize: "11px", cursor: "pointer" }}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Footer */}
      <div style={{ background: "#1a3d6e", color: "#aac", fontSize: "10px", textAlign: "center", padding: "4px" }}>
        CyberAtlas Admin — DEBUG BUILD — Ne pas déployer en production
      </div>
    </div>
  );
}
