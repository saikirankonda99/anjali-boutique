"use client";

import { useRef } from "react";

// Leans its content towards the mouse, like turning a card in your hand.
// Touch screens have no hover, so there the card sways gently by itself.
export default function Tilt({
  children,
  className = "",
  strength = 11,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  // Offsets the gentle sway used on touch screens, so cards do not move in step.
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const element = ref.current;
    if (!element || event.pointerType !== "mouse") return;
    const bounds = element.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    element.style.setProperty("--tilt-x", `${(-y * strength).toFixed(2)}deg`);
    element.style.setProperty("--tilt-y", `${(x * strength).toFixed(2)}deg`);
  };

  const onLeave = () => {
    const element = ref.current;
    if (!element) return;
    element.style.setProperty("--tilt-x", "0deg");
    element.style.setProperty("--tilt-y", "0deg");
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`tilt ${className}`}
      style={{ ["--sway-delay" as string]: `${delay}s` }}
    >
      {children}
    </div>
  );
}
