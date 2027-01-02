import React from "react";
import { AbsoluteFill, Html5Audio, Html5Video, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Canvas, useCanvas } from "../components/Canvas";
import { Live2D } from "../components/Live2D";
import { Subtitle } from "../components/Subtitle";
import { scenes } from "../scenes";
import type { VideoConfig, VideoLayer } from "../types/VideoConfig";

const KenBurnsImg: React.FC<{ src: string; durationInFrames: number }> = ({ src, durationInFrames }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, durationInFrames], [1, 1.08], { extrapolateRight: "clamp" });
  return (
    <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})` }} />
  );
};

const DynamicVideo: React.FC<VideoConfig> = (config) => {
  const { fps } = useVideoConfig();
  // 下からの余白は、画面の高さに比例させる
  const bottom = useCanvas().height / 1920;
  const sec = (s: number) => Math.round(s * fps);

  const renderLayer = (layer: VideoLayer, i: number) => {
    const from = sec(layer.startSec);
    const duration = sec(layer.endSec) - from;

    if (layer.type === "video") {
      return (
        <Sequence key={i} from={from} durationInFrames={duration}>
          <Html5Video
            src={staticFile(layer.path)}
            volume={layer.volume ?? 0}
            loop={layer.loop ?? false}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: layer.opacity ?? 1,
            }}
          />
        </Sequence>
      );
    }

    if (layer.type === "scene") {
      const Scene = scenes[layer.name];
      if (!Scene) {
        throw new Error(`独自シーン "${layer.name}" がありません。make copy-assets を実行し直してください`);
      }
      return (
        <Sequence key={i} from={from} durationInFrames={duration}>
          <AbsoluteFill style={{ opacity: layer.opacity ?? 1 }}>
            <Scene {...layer.props} />
          </AbsoluteFill>
        </Sequence>
      );
    }

    if (layer.type === "live2d") {
      return (
        <Sequence key={i} from={from} durationInFrames={duration}>
          <AbsoluteFill style={{ opacity: layer.opacity ?? 1 }}>
            <Live2D
              model={layer.model}
              startFrame={from}
              expr={layer.expr}
              exprs={layer.exprs}
              params={layer.params}
              height={layer.height}
              align={layer.align}
              offsetX={layer.offsetX}
              offsetY={layer.offsetY}
              moves={layer.moves}
              flip={layer.flip}
              sway={layer.sway}
              audio={layer.audio}
              audioStartSec={layer.audioStartSec}
            />
          </AbsoluteFill>
        </Sequence>
      );
    }

    return (
      <Sequence key={i} from={from} durationInFrames={duration}>
        <AbsoluteFill style={{ pointerEvents: "none", opacity: layer.opacity ?? 1 }}>
          <KenBurnsImg src={staticFile(layer.path)} durationInFrames={duration} />
        </AbsoluteFill>
      </Sequence>
    );
  };

  const subtitleLines = (config.subtitles ?? []).map((s) => ({
    startFrame: sec(s.startSec),
    endFrame: sec(s.endSec),
    text: s.text,
  }));

  const endcard = config.endcard;
  const endcardFrom = sec(endcard?.startSec ?? config.durationSec);
  const endcardDuration = sec(config.durationSec) - endcardFrom;

  const persistentDisclaimerDuration = config.persistentDisclaimer ? endcardFrom : 0;
  const logoMini = config.logoMini;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {config.bgm && <Html5Audio src={staticFile(config.bgm.path)} volume={config.bgm.volume} loop />}

      {config.layers?.map(renderLayer)}

      {config.audioTracks?.map((track, i) => (
        <Sequence key={i} from={sec(track.startSec)}>
          <Html5Audio src={staticFile(track.path)} volume={track.volume ?? 1} />
        </Sequence>
      ))}

      <Canvas>
        {logoMini?.ranges.map((range, i) => (
          <Sequence
            key={i}
            from={sec(range.startSec)}
            durationInFrames={sec(range.endSec) - sec(range.startSec)}
          >
            <AbsoluteFill style={{ pointerEvents: "none" }}>
              <Img
                src={staticFile(logoMini.path)}
                style={{ position: "absolute", bottom: 20, right: 20, width: 140 }}
              />
            </AbsoluteFill>
          </Sequence>
        ))}

        <Subtitle lines={subtitleLines} />

        {persistentDisclaimerDuration > 0 && (
          <Sequence from={0} durationInFrames={persistentDisclaimerDuration}>
            <AbsoluteFill
              style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 40 * bottom }}
            >
              <span
                style={{
                  color: "#ddd",
                  fontSize: 26,
                  fontFamily: '"Noto Sans CJK JP", sans-serif',
                  textAlign: "center",
                  textShadow: "0 1px 6px rgba(0,0,0,0.9)",
                }}
              >
                {config.persistentDisclaimer}
              </span>
            </AbsoluteFill>
          </Sequence>
        )}

        {endcard && (
          <Sequence from={endcardFrom} durationInFrames={endcardDuration}>
            <AbsoluteFill
              style={{
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                gap: 56,
              }}
            >
              <span
                style={{
                  color: "#fff",
                  fontSize: 80,
                  fontFamily: '"Noto Sans CJK JP", sans-serif',
                  fontWeight: "bold",
                  textAlign: "center",
                  textShadow: "0 2px 12px rgba(0,0,0,0.9)",
                  lineHeight: 1.5,
                  whiteSpace: "pre-wrap",
                }}
              >
                {endcard.mainText}
              </span>
              <span
                style={{
                  color: "#FFD700",
                  fontSize: 44,
                  fontFamily: '"Noto Sans CJK JP", sans-serif',
                  fontWeight: "bold",
                  textAlign: "center",
                  textShadow: "0 2px 8px rgba(0,0,0,0.9)",
                }}
              >
                {endcard.ctaText}
              </span>
            </AbsoluteFill>
            <AbsoluteFill
              style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 260 * bottom }}
            >
              <span
                style={{
                  color: "#aaa",
                  fontSize: 30,
                  fontFamily: '"Noto Sans CJK JP", sans-serif',
                  textAlign: "center",
                  whiteSpace: "pre-wrap",
                  padding: "0 50px",
                }}
              >
                {endcard.disclaimerText}
              </span>
            </AbsoluteFill>
            {endcard.logoPath && (
              <AbsoluteFill
                style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 80 * bottom }}
              >
                <Img src={staticFile(endcard.logoPath)} style={{ width: 300 }} />
              </AbsoluteFill>
            )}
          </Sequence>
        )}
      </Canvas>
    </AbsoluteFill>
  );
};

export default DynamicVideo;
