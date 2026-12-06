"use client";

import { useId, useRef } from "react";

// Things from the boutique's workroom and jewellery tray, drawn as SVG and set
// turning and drifting in 3D with CSS. Each one can be picked up and dragged;
// let go and it floats back to its place. All of it is decoration, hidden from
// screen readers.

type Place = { className?: string; style?: React.CSSProperties };

// Gradient ids must differ between copies of an object: a copy hidden on small
// screens would otherwise leave the visible ones with nothing to paint from.
function useSafeId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
}

function Drift({
  children,
  className = "",
  style,
  seconds = 9,
  delay = 0,
}: Place & { children: React.ReactNode; seconds?: number; delay?: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startY: 0 });

  const move = (x: number, y: number, settle: boolean) => {
    const element = holder.current;
    if (!element) return;
    // A springy return when released; no delay while the finger is down.
    element.style.transition = settle ? "transform 900ms cubic-bezier(0.2, 1.5, 0.4, 1)" : "none";
    element.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${settle ? 1 : 1.12})`;
  };

  const onDown = (event: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { active: true, startX: event.clientX, startY: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    move(0, 0, false);
  };
  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    move(event.clientX - drag.current.startX, event.clientY - drag.current.startY, false);
  };
  const onUp = () => {
    if (!drag.current.active) return;
    drag.current.active = false;
    move(0, 0, true);
  };

  return (
    <div
      aria-hidden="true"
      className={`absolute z-10 cursor-grab touch-none select-none active:cursor-grabbing ${className}`}
      style={style}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div ref={holder}>
        <div className="drift" style={{ animationDuration: `${seconds}s`, animationDelay: `${delay}s` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// Three gold bangles turning together like a slow gyroscope.
export function Bangles({ className = "", style, size = 120 }: Place & { size?: number }) {
  return (
    <Drift className={className} style={style} seconds={11}>
      <div className="scene-3d" style={{ width: size, height: size }}>
        <div className="spin-y absolute inset-0" style={{ animationDuration: "14s" }}>
          <span className="bangle absolute inset-0" style={{ transform: "rotateX(68deg)" }} />
          <span className="bangle absolute inset-[9%]" style={{ transform: "rotateX(68deg) translateZ(14px)" }} />
          <span className="bangle absolute inset-[4%]" style={{ transform: "rotateX(68deg) translateZ(-14px)" }} />
        </div>
      </div>
    </Drift>
  );
}

// A shirt button flipping over like a coin.
export function SpinningButton({ className = "", style, size = 54, color = "#a8124a" }: Place & { size?: number; color?: string }) {
  const id = useSafeId("button");
  return (
    <Drift className={className} style={style} seconds={8} delay={-3}>
      <div className="scene-3d" style={{ width: size, height: size }}>
        <svg viewBox="0 0 60 60" className="spin-y h-full w-full" style={{ animationDuration: "7s" }}>
          <defs>
            <radialGradient id={id} cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
              <stop offset="0.35" stopColor={color} />
              <stop offset="1" stopColor="#2a0a12" />
            </radialGradient>
          </defs>
          <circle cx="30" cy="30" r="28" fill={`url(#${id})`} />
          <circle cx="30" cy="30" r="20" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="2" />
          {[[23, 23], [37, 23], [23, 37], [37, 37]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill="#1a060b" />
          ))}
          <path d="M23 23 L37 37 M37 23 L23 37" stroke="#e2c15a" strokeWidth="1.6" />
        </svg>
      </div>
    </Drift>
  );
}

// A wooden spool wound with thread, with a loose end trailing off.
export function Spool({ className = "", style, size = 84, color = "#c9a227" }: Place & { size?: number; color?: string }) {
  const id = useSafeId("spool");
  return (
    <Drift className={className} style={style} seconds={10} delay={-5}>
      <svg viewBox="0 0 90 110" width={size} height={(size * 110) / 90} className="tumble">
        <defs>
          <linearGradient id={`${id}-thread`} x1="0" x2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.45" />
            <stop offset="0.3" stopColor={color} />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="0.7" stopColor={color} />
            <stop offset="1" stopColor="#000" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id={`${id}-wood`} x1="0" x2="1">
            <stop offset="0" stopColor="#5b3716" />
            <stop offset="0.45" stopColor="#d9a866" />
            <stop offset="1" stopColor="#5b3716" />
          </linearGradient>
        </defs>
        <rect x="20" y="22" width="50" height="62" fill={color} />
        <rect x="20" y="22" width="50" height="62" fill={`url(#${id}-thread)`} />
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M20 ${27 + i * 5.4} Q45 ${31 + i * 5.4} 70 ${27 + i * 5.4}`} fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="1" />
        ))}
        <ellipse cx="45" cy="84" rx="34" ry="9" fill={`url(#${id}-wood)`} />
        <rect x="11" y="84" width="68" height="8" fill={`url(#${id}-wood)`} />
        <ellipse cx="45" cy="92" rx="34" ry="9" fill="#4a2b10" />
        <rect x="11" y="14" width="68" height="8" fill={`url(#${id}-wood)`} />
        <ellipse cx="45" cy="22" rx="34" ry="9" fill="#4a2b10" />
        <ellipse cx="45" cy="14" rx="34" ry="9" fill={`url(#${id}-wood)`} />
        <ellipse cx="45" cy="14" rx="9" ry="2.6" fill="#2a1608" />
        <path d="M70 40 C88 44 84 66 96 74" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </Drift>
  );
}

// Tailor's scissors whose blades open and close.
export function Scissors({ className = "", style, size = 120 }: Place & { size?: number }) {
  const id = useSafeId("scissors");
  const blade = (flip: boolean) => (
    <g className={flip ? "snip-b" : "snip-a"} style={{ transformOrigin: "60px 62px" }}>
      <path d={flip ? "M60 62 L112 20 L104 14 Z" : "M60 62 L112 104 L104 110 Z"} fill={`url(#${id}-steel)`} />
      <path d={flip ? "M60 62 L30 84" : "M60 62 L30 40"} stroke="#c9a227" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="20" cy={flip ? 92 : 32} rx="15" ry="11" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="6"
        transform={`rotate(${flip ? -36 : 36} 20 ${flip ? 92 : 32})`} />
    </g>
  );
  return (
    <Drift className={className} style={style} seconds={12} delay={-2}>
      <svg viewBox="0 0 124 124" width={size} height={size} className="tumble" style={{ animationDuration: "16s" }}>
        <defs>
          <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f1ea" />
            <stop offset="0.5" stopColor="#9aa0a6" />
            <stop offset="1" stopColor="#e9e6df" />
          </linearGradient>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f7e3a1" />
            <stop offset="0.5" stopColor="#b98a24" />
            <stop offset="1" stopColor="#f3d77c" />
          </linearGradient>
        </defs>
        {blade(false)}
        {blade(true)}
        <circle cx="60" cy="62" r="4.5" fill="#f7e3a1" stroke="#7a5a12" strokeWidth="1.2" />
      </svg>
    </Drift>
  );
}

// A jhumka earring that swings from where it hangs.
export function Jhumka({ className = "", style, size = 46, seconds = 3.6 }: Place & { size?: number; seconds?: number }) {
  const id = useSafeId("jhumka");
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${className}`} style={style}>
      <svg viewBox="0 0 50 96" width={size} height={(size * 96) / 50} className="swing" style={{ animationDuration: `${seconds}s` }}>
        <defs>
          <radialGradient id={id} cx="0.35" cy="0.25" r="0.9">
            <stop offset="0" stopColor="#fff3c4" />
            <stop offset="0.45" stopColor="#d9a520" />
            <stop offset="1" stopColor="#7a5a12" />
          </radialGradient>
        </defs>
        <path d="M25 0 L25 18" stroke="#e2c15a" strokeWidth="1.4" />
        <circle cx="25" cy="24" r="7" fill={`url(#${id})`} />
        <circle cx="25" cy="24" r="2.6" fill="#a8124a" />
        <path d="M25 31 L25 38" stroke="#e2c15a" strokeWidth="1.4" />
        <path d="M6 66 C6 46 16 38 25 38 C34 38 44 46 44 66 Z" fill={`url(#${id})`} />
        <path d="M6 66 L44 66" stroke="#7a5a12" strokeWidth="1.5" />
        <path d="M10 56 Q25 62 40 56 M14 47 Q25 52 36 47" fill="none" stroke="#7a5a12" strokeOpacity="0.6" strokeWidth="1" />
        {[9, 17, 25, 33, 41].map((x) => (
          <g key={x}>
            <path d={`M${x} 66 L${x} 73`} stroke="#e2c15a" strokeWidth="1" />
            <circle cx={x} cy="77" r="3.6" fill={x === 25 ? "#a8124a" : `url(#${id})`} />
          </g>
        ))}
      </svg>
    </div>
  );
}

// A tailor's measuring tape, partly unrolled.
export function MeasuringTape({ className = "", style, size = 110 }: Place & { size?: number }) {
  const id = useSafeId("tape");
  return (
    <Drift className={className} style={style} seconds={12} delay={-4}>
      <svg viewBox="0 0 130 100" width={size} height={(size * 100) / 130} className="tumble" style={{ animationDuration: "13s" }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe27a" />
            <stop offset="1" stopColor="#e2a72e" />
          </linearGradient>
        </defs>
        {/* the loose end, curling away */}
        <path d="M58 62 C82 80 104 54 126 70 L126 84 C104 68 82 94 58 76 Z" fill={`url(#${id})`} stroke="#8a6412" strokeWidth="1" />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${66 + i * 7} ${71 + Math.sin(i * 0.9) * 5} l0 ${i % 2 ? 5 : 8}`} stroke="#2a1a1c" strokeWidth="1" />
        ))}
        {/* the coil */}
        <circle cx="40" cy="46" r="34" fill={`url(#${id})`} stroke="#8a6412" strokeWidth="1.2" />
        {[27, 20, 13].map((r) => (
          <circle key={r} cx="40" cy="46" r={r} fill="none" stroke="#8a6412" strokeOpacity="0.7" strokeWidth="1" />
        ))}
        <circle cx="40" cy="46" r="6" fill="#a8124a" stroke="#5c1620" strokeWidth="1" />
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d="M40 14 l0 5" stroke="#2a1a1c" strokeWidth="1" transform={`rotate(${i * 22.5} 40 46)`} />
        ))}
      </svg>
    </Drift>
  );
}

// A maggam frame: cloth stretched on a hoop, with the hooked aari needle
// working a flower in thread and beads.
export function MaggamFrame({ className = "", style, size = 130 }: Place & { size?: number }) {
  const id = useSafeId("maggam");
  return (
    <Drift className={className} style={style} seconds={13} delay={-6}>
      <svg viewBox="0 0 140 140" width={size} height={size} className="tumble" style={{ animationDuration: "15s" }}>
        <defs>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e4b877" />
            <stop offset="0.5" stopColor="#8a5a22" />
            <stop offset="1" stopColor="#d9a866" />
          </linearGradient>
          <radialGradient id={`${id}-cloth`} cx="0.4" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#b8243a" />
            <stop offset="1" stopColor="#5c1620" />
          </radialGradient>
        </defs>
        <circle cx="66" cy="72" r="56" fill={`url(#${id}-cloth)`} />
        <circle cx="66" cy="72" r="56" fill="none" stroke={`url(#${id}-wood)`} strokeWidth="9" />
        <rect x="59" y="6" width="14" height="12" rx="3" fill="#c9a227" stroke="#7a5a12" />
        {/* the embroidered flower */}
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="66" cy="50" rx="6.500" ry="15" fill="none" stroke="#f3d77c" strokeWidth="2.2" transform={`rotate(${i * 45} 66 72)`} />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <circle key={i} cx="66" cy="32" r="2.600" fill="#fff3c4" transform={`rotate(${i * 45 + 22.5} 66 72)`} />
        ))}
        <circle cx="66" cy="72" r="6" fill="#0f4a3c" stroke="#f3d77c" strokeWidth="2" />
        <circle cx="66" cy="72" r="46" fill="none" stroke="#f3d77c" strokeWidth="1.6" strokeDasharray="1 6" strokeLinecap="round" />
        {/* the aari needle, dipping in and out */}
        <g className="stitching">
          <path d="M96 60 L132 16" stroke="#e9e6df" strokeWidth="3" strokeLinecap="round" />
          <path d="M124 26 L138 8" stroke="#7a4a1a" strokeWidth="7" strokeLinecap="round" />
          <path d="M96 60 q-4 -1 -3 -5" fill="none" stroke="#e9e6df" strokeWidth="2" strokeLinecap="round" />
        </g>
      </svg>
    </Drift>
  );
}

// A pin cushion bristling with pearl-headed pins.
export function PinCushion({ className = "", style, size = 74 }: Place & { size?: number }) {
  const id = useSafeId("cushion");
  const pins: Array<[number, number, string]> = [[26, -30, "#fff3c4"], [42, -8, "#e2a72e"], [56, 6, "#fffdf9"], [70, 20, "#7bd3b0"], [34, -18, "#f7a8c4"]];
  return (
    <Drift className={className} style={style} seconds={9} delay={-1}>
      <svg viewBox="0 0 96 96" width={size} height={size} className="tumble" style={{ animationDuration: "12s" }}>
        <defs>
          <radialGradient id={id} cx="0.38" cy="0.3" r="0.85">
            <stop offset="0" stopColor="#ef5a7a" />
            <stop offset="0.55" stopColor="#a8124a" />
            <stop offset="1" stopColor="#4a0a22" />
          </radialGradient>
        </defs>
        {pins.map(([x, lean, color]) => (
          <g key={x} transform={`rotate(${lean} 48 62)`}>
            <path d="M48 58 L48 14" stroke="#d7d9dc" strokeWidth="1.8" />
            <circle cx="48" cy="12" r="5" fill={color} stroke="#00000033" />
          </g>
        ))}
        <ellipse cx="48" cy="66" rx="40" ry="24" fill={`url(#${id})`} />
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d="M48 66 Q48 46 48 42" fill="none" stroke="#f3d77c" strokeOpacity="0.75" strokeWidth="1.3" transform={`rotate(${i * 60} 48 66) scale(1 0.6)`} style={{ transformOrigin: "48px 66px" }} />
        ))}
        <circle cx="48" cy="66" r="4" fill="#f3d77c" />
      </svg>
    </Drift>
  );
}

// A hand sewing machine, black with gold lines, its needle going up and down.
export function SewingMachine({ className = "", style, size = 190 }: Place & { size?: number }) {
  const id = useSafeId("machine");
  return (
    <Drift className={className} style={style} seconds={14} delay={-7}>
      <svg viewBox="0 0 220 170" width={size} height={(size * 170) / 220} className="tumble" style={{ animationDuration: "18s" }}>
        <defs>
          <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4b4146" />
            <stop offset="0.45" stopColor="#17110f" />
            <stop offset="1" stopColor="#060404" />
          </linearGradient>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6a3f17" />
            <stop offset="0.5" stopColor="#d9a866" />
            <stop offset="1" stopColor="#6a3f17" />
          </linearGradient>
        </defs>
        {/* the wooden base */}
        <rect x="10" y="134" width="200" height="22" rx="4" fill={`url(#${id}-wood)`} stroke="#3d240d" />
        {/* the arm and pillar */}
        <path d="M150 134 L150 62 C150 40 138 30 118 30 L62 30 C46 30 38 38 38 52 L38 84 L64 84 L64 62 L112 62 L112 134 Z" fill={`url(#${id}-body)`} stroke="#000" />
        <path d="M70 40 L132 40" stroke="#e2c15a" strokeWidth="2" strokeLinecap="round" />
        <path d="M78 48 q12 -8 24 0 q12 8 24 0" fill="none" stroke="#e2c15a" strokeWidth="1.6" />
        <path d="M122 76 L142 76 M122 124 L142 124" stroke="#e2c15a" strokeWidth="1.6" />
        <circle cx="131" cy="100" r="9" fill="none" stroke="#e2c15a" strokeWidth="1.6" />
        {/* the hand wheel, turning */}
        <g className="wheel" style={{ transformOrigin: "176px 74px" }}>
          <circle cx="176" cy="74" r="26" fill="none" stroke="#17110f" strokeWidth="9" />
          <circle cx="176" cy="74" r="26" fill="none" stroke="#e2c15a" strokeWidth="1.4" />
          <path d="M176 48 L176 100 M150 74 L202 74" stroke="#2a2022" strokeWidth="5" />
          <circle cx="176" cy="74" r="6" fill="#c9a227" />
          <circle cx="194" cy="56" r="5" fill="#8a5a22" stroke="#3d240d" />
        </g>
        <rect x="150" y="68" width="10" height="12" fill="#2a2022" />
        {/* thread on its pin */}
        <rect x="88" y="10" width="14" height="20" rx="2" fill="#a8124a" />
        <path d="M95 8 L95 30" stroke="#d7d9dc" strokeWidth="2" />
        <path d="M88 16 L51 60" stroke="#a8124a" strokeWidth="1" />
        {/* the needle bar and foot */}
        <g className="needle-bob">
          <rect x="48" y="84" width="6" height="26" fill="#d7d9dc" />
          <path d="M51 110 L51 130" stroke="#f4f1ea" strokeWidth="1.8" />
        </g>
        <path d="M40 128 L62 128 L62 133 L40 133 Z" fill="#b9bdc2" />
        {/* cloth under the needle */}
        <path d="M4 134 C30 126 70 138 100 132 L100 138 L4 138 Z" fill="#0f4a3c" />
        <path d="M10 133 L92 133" stroke="#f3d77c" strokeWidth="1.4" strokeDasharray="5 4" />
      </svg>
    </Drift>
  );
}

// A needle pulling a line of running stitches across the page.
export function StitchLine({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative h-8 overflow-hidden ${className}`}>
      <svg width="100%" height="32" className="block">
        <line x1="0" y1="16" x2="100%" y2="16" stroke="#c9a227" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="14 10" className="stitch" />
      </svg>
      <svg viewBox="0 0 90 20" width="90" height="20" className="needle absolute top-1.5">
        <path d="M2 10 L74 6.500 Q88 10 74 13.500 Z" fill="#e9e6df" stroke="#8b8f94" strokeWidth="0.8" />
        <ellipse cx="14" cy="10" rx="6" ry="1.6" fill="#2b0a12" />
      </svg>
    </div>
  );
}
