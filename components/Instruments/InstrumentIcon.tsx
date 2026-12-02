"use client";

import { useId } from "react";
import type { MaterialRef, ToolRef } from "@/types/experiment";
import { resolveToolVisualType } from "@/lib/instruments/visualType";

export function InstrumentIcon({
  tool,
  size = 36,
  energized = false,
}: {
  tool: ToolRef;
  size?: number;
  energized?: boolean;
}) {
  const visual = resolveToolVisualType(tool);
  const id = useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      aria-hidden="true"
      className="shrink-0 overflow-visible drop-shadow-[0_4px_4px_rgba(0,0,0,.4)]"
    >
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" x2="1" y1="0" y2=".8">
          <stop offset="0" stopColor="#f0fdff" stopOpacity=".92" />
          <stop offset=".18" stopColor="#6ee7f9" stopOpacity=".45" />
          <stop offset=".42" stopColor="#0e7490" stopOpacity=".54" />
          <stop offset=".72" stopColor="#cffafe" stopOpacity=".76" />
          <stop offset="1" stopColor="#155e75" stopOpacity=".8" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x1="0" x2="1">
          <stop offset="0" stopColor="#475569" />
          <stop offset=".23" stopColor="#e2e8f0" />
          <stop offset=".48" stopColor="#64748b" />
          <stop offset=".76" stopColor="#f8fafc" />
          <stop offset="1" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={`${id}-rubber`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#475569" />
          <stop offset=".46" stopColor="#1e293b" />
          <stop offset="1" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={`${id}-wire`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fca5a5" />
          <stop offset=".36" stopColor="#ef4444" />
          <stop offset=".68" stopColor="#991b1b" />
          <stop offset="1" stopColor="#fecaca" />
        </linearGradient>
        <radialGradient id={`${id}-light`} cx=".4" cy=".35">
          <stop offset="0" stopColor="#fff7ae" />
          <stop offset=".45" stopColor="#facc15" />
          <stop offset="1" stopColor="#b45309" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-.5" y="-.5" width="2" height="2">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <ellipse cx="36" cy="64" rx="24" ry="4" fill="#020617" opacity=".42" />
      {visual === "beaker" && (
        <g>
          <path d="M17 15h38l-3 39q-1 6-7 6H27q-7 0-7-6Z" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2.5" />
          <path d="M20 40h32l-1 13q0 4-6 4H28q-6 0-6-4Z" fill="#38bdf8" fillOpacity=".75" />
          <ellipse cx="36" cy="40" rx="16" ry="3" fill="#bae6fd" opacity=".7" />
          <path d="M17 15h38M23 22h7m-7 7h5m-5 7h7m23-14h-5" stroke="#fff" strokeWidth="2" strokeOpacity=".8" />
          <path d="M23 18v27" stroke="#fff" strokeWidth="3" strokeOpacity=".52" />
        </g>
      )}
      {visual === "graduated-cylinder" && (
        <g>
          <path d="M28 10h16v6h-3v40q0 5-5 5t-5-5V16h-3Z" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2.5" />
          <path d="M33 40h6v15q0 3-3 3t-3-3Z" fill="#38bdf8" opacity=".75" />
          <path d="M28 11h16m-11 13h8m-8 7h6m-6 7h8m-8 7h6" stroke="#fff" strokeWidth="1.8" />
          <path d="M35 17v25" stroke="#fff" strokeWidth="2" opacity=".7" />
          <ellipse cx="36" cy="62" rx="13" ry="3" fill={`url(#${id}-metal)`} />
        </g>
      )}
      {visual === "erlenmeyer-flask" && (
        <g>
          <path d="M29 9h14v21l17 25q3 5-4 6H16q-7-1-4-6l17-25Z" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2.6" />
          <path d="M19 48h34l5 8H14Z" fill="#38bdf8" opacity=".72" />
          <path d="M29 10h14m-12 8h10m-9 12-15 24" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".85" />
          <ellipse cx="36" cy="47" rx="16" ry="3" fill="#bae6fd" opacity=".6" />
        </g>
      )}
      {visual === "test-tube" && (
        <g transform="rotate(12 36 36)">
          <path d="M27 11h18v6h-3v32q0 12-6 12t-6-12V17h-3Z" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2.5" />
          <path d="M32 43h8v8q0 7-4 7t-4-7Z" fill="#a78bfa" opacity=".82" />
          <path d="M27 12h18m-12 8v22" stroke="#fff" strokeWidth="2.5" opacity=".82" />
          <ellipse cx="36" cy="17" rx="8" ry="2" fill="#e0f2fe" opacity=".9" />
        </g>
      )}
      {visual === "dropper" && (
        <g transform="rotate(26 36 36)">
          <rect x="30" y="13" width="12" height="37" rx="5" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2" />
          <path d="M32 13q4-11 8 0" fill="#fb7185" stroke="#fecdd3" strokeWidth="2" />
          <path d="m32 50 8 0-4 11Z" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="1.5" />
          <path d="M33 18v22" stroke="#fff" strokeWidth="2.5" opacity=".75" />
          <circle cx="36" cy="65" r="2.5" fill="#7dd3fc" />
        </g>
      )}
      {visual === "bunsen-burner" && (
        <g>
          <path d="M20 47h32l6 12H14Z" fill={`url(#${id}-metal)`} stroke="#cbd5e1" strokeWidth="2" />
          <path d="M31 47V27h10v20" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="2" />
          <path d="M28 27h16m-9 18V32" stroke="#e2e8f0" strokeWidth="2" />
          <path d="M36 29q-13-10 0-23 0 8 6 11 8-8 5-14 17 20 1 28Z" fill={`url(#${id}-light)`} stroke="#fed7aa" strokeWidth="1.5" />
          <path d="M37 29q-7-8 1-15 0 6 5 7 3 4-1 8Z" fill="#fff7ae" />
        </g>
      )}
      {visual === "battery" && (
        <g>
          <rect x="23" y="17" width="26" height="42" rx="12" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="2" />
          <ellipse cx="36" cy="18" rx="13" ry="5" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="2" />
          <ellipse cx="36" cy="58" rx="12" ry="4" fill="#334155" opacity=".8" />
          <rect x="31" y="10" width="10" height="7" rx="2" fill="#f8fafc" />
          <path d="M36 28v13m-6-7h12" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <path d="M27 22v29" stroke="#fff" strokeWidth="3" opacity=".72" />
        </g>
      )}
      {visual === "resistor" && (
        <g>
          <path d="M8 36h13m30 0h13" stroke={`url(#${id}-metal)`} strokeWidth="4" />
          <rect x="20" y="26" width="32" height="20" rx="8" fill="#d6b27a" stroke="#fef3c7" strokeWidth="2" />
          <path d="M27 27v18m7-18v18m8-18v18m7-18v18" stroke="#991b1b" strokeWidth="3" />
          <path d="M24 28h20" stroke="#fff" strokeWidth="2" opacity=".65" />
        </g>
      )}
      {visual === "wire" && (
        <g>
          <path d="M10 49c2-29 12-29 25-11s23 18 27-9" fill="none" stroke="#7f1d1d" strokeWidth="10" strokeLinecap="round" />
          <path d="M10 46c2-29 12-29 25-11s23 18 27-9" fill="none" stroke={`url(#${id}-wire)`} strokeWidth="6" strokeLinecap="round" />
          {energized && (
            <path d="M10 46c2-29 12-29 25-11s23 18 27-9" fill="none" stroke="#67e8f9" strokeWidth="5" strokeLinecap="round" filter={`url(#${id}-glow)`}>
              <animate attributeName="opacity" values=".4;1;.4" dur="1.1s" repeatCount="indefinite" />
            </path>
          )}
          <path d="M8 45v10m52-31v10" stroke={`url(#${id}-metal)`} strokeWidth="5" strokeLinecap="round" />
          <path d="M14 42c4-17 10-17 18-7" fill="none" stroke="#fff" strokeWidth="1.5" opacity=".7" />
        </g>
      )}
      {visual === "multimeter" && (
        <g>
          <rect x="15" y="12" width="42" height="48" rx="8" fill={`url(#${id}-rubber)`} stroke="#94a3b8" strokeWidth="2.5" />
          <rect x="21" y="19" width="30" height="16" rx="3" fill="#052e2b" stroke="#2dd4bf" strokeWidth="1.5" />
          <path d="M26 27h5m3 0h3m3 0h4" stroke="#5eead4" strokeWidth="2" />
          <circle cx="36" cy="47" r="7" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="2" />
          <path d="m36 47 4-5" stroke="#0f172a" strokeWidth="2" />
          <path d="M23 61 14 67m35-6 9 6" stroke="#ef4444" strokeWidth="2" />
          <path d="M22 16v31" stroke="#fff" strokeWidth="2" opacity=".3" />
        </g>
      )}
      {visual === "microscope" && (
        <g>
          <path d="m27 10 13-6 10 21-12 7Z" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="2" />
          <path d="m39 30 9 12q5 7-2 12l-8 7q-6 5-13 2l-8-4 5-10 9 3 5-6-10-13Z" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="2" />
          <path d="M14 55h34q5 0 5 5v3H18Z" fill="#64748b" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M22 49h22" stroke="#7dd3fc" strokeWidth="5" />
          <circle cx="43" cy="49" r="5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
          <path d="M23 16 35 38m8 17v6" stroke="#fff" strokeWidth="2" opacity=".55" />
        </g>
      )}
      {visual === "slide" && (
        <g transform="rotate(-8 36 36)">
          <rect x="8" y="25" width="56" height="25" rx="5" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2.5" />
          <rect x="24" y="29" width="24" height="17" rx="2" fill="#a78bfa" fillOpacity=".72" stroke="#e9d5ff" strokeWidth="1.5" />
          <path d="M12 30h10" stroke="#fff" strokeWidth="2.5" opacity=".8" />
          <circle cx="36" cy="37" r="5" fill="#6d28d9" opacity=".8" />
        </g>
      )}
      {visual === "pendulum" && (
        <g>
          <path d="M19 58h34M24 56V13h25v43M24 18h25" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="5" strokeLinecap="round" />
          <path d="M36 18 45 45" stroke="#e2e8f0" strokeWidth="2.5" />
          <circle cx="47" cy="50" r="7" fill={`url(#${id}-metal)`} stroke="#f8fafc" strokeWidth="2" />
          <path d="M29 63h22" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {visual === "globe" && (
        <g>
          <circle cx="36" cy="31" r="22" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
          <path d="M22 18q5-7 12-4l-2 7 6 3-4 5-7-1-2 7-6-4-1-8Zm22 1 7 2 4 7-6 2-1 8-7-2 1-7-5-4Z" fill="#4ade80" stroke="#bbf7d0" strokeWidth="1.2" />
          <path d="M18 31q18 8 36 0M36 9q-10 10-8 22 0 12 8 22m0-44q10 10 8 22 0 12-8 22" fill="none" stroke="#e0f2fe" strokeOpacity=".52" strokeWidth="1.4" />
          <path d="M16 53q20 10 40 0m-34 5h28m-14-4v7" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="3" strokeLinecap="round" />
          <path d="M23 18q6-8 15-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
        </g>
      )}
      {visual === "thermometer" && (
        <g>
          <rect x="30" y="9" width="12" height="43" rx="6" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2.5" />
          <circle cx="36" cy="54" r="10" fill="#ef4444" stroke="#fecaca" strokeWidth="2" />
          <path d="M36 48V19" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
          <path d="M43 18h6m-6 8h4m-4 8h6m-6 8h4" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
          <path d="M33 14v27" stroke="#fff" strokeWidth="2" opacity=".75" />
        </g>
      )}
      {visual === "barometer" && (
        <g>
          <circle cx="36" cy="34" r="24" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="3" />
          <circle cx="36" cy="34" r="18" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M23 41a15 15 0 0 1 26-14" fill="none" stroke="#7dd3fc" strokeWidth="3" />
          <path d="m36 34 9-10" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
          <circle cx="36" cy="34" r="3" fill="#facc15" />
          <path d="M25 25v4m22 13-4-2m-7-16v-4" stroke="#f8fafc" strokeWidth="1.5" />
          <path d="M28 61h16" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {visual === "solar-lamp" && (
        <g>
          <path d="M27 29q0-16 9-22 9 6 9 22l-5 7H32Z" fill={`url(#${id}-light)`} stroke="#fed7aa" strokeWidth="2" />
          <path d="M30 30h12m-9 7h6v9h-6Z" fill={`url(#${id}-metal)`} stroke="#e2e8f0" strokeWidth="1.5" />
          <path d="M28 46h16m-8 0v12m-13 3h26" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="4" strokeLinecap="round" />
          <path d="M19 18 14 14m39 4 5-4M36 2V0" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M31 13q5-6 10 0" fill="none" stroke="#fff7ae" strokeWidth="2" />
        </g>
      )}
      {visual === "generic" && (
        <g>
          <path d="M24 15h24v7h-3v29q0 8-9 8t-9-8V22h-3Z" fill={`url(#${id}-glass)`} stroke="#e0f2fe" strokeWidth="2.5" />
          <path d="M28 42h16v9q0 5-8 5t-8-5Z" fill="#38bdf8" opacity=".65" />
          <path d="M28 18h16m-9 7v24" stroke="#fff" strokeWidth="2.5" opacity=".75" />
        </g>
      )}
    </svg>
  );
}

export function MaterialIcon({
  material,
  size = 32,
}: {
  material: MaterialRef;
  size?: number;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0 drop-shadow-[0_3px_3px_rgba(0,0,0,.35)]">
      <defs>
        <linearGradient id={`${id}-vial`} x1="0" x2="1">
          <stop offset="0" stopColor="#f8fafc" stopOpacity=".94" />
          <stop offset=".35" stopColor="#a5f3fc" stopOpacity=".32" />
          <stop offset=".68" stopColor="#f0f9ff" stopOpacity=".72" />
          <stop offset="1" stopColor="#0e7490" stopOpacity=".58" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="58" rx="17" ry="3" fill="#020617" opacity=".42" />
      <rect x="25" y="9" width="14" height="9" rx="2" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.5" />
      <path d="M22 18h20v6l7 8v19q0 5-6 5H21q-6 0-6-5V32l7-8Z" fill={`url(#${id}-vial)`} stroke="#e0f2fe" strokeWidth="2" />
      <path d="M18 37h28v14q0 3-4 3H22q-4 0-4-3Z" fill={material.color} fillOpacity=".88" />
      <ellipse cx="32" cy="37" rx="14" ry="4" fill={material.color} fillOpacity=".7" />
      <path d="M23 21h18m-16 4h14m-18 9v14" stroke="#fff" strokeWidth="2" opacity=".7" />
      <circle cx="32" cy="38" r="3" fill="#fff" fillOpacity=".34" />
    </svg>
  );
}
