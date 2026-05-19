import React from "react";

interface AvatarProps {
  name?: string;
  role?: string;
  size?: number;
  style?: React.CSSProperties;
}

export default function Avatar({ name = "User", role = "ENGINEER", size = 30, style }: AvatarProps) {
  const isFemale = (n: string) => {
    const lower = n.toLowerCase();
    return lower.includes("sarah") || lower.includes("alice") || lower.includes("female") || lower.includes("girl") || lower.includes("woman") || lower.includes("femae");
  };

  const isFem = isFemale(name);

  return (
    <div style={{ width: size, height: size, borderRadius: "50%", flexShrink: 0, overflow: "hidden", display: "inline-flex", alignItems: "center", justifyContent: "center", ...style }}>
      {isFem ? (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
          <defs>
            <linearGradient id="femaleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill="url(#femaleGrad)" />
          <path d="M30 38C30 25 70 25 70 38C70 52 64 56 64 64V68H36V64C36 56 30 52 30 38Z" fill="#F8FAFC" opacity="0.3" />
          <circle cx="50" cy="38" r="15" fill="#F8FAFC" opacity="0.95" />
          <path d="M20 78C20 64.7 30.7 54 44 54H56C69.3 54 80 64.7 80 78V88H20V78Z" fill="#F8FAFC" opacity="0.95" />
        </svg>
      ) : (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
          <defs>
            <linearGradient id="maleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill="url(#maleGrad)" />
          <circle cx="50" cy="38" r="16" fill="#F8FAFC" opacity="0.95" />
          <path d="M18 78C18 64.7 28.7 54 42 54H58C71.3 54 82 64.7 82 78V88H18V78Z" fill="#F8FAFC" opacity="0.95" />
          <rect x="36" y="34" width="28" height="4" rx="2" fill="#1E293B" opacity="0.25" />
        </svg>
      )}
    </div>
  );
}
