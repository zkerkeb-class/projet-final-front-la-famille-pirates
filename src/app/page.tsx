"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Globe from "@/components/Globe";
import AttackPanel from "@/components/AttackPanel";
import Filters from "@/components/Filters";
import Header from "@/components/Header";
import type { Attack, AttackFilters } from "@/types/attack";

export default function Home() {
  const [attacks, setAttacks] = useState<Attack[]>([]);
  const [selectedAttack, setSelectedAttack] = useState<Attack | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttackFilters>({
    period: "all",
    types: [],
    country: "",
  });

  const fetchAttacks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period: filters.period });
      if (filters.types.length > 0) params.set("type", filters.types.join(","));
      if (filters.country) params.set("country", filters.country);

      const res = await fetch(`/api/attacks?${params}`);
      const data = await res.json();
      setAttacks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch attacks:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAttacks();
  }, [fetchAttacks]);

  const countries = useMemo(() => {
    const set = new Set(attacks.map((a) => a.country));
    return Array.from(set).sort();
  }, [attacks]);

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      {/* Globe */}
      <Globe attacks={attacks} onAttackClick={setSelectedAttack} />

      {/* Top overlay: header + filters */}
      <div className="absolute top-0 left-0 right-0 z-30 p-4 pointer-events-none">
        <div className="pointer-events-auto max-w-5xl mx-auto space-y-3">
          <Header attackCount={attacks.length} />
          <Filters
            filters={filters}
            onChange={setFilters}
            countries={countries}
          />
        </div>
      </div>

      {/* Loading indicator */}
      {loading && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30">
          <div className="px-4 py-2 rounded-full bg-[#161622]/80 backdrop-blur-sm border border-white/10 text-xs text-gray-400">
            Loading attacks...
          </div>
        </div>
      )}

      {/* Attack detail panel */}
      <AttackPanel
        attack={selectedAttack}
        onClose={() => setSelectedAttack(null)}
      />
    </main>
  );
}
