import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";

// 短い辺を 1080px とする画面に部品を置き、実際の解像度へ拡大・縮小する
const useCanvas = () => {
  const { width, height } = useVideoConfig();
  const scale = Math.min(width, height) / 1080;
  return { scale, width: width / scale, height: height / scale, portrait: height > width };
};

const Canvas: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { scale, width, height } = useCanvas();
  if (scale === 1) return <AbsoluteFill>{children}</AbsoluteFill>;
  return (
    <div
      style={{ position: "absolute", left: 0, top: 0, width, height, transform: `scale(${scale})`, transformOrigin: "0 0" }}
    >
      {children}
    </div>
  );
};

export { Canvas, useCanvas };
