import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// 棒グラフが伸びる独自シーン。props は video.config.json の layers[].props で渡す
type Props = {
  title?: string;
  bars?: { label: string; value: number }[];
};

const BarChart: React.FC<Props> = ({ title, bars = [] }) => {
  // useCurrentFrame は、このレイヤーの startSec を 0 とする
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const unit = Math.min(width, height) / 1080;
  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <AbsoluteFill style={{ background: "#0b1730", color: "#fff", fontFamily: '"Noto Sans CJK JP", sans-serif', padding: 80 * unit }}>
      <div style={{ fontSize: 64 * unit, fontWeight: 700, textAlign: "center", opacity: interpolate(frame, [0, fps / 2], [0, 1], { extrapolateRight: "clamp" }) }}>
        {title}
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 60 * unit }}>
        {bars.map((bar, i) => {
          const grow = spring({ frame: frame - i * 8, fps, config: { damping: 200 } });
          return (
            <div key={bar.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 * unit }}>
              <div style={{ fontSize: 40 * unit }}>{Math.round(bar.value * grow)}</div>
              <div style={{ width: 160 * unit, height: (bar.value / max) * height * 0.55 * grow, background: "#38e0c0", borderRadius: 12 * unit }} />
              <div style={{ fontSize: 40 * unit }}>{bar.label}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export default BarChart;
