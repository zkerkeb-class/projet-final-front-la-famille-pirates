"use client";

import { useState, useRef, useEffect } from "react";
import type { AttackFilters, AttackType } from "@/types/attack";
import { ATTACK_TYPES } from "@/types/attack";

interface FiltersProps {
  filters: AttackFilters;
  onChange: (filters: AttackFilters) => void;
  countries: string[];
}

const PERIODS = [
  { value: "all", label: "All" },
  { value: "24h", label: "24h" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
] as const;

export default function Filters({ filters, onChange, countries }: FiltersProps) {
  const [typeOpen, setTypeOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const typeRef = useRef<HTMLDivElement>(null);
  const countryRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (typeRef.current && !typeRef.current.contains(e.target as Node))
        setTypeOpen(false);
      if (countryRef.current && !countryRef.current.contains(e.target as Node))
        setCountryOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const toggleType = (type: AttackType) => {
    const types = filters.types.includes(type)
      ? filters.types.filter((t) => t !== type)
      : [...filters.types, type];
    onChange({ ...filters, types });
  };

  const filteredCountries = countries.filter((c) =>
    c.toLowerCase().includes(countrySearch.toLowerCase())
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Period toggle */}
      <div className="flex rounded-lg overflow-hidden border border-white/10">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() =>
              onChange({ ...filters, period: p.value })
            }
            className={`px-3 py-1.5 text-xs font-medium transition-colors ${
              filters.period === p.value
                ? "bg-cyan-500/20 text-cyan-400"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Attack type dropdown */}
      <div className="relative" ref={typeRef}>
        <button
          onClick={() => setTypeOpen(!typeOpen)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium
                     rounded-lg border border-white/10 text-gray-400 hover:text-white
                     hover:bg-white/5 transition-colors"
        >
          Attack Type
          {filters.types.length > 0 && (
            <span className="bg-cyan-500/20 text-cyan-400 px-1.5 rounded-full">
              {filters.types.length}
            </span>
          )}
          <ChevronDown />
        </button>

        {typeOpen && (
          <div className="absolute top-full mt-1 left-0 w-48 bg-[#1a1a2e] border border-white/10 rounded-lg shadow-xl z-50 py-1">
            {ATTACK_TYPES.map((type) => (
              <label
                key={type}
                className="flex items-center gap-2 px-3 py-2 hover:bg-white/5 cursor-pointer text-xs"
              >
                <input
                  type="checkbox"
                  checked={filters.types.includes(type)}
                  onChange={() => toggleType(type)}
                  className="accent-cyan-500"
                />
                <span className="text-gray-300">{type}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Country dropdown */}
      <div className="relative" ref={countryRef}>
        <button
          onClick={() => setCountryOpen(!countryOpen)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium
                     rounded-lg border border-white/10 text-gray-400 hover:text-white
                     hover:bg-white/5 transition-colors"
        >
          {filters.country || "All Countries"}
          <ChevronDown />
        </button>

        {countryOpen && (
          <div className="absolute top-full mt-1 left-0 w-56 bg-[#1a1a2e] border border-white/10 rounded-lg shadow-xl z-50 max-h-60 overflow-hidden flex flex-col">
            <div className="p-2 border-b border-white/10">
              <input
                type="text"
                placeholder="Search..."
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                className="w-full px-2 py-1 text-xs bg-white/5 border border-white/10 rounded text-white placeholder-gray-500 outline-none focus:border-cyan-500/50"
              />
            </div>
            <div className="overflow-y-auto py-1">
              <button
                onClick={() => {
                  onChange({ ...filters, country: "" });
                  setCountryOpen(false);
                }}
                className={`block w-full text-left px-3 py-2 text-xs hover:bg-white/5 ${
                  !filters.country ? "text-cyan-400" : "text-gray-300"
                }`}
              >
                All Countries
              </button>
              {filteredCountries.map((country) => (
                <button
                  key={country}
                  onClick={() => {
                    onChange({ ...filters, country });
                    setCountryOpen(false);
                  }}
                  className={`block w-full text-left px-3 py-2 text-xs hover:bg-white/5 ${
                    filters.country === country
                      ? "text-cyan-400"
                      : "text-gray-300"
                  }`}
                >
                  {country}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Clear filters */}
      {(filters.types.length > 0 || filters.country) && (
        <button
          onClick={() => onChange({ ...filters, types: [], country: "" })}
          className="px-3 py-1.5 text-xs text-red-400 hover:text-red-300 transition-colors"
        >
          Clear
        </button>
      )}
    </div>
  );
}

function ChevronDown() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
