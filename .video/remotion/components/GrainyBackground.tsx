import React from "react";

const NOISE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.6 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;
const NOISE_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(NOISE_SVG)}")`;

export interface Blob {
  color: string;
  x: string | number;
  y: string | number;
  size: number;
  opacity?: number;
  blur?: number;
}

export const GrainyBackground: React.FC<{
  blobs?: Blob[];
  grainOpacity?: number;
}> = ({ blobs = [], grainOpacity = 0.18 }) => (
  <>
    {blobs.map((b, i) => (
      <div
        key={i}
        style={{
          position: "absolute",
          left: b.x,
          top: b.y,
          width: b.size,
          height: b.size,
          borderRadius: "50%",
          background: b.color,
          filter: `blur(${b.blur ?? 140}px)`,
          opacity: b.opacity ?? 0.35,
          pointerEvents: "none",
        }}
      />
    ))}
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundImage: NOISE_URL,
        opacity: grainOpacity,
        mixBlendMode: "overlay",
        pointerEvents: "none",
      }}
    />
  </>
);

// Subtle paper-on-paper warmth + a single brand-accent (yellow) glow.
// Matches the flat warm-cream feel of the Suprbox landing page.
export const DEFAULT_BLOBS: Blob[] = [
  { color: "#fff05a", x: "70%", y: "-10%", size: 620, opacity: 0.18 },
  { color: "#ece8d9", x: "-15%", y: "60%", size: 720, opacity: 0.55 },
  { color: "#d8d3c2", x: "55%", y: "75%", size: 560, opacity: 0.35 },
];
