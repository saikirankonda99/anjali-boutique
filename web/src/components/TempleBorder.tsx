import { useId } from "react";

// A row of small triangles, the "temple" border woven along the edge of
// South Indian silk sarees. Used as the site's one decorative device.
export default function TempleBorder({
  color,
  size = 12,
  className = "",
}: {
  color: string;
  size?: number;
  className?: string;
}) {
  const id = `temple-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const width = size * 1.5;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="100%"
      height={size}
      className={`block ${className}`}
    >
      <defs>
        <pattern id={id} width={width} height={size} patternUnits="userSpaceOnUse">
          <path d={`M0 ${size} L${width / 2} 0 L${width} ${size} Z`} fill={color} />
        </pattern>
      </defs>
      <rect width="100%" height={size} fill={`url(#${id})`} />
    </svg>
  );
}
