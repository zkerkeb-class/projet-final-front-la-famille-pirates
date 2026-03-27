import mongoose, { Schema, type Document } from "mongoose";

export interface IAttack extends Document {
  title: string;
  company: string;
  country: string;
  city?: string;
  coordinates: { lat: number; lng: number };
  attackType: string;
  industry?: string;
  summary: string;
  sourceUrl: string;
  publishedAt: Date;
  createdAt: Date;
  cveId?: string;
  cvssScore?: number;
  cvssSeverity?: string;
  cvssVector?: string;
  cvssComplexity?: string;
  cvssPrivileges?: string;
  cwes?: string[];
  references?: { url: string; tags?: string[] }[];
}

const AttackSchema = new Schema<IAttack>(
  {
    title: { type: String, required: true },
    company: { type: String, required: true },
    country: { type: String, required: true },
    city: { type: String },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    attackType: {
      type: String,
      required: true,
      enum: ["Ransomware", "Data Breach", "Phishing", "DDoS", "Supply Chain"],
    },
    industry: { type: String },
    summary: { type: String, required: true },
    sourceUrl: { type: String, required: true },
    publishedAt: { type: Date, required: true },
    // CVE / NVD enrichment fields (optional)
    cveId: { type: String },
    cvssScore: { type: Number },
    cvssSeverity: { type: String },
    cvssVector: { type: String },
    cvssComplexity: { type: String },
    cvssPrivileges: { type: String },
    cwes: [{ type: String }],
    references: [{ url: { type: String }, tags: [{ type: String }] }],
  },
  { timestamps: true }
);

AttackSchema.index({ publishedAt: -1 });
AttackSchema.index({ attackType: 1 });
AttackSchema.index({ country: 1 });

export default mongoose.models.Attack ||
  mongoose.model<IAttack>("Attack", AttackSchema);
