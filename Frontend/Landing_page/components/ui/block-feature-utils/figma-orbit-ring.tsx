import React from "react";

export default function FigmaOrbitRing({ className = "h-auto w-full" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 229 109"
      fill="none"
      className={className}
    >
      <ellipse
        cx="114.5"
        cy="54.5"
        rx="113.5"
        ry="53.5"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <ellipse
        cx="114.5"
        cy="54.5"
        rx="80"
        ry="38"
        stroke="currentColor"
        strokeOpacity="0.1"
        strokeWidth="1"
      />
    </svg>
  );
}
