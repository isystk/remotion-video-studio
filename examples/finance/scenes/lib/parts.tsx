import React from "react";

export const AMBER = "#f5a524";
export const COIN_COLOR: Record<string, string> = { BTC: "#f7931a", ETH: "#627eea", XRP: "#2f9bd8", SOL: "#9945ff", BNB: "#d9a21b" };

export const Brand: React.FC<{ text?: string }> = ({ text }) =>
  text ? (
    <div style={{ position: "absolute", top: 120, left: 0, right: 0, textAlign: "center", fontSize: 40, fontWeight: 800, color: AMBER, letterSpacing: 3 }}>
      {text}
    </div>
  ) : null;

export const ChangeBadge: React.FC<{ v: number; size: number }> = ({ v, size }) => (
  <div style={{ background: v < 0 ? "#f25a4a" : "#2fbf71", color: "#fff", fontWeight: 900, fontSize: size, padding: "10px 30px", borderRadius: 50, whiteSpace: "nowrap" }}>
    {v < 0 ? "↓" : "↑"} {v > 0 ? "+" : ""}{v.toFixed(2)}%
  </div>
);
