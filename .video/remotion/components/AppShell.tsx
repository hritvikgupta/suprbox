import React from "react";
import { Img, staticFile } from "remotion";
import {
  LayoutDashboard,
  Archive,
  Files,
  ListCheck,
  Key,
  CheckCircle2,
  FileText,
  Settings,
  HelpCircle,
  Book,
  Route,
} from "lucide-react";
import { theme, fonts } from "../theme";

// Mirrors /components/Layout.tsx exactly.
const SECTIONS = [
  {
    title: "Workspace",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
      { label: "Vaults", to: "/vaults", icon: Archive },
      { label: "Documents", to: "/documents", icon: Files },
    ],
  },
  {
    title: "Access control",
    items: [
      { label: "Rules", to: "/rules", icon: ListCheck },
      { label: "Agent keys", to: "/agent-keys", icon: Key },
      { label: "Approvals", to: "/approvals", icon: CheckCircle2 },
      { label: "Audit logs", to: "/audit", icon: FileText },
    ],
  },
  {
    title: "More",
    items: [
      { label: "Settings", to: "/settings", icon: Settings },
      { label: "FAQ", to: "/faq", icon: HelpCircle },
      { label: "What is this?", to: "/overview", icon: Book },
      { label: "How it works", to: "/how", icon: Route },
    ],
  },
] as const;

const ROUTE_TO_TITLE: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/vaults": "Vaults",
  "/documents": "Documents",
  "/rules": "Rules",
  "/agent-keys": "Agent keys",
  "/approvals": "Approvals",
  "/audit": "Audit logs",
  "/settings": "Settings",
};

export const AppShell: React.FC<{
  route: keyof typeof ROUTE_TO_TITLE | string;
  children: React.ReactNode;
  scale?: number;
}> = ({ route, children, scale = 1 }) => {
  const pageTitle = ROUTE_TO_TITLE[route] ?? "Dashboard";

  return (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: theme.bg,
        color: theme.ink,
        fontFamily: fonts.sans,
        display: "grid",
        gridTemplateColumns: "216px 1fr",
        gridTemplateRows: "46px 1fr",
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "top left",
        position: "relative",
      }}
    >
      {/* Top bar */}
      <header
        style={{
          gridColumn: "1 / 3",
          gridRow: 1,
          background: theme.surface,
          borderBottom: `0.5px solid ${theme.line}`,
          display: "flex",
          alignItems: "center",
          padding: "0 14px",
          minWidth: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: 202,
            height: "100%",
            paddingRight: 12,
            marginRight: 8,
            borderRight: `0.5px solid ${theme.line}`,
          }}
        >
          <Img
            src={staticFile("suprbox-icon-black.png")}
            style={{ width: 18, height: 18, display: "block" }}
          />
          <span
            style={{
              fontFamily: fonts.sans,
              fontSize: 20,
              fontWeight: 400,
              letterSpacing: "-0.04em",
              lineHeight: 1,
              color: theme.ink,
            }}
          >
            suprbox
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 12, color: theme.muted }}>
          <span>Workspace</span>
          <span style={{ color: theme.muted2, margin: "0 6px" }}>/</span>
          <b style={{ fontWeight: 500, color: theme.ink }}>{pageTitle}</b>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        style={{
          gridColumn: 1,
          gridRow: 2,
          background: theme.surface,
          borderRight: `0.5px solid ${theme.line}`,
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <nav style={{ flex: 1, padding: "8px 0", overflow: "hidden" }}>
          {SECTIONS.map((section, si) => (
            <div key={section.title}>
              {si > 0 && (
                <div
                  style={{
                    height: 0.5,
                    background: theme.line,
                    margin: "6px 12px",
                  }}
                />
              )}
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  padding: "8px 12px 4px",
                  color: theme.muted2,
                }}
              >
                {section.title}
              </div>
              {section.items.map((item) => {
                const active = item.to === route;
                return (
                  <div
                    key={item.to}
                    style={{
                      margin: "1px 8px",
                      padding: "5px 10px",
                      borderRadius: 6,
                      fontSize: 12.5,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: active ? theme.ink : theme.ink2,
                      fontWeight: active ? 500 : 400,
                      background: active ? theme.accent2 : "transparent",
                    }}
                  >
                    <item.icon
                      size={14}
                      color={active ? theme.accent : theme.muted}
                      style={{ flexShrink: 0 }}
                    />
                    <span style={{ flex: 1 }}>{item.label}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar footer (user pill) */}
        <div
          style={{
            flexShrink: 0,
            padding: "10px 12px",
            borderTop: `0.5px solid ${theme.line}`,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              background: theme.accent,
              color: "#fff",
              display: "grid",
              placeItems: "center",
              fontWeight: 600,
              fontSize: 10,
            }}
          >
            AV
          </div>
          <div style={{ fontSize: 11, color: theme.muted, lineHeight: 1.1 }}>
            you@suprbox.com
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main
        style={{
          gridColumn: 2,
          gridRow: 2,
          background: theme.bg,
          overflow: "hidden",
          minWidth: 0,
        }}
      >
        {children}
      </main>
    </div>
  );
};

// ─────────── Shared atoms used across content areas ───────────

export const Chip: React.FC<{
  tone?: "info" | "ok" | "warn" | "err" | "muted";
  children: React.ReactNode;
}> = ({ tone = "muted", children }) => {
  const palette = {
    info: { bg: theme.infoSoft, fg: theme.info },
    ok: { bg: theme.okSoft, fg: theme.ok },
    warn: { bg: theme.warnSoft, fg: theme.warn },
    err: { bg: theme.errSoft, fg: theme.err },
    muted: { bg: theme.surfaceSunk, fg: theme.muted },
  }[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "2px 8px",
        borderRadius: 4,
        fontSize: 10.5,
        fontWeight: 500,
        background: palette.bg,
        color: palette.fg,
        letterSpacing: "0.02em",
      }}
    >
      {children}
    </span>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    style={{
      background: theme.surface,
      border: `0.5px solid ${theme.line}`,
      borderRadius: theme.radius,
      ...style,
    }}
  >
    {children}
  </div>
);

export const SectionHeader: React.FC<{
  label: string;
  cta?: string;
}> = ({ label, cta }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    }}
  >
    <div
      style={{
        fontSize: 11,
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: "0.1em",
        color: theme.muted2,
      }}
    >
      {label}
    </div>
    {cta && (
      <div style={{ fontSize: 11, color: theme.accent }}>{cta}</div>
    )}
  </div>
);
