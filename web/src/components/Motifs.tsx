import { useId } from "react";

// Woven and embroidered motifs drawn as SVG, used as large quiet decoration.

// A lotus rangoli: the pattern drawn in rice flour at the doorstep, built
// from rings of petals and dots.
export function Mandala({ className = "", color = "currentColor" }: { className?: string; color?: string }) {
  const ring = (count: number, radius: number, length: number, width: number) =>
    Array.from({ length: count }, (_, i) => (
      <ellipse
        key={`${radius}-${i}`}
        cx="100"
        cy={100 - radius}
        rx={width}
        ry={length}
        transform={`rotate(${(360 / count) * i} 100 100)`}
      />
    ));

  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className={className}
      fill="none" stroke={color} strokeWidth="0.8">
      <circle cx="100" cy="100" r="97" />
      <circle cx="100" cy="100" r="92" strokeDasharray="1.5 4" strokeWidth="1.6" />
      {ring(24, 76, 13, 5.5)}
      <circle cx="100" cy="100" r="60" />
      {ring(16, 44, 13, 6.5)}
      <circle cx="100" cy="100" r="29" strokeDasharray="1 3" strokeWidth="1.4" />
      {ring(8, 15, 11, 5.5)}
      <circle cx="100" cy="100" r="4.5" fill={color} stroke="none" />
    </svg>
  );
}

// A paisley, or mango: the commonest shape in saree borders.
export function Paisley({ className = "", color = "currentColor" }: { className?: string; color?: string }) {
  const petals = Array.from({ length: 6 }, (_, i) => (
    <circle key={i} cx="51" cy="80" r="3.4" transform={`rotate(${i * 60} 51 90)`} />
  ));
  return (
    <svg viewBox="0 0 102 142" aria-hidden="true" focusable="false" className={className}
      fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {/* the mango, with its tip curled over */}
      <path d="M52 136 C24 136 8 113 12 85 C16 58 36 46 48 30 C54 22 54 12 45 7 C62 5 75 17 72 32 C86 46 94 68 90 93 C86 119 72 136 52 136 Z" />
      {/* a row of stitches just inside the edge */}
      <path d="M52 123 C32 123 21 106 24 86 C27 67 41 58 51 45 C63 58 79 70 77 91 C75 109 67 123 52 123 Z" strokeDasharray="0.6 6.4" strokeWidth="3" />
      {/* a flower at the heart */}
      {petals}
      <circle cx="51" cy="90" r="3" fill={color} stroke="none" />
      <path d="M51 104 q-9 4 -14 -4 M51 104 q9 4 14 -4" />
    </svg>
  );
}

// A small four-point star used between words in the moving band.
export function Spark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={className} fill="currentColor">
      <path d="M10 0 C10.6 6 14 9.400 20 10 C14 10.6 10.6 14 10 20 C9.400 14 6 10.6 0 10 C6 9.400 9.400 6 10 0 Z" />
    </svg>
  );
}

// A toran: the string of mango leaves and marigolds hung across a doorway on
// festival days. It hangs along the top of the hero as the way in.
export function Toranam({ className = "" }: { className?: string }) {
  const id = `toran-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg aria-hidden="true" focusable="false" width="100%" height="64" className={`block ${className}`}>
      <defs>
        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f8f4f" />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
        <radialGradient id={`${id}-flower`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffd45c" />
          <stop offset="1" stopColor="#e07b12" />
        </radialGradient>
        <pattern id={id} width="46" height="64" patternUnits="userSpaceOnUse">
          {/* the string, dipping between knots */}
          <path d="M0 6 Q23 16 46 6" fill="none" stroke="#c9a227" strokeWidth="1.5" />
          {/* a mango leaf with its midrib */}
          <path d="M23 12 C34 22 33 44 23 60 C13 44 12 22 23 12 Z" fill={`url(#${id}-leaf)`} />
          <path d="M23 15 L23 56" stroke="#0c3b22" strokeWidth="0.8" opacity="0.7" />
          {/* marigolds at the knots */}
          <circle cx="0" cy="7" r="5.5" fill={`url(#${id}-flower)`} />
          <circle cx="46" cy="7" r="5.5" fill={`url(#${id}-flower)`} />
          <circle cx="23" cy="11" r="3.2" fill={`url(#${id}-flower)`} />
        </pattern>
      </defs>
      <rect width="100%" height="64" fill={`url(#${id})`} />
    </svg>
  );
}
