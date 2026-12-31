import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Canvas, useCanvas } from "../components/Canvas";

type Step = { label: string; sub?: string };
type Side = { head: string; body: string };

export type InfographicProps = {
  template: "hook" | "steps" | "compare" | "list" | "summary";
  title?: string;
  headline?: string;
  steps?: Step[];
  left?: Side;
  right?: Side;
  items?: string[];
  bgImage?: string;
  /** 省略時は 1080 / 1920 */
  width?: number;
  height?: number;
};

// 中央上寄りに光を置いた背景
const Background: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(42,90,168,0.55), rgba(11,23,48,0) 55%)" }} />
);

const FONT = '"Noto Sans JP", "Noto Sans CJK JP", sans-serif';
const ACCENT = "#38e0c0";
const GOLD = "#FFD700";

// 字幕(top:38%)と重ならないよう、タイトルは上部・本体は下部(58%〜)に配置する
const Title: React.FC<{ text?: string }> = ({ text }) => {
  const { portrait } = useCanvas();
  return text ? (
    <div style={{ position: "absolute", top: portrait ? 150 : 70, left: 70, right: 70, color: ACCENT, fontSize: 56, fontWeight: 700, letterSpacing: 4, textAlign: "center" }}>
      {text}
    </div>
  ) : null;
};

const Body: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { portrait, width } = useCanvas();
  // 横型と正方形は、下側の字幕(bottom:90 から 2 行)を避ける
  const side = portrait ? 70 : Math.max(70, (width - 1300) / 2);
  return (
    <div style={{ position: "absolute", top: portrait ? 1100 : 180, left: side, right: side, bottom: portrait ? 160 : 330, display: "flex", flexDirection: "column", justifyContent: "center", gap: portrait ? 28 : 16 }}>
      {children}
    </div>
  );
};

export const Infographic: React.FC<InfographicProps> = (p) => {
  const { portrait } = useCanvas();
  // 縦型は字幕を避けて下寄せ、横型と正方形は中央に置く
  const headline = (bottom: number): React.CSSProperties =>
    portrait
      ? { justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom }
      : { justifyContent: "center", alignItems: "center" };
  return (
  <AbsoluteFill style={{ background: "linear-gradient(160deg,#0b1730 0%,#14284f 55%,#0b1730 100%)", fontFamily: FONT, color: "#fff" }}>
    {p.bgImage ? (
      <AbsoluteFill>
        <Img src={staticFile(p.bgImage)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,12,30,0.35) 0%, rgba(5,12,30,0.15) 40%, rgba(5,12,30,0.55) 100%)" }} />
      </AbsoluteFill>
    ) : (
      <Background />
    )}
    <Canvas>
      <Title text={p.title} />

      {p.template === "hook" && (
        <AbsoluteFill style={headline(300)}>
          <div style={{ fontSize: 150, fontWeight: 900, color: GOLD, lineHeight: 1.1, textAlign: "center", textShadow: "0 6px 30px rgba(255,215,0,0.35)", whiteSpace: "pre-wrap" }}>
            {p.headline}
          </div>
        </AbsoluteFill>
      )}

      {p.template === "steps" && (
        <Body>
          {p.steps?.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 36, background: "rgba(255,255,255,0.07)", borderRadius: 28, padding: portrait ? "26px 36px" : "14px 36px", borderLeft: `10px solid ${ACCENT}` }}>
              <div style={{ fontSize: portrait ? 80 : 56, fontWeight: 900, color: ACCENT, width: 90 }}>{i + 1}</div>
              <div>
                <div style={{ fontSize: portrait ? 58 : 40, fontWeight: 700 }}>{s.label}</div>
                {s.sub && <div style={{ fontSize: portrait ? 36 : 26, color: "#b8c4de", marginTop: portrait ? 6 : 0 }}>{s.sub}</div>}
              </div>
            </div>
          ))}
        </Body>
      )}

      {p.template === "compare" && (
        <Body>
          <div style={{ display: "flex", gap: 28 }}>
            {[p.left, p.right].map((s, i) => (
              <div key={i} style={{ flex: 1, background: "rgba(255,255,255,0.07)", borderRadius: 28, padding: "44px 30px", borderTop: `10px solid ${i === 0 ? "#8aa0d0" : ACCENT}`, textAlign: "center" }}>
                <div style={{ fontSize: 50, fontWeight: 800, color: i === 0 ? "#b8c4de" : ACCENT, whiteSpace: "pre-wrap" }}>{s?.head}</div>
                <div style={{ fontSize: 44, fontWeight: 600, marginTop: 28, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{s?.body}</div>
              </div>
            ))}
          </div>
        </Body>
      )}

      {p.template === "list" && (
        <Body>
          {p.items?.map((t, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 28, background: "rgba(255,255,255,0.07)", borderRadius: 28, padding: portrait ? "34px 36px" : "18px 36px" }}>
              <div style={{ fontSize: portrait ? 64 : 46, color: GOLD }}>!</div>
              <div style={{ fontSize: portrait ? 50 : 38, fontWeight: 700, lineHeight: 1.4 }}>{t}</div>
            </div>
          ))}
        </Body>
      )}

      {p.template === "summary" && (
        <AbsoluteFill style={{ ...headline(320), padding: portrait ? "0 70px 320px" : "0 70px" }}>
          <div style={{ fontSize: 96, fontWeight: 900, textAlign: "center", lineHeight: 1.4, color: ACCENT, whiteSpace: "pre-wrap" }}>{p.headline}</div>
        </AbsoluteFill>
      )}
    </Canvas>
  </AbsoluteFill>
  );
};
