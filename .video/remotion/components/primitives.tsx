import React from "react";
import { interpolate, spring, useCurrentFrame } from "remotion";
import { fonts, theme, FPS } from "../theme";

export const f = (seconds: number) => Math.round(seconds * FPS);

export const WordsPop: React.FC<{
  children: string;
  delay?: number;
  perWord?: number;
  fontSize: number;
  italicWords?: string[];
  serifWords?: string[];
  weight?: number;
  lineHeight?: number;
  align?: "left" | "center";
  maxWidth?: number;
  color?: string;
}> = ({
  children,
  delay = 0,
  perWord = 4,
  fontSize,
  italicWords = [],
  serifWords = [],
  weight = 500,
  lineHeight = 1.0,
  align = "center",
  maxWidth = 1500,
  color = theme.ink,
}) => {
  const frame = useCurrentFrame();
  const words = children.split(" ");
  return (
    <h1
      style={{
        fontFamily: fonts.sans,
        fontSize,
        fontWeight: weight,
        color,
        margin: 0,
        letterSpacing: "-0.038em",
        lineHeight,
        textAlign: align,
        maxWidth,
      }}
    >
      {words.map((w, i) => {
        const local = frame - delay - i * perWord;
        const e = spring({ frame: local, fps: FPS, config: { damping: 14, mass: 0.55 } });
        const op = interpolate(local, [0, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const clean = w.replace(/[^a-zA-Z]/g, "");
        const isItalic = italicWords.includes(clean);
        const isSerif = serifWords.includes(clean) || isItalic;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              transform: `translateY(${(1 - e) * 50}px)`,
              opacity: op,
              marginRight: "0.28em",
              fontFamily: isSerif ? fonts.serif : fonts.sans,
              fontStyle: isItalic ? "italic" : "normal",
              fontWeight: isSerif ? 400 : weight,
              color: theme.ink,
              background: isItalic ? theme.accent : "transparent",
              boxShadow: isItalic
                ? `0.18em 0 0 ${theme.accent}, -0.18em 0 0 ${theme.accent}`
                : "none",
            }}
          >
            {w}
          </span>
        );
      })}
    </h1>
  );
};

export const SpringIn: React.FC<{
  children: React.ReactNode;
  from?: "right" | "left" | "bottom" | "top";
  delay?: number;
  amount?: number;
  damping?: number;
  style?: React.CSSProperties;
}> = ({ children, from = "bottom", delay = 0, amount = 60, damping = 18, style }) => {
  const frame = useCurrentFrame();
  const e = spring({ frame: frame - delay, fps: FPS, config: { damping, mass: 0.85 } });
  const op = interpolate(frame - delay, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  let t = "";
  if (from === "right") t = `translateX(${(1 - e) * amount}px)`;
  else if (from === "left") t = `translateX(${(1 - e) * -amount}px)`;
  else if (from === "bottom") t = `translateY(${(1 - e) * amount}px)`;
  else t = `translateY(${(1 - e) * -amount}px)`;
  return (
    <div style={{ ...style, transform: t, opacity: op, willChange: "transform" }}>
      {children}
    </div>
  );
};

export const BrowserFrame: React.FC<{
  url?: string;
  width: number;
  height: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ url = "app.suprbox.com", width, height, children, style }) => (
  <div
    style={{
      width,
      height,
      borderRadius: 14,
      overflow: "hidden",
      background: theme.paper,
      border: `1px solid ${theme.line}`,
      boxShadow: "0 30px 80px rgba(20,18,15,0.14), 0 1px 2px rgba(20,18,15,0.04)",
      display: "flex",
      flexDirection: "column",
      ...style,
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "12px 18px",
        background: theme.paper2,
        borderBottom: `1px solid ${theme.line}`,
        flexShrink: 0,
      }}
    >
      <div style={{ width: 11, height: 11, borderRadius: 999, background: "#d8d3c2" }} />
      <div style={{ width: 11, height: 11, borderRadius: 999, background: "#c4bea5" }} />
      <div style={{ width: 11, height: 11, borderRadius: 999, background: "#a3a3a3" }} />
      <div style={{ marginLeft: 16, fontSize: 13, color: theme.ink3, fontFamily: fonts.sans }}>{url}</div>
    </div>
    <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>{children}</div>
  </div>
);

export const SuprboxLogo: React.FC<{ size?: number; gap?: number; fontSize?: number }> = ({
  size = 64,
  gap = 14,
  fontSize = 64,
}) => (
  <div style={{ display: "flex", alignItems: "center", gap }}>
    <div
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        background: theme.ink,
        color: theme.paper,
        display: "grid",
        placeItems: "center",
        fontFamily: fonts.mono,
        fontSize: size * 0.5,
        fontWeight: 700,
        letterSpacing: "-0.04em",
      }}
    >
      S
    </div>
    <span
      style={{
        fontFamily: fonts.sans,
        fontSize,
        fontWeight: 400,
        letterSpacing: "-0.04em",
        color: theme.ink,
        lineHeight: 1,
      }}
    >
      suprbox
    </span>
  </div>
);
