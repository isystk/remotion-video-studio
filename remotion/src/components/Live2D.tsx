import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getAudioData } from "@remotion/media-utils";
import type { Application } from "pixi.js";
import type { Live2DModel } from "pixi-live2d-display/cubism4";

/**
 * Live2D（Cubism 3/4 の .moc3）モデルを描画する。
 * pixi-live2d-display と Live2D Cubism Core を使い、フレーム番号だけでパラメータを決める（同じフレームは毎回同じ絵になる）。
 * 表情（exp3）・口パク（音声の音量）・まばたきはこのコンポーネントで駆動する。
 * 呼吸と体の揺れは sway が true のときだけライブラリの自然な動きを使う（既定は静止）。
 */
export type Live2DAudioClip = { path: string; startSec: number };

export type Live2DProps = {
  /** assets/live2d/<model>/<model>.model3.json のフォルダ名 */
  model: string;
  /** レイヤーの開始フレーム（動画全体のフレーム） */
  startFrame: number;
  /** 既定の表情名（<name>.exp3.json の <name>） */
  expr?: string;
  /** 時刻ごとの表情の切り替え（動画全体の秒） */
  exprs?: Array<{ startSec: number; name: string }>;
  /** 表示する高さ（px）。省略時は画面の高さの 8 割 */
  height?: number;
  align?: "left" | "center" | "right";
  /** 左右の位置の微調整（px。正で右へ） */
  offsetX?: number;
  /** 上下の位置の微調整（px。正で下へ） */
  offsetY?: number;
  flip?: boolean;
  /** 呼吸・体の揺れを付ける（既定 false） */
  sway?: boolean;
  /** 口パクに使う音声。1 本のファイル（audioStartSec で開始秒）か、行ごとの { path, startSec } の配列 */
  audio?: string | Live2DAudioClip[];
  /** audio が文字列のとき、その音声が動画全体で始まる秒 */
  audioStartSec?: number;
};

type MouthClip = { startFrame: number; levels: number[] };
type ExprParam = { id: string; value: number; blend: "Add" | "Multiply" | "Overwrite" };
type ExprMap = Map<string, ExprParam>;
type ExprTimeline = Array<{ startSec: number; name: string }>;

type CubismModelLike = {
  getParameterCount(): number;
  getParameterIndex(id: string): number;
  getParameterDefaultValue(index: number): number;
  setParameterValueById(id: string, value: number): void;
};

type Loaded = {
  app: Application;
  model: Live2DModel;
  core: CubismModelLike;
  baseWidth: number;
  baseHeight: number;
  /** 毎フレーム書き込むパラメーター（表情で使うもの＋口・まばたき） */
  touched: string[];
  expressions: Map<string, ExprMap>;
  mouthClips: MouthClip[] | null;
  timeline: ExprTimeline;
  /** 表情の既定値（exprs が無いとき・最初の切り替えより前） */
  fallbackExpr?: string;
};

type Layout = { height?: number; align: "left" | "center" | "right"; offsetX: number; offsetY: number; flip: boolean };

const EXPR_FADE_SEC = 0.25;

let coreLoad: Promise<void> | null = null;

const loadCubismCore = (src: string): Promise<void> => {
  if ((window as unknown as { Live2DCubismCore?: unknown }).Live2DCubismCore) return Promise.resolve();
  if (!coreLoad) {
    coreLoad = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        coreLoad = null;
        reject(new Error(`Live2D Cubism Core を読み込めません: ${src}`));
      };
      document.head.appendChild(script);
    });
  }
  return coreLoad;
};

const expressionCache = new Map<string, Promise<ExprMap>>();

const fetchExpression = (url: string): Promise<ExprMap> => {
  let cached = expressionCache.get(url);
  if (!cached) {
    cached = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`表情ファイルを取得できません（${res.status}）: ${url}`);
      const json = (await res.json()) as { Parameters?: Array<{ Id: string; Value: number | string; Blend?: string }> };
      const map: ExprMap = new Map();
      for (const p of json.Parameters ?? []) {
        const blend = p.Blend === "Multiply" ? "Multiply" : p.Blend === "Overwrite" ? "Overwrite" : "Add";
        map.set(p.Id, { id: p.Id, value: Number(p.Value), blend });
      }
      return map;
    });
    cached.catch(() => expressionCache.delete(url));
    expressionCache.set(url, cached);
  }
  return cached;
};

/** 音声の波形から、フレームごとの口の開き（0〜1）を作る */
const buildMouth = (waveforms: Float32Array[], sampleRate: number, fps: number): number[] => {
  const data = waveforms[0];
  const spf = sampleRate / fps;
  const frames = Math.floor(data.length / spf) + 1;
  const amps: number[] = [];
  for (let f = 0; f < frames; f++) {
    const from = Math.floor(f * spf);
    const to = Math.min(data.length, Math.floor((f + 1) * spf));
    let sum = 0;
    for (let i = from; i < to; i++) sum += data[i] * data[i];
    amps.push(to > from ? Math.sqrt(sum / (to - from)) : 0);
  }
  const voiced = amps.filter((a) => a > 1e-4).sort((a, b) => a - b);
  const ref = voiced.length ? voiced[Math.floor(voiced.length * 0.9)] : 1;
  const threshold = 0.25 * ref;
  const out: number[] = [];
  let level = 0;
  for (const amp of amps) {
    const target = amp > threshold ? Math.min(1, 0.25 + (0.75 * (amp - threshold)) / Math.max(ref - threshold, 1e-6)) : 0;
    // 開くのは速く、閉じるのはゆっくりにして、口がパクパクしすぎないようにする
    level = target > level ? level + (target - level) * 0.7 : level + (target - level) * 0.35;
    out.push(level);
  }
  return out;
};

/** 決まった周期のまばたき（1=開いている、0=閉じている） */
const blinkAt = (gFrame: number, fps: number): number => {
  const period = Math.round(fps * 4);
  const f = (gFrame + Math.round(fps * 1.4)) % period;
  const closing = Math.max(1, Math.round(fps * 0.06));
  const closed = 1;
  const opening = Math.max(1, Math.round(fps * 0.1));
  if (f < closing) return 1 - (f + 1) / closing;
  if (f < closing + closed) return 0;
  if (f < closing + closed + opening) return (f - closing - closed + 1) / opening;
  return 1;
};

type ExprState = { cur?: string; prev?: string; t: number };

const exprAt = (sec: number, timeline: ExprTimeline, fallback?: string): ExprState => {
  let index = -1;
  for (let i = 0; i < timeline.length; i++) if (timeline[i].startSec <= sec) index = i;
  if (index < 0) return { cur: fallback, prev: undefined, t: 1 };
  const cur = timeline[index].name;
  const prev = index > 0 ? timeline[index - 1].name : fallback;
  const t = Math.min(1, Math.max(0, (sec - timeline[index].startSec) / EXPR_FADE_SEC));
  return { cur, prev, t };
};

/** 2 つの表情のパラメーターを t で混ぜる（追加・乗算・上書きに対応） */
const blendExpr = (prev: ExprParam | undefined, cur: ExprParam | undefined, t: number, base: number): number => {
  if (!prev && !cur) return base;
  const blend = (cur ?? prev)!.blend;
  if (blend === "Multiply") {
    const a = prev ? prev.value : 1;
    const b = cur ? cur.value : 1;
    return base * (a * (1 - t) + b * t);
  }
  if (blend === "Overwrite") {
    const a = prev ? prev.value : base;
    const b = cur ? cur.value : base;
    return a * (1 - t) + b * t;
  }
  const a = prev ? prev.value : 0;
  const b = cur ? cur.value : 0;
  return base + (a * (1 - t) + b * t);
};

/** 音声（1 本または行ごとの配列）を、口パク用のフレーム列に変換する */
const loadMouthClips = async (audio: string | Live2DAudioClip[], audioStartSec: number, fps: number): Promise<MouthClip[]> => {
  const clips: MouthClip[] = [];
  const entries: Live2DAudioClip[] = typeof audio === "string" ? [{ path: audio, startSec: audioStartSec }] : audio;
  for (const entry of entries) {
    const data = await getAudioData(staticFile(entry.path));
    clips.push({ startFrame: Math.round(entry.startSec * fps), levels: buildMouth(data.channelWaveforms, data.sampleRate, fps) });
  }
  return clips;
};

/** 現在のフレームのパラメータを書いて描く */
const renderFrame = (loaded: Loaded, gFrame: number, fps: number, compWidth: number, compHeight: number, layout: Layout) => {
  const sec = gFrame / fps;
  const { cur, prev, t } = exprAt(sec, loaded.timeline, loaded.fallbackExpr);
  const curMap = cur ? loaded.expressions.get(cur) : undefined;
  const prevMap = prev ? loaded.expressions.get(prev) : undefined;
  let mouthValue = 0;
  if (loaded.mouthClips) {
    for (const clip of loaded.mouthClips) {
      const index = gFrame - clip.startFrame;
      if (index >= 0 && index < clip.levels.length) mouthValue = Math.max(mouthValue, clip.levels[index]);
    }
  }
  const blink = blinkAt(gFrame, fps);

  for (const id of loaded.touched) {
    const index = loaded.core.getParameterIndex(id);
    const base = index < loaded.core.getParameterCount() ? loaded.core.getParameterDefaultValue(index) : 0;
    let value = blendExpr(prevMap?.get(id), curMap?.get(id), t, base);
    if (id === "ParamMouthOpenY" && loaded.mouthClips) value = mouthValue;
    if (id === "ParamEyeLOpen" || id === "ParamEyeROpen") value *= blink;
    loaded.core.setParameterValueById(id, value);
  }

  // 大きさ・位置・反転。Canvas 側の拡大は使わないので実際のピクセルで置く
  const displayHeight = layout.height ?? compHeight * 0.8;
  const scale = displayHeight / loaded.baseHeight;
  const displayWidth = loaded.baseWidth * scale;
  const margin = Math.round(compWidth * 0.04);
  let x = layout.align === "left" ? margin : layout.align === "right" ? compWidth - displayWidth - margin : (compWidth - displayWidth) / 2;
  if (layout.flip) {
    loaded.model.scale.set(-scale, scale);
    x += displayWidth;
  } else {
    loaded.model.scale.set(scale, scale);
  }
  loaded.model.position.set(x + layout.offsetX, compHeight - displayHeight + layout.offsetY);

  // 自動更新に任せず、動画全体のフレームから決まる時刻で更新する（呼吸・体の揺れ・物理演算がここで進む）
  loaded.model.internalModel.update(1000 / fps, (gFrame * 1000) / fps);
  loaded.app.renderer.render(loaded.app.stage);
};

export const Live2D: React.FC<Live2DProps> = ({ model, startFrame, expr, exprs, height, align = "center", offsetX = 0, offsetY = 0, flip = false, sway = false, audio, audioStartSec = 0 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height: compHeight } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedRef = useRef<Loaded | null>(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const layoutRef = useRef<Layout>({ height, align, offsetX, offsetY, flip });
  layoutRef.current = { height, align, offsetX, offsetY, flip };
  const swayRef = useRef(sway);
  swayRef.current = sway;
  const audioRef = useRef(audio);
  audioRef.current = audio;
  const audioStartSecRef = useRef(audioStartSec);
  audioStartSecRef.current = audioStartSec;
  const audioKey = JSON.stringify(audio ?? null);
  const [handle] = useState(() => delayRender("Live2D モデルを読み込み中"));

  const timeline: ExprTimeline = (exprs ?? []).slice().sort((a, b) => a.startSec - b.startSec);
  const timelineRef = useRef(timeline);
  timelineRef.current = timeline;
  const fallbackRef = useRef(expr);
  fallbackRef.current = expr;
  const exprKey = JSON.stringify([expr, exprs ?? null]);

  useEffect(() => {
    let alive = true;
    let continued = false;
    const release = () => {
      if (!continued) {
        continued = true;
        continueRender(handle);
      }
    };

    (async () => {
      try {
        const canvas = canvasRef.current;
        if (!canvas) throw new Error("Live2D の canvas がありません");
        await loadCubismCore(staticFile("current/live2d/live2dcubismcore.min.js"));
        if (!alive) return;

        const PIXI = await import("pixi.js");
        (window as unknown as { PIXI?: typeof PIXI }).PIXI = PIXI;
        const { Live2DModel: Model } = await import("pixi-live2d-display/cubism4");
        if (!alive) return;

        const app = new PIXI.Application({
          view: canvas,
          width,
          height: compHeight,
          backgroundAlpha: 0,
          antialias: true,
          autoStart: false,
          preserveDrawingBuffer: true,
          resolution: 1,
        });
        app.ticker.stop();

        const modelUrl = staticFile(`current/live2d/${model}/${model}.model3.json`);
        const l2d = await Model.from(modelUrl, { autoUpdate: false, autoInteract: false });
        if (!alive) {
          l2d.destroy();
          app.destroy(true, { children: true });
          return;
        }
        if (!swayRef.current) {
          // 呼吸（頭と体の揺れ）を止める。breath が無いと updateNaturalMovements は何もしない
          (l2d.internalModel as unknown as { breath: unknown }).breath = null;
        }
        app.stage.addChild(l2d);

        const core = (l2d.internalModel as unknown as { coreModel: CubismModelLike }).coreModel;

        // 表情ファイルは使う分をすべて先に読み込む（描画途中で表情が抜けないように）
        const names = new Set<string>();
        if (expr) names.add(expr);
        for (const name of timeline) names.add(name.name);
        const expressions = new Map<string, ExprMap>();
        for (const name of names) {
          expressions.set(name, await fetchExpression(staticFile(`current/live2d/${model}/${name}.exp3.json`)));
        }
        if (!alive) {
          l2d.destroy();
          app.destroy(true, { children: true });
          return;
        }

        const touched = new Set<string>(["ParamMouthOpenY", "ParamEyeLOpen", "ParamEyeROpen"]);
        for (const map of expressions.values()) for (const id of map.keys()) touched.add(id);

        const currentAudio = audioRef.current;
        const mouthClips = currentAudio ? await loadMouthClips(currentAudio, audioStartSecRef.current, fps) : null;
        if (!alive) {
          l2d.destroy();
          app.destroy(true, { children: true });
          return;
        }

        const loaded: Loaded = {
          app,
          model: l2d,
          core,
          baseWidth: l2d.internalModel.width,
          baseHeight: l2d.internalModel.height,
          touched: [...touched],
          expressions,
          mouthClips,
          timeline: timelineRef.current,
          fallbackExpr: fallbackRef.current,
        };
        loadedRef.current = loaded;
        // 続きのフレームを待たずに最初の 1 枚を描いてから、撮影を再開させる
        renderFrame(loaded, startFrame + frameRef.current, fps, width, compHeight, layoutRef.current);
      } catch (e) {
        if (alive) cancelRender(e instanceof Error ? e : new Error(String(e)));
      } finally {
        release();
      }
    })();

    return () => {
      alive = false;
      release();
      const loaded = loadedRef.current;
      loadedRef.current = null;
      if (loaded) {
        try {
          loaded.model.destroy();
          loaded.app.destroy(true, { children: true });
        } catch {
          // 破棄に失敗しても描画は終わっているので無視する
        }
      }
    };
    // 読み込み直す条件だけを並べる（exprs・audio は JSON 文字列のキーで比較する）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, audioKey, exprKey, width, compHeight, fps, handle]);

  // 毎レンダリング、現在のフレームの絵を同期で描く
  useLayoutEffect(() => {
    const loaded = loadedRef.current;
    if (!loaded) return;
    loaded.timeline = timelineRef.current;
    loaded.fallbackExpr = fallbackRef.current;
    renderFrame(loaded, startFrame + frame, fps, width, compHeight, layoutRef.current);
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
