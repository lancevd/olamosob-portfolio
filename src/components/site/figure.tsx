"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";

const { sin, cos, PI, hypot, atan2 } = Math;
const forms = [
  { title: "Trefoil", point: (t: number) => [sin(t)+2*sin(2*t), cos(t)-2*cos(2*t), -1.6*sin(3*t)] },
  { title: "Orbit", point: (t: number) => [2.4*cos(t), 1.85*sin(t), 2*sin(3*t)] },
  { title: "Infinity", point: (t: number) => [2.65*sin(t), 1.6*sin(2*t), 1.8*cos(t)] },
];

// Project circular cross sections perpendicular to the curve, painting farthest first.
function rings(point: typeof forms[number]["point"]) {
  const count = 280;
  return Array.from({ length: count }, (_, i) => {
    const t = 2 * PI * i / count;
    const [x,y,z] = point(t);
    const [dx,dy,dz] = point(t + 0.001).map((v,j) => v - [x,y,z][j]);
    const angle = atan2(dy,dx) * 180 / PI;
    const radius = 72 * (1 + z * 0.045);
    return {
      z: Math.round(z * 1e6), i, radius,
      width: Math.max(4, radius * Math.abs(dz) / hypot(dx,dy,dz)),
      transform: `translate(${Number((x*77).toFixed(2))} ${Number((y*77).toFixed(2))}) rotate(${Number(angle.toFixed(2))})`,
    };
  }).sort((a,b) => a.z - b.z || a.i - b.i);
}

function Sculpture({ index }: { index: number }) {
  const reduced = useReducedMotion();
  return (
    <m.svg viewBox="-320 -320 640 640" aria-hidden="true"
      initial={false} animate={{ rotate: index * 120 }}
      transition={{ duration: reduced ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}>
      <g transform={index === 0 ? "translate(0 23) rotate(-23)" : "rotate(-25)"}
        fill="currentColor" stroke="var(--bg)" strokeWidth="1.8">
        {rings(forms[index].point).map(({ i, width, radius, transform }) => (
          <ellipse key={i} transform={transform} rx={width.toFixed(2)} ry={radius.toFixed(2)} />
        ))}
      </g>
    </m.svg>
  );
}

export function Figure() {
  const [index, setIndex] = useState(0);
  function step(delta: number) {
    setIndex((i) => (i + delta + forms.length) % forms.length);
  }
  return (
    <figure>
      <div className="drawing">
        <LazyMotion features={domAnimation}><Sculpture index={index} /></LazyMotion>
      </div>
      <figcaption>
        <span aria-live="polite">Fig. 0{index + 1} <span>/</span> {forms[index].title}</span>
        <div>
          <Button aria-label="Previous figure" onClick={() => step(-1)}><ArrowLeft size={17} /></Button>
          <Button aria-label="Next figure" onClick={() => step(1)}><ArrowRight size={17} /></Button>
        </div>
      </figcaption>
    </figure>
  );
}
