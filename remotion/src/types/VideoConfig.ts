type VideoLayer =
  | {
      type: 'video';
      path: string;
      startSec: number;
      endSec: number;
      volume?: number;
      opacity?: number;
      loop?: boolean;
    }
  | {
      type: 'image';
      path: string;
      startSec: number;
      endSec: number;
      opacity?: number;
    }
  | {
      type: 'scene';
      /** scenes/ に置いたコンポーネントのファイル名 */
      name: string;
      startSec: number;
      endSec: number;
      opacity?: number;
      props?: Record<string, unknown>;
    }
  | {
      type: 'live2d';
      /** assets/live2d/<model>/<model>.model3.json のフォルダ名 */
      model: string;
      startSec: number;
      endSec: number;
      opacity?: number;
      /** 既定の表情名（assets/live2d/<model>/<name>.exp3.json の <name>） */
      expr?: string;
      /** 時刻ごとの表情の切り替え（動画全体の秒。name が空文字なら表情を外す） */
      exprs?: Array<{ startSec: number; name: string }>;
      /** モデルのパラメータを絶対値で上書きする（表情と重ねられる。口パク・まばたきは上書きの後に適用） */
      params?: Record<string, number>;
      /** 表示する高さ（px）。省略時は画面の高さの 8 割 */
      height?: number;
      /** 置く位置。left / center / right（既定 center） */
      align?: 'left' | 'center' | 'right';
      /** 左右の位置の微調整（px。正で右へ） */
      offsetX?: number;
      /** 上下の位置の微調整（px。正で下へ） */
      offsetY?: number;
      /** 位置と大きさのキーフレーム（動画全体の秒。省略した項目はその前の値を引き継ぐ） */
      moves?: Array<{ startSec: number; offsetX?: number; offsetY?: number; height?: number }>;
      /** 左右反転する */
      flip?: boolean;
      /** 呼吸・体の揺れを付ける（既定 false。静止のままにします） */
      sway?: boolean;
      /** 口パクに使う音声（current/audio/…）。1 本のファイルか、行ごとの { path, startSec } の配列 */
      audio?: string | Array<{ path: string; startSec: number }>;
      /** audio が文字列のとき、音声が動画全体で始まる秒（audioTracks[].startSec と同じ） */
      audioStartSec?: number;
    };

type AudioTrack = {
  path: string;
  startSec: number;
  volume?: number;
};

type SubtitleEntry = {
  startSec: number;
  endSec: number;
  text: string;
  /** make narrate が作った字幕。作り直すと置き換わる */
  auto?: boolean;
};

type EndcardConfig = {
  startSec: number;
  mainText?: string;
  ctaText?: string;
  disclaimerText?: string;
  logoPath?: string;
};

type LogoMiniConfig = {
  path: string;
  ranges: Array<{ startSec: number; endSec: number }>;
};

type NarrationConfig = {
  speaker?: number;
  startSec?: number;
  gapSec?: number;
  lines: Array<{ text: string; subtitle?: string; speaker?: number }>;
};

type VideoConfig = {
  id: string;
  fps: number;
  width: number;
  height: number;
  durationSec: number;
  bgm?: {
    path: string;
    volume?: number;
  };
  layers?: VideoLayer[];
  audioTracks?: AudioTrack[];
  subtitles?: SubtitleEntry[];
  endcard?: EndcardConfig;
  logoMini?: LogoMiniConfig;
  persistentDisclaimer?: string;
  narration?: NarrationConfig;
};

export type {
  VideoConfig,
  VideoLayer,
  AudioTrack,
  SubtitleEntry,
  EndcardConfig,
  LogoMiniConfig,
  NarrationConfig,
};
