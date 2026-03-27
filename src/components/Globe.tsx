"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Attack } from "@/types/attack";

const GlobeGL = dynamic(() => import("react-globe.gl"), { ssr: false });

interface GlobeProps {
  attacks: Attack[];
  onAttackClick: (attack: Attack) => void;
}

const ATTACK_COLORS: Record<string, string> = {
  Ransomware: "#ff1744",
  "Data Breach": "#ff9100",
  Phishing: "#ffea00",
  DDoS: "#00e5ff",
  "Supply Chain": "#d500f9",
};

// Spread points that are too close to avoid visual overlap.
// Groups points within `threshold` degrees and arranges them in a circle.
function spreadOverlapping<T extends { lat: number; lng: number }>(
  points: T[],
  threshold = 1.2,
  radius = 1.5
): T[] {
  const result = points.map((p) => ({ ...p }));
  const assigned = new Array(points.length).fill(false);

  for (let i = 0; i < points.length; i++) {
    if (assigned[i]) continue;
    const group: number[] = [i];
    assigned[i] = true;

    for (let j = i + 1; j < points.length; j++) {
      if (assigned[j]) continue;
      if (
        Math.abs(points[i].lat - points[j].lat) < threshold &&
        Math.abs(points[i].lng - points[j].lng) < threshold
      ) {
        group.push(j);
        assigned[j] = true;
      }
    }

    if (group.length < 2) continue;

    const cLat = group.reduce((s, idx) => s + points[idx].lat, 0) / group.length;
    const cLng = group.reduce((s, idx) => s + points[idx].lng, 0) / group.length;

    group.forEach((idx, k) => {
      const angle = (2 * Math.PI * k) / group.length - Math.PI / 2;
      result[idx] = {
        ...result[idx],
        lat: cLat + radius * Math.cos(angle),
        lng: cLng + radius * Math.sin(angle),
      };
    });
  }

  return result;
}

export default function Globe({ attacks, onAttackClick }: GlobeProps) {
  const [dimensions, setDimensions] = useState({ width: 1200, height: 800 });

  useEffect(() => {
    const update = () =>
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const pointsData = useMemo(() => {
    const raw = attacks.map((a) => ({
      lat: a.coordinates.lat,
      lng: a.coordinates.lng,
      size: 0.6,
      color: ATTACK_COLORS[a.attackType] || "#ff1744",
      attack: a,
      label: `${a.company} — ${a.attackType}`,
    }));
    return spreadOverlapping(raw);
  }, [attacks]);

  const handlePointClick = useCallback(
    (point: object) => {
      const p = point as (typeof pointsData)[number];
      onAttackClick(p.attack);
    },
    [onAttackClick]
  );

  return (
    <div className="absolute inset-0">
      <GlobeGL
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
        backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
        pointsData={pointsData}
        pointLat="lat"
        pointLng="lng"
        pointColor="color"
        pointAltitude={0.01}
        pointRadius="size"
        pointLabel="label"
        onPointClick={handlePointClick}
        atmosphereColor="#00e5ff"
        atmosphereAltitude={0.15}
        animateIn={true}
        width={dimensions.width}
        height={dimensions.height}
      />
    </div>
  );
}
