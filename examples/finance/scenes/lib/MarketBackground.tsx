import React from "react";
import { AbsoluteFill } from "remotion";

const rnd = (seed: number) => {
  let x = seed * 9301 + 49297;
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280);
};

// 抽象的な相場チャート風の背景（ローソク足 + 折れ線 + 光）。文字の可読性のため低コントラスト
export const MarketBackground: React.FC<{ seed: number }> = ({ seed }) => {
  const r = rnd(seed + 3);
  const n = 22;
  let y = 900 + r() * 300;
  const pts: number[] = [];
  for (let i = 0; i < n; i++) {
    y = Math.min(1500, Math.max(500, y + (r() - 0.5) * 220));
    pts.push(y);
  }
  const x = (i: number) => (i / (n - 1)) * 1080;
  const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i)},${v}`).join(" ");
  return (
    <AbsoluteFill>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="glow" cx="50%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#2a5aa8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0b1730" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38e0c0" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38e0c0" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#glow)" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <line key={i} x1="0" x2="1080" y1={400 + i * 200} y2={400 + i * 200} stroke="#ffffff" strokeOpacity="0.04" />
        ))}
        {pts.map((v, i) => {
          const h = 40 + r() * 120;
          const up = r() > 0.45;
          const c = up ? "#38e0c0" : "#8aa0d0";
          return (
            <g key={i} opacity="0.16">
              <line x1={x(i)} x2={x(i)} y1={v - h} y2={v + h} stroke={c} strokeWidth="3" />
              <rect x={x(i) - 14} y={v - h / 2} width="28" height={h} fill={c} />
            </g>
          );
        })}
        <path d={`${line} L1080,1920 L0,1920 Z`} fill="url(#area)" />
        <path d={line} fill="none" stroke="#38e0c0" strokeOpacity="0.5" strokeWidth="4" />
      </svg>
    </AbsoluteFill>
  );
};
