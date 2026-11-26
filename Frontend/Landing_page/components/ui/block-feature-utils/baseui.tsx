import React from "react";

export default function BaseUi({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M7 7h10v10H7z" fill="currentColor" fillOpacity="0.2" />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
    </svg>
  );
}
