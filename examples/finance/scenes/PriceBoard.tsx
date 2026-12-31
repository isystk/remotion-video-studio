import React from "react";
import { AbsoluteFill } from "remotion";
import { MarketBackground } from "./lib/MarketBackground";
import { AMBER, Brand, ChangeBadge, COIN_COLOR } from "./lib/parts";

// 銘柄の価格一覧。2 件以下はニュース付き、3 件以上は枠の一覧（縦型向け）
type Props = {
  seed?: number;
  brand?: string;
  title?: string;
  updatedAt?: string;
  credit?: string;
  rows?: { symbol: string; usd: string; jpy?: string; change: number }[];
  news?: string[];
  newsTitle?: string;
};

const PriceBoard: React.FC<Props> = (p) => (
  <AbsoluteFill style={{ background: "linear-gradient(160deg,#0b1730 0%,#14284f 55%,#0b1730 100%)", fontFamily: '"Noto Sans JP", "Noto Sans CJK JP", sans-serif', color: "#fff" }}>
    <MarketBackground seed={p.seed ?? 1} />
    <AbsoluteFill style={{ padding: "110px 60px 0" }}>
      <Brand text={p.brand} />
      <div style={{ fontSize: 76, fontWeight: 900, textAlign: "center", marginTop: 90 }}>{p.title}</div>
      <div style={{ fontSize: 34, color: "#aab6d3", textAlign: "center", marginTop: 14 }}>{p.updatedAt}</div>
      <div style={{ height: 3, background: AMBER, margin: "26px 0 36px" }} />
      {(p.rows?.length ?? 0) <= 2 ? (
        <>
          {p.rows?.map((r) => (
            <div key={r.symbol} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 40 }}>
              <div>
                <div style={{ fontSize: 84, fontWeight: 900, color: COIN_COLOR[r.symbol] ?? "#fff" }}>{r.symbol}</div>
                <div style={{ fontSize: 96, fontWeight: 900, lineHeight: 1.1 }}>{r.usd}</div>
                <div style={{ fontSize: 40, color: "#cfd8ee", marginTop: 6 }}>≈ {r.jpy}</div>
              </div>
              <ChangeBadge v={r.change} size={50} />
            </div>
          ))}
          <div style={{ height: 3, background: AMBER, margin: "0 0 30px" }} />
          <div style={{ fontSize: 46, fontWeight: 800, color: AMBER, textAlign: "center", marginBottom: 22 }}>{p.newsTitle ?? "本日のニュース"}</div>
          {p.news?.map((t, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, fontSize: 42, fontWeight: 600, marginBottom: 20 }}>
              <div style={{ width: 54, height: 54, borderRadius: 27, background: AMBER, color: "#0b1730", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 34 }}>{i + 1}</div>
              <div>{t}</div>
            </div>
          ))}
        </>
      ) : (
        <>
          {p.rows?.map((r) => (
            <div key={r.symbol} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: `3px solid ${COIN_COLOR[r.symbol] ?? "#fff"}`, borderRadius: 22, padding: "26px 34px", marginBottom: 30, background: "rgba(8,16,36,0.6)" }}>
              <div style={{ fontSize: 58, fontWeight: 900, color: COIN_COLOR[r.symbol] ?? "#fff", width: 190 }}>{r.symbol}</div>
              <div style={{ fontSize: 58, fontWeight: 800 }}>{r.usd}</div>
              <ChangeBadge v={r.change} size={40} />
            </div>
          ))}
        </>
      )}
      {p.credit && (
        <div style={{ position: "absolute", bottom: 70, left: 0, right: 0, textAlign: "center", fontSize: 26, color: "#8d9bbd" }}>{p.credit}</div>
      )}
    </AbsoluteFill>
  </AbsoluteFill>
);

export default PriceBoard;
