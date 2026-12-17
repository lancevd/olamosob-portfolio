"use client";

import { Children, useState, type ReactNode } from "react";

export function Filter({ stacks, children }: { stacks: string[][]; children: ReactNode }) {
  const [selected, setSelected] = useState("");
  const options = Array.from(new Set(stacks.flat())).sort();
  const visible = Children.toArray(children).filter((_, i) => !selected || stacks[i].includes(selected));
  return <>
    <div className="filters">
      <label>Technology <select value={selected} onChange={(event) => setSelected(event.target.value)}>
        <option value="">All technologies</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select></label>
      <span aria-live="polite">{visible.length} {visible.length === 1 ? "project" : "projects"}</span>
    </div>
    <div className="cards">{visible}</div>
  </>;
}
