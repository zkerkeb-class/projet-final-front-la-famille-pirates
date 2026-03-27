export interface Attack {
  _id: string;
  title: string;
  company: string;
  country: string;
  city?: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  attackType: "Ransomware" | "Data Breach" | "Phishing" | "DDoS" | "Supply Chain";
  industry?: string;
  summary: string;
  sourceUrl: string;
  publishedAt: string;
  createdAt: string;
  // CVE / NVD enrichment (optional — only present for admin-approved CVEs)
  cveId?: string;
  cvssScore?: number;
  cvssSeverity?: string;
  cvssVector?: string;
  cvssComplexity?: string;
  cvssPrivileges?: string;
  cwes?: string[];
  references?: { url: string; tags?: string[] }[];
}

export type AttackType = Attack["attackType"];

export const ATTACK_TYPES: AttackType[] = [
  "Ransomware",
  "Data Breach",
  "Phishing",
  "DDoS",
  "Supply Chain",
];

export interface AttackFilters {
  period: "24h" | "7d" | "30d" | "all";
  types: AttackType[];
  country: string;
}
