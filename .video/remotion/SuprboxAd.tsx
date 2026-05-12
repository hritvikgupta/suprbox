import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  FileText,
  Key,
  Shield,
  Check,
  X,
  Eye,
  EyeOff,
  ListFilter,
  FileX,
  Gauge,
  Clock,
  BookOpen,
  Copy,
  Hourglass,
} from "lucide-react";
import { fonts, FPS, WIDTH, HEIGHT } from "./theme";

const f = (s: number) => Math.round(s * FPS);

// ─────────── Palette ───────────

const BG = "#f4f1e6";
const INK = "#1a1a1a";
const INK2 = "#6b6b6b";
const INK3 = "#a3a3a3";
const LINE = "#e5e1d4";
const ACCENT = "#fff05a";
const OK = "#1e8a4e";
const ERR = "#b13a2f";
const WARN = "#b6741b";
const PAPER = "#ffffff";

const BRAND_FILES = [
  "brands/claude.svg",
  "brands/openai.svg",
  "brands/gemini.svg",
  "brands/llama.svg",
  "brands/mistral.svg",
  "brands/cursor.svg",
  "brands/langchain.svg",
  "brands/crewai.svg",
  "brands/autogen.svg",
  "brands/n8n.svg",
  "brands/zapier.svg",
  "brands/mcp.svg",
];

// ─────────── Firewall catalog (9 from lib/rules/labels.ts) ───────────

type Firewall = {
  num: string;
  icon: React.ReactNode;
  title: string;
  sub: string;
  body: string;
};

const FIREWALLS: Firewall[] = [
  {
    num: "01",
    icon: <Shield size={56} />,
    title: "Classification",
    sub: "Block by sensitivity level",
    body: "Tag anything Restricted, Confidential or Public. The gate denies reads that exceed the agent's clearance.",
  },
  {
    num: "02",
    icon: <EyeOff size={56} />,
    title: "Data detector",
    sub: "Catch raw PII before it leaves",
    body: "Inline scans for SSNs, account numbers and credentials. Redact, deny, or alert — your call.",
  },
  {
    num: "03",
    icon: <ListFilter size={56} />,
    title: "Content keywords",
    sub: "Match on filename or path",
    body: "Glob-match document paths. salaries.xlsx, /restricted/*, MSA-*.docx — pin them per agent.",
  },
  {
    num: "04",
    icon: <FileX size={56} />,
    title: "Edit & delete",
    sub: "Pin sensitive files to read-only",
    body: "Strip write and delete from any key. Even with a leaked key, mutations are denied at the gate.",
  },
  {
    num: "05",
    icon: <Gauge size={56} />,
    title: "Rate limit",
    sub: "Throttle runaway requesters",
    body: "Cap requests per minute, per hour. Stops infinite-loop agents and reconnaissance scans.",
  },
  {
    num: "06",
    icon: <Clock size={56} />,
    title: "Time window",
    sub: "Block weekends and off-hours",
    body: "Deny access outside business hours. Useful for legal, HR, and finance where nothing should run at 3am.",
  },
  {
    num: "07",
    icon: <BookOpen size={56} />,
    title: "Read scope",
    sub: "Restrict to a vault subset",
    body: "Scope a key to specific vaults. The research bot reads Sales — never HR, never Finance.",
  },
  {
    num: "08",
    icon: <Copy size={56} />,
    title: "Copy & download",
    sub: "Stop exfiltration paths",
    body: "Block bulk export and snapshot endpoints. Agents read what they need — they don't take the file home.",
  },
  {
    num: "09",
    icon: <Hourglass size={56} />,
    title: "Session TTL",
    sub: "Expire agent leases",
    body: "Short-lived sessions force re-auth. A stale key from yesterday cannot read today.",
  },
];

// ─────────── Scene timing ───────────

const SCENES = {
  CardOpen: f(2.4),
  CardPicture: f(2.4),
  Threat: f(3.0),
  CardIntro: f(2.8),
  CardNow: f(2.4),
  Block: f(3.2),
  CardGate: f(2.2),
  Gate: f(4.0),
  CardFirewalls: f(2.4),
  Firewalls: f(4.0),
  CardRecorded: f(2.2),
  AuditZoom: f(7.0),
  Counter: f(3.0),
  CTA: f(3.6),
} as const;

const ORDER = Object.keys(SCENES) as (keyof typeof SCENES)[];
export const SUPRBOX_AD_TOTAL = ORDER.reduce((a, k) => a + SCENES[k], 0);

// ─────────── Primitives ───────────

const Grain: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      backgroundImage:
        "radial-gradient(circle at 30% 20%, rgba(0,0,0,0.025), transparent 50%), radial-gradient(circle at 70% 80%, rgba(0,0,0,0.025), transparent 55%)",
    }}
  />
);

const useEnter = (delay: number) => {
  const frame = useCurrentFrame();
  const e = spring({ frame: frame - delay, fps: FPS, config: { damping: 14, mass: 0.55 } });
  const op = interpolate(frame - delay, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return { e, op };
};

const AgentChip: React.FC<{
  src: string;
  size?: number;
  blocked?: boolean;
}> = ({ src, size = 72, blocked }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.22,
      background: PAPER,
      border: `1px solid ${blocked ? ERR : LINE}`,
      boxShadow: blocked
        ? `0 0 0 3px rgba(177,58,47,0.18), 0 6px 18px rgba(20,18,15,0.10)`
        : "0 6px 18px rgba(20,18,15,0.10)",
      display: "grid",
      placeItems: "center",
      position: "relative",
    }}
  >
    <Img src={staticFile(src)} style={{ width: size * 0.55, height: size * 0.55 }} />
    {blocked && (
      <div
        style={{
          position: "absolute",
          right: -8,
          top: -8,
          width: 26,
          height: 26,
          borderRadius: "50%",
          background: ERR,
          color: PAPER,
          display: "grid",
          placeItems: "center",
          boxShadow: "0 4px 10px rgba(177,58,47,0.4)",
        }}
      >
        <X size={14} strokeWidth={3} />
      </div>
    )}
  </div>
);

const DocCard: React.FC<{
  label: string;
  tone?: "ok" | "danger" | "muted";
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}> = ({ label, tone = "muted", width = 160, height = 200, style }) => {
  const border = tone === "danger" ? ERR : tone === "ok" ? OK : LINE;
  const tint = tone === "danger" ? "#fbe5e2" : tone === "ok" ? "#e3f1e8" : PAPER;
  return (
    <div
      style={{
        width,
        height,
        background: tint,
        border: `1.5px solid ${border}`,
        borderRadius: 8,
        boxShadow: "0 8px 22px rgba(20,18,15,0.10)",
        padding: 14,
        position: "relative",
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: fonts.sans,
          fontSize: 13,
          fontWeight: 500,
          color: tone === "danger" ? ERR : INK,
          marginBottom: 10,
          letterSpacing: "-0.005em",
        }}
      >
        {label}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {[0.9, 0.7, 0.85, 0.55, 0.75, 0.4].map((w, i) => (
          <div
            key={i}
            style={{
              height: 4,
              width: `${w * 100}%`,
              background: tone === "danger" ? "#d8a39d" : "#cfcdc3",
              borderRadius: 2,
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: 18,
          height: 18,
          background: BG,
          borderLeft: `1.5px solid ${border}`,
          borderBottom: `1.5px solid ${border}`,
          borderBottomLeftRadius: 4,
        }}
      />
    </div>
  );
};

// ─────────── WordsPop ───────────

const WordsPop: React.FC<{
  children: string;
  fontSize: number;
  delay?: number;
  perWord?: number;
  italicWords?: string[];
  highlightWords?: string[];
  lineHeight?: number;
  weight?: number;
  color?: string;
}> = ({
  children,
  fontSize,
  delay = 0,
  perWord = 5,
  italicWords = [],
  highlightWords = [],
  lineHeight = 1.0,
  weight = 500,
  color = INK,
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
        letterSpacing: "-0.04em",
        lineHeight,
        textAlign: "center",
        maxWidth: 1700,
      }}
    >
      {words.map((w, i) => {
        const local = frame - delay - i * perWord;
        const e = spring({ frame: local, fps: FPS, config: { damping: 14, mass: 0.55 } });
        const op = interpolate(local, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const clean = w.replace(/[^a-zA-Z]/g, "");
        const isItalic = italicWords.includes(clean);
        const isHl = highlightWords.includes(clean);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              transform: `translateY(${(1 - e) * 56}px)`,
              opacity: op,
              marginRight: "0.28em",
              fontFamily: isItalic ? fonts.serif : fonts.sans,
              fontStyle: isItalic ? "italic" : "normal",
              fontWeight: isItalic ? 400 : weight,
              color: isHl ? INK : color,
              background: isHl ? ACCENT : "transparent",
              boxShadow: isHl ? `0.18em 0 0 ${ACCENT}, -0.18em 0 0 ${ACCENT}` : "none",
            }}
          >
            {w}
          </span>
        );
      })}
    </h1>
  );
};

// ─────────── Chapter cards ───────────

const CardOpenScene: React.FC = () => (
  <AbsoluteFill
    style={{
      background: BG,
      alignItems: "center",
      justifyContent: "center",
      padding: "0 140px",
    }}
  >
    <Grain />
    <WordsPop
      fontSize={132}
      italicWords={["sees"]}
      delay={2}
      perWord={5}
      lineHeight={1.05}
    >
      Because your AI sees too much.
    </WordsPop>
  </AbsoluteFill>
);

const CardIntroScene: React.FC = () => {
  const icon = useEnter(0);
  return (
    <AbsoluteFill
      style={{
        background: BG,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 28,
      }}
    >
      <Grain />
      <div
        style={{
          opacity: icon.op,
          transform: `translateY(${(1 - icon.e) * -18}px) scale(${0.85 + icon.e * 0.15})`,
        }}
      >
        <Img
          src={staticFile("suprbox-icon-black.png")}
          style={{ width: 168, height: 168, display: "block" }}
        />
      </div>
      <WordsPop fontSize={104} delay={f(0.5)} perWord={5} weight={500}>
        Introducing suprbox
      </WordsPop>
    </AbsoluteFill>
  );
};

const CardPictureScene: React.FC = () => (
  <AbsoluteFill
    style={{
      background: BG,
      alignItems: "center",
      justifyContent: "center",
      padding: "0 140px",
    }}
  >
    <Grain />
    <WordsPop
      fontSize={96}
      italicWords={["attacks."]}
      delay={2}
      perWord={4}
      lineHeight={1.1}
    >
      Secure your data from AI agents and cyber attacks.
    </WordsPop>
  </AbsoluteFill>
);

const CardNowScene: React.FC = () => (
  <AbsoluteFill
    style={{
      background: BG,
      alignItems: "center",
      justifyContent: "center",
      padding: "0 140px",
    }}
  >
    <Grain />
    <WordsPop
      fontSize={120}
      highlightWords={["signed."]}
      delay={2}
      perWord={5}
      lineHeight={1.05}
    >
      Every request gated. Every read signed.
    </WordsPop>
  </AbsoluteFill>
);

const CardGateScene: React.FC = () => (
  <AbsoluteFill
    style={{
      background: BG,
      alignItems: "center",
      justifyContent: "center",
      padding: "0 140px",
    }}
  >
    <Grain />
    <WordsPop
      fontSize={156}
      highlightWords={["gate"]}
      delay={2}
      perWord={6}
    >
      One gate. Every request.
    </WordsPop>
  </AbsoluteFill>
);

const CardFirewallsScene: React.FC = () => (
  <AbsoluteFill
    style={{
      background: BG,
      alignItems: "center",
      justifyContent: "center",
      padding: "0 140px",
      flexDirection: "column",
      gap: 24,
    }}
  >
    <Grain />
    <WordsPop
      fontSize={148}
      highlightWords={["Nine"]}
      delay={2}
      perWord={6}
    >
      Nine firewalls. One vault.
    </WordsPop>
    <WordsPop fontSize={32} delay={f(0.9)} perWord={3} weight={400} color={INK2}>
      Stack the policies your security team would have built.
    </WordsPop>
  </AbsoluteFill>
);

const CardRecordedScene: React.FC = () => (
  <AbsoluteFill
    style={{
      background: BG,
      alignItems: "center",
      justifyContent: "center",
      padding: "0 140px",
    }}
  >
    <Grain />
    <WordsPop
      fontSize={148}
      italicWords={["recorded"]}
      delay={2}
      perWord={5}
    >
      Every read, recorded.
    </WordsPop>
  </AbsoluteFill>
);

// ─────────── Threat (no caption) ───────────

const ThreatScene: React.FC = () => {
  const frame = useCurrentFrame();

  const agents = BRAND_FILES.slice(0, 8).map((file, i) => {
    const angle = (i / 8) * Math.PI * 2 + 0.4;
    const startRadius = 1300;
    const endRadius = 380;
    const t = spring({
      frame: frame - i * 2,
      fps: FPS,
      config: { damping: 22, mass: 1.1 },
    });
    const radius = interpolate(t, [0, 1], [startRadius, endRadius]);
    const op = interpolate(frame - i * 2, [0, 10], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const x = WIDTH / 2 + Math.cos(angle) * radius;
    const y = HEIGHT / 2 + Math.sin(angle) * radius * 0.62;
    const scale = interpolate(t, [0, 1], [0.5, 1]);
    return { file, x, y, op, scale };
  });

  const flashStart = f(1.6);
  const flash = interpolate(frame, [flashStart, flashStart + 6, flashStart + 30], [0, 1, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Grain />

      <div
        style={{
          position: "absolute",
          left: WIDTH / 2 - 240,
          top: HEIGHT / 2 - 140,
          width: 480,
          height: 280,
        }}
      >
        <div style={{ position: "absolute", top: 30, left: 30, transform: "rotate(-6deg)" }}>
          <DocCard label="board-deck.pdf" />
        </div>
        <div style={{ position: "absolute", top: 14, left: 160, transform: "rotate(3deg)" }}>
          <DocCard label="MSA-acme.docx" />
        </div>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 300,
            transform: "rotate(-2deg)",
            filter: flash > 0 ? `drop-shadow(0 0 ${flash * 36}px ${ERR})` : "none",
          }}
        >
          <DocCard label="salaries.xlsx" tone={flash > 0.3 ? "danger" : "muted"} />
        </div>
      </div>

      {agents.map((a, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: a.x - 36,
            top: a.y - 36,
            opacity: a.op,
            transform: `scale(${a.scale})`,
          }}
        >
          <AgentChip src={a.file} size={72} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ─────────── Block ───────────

const BlockScene: React.FC = () => {
  const frame = useCurrentFrame();

  const drop = spring({ frame, fps: FPS, config: { damping: 10, mass: 0.5, stiffness: 110 } });
  const ty = interpolate(drop, [0, 1], [-700, 0]);
  const rotate = interpolate(drop, [0, 1], [-18, 0]);

  const impactStart = 8;
  const ripple = interpolate(frame - impactStart, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rippleOp = interpolate(frame - impactStart, [0, 14, 28], [0, 0.7, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const ringDelay = 12;
  const ringE = spring({
    frame: frame - ringDelay,
    fps: FPS,
    config: { damping: 16, mass: 1.0 },
  });

  const blockedStart = f(1.4);

  const cy = HEIGHT / 2;

  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Grain />

      <div
        style={{
          position: "absolute",
          left: WIDTH / 2,
          top: cy,
          width: 200 + ripple * 1400,
          height: 200 + ripple * 1400,
          borderRadius: "50%",
          border: `2px solid ${INK}`,
          opacity: rippleOp,
          transform: "translate(-50%, -50%)",
        }}
      />

      {BRAND_FILES.slice(0, 8).map((file, i) => {
        const angle = (i / 8) * Math.PI * 2 + 0.4;
        const radius = interpolate(ringE, [0, 1], [600, 380]);
        const x = WIDTH / 2 + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius * 0.62;
        const op = interpolate(frame - ringDelay, [0, 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const isBlocked = frame > blockedStart;
        return (
          <div
            key={file}
            style={{
              position: "absolute",
              left: x - 36,
              top: y - 36,
              opacity: op,
            }}
          >
            <AgentChip src={file} size={72} blocked={isBlocked} />
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: WIDTH / 2,
          top: cy,
          transform: `translate(-50%, -50%) translateY(${ty}px) rotate(${rotate}deg)`,
          filter: "drop-shadow(0 30px 60px rgba(20,18,15,0.25))",
        }}
      >
        <Img src={staticFile("suprbox-icon-black.png")} style={{ width: 260, height: 260 }} />
      </div>
    </AbsoluteFill>
  );
};

// ─────────── Gate ───────────

const Checkpoint: React.FC<{
  delay: number;
  icon: React.ReactNode;
  label: string;
  x: number;
  cy: number;
}> = ({ delay, icon, label, x, cy }) => {
  const frame = useCurrentFrame();
  const lit = spring({ frame: frame - delay, fps: FPS, config: { damping: 14 } });
  const op = interpolate(frame - delay, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glow = interpolate(frame - delay, [0, 6, 16], [0, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ position: "absolute", left: x - 64, top: cy - 64 }}>
      <div
        style={{
          width: 128,
          height: 128,
          borderRadius: "50%",
          background: PAPER,
          border: `2px solid ${INK}`,
          display: "grid",
          placeItems: "center",
          opacity: op,
          transform: `scale(${0.6 + lit * 0.4})`,
          boxShadow: `0 0 ${glow * 36}px ${ACCENT}, 0 12px 30px rgba(20,18,15,0.12)`,
        }}
      >
        <div style={{ color: INK }}>{icon}</div>
      </div>
      <div
        style={{
          marginTop: 14,
          textAlign: "center",
          fontFamily: fonts.sans,
          fontSize: 18,
          fontWeight: 500,
          color: INK,
          opacity: op,
          width: 128,
          letterSpacing: "-0.005em",
        }}
      >
        {label}
      </div>
    </div>
  );
};

const GateScene: React.FC = () => {
  const frame = useCurrentFrame();

  const cy = HEIGHT / 2;
  const travel = interpolate(frame, [f(0.4), f(2.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const packetX = 240 + travel * 1440;

  const lineProgress = interpolate(frame, [f(0.3), f(2.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const result = useEnter(f(2.6));

  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Grain />

      <div
        style={{
          position: "absolute",
          left: 200,
          top: cy - 1,
          height: 2,
          width: 1520,
          background: LINE,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 200,
          top: cy - 1,
          height: 2,
          width: 1520 * lineProgress,
          background: INK,
        }}
      />

      <div style={{ position: "absolute", left: 120, top: cy - 60 }}>
        <AgentChip src="brands/claude.svg" size={120} />
      </div>

      <div
        style={{
          position: "absolute",
          right: 80,
          top: cy - 80,
          width: 160,
          height: 160,
          background: PAPER,
          border: `1.5px solid ${LINE}`,
          borderRadius: 18,
          display: "grid",
          placeItems: "center",
          boxShadow: "0 14px 36px rgba(20,18,15,0.12)",
        }}
      >
        <Img src={staticFile("suprbox-icon-black.png")} style={{ width: 96, height: 96 }} />
      </div>

      <Checkpoint delay={f(0.7)} icon={<Key size={36} />} label="Identify" x={620} cy={cy} />
      <Checkpoint delay={f(1.2)} icon={<Shield size={36} />} label="Evaluate" x={960} cy={cy} />
      <Checkpoint delay={f(1.7)} icon={<FileText size={36} />} label="Log" x={1300} cy={cy} />

      <div
        style={{
          position: "absolute",
          left: packetX - 18,
          top: cy - 18,
          width: 36,
          height: 36,
          borderRadius: "50%",
          background: ACCENT,
          border: `2px solid ${INK}`,
          boxShadow: `0 0 24px ${ACCENT}`,
        }}
      />

      <div
        style={{
          position: "absolute",
          right: 120,
          top: cy - 200,
          opacity: result.op,
          transform: `scale(${0.6 + result.e * 0.4})`,
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: OK,
          color: PAPER,
          padding: "12px 22px",
          borderRadius: 999,
          fontFamily: fonts.sans,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: "-0.005em",
          boxShadow: "0 16px 36px rgba(30,138,78,0.35)",
        }}
      >
        <Check size={24} strokeWidth={3} /> Signed
      </div>
    </AbsoluteFill>
  );
};

// ─────────── Firewalls grid (single professional scene) ───────────

const FirewallsScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Grain />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 540px)",
            gridTemplateRows: "repeat(3, 280px)",
            gap: 22,
          }}
        >
          {FIREWALLS.map((fw, i) => {
            const delay = f(0.15) + i * 4;
            const e = spring({
              frame: frame - delay,
              fps: FPS,
              config: { damping: 16, mass: 0.7 },
            });
            const op = interpolate(frame - delay, [0, 10], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={fw.num}
                style={{
                  background: PAPER,
                  border: `1px solid ${LINE}`,
                  borderRadius: 16,
                  boxShadow: "0 14px 30px rgba(20,18,15,0.08)",
                  padding: "26px 28px",
                  display: "flex",
                  flexDirection: "column",
                  opacity: op,
                  transform: `translateY(${(1 - e) * 18}px) scale(${0.96 + e * 0.04})`,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 18,
                  }}
                >
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 12,
                      background: ACCENT,
                      color: INK,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {/* Slightly smaller for grid */}
                    <div style={{ transform: "scale(0.7)" }}>{fw.icon}</div>
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 14,
                      fontWeight: 500,
                      color: INK3,
                      letterSpacing: "-0.005em",
                    }}
                  >
                    {fw.num} / 09
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 28,
                    fontWeight: 600,
                    color: INK,
                    letterSpacing: "-0.025em",
                    lineHeight: 1.0,
                    marginBottom: 8,
                  }}
                >
                  {fw.title}
                </div>
                <div
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 17,
                    fontWeight: 400,
                    color: INK2,
                    letterSpacing: "-0.005em",
                    lineHeight: 1.35,
                  }}
                >
                  {fw.sub}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─────────── Audit zoom ───────────
// Open zoomed in on the DENIED row, then pull back to reveal the full log.

type AuditRow = {
  ts: string;
  agent: string;
  file: string;
  vault: string;
  result: "OK" | "DENIED" | "APPROVAL";
  match?: string; // only on the focal DENIED row
};

const AUDIT_ROWS: AuditRow[] = [
  { ts: "14:01:48.102", agent: "research-bot", file: "pipeline-q4.csv", vault: "Sales", result: "OK" },
  { ts: "14:01:56.317", agent: "legal-review", file: "MSA-acme.docx", vault: "Legal", result: "APPROVAL" },
  { ts: "14:02:04.882", agent: "copilot-eng", file: "design-rfc-014.md", vault: "Engineering", result: "OK" },
  { ts: "14:02:14.220", agent: "research-bot", file: "salaries.xlsx", vault: "HR", result: "DENIED", match: "matched rule \"Block salaries.xlsx for non-HR keys\"" },
  { ts: "14:02:19.541", agent: "onboarding-bot", file: "policy.md", vault: "People", result: "OK" },
  { ts: "14:02:27.913", agent: "crew-1", file: "board-deck.pdf", vault: "Finance", result: "DENIED" },
  { ts: "14:02:35.108", agent: "mcp-edge", file: "ssn-roster.csv", vault: "HR", result: "DENIED" },
];

const FOCUS_INDEX = 3;
const LIST_W = 1180;
const ROW_H_NORMAL = 78;
const ROW_H_FOCUS_EXPANDED = 200;

function computeRowCenters(focusH: number): number[] {
  const centres: number[] = [];
  for (let i = 0; i < FOCUS_INDEX; i++) {
    const distance = FOCUS_INDEX - i;
    centres[i] = -(focusH / 2 + (distance - 0.5) * ROW_H_NORMAL);
  }
  centres[FOCUS_INDEX] = 0;
  for (let i = FOCUS_INDEX + 1; i < AUDIT_ROWS.length; i++) {
    const distance = i - FOCUS_INDEX;
    centres[i] = focusH / 2 + (distance - 0.5) * ROW_H_NORMAL;
  }
  return centres;
}

const AuditZoomScene: React.FC = () => {
  const frame = useCurrentFrame();

  // Stage 1 (0 → 1.5s): hold zoomed-in card view.
  // Stage 2 (1.5 → 3.0s): smooth zoom-out.
  // Stage 3 (3.0s → end): hold full list.
  const zoomT = interpolate(frame, [f(1.5), f(3.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const eased =
    zoomT < 0.5 ? 2 * zoomT * zoomT : 1 - Math.pow(-2 * zoomT + 2, 2) / 2;

  // Zoomed-in scale chosen so the focus row fills ~80% of screen width.
  // At 1.55× the focus row width = 1180 * 1.55 = 1829px (within 1920 viewport).
  const scale = interpolate(eased, [0, 1], [1.55, 1]);

  // Browser chrome fades in only after we begin zooming out.
  const chromeOp = interpolate(frame, [f(2.2), f(3.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Non-focus rows fade in as we zoom out.
  const otherRowOp = interpolate(frame, [f(1.7), f(2.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // DENIED stamp on the focus row — slams in early, fades out as we pull back.
  const stampOp = interpolate(
    frame,
    [f(0.25), f(0.55), f(2.6), f(3.2)],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const stampScale = interpolate(frame, [f(0.25), f(0.6)], [2.2, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;

  const resultPalette = {
    OK: { bg: "#e3f1e8", fg: OK, dot: OK },
    DENIED: { bg: "#fbe5e2", fg: ERR, dot: ERR },
    APPROVAL: { bg: "#f5ebd6", fg: WARN, dot: WARN },
  };

  // Focal row collapses to a normal-height row as we zoom out.
  const focusH = interpolate(
    eased,
    [0, 1],
    [ROW_H_FOCUS_EXPANDED, ROW_H_NORMAL],
  );
  const rowCenters = computeRowCenters(focusH);
  const listTotalHeight = focusH + (AUDIT_ROWS.length - 1) * ROW_H_NORMAL;

  // Expanded layout (eyebrow + big agent name + match-rule subline) fades
  // out as we zoom out. Compact one-line layout fades in.
  const expandedOp = interpolate(eased, [0, 0.45], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const compactOp = interpolate(eased, [0.55, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const chromeH = 56;
  const framePadY = 24;
  const frameH = ROW_H_NORMAL * AUDIT_ROWS.length + framePadY * 2 + chromeH;
  const frameW = LIST_W + 80;

  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Grain />

      {/* Browser frame around the full list — fades in during zoom-out */}
      <div
        style={{
          position: "absolute",
          left: cx - frameW / 2,
          top: cy - frameH / 2,
          width: frameW,
          height: frameH,
          background: PAPER,
          border: `1px solid ${LINE}`,
          borderRadius: 16,
          boxShadow: "0 30px 80px rgba(20,18,15,0.12)",
          opacity: chromeOp,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "16px 22px",
            background: "#fafaf8",
            borderBottom: `1px solid ${LINE}`,
            height: chromeH,
            boxSizing: "border-box",
          }}
        >
          <div style={{ width: 11, height: 11, borderRadius: 999, background: "#d8d3c2" }} />
          <div style={{ width: 11, height: 11, borderRadius: 999, background: "#c4bea5" }} />
          <div style={{ width: 11, height: 11, borderRadius: 999, background: "#a3a3a3" }} />
          <div style={{ marginLeft: 16, fontFamily: fonts.sans, fontSize: 14, color: INK2 }}>
            app.suprbox.com / audit
          </div>
          <div
            style={{
              marginLeft: "auto",
              fontFamily: fonts.sans,
              fontSize: 13,
              color: INK3,
              letterSpacing: "-0.005em",
            }}
          >
            {AUDIT_ROWS.length} events · last 60s
          </div>
        </div>
      </div>

      {/* The list — zoomed/centred on the DENIED focus row */}
      <div
        style={{
          position: "absolute",
          left: cx,
          top: cy,
          width: LIST_W,
          height: listTotalHeight,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center center",
        }}
      >
        {AUDIT_ROWS.map((row, i) => {
          const isFocus = i === FOCUS_INDEX;
          const rowH = isFocus ? focusH : ROW_H_NORMAL;
          const centreY = rowCenters[i];
          const top = listTotalHeight / 2 + centreY - rowH / 2;
          const palette = resultPalette[row.result];
          const op = isFocus ? 1 : otherRowOp;

          // Compact one-line layout — used for all non-focus rows AND
          // for the focus row in the zoomed-out state.
          const compactLayout = (
            <div
              style={{
                position: "absolute",
                inset: 0,
                padding: "0 22px",
                display: "grid",
                gridTemplateColumns: "150px 32px 1fr 110px 90px",
                gap: 16,
                alignItems: "center",
              }}
            >
              <div
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 12,
                  color: INK3,
                  letterSpacing: "-0.005em",
                  fontWeight: 500,
                }}
              >
                {row.ts}
              </div>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: isFocus ? "#fbe5e2" : "#f0efeb",
                  color: isFocus ? ERR : INK2,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Eye size={12} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <span
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 15,
                    fontWeight: 600,
                    color: INK,
                    letterSpacing: "-0.01em",
                  }}
                >
                  {row.agent}
                </span>
                <span
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 10,
                    fontWeight: 500,
                    color: INK2,
                    background: "#f0efeb",
                    padding: "1px 6px",
                    borderRadius: 3,
                    letterSpacing: "0.04em",
                  }}
                >
                  GET
                </span>
                <span
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 13,
                    color: INK2,
                    fontWeight: 500,
                    letterSpacing: "-0.005em",
                  }}
                >
                  {row.file}
                </span>
              </div>
              <div
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 12,
                  color: INK2,
                  letterSpacing: "-0.005em",
                }}
              >
                {row.vault}
              </div>
              <div
                style={{
                  background: palette.bg,
                  color: palette.fg,
                  padding: "4px 9px",
                  borderRadius: 5,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  justifySelf: "end",
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: palette.dot,
                    display: "inline-block",
                  }}
                />
                {row.result}
              </div>
            </div>
          );

          // Expanded "cameo" layout — only on the focal row, only while zoomed in.
          const expandedLayout = isFocus ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                padding: "26px 32px",
                display: "grid",
                gridTemplateColumns: "60px 1fr 140px",
                gap: 24,
                alignItems: "center",
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 10,
                  background: "#fbe5e2",
                  color: ERR,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Eye size={22} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 13,
                    color: INK3,
                    letterSpacing: "0.16em",
                    textTransform: "uppercase",
                    fontWeight: 500,
                    marginBottom: 8,
                  }}
                >
                  {row.ts} · audit event
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 32,
                      fontWeight: 700,
                      color: INK,
                      letterSpacing: "-0.025em",
                    }}
                  >
                    {row.agent}
                  </span>
                  <span
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 14,
                      fontWeight: 500,
                      color: INK2,
                      background: "#f0efeb",
                      padding: "3px 10px",
                      borderRadius: 5,
                      letterSpacing: "0.06em",
                    }}
                  >
                    GET
                  </span>
                  <span
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 26,
                      color: INK,
                      fontWeight: 500,
                      letterSpacing: "-0.015em",
                    }}
                  >
                    {row.file}
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 15,
                    color: INK3,
                    letterSpacing: "-0.005em",
                  }}
                >
                  {row.vault} vault · {row.match}
                </div>
              </div>
              <div
                style={{
                  background: palette.bg,
                  color: palette.fg,
                  padding: "10px 18px",
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textAlign: "center",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  justifySelf: "end",
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: palette.dot,
                    display: "inline-block",
                  }}
                />
                {row.result}
              </div>
            </div>
          ) : null;

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                top,
                width: LIST_W,
                height: rowH - (isFocus ? 0 : 8),
                opacity: op,
                background: isFocus ? "#fdf3f1" : PAPER,
                border: `${isFocus ? 1.5 : 1}px solid ${isFocus ? "rgba(177,58,47,0.45)" : LINE}`,
                borderRadius: isFocus ? 12 : 10,
                boxShadow: isFocus
                  ? "0 14px 30px rgba(177,58,47,0.15)"
                  : "0 6px 14px rgba(20,18,15,0.04)",
                overflow: "hidden",
              }}
            >
              {isFocus ? (
                <>
                  <div style={{ opacity: expandedOp, position: "absolute", inset: 0 }}>
                    {expandedLayout}
                  </div>
                  <div style={{ opacity: compactOp, position: "absolute", inset: 0 }}>
                    {compactLayout}
                  </div>
                </>
              ) : (
                compactLayout
              )}
            </div>
          );
        })}

        {/* DENIED stamp — overlays the focus row, big and slammed in */}
        <div
          style={{
            position: "absolute",
            left: LIST_W - 280,
            top: listTotalHeight / 2 - 60,
            opacity: stampOp,
            transform: `scale(${stampScale}) rotate(-7deg)`,
            transformOrigin: "center center",
            fontFamily: fonts.sans,
            fontWeight: 800,
            fontSize: 42,
            color: ERR,
            border: `4px solid ${ERR}`,
            padding: "8px 22px",
            borderRadius: 8,
            letterSpacing: "0.06em",
            background: "rgba(245, 222, 219, 0.7)",
            pointerEvents: "none",
          }}
        >
          DENIED
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─────────── Counter ───────────

const Ticker: React.FC<{
  end: number;
  suffix?: string;
  label: string;
  color?: string;
  delay: number;
}> = ({ end, suffix = "", label, color = INK, delay }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame - delay, [0, f(1.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const eased = 1 - Math.pow(1 - t, 3);
  const value = Math.floor(eased * end);
  const op = interpolate(frame - delay, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const e = spring({ frame: frame - delay, fps: FPS, config: { damping: 16 } });
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        opacity: op,
        transform: `translateY(${(1 - e) * 14}px)`,
      }}
    >
      <div
        style={{
          fontFamily: fonts.sans,
          fontSize: 156,
          fontWeight: 600,
          letterSpacing: "-0.055em",
          color,
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {value.toLocaleString()}
        {suffix}
      </div>
      <div
        style={{
          fontFamily: fonts.sans,
          fontSize: 20,
          color: INK2,
          fontWeight: 500,
          letterSpacing: "-0.005em",
        }}
      >
        {label}
      </div>
    </div>
  );
};

const CounterScene: React.FC = () => {
  const head = useEnter(0);
  return (
    <AbsoluteFill
      style={{
        background: BG,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 26,
      }}
    >
      <Grain />
      <div
        style={{
          fontFamily: fonts.sans,
          fontSize: 44,
          fontWeight: 500,
          color: INK,
          letterSpacing: "-0.025em",
          textAlign: "center",
          maxWidth: 1400,
          opacity: head.op,
          transform: `translateY(${(1 - head.e) * 14}px)`,
        }}
      >
        Block unauthorized AI agent access to your data.
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 110,
          alignItems: "center",
        }}
      >
        <Ticker end={1427} label="Requests" delay={f(0.4)} />
        <Ticker end={12} label="Blocked" color={ERR} delay={f(0.7)} />
        <Ticker end={100} suffix="%" label="Audited" color={OK} delay={f(1.0)} />
      </div>
    </AbsoluteFill>
  );
};

// ─────────── CTA ───────────

const CTAScene: React.FC = () => {
  const frame = useCurrentFrame();
  const logoE = spring({ frame, fps: FPS, config: { damping: 14, mass: 0.7 } });
  const logoOp = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  const tagDelay = f(0.4);
  const tagE = spring({ frame: frame - tagDelay, fps: FPS, config: { damping: 16 } });
  const tagOp = interpolate(frame - tagDelay, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const btnDelay = f(0.9);
  const btnE = spring({ frame: frame - btnDelay, fps: FPS, config: { damping: 14 } });
  const btnOp = interpolate(frame - btnDelay, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: BG,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 28,
      }}
    >
      <Grain />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          opacity: logoOp,
          transform: `translateY(${(1 - logoE) * 18}px)`,
        }}
      >
        <Img src={staticFile("suprbox-icon-black.png")} style={{ width: 112, height: 112 }} />
        <span
          style={{
            fontFamily: fonts.sans,
            fontSize: 128,
            fontWeight: 400,
            letterSpacing: "-0.05em",
            color: INK,
            lineHeight: 1,
          }}
        >
          suprbox
        </span>
      </div>
      <div
        style={{
          fontFamily: fonts.sans,
          fontSize: 36,
          color: INK,
          letterSpacing: "-0.02em",
          fontWeight: 500,
          opacity: tagOp,
          transform: `translateY(${(1 - tagE) * 12}px)`,
        }}
      >
        Your data.{" "}
        <span
          style={{
            background: ACCENT,
            boxShadow: `0.12em 0 0 ${ACCENT}, -0.12em 0 0 ${ACCENT}`,
          }}
        >
          Your rules.
        </span>
      </div>
      <div
        style={{
          background: INK,
          color: BG,
          padding: "20px 40px",
          borderRadius: 10,
          fontFamily: fonts.sans,
          fontSize: 28,
          fontWeight: 500,
          letterSpacing: "-0.01em",
          opacity: btnOp,
          transform: `scale(${0.9 + btnE * 0.1})`,
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginTop: 8,
        }}
      >
        suprbox.com
        <span style={{ fontFamily: fonts.serif, fontStyle: "italic" }}>→</span>
      </div>
    </AbsoluteFill>
  );
};

// ─────────── Composition ───────────

const SCENE_COMPONENTS: Record<keyof typeof SCENES, React.FC> = {
  CardOpen: CardOpenScene,
  CardPicture: CardPictureScene,
  Threat: ThreatScene,
  CardIntro: CardIntroScene,
  CardNow: CardNowScene,
  Block: BlockScene,
  CardGate: CardGateScene,
  Gate: GateScene,
  CardFirewalls: CardFirewallsScene,
  Firewalls: FirewallsScene,
  CardRecorded: CardRecordedScene,
  AuditZoom: AuditZoomScene,
  Counter: CounterScene,
  CTA: CTAScene,
};

export const SuprboxAd: React.FC = () => {
  let from = 0;
  const slots = ORDER.map((name) => {
    const dur = SCENES[name];
    const slot = { name, from, dur };
    from += dur;
    return slot;
  });

  const fadeIn = f(0.6);
  const fadeOut = f(1.2);
  const total = SUPRBOX_AD_TOTAL;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Audio
        src={staticFile("ad-music.mp3")}
        volume={(frame) =>
          interpolate(
            frame,
            [0, fadeIn, total - fadeOut, total],
            [0, 0.32, 0.32, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          )
        }
      />
      {slots.map(({ name, from, dur }) => {
        const Comp = SCENE_COMPONENTS[name];
        return (
          <Sequence key={name} from={from} durationInFrames={dur}>
            <Comp />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
