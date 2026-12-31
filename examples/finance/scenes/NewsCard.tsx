import React from "react";
import { AbsoluteFill } from "remotion";
import { MarketBackground } from "./lib/MarketBackground";
import { AMBER, Brand } from "./lib/parts";

// ニュース 1 件のカード（縦型向け）
type Props = {
  seed?: number;
  brand?: string;
  page?: string;
  headline?: string;
  summary?: string;
  source?: string;
};

const NewsCard: React.FC<Props> = (p) => (
  <AbsoluteFill style={{ background: "linear-gradient(160deg,#0b1730 0%,#14284f 55%,#0b1730 100%)", fontFamily: '"Noto Sans JP", "Noto Sans CJK JP", sans-serif', color: "#fff" }}>
    <MarketBackground seed={p.seed ?? 1} />
    <AbsoluteFill>
      <Brand text={p.brand} />
      {p.page && (
        <div style={{ position: "absolute", top: 110, right: 50, background: AMBER, color: "#0b1730", fontWeight: 900, fontSize: 34, padding: "6px 22px", borderRadius: 30 }}>{p.page}</div>
      )}
      <div style={{ position: "absolute", top: 520, left: 50, right: 50, border: `4px solid ${AMBER}`, borderRadius: 28, background: "rgba(8,14,32,0.82)", padding: "46px 44px" }}>
        <div style={{ fontSize: 68, fontWeight: 900, textAlign: "center", lineHeight: 1.3, whiteSpace: "pre-wrap", paddingBottom: 22, borderBottom: "3px solid #fff", marginBottom: 28 }}>{p.headline}</div>
        <div style={{ fontSize: 46, fontWeight: 600, textAlign: "center", lineHeight: 1.55 }}>{p.summary}</div>
        {p.source && <div style={{ fontSize: 28, color: "#9fb0d6", textAlign: "right", marginTop: 26 }}>出典: {p.source}</div>}
      </div>
    </AbsoluteFill>
  </AbsoluteFill>
);

export default NewsCard;
