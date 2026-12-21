"use client";

import { useState } from "react";
import type { Flow } from "@/content/flows";

function Layers({ active }: { active: number }) {
  return <svg className="layers" viewBox="0 0 420 360" aria-hidden="true">
    <g stroke="currentColor" opacity=".32" strokeDasharray="4 5">
      {[64, 210, 356].map((x) => <path key={x} d={`M ${x} 44 v276`}/>)}
    </g>
    {[2, 1, 0].map((i) => (
      <g key={i} transform={`translate(210 ${103 + i * 82})`}>
        <g className={i === active ? "plane active-plane" : "plane"}>
          <path d="M-164 0v10l164 81 164-81V0L0 81Z" fill="#15266c" stroke="currentColor"/>
          <path d="M-164 0 0-81 164 0 0 81Z" fill={i === active ? "#2345ed" : "#122052"} stroke="currentColor"/>
          <g transform="scale(1 .49) rotate(45)" fill="none" stroke="currentColor" strokeWidth="2">
            {i === 0 && <>
              <rect x="-74" y="-62" width="148" height="124" rx="10"/>
              <path d="M-74-34H74M-54-48h6m6 0h6M-50-8H50M-50 14H30M-50 36H8"/>
            </>}
            {i === 1 && <>
              <path d="M-65 0H65M0-65V65M-48-48L48 48M-48 48L48-48"/>
              {[0,45,90,135,180,225,270,315].map((angle) =>
                <circle key={angle} transform={`rotate(${angle})`} cx="70" r="10" fill="#122052"/>)}
              <circle r="32" fill="#2345ed"/><circle r="14" fill="currentColor"/>
            </>}
            {i === 2 && <>
              {[55,68,81].map((r) => <circle key={r} r={r}/>)}
              <path d="M-32 0-9 23 34-22" strokeWidth="9"/>
            </>}
          </g>
          <text x="-135" y="6" fontSize="12" fill="currentColor">0{i + 1}</text>
        </g>
      </g>
    ))}
  </svg>;
}

export function Cutaway({ flow }: { flow: Flow }) {
  const [active, setActive] = useState(0);
  return <div className="cutaway" role="group" aria-label="Product walkthrough">
    <Layers active={active}/>
    <div>
      <p className="eyebrow">Product walkthrough</p>
      <h3>{flow.title}</h3>
      {flow.steps.map(([label, detail], index) => (
        <div key={label}>
          <button type="button" aria-expanded={active === index} aria-controls={"detail-" + index}
            onClick={() => setActive(index)}>
            <span>0{index + 1}</span>{label}
          </button>
          <p id={"detail-" + index} hidden={active !== index}>{detail}</p>
        </div>
      ))}
    </div>
  </div>;
}
