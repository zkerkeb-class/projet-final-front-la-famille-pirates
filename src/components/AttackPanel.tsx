"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { Attack } from "@/types/attack";

interface AttackPanelProps {
  attack: Attack | null;
  onClose: () => void;
}

const TYPE_COLORS: Record<string, string> = {
  Ransomware: "bg-red-500/20 text-red-400 border-red-500/30",
  "Data Breach": "bg-orange-500/20 text-orange-400 border-orange-500/30",
  Phishing: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  DDoS: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  "Supply Chain": "bg-purple-500/20 text-purple-400 border-purple-500/30",
};

export default function AttackPanel({ attack, onClose }: AttackPanelProps) {
  return (
    <AnimatePresence>
      {attack && (
        <>
          {/* Mobile: bottom sheet, Desktop: right panel */}
          <motion.div
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[420px] z-50
                       hidden sm:flex flex-col
                       bg-[#161622]/95 backdrop-blur-xl border-l border-white/10"
          >
            <PanelContent attack={attack} onClose={onClose} />
          </motion.div>

          {/* Mobile bottom sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed left-0 right-0 bottom-0 z-50 max-h-[70vh]
                       sm:hidden flex flex-col
                       bg-[#161622]/95 backdrop-blur-xl border-t border-white/10
                       rounded-t-2xl overflow-auto"
          >
            <PanelContent attack={attack} onClose={onClose} />
          </motion.div>

          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/30 sm:hidden"
          />
        </>
      )}
    </AnimatePresence>
  );
}

const CVSS_SEVERITY_STYLES: Record<string, string> = {
  CRITICAL: "bg-red-600 text-white",
  HIGH: "bg-red-500/80 text-white",
  MEDIUM: "bg-orange-500/80 text-white",
  LOW: "bg-yellow-500/80 text-black",
  NONE: "bg-gray-500/80 text-white",
};

function CvssMeter({ score }: { score: number }) {
  const pct = (score / 10) * 100;
  const color =
    score >= 9 ? "#ef4444" : score >= 7 ? "#f97316" : score >= 4 ? "#eab308" : "#22c55e";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <span className="text-xs font-bold" style={{ color }}>
        {score.toFixed(1)}
      </span>
    </div>
  );
}

function PanelContent({
  attack,
  onClose,
}: {
  attack: Attack;
  onClose: () => void;
}) {
  const date = new Date(attack.publishedAt).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const hasCvss = attack.cvssScore !== undefined && attack.cvssScore !== null;
  const hasCwe = attack.cwes && attack.cwes.length > 0;
  const hasRefs = attack.references && attack.references.length > 0;
  const severityKey = (attack.cvssSeverity ?? "").toUpperCase();

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 pr-4">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span
              className={`inline-block px-3 py-1 text-xs font-medium rounded-full border ${
                TYPE_COLORS[attack.attackType] || ""
              }`}
            >
              {attack.attackType}
            </span>
            {attack.cveId && (
              <span className="inline-block px-2 py-1 text-xs font-mono rounded bg-white/5 text-gray-400 border border-white/10">
                {attack.cveId}
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold text-white leading-tight">
            {attack.title}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors text-gray-400 hover:text-white shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* CVSS block */}
      {hasCvss && (
        <div className="mb-4 p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">CVSS Score</span>
            {attack.cvssSeverity && (
              <span className={`px-2 py-0.5 text-xs font-bold rounded ${CVSS_SEVERITY_STYLES[severityKey] || "bg-gray-500 text-white"}`}>
                {attack.cvssSeverity}
              </span>
            )}
          </div>
          <CvssMeter score={attack.cvssScore!} />
          <div className="grid grid-cols-3 gap-2 pt-1">
            {attack.cvssVector && (
              <div className="text-center">
                <p className="text-gray-500 text-[10px] uppercase">Vecteur</p>
                <p className="text-gray-300 text-xs font-medium">{attack.cvssVector}</p>
              </div>
            )}
            {attack.cvssComplexity && (
              <div className="text-center">
                <p className="text-gray-500 text-[10px] uppercase">Complexité</p>
                <p className="text-gray-300 text-xs font-medium">{attack.cvssComplexity}</p>
              </div>
            )}
            {attack.cvssPrivileges && (
              <div className="text-center">
                <p className="text-gray-500 text-[10px] uppercase">Privilèges</p>
                <p className="text-gray-300 text-xs font-medium">{attack.cvssPrivileges}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CWE */}
      {hasCwe && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {attack.cwes!.map((cwe, i) => (
            <span key={i} className="px-2 py-0.5 text-xs rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono">
              {cwe}
            </span>
          ))}
        </div>
      )}

      {/* Details */}
      <div className="space-y-3 text-sm">
        <InfoRow label="Entreprise" value={attack.company} />
        <InfoRow
          label="Localisation"
          value={`${attack.city ? attack.city + ", " : ""}${attack.country}`}
        />
        <InfoRow label="Date" value={date} />
        {attack.industry && <InfoRow label="Secteur" value={attack.industry} />}
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-white/10">
        <p className="text-gray-400 font-medium mb-2 text-sm">Description</p>
        <p className="text-gray-200 leading-relaxed text-sm">{attack.summary}</p>
      </div>

      {/* References */}
      {hasRefs && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="text-gray-400 font-medium mb-2 text-sm">Références</p>
          <div className="space-y-1.5">
            {attack.references!.slice(0, 5).map((ref, i) => (
              <a
                key={i}
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 text-xs text-cyan-400/80 hover:text-cyan-400 transition-colors break-all"
              >
                <span className="shrink-0 mt-0.5">↗</span>
                <span className="truncate">{ref.url.replace(/^https?:\/\//, "")}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Source */}
      <a
        href={attack.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 mt-5 px-4 py-2 rounded-lg
                   bg-cyan-500/10 text-cyan-400 border border-cyan-500/20
                   hover:bg-cyan-500/20 transition-colors text-sm"
      >
        Voir la source
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          <polyline points="15 3 21 3 21 9" />
          <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
      </a>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="text-gray-500 font-medium w-24 shrink-0">{label}</span>
      <span className="text-gray-200">{value}</span>
    </div>
  );
}
