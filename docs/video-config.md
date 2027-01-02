# video.config.json リファレンス

動画 1 本の内容は、すべて `video.config.json` に書きます。用意されていない見た目は、[独自シーン](#独自シーン)で足せます。
型定義は [`remotion/src/types/VideoConfig.ts`](../remotion/src/types/VideoConfig.ts)、描画は [`DynamicVideo.tsx`](../remotion/src/compositions/DynamicVideo.tsx) が担当します。
動くサンプルは [`examples/sample/video.config.json`](../examples/sample/video.config.json) です。

## 全体像

```json
{
  "id": "MyVideo",
  "fps": 30,
  "width": 1080,
  "height": 1920,
  "durationSec": 30,
  "bgm": { "path": "current/bgm/my-bgm.mp3", "volume": 0.3 },
  "layers": [
    { "type": "video", "path": "current/clips/intro.mp4", "startSec": 0, "endSec": 8, "loop": true }
  ],
  "audioTracks": [
    { "path": "current/audio/01_hook.wav", "startSec": 0 }
  ],
  "subtitles": [
    { "startSec": 0, "endSec": 4, "text": "字幕の1行目\n2行目" }
  ],
  "endcard": {
    "startSec": 26,
    "mainText": "メインのテキスト",
    "ctaText": "↓ 概要欄をチェック",
    "disclaimerText": "免責などの小さな文章",
    "logoPath": "current/images/logo.png"
  },
  "logoMini": { "path": "current/images/logo-mini.png", "ranges": [{ "startSec": 0, "endSec": 8 }] },
  "persistentDisclaimer": "※ 常に表示する免責テロップ"
}
```

## 項目

### 基本

| 項目 | 必須 | 説明 |
|---|---|---|
| `id` | ○ | Composition の ID。作品ごとに重複しない名前にします。英数字・漢字・ハイフンが使えます（`_` は使えません） |
| `fps` | ○ | フレームレート。30 が標準です |
| `width` / `height` | ○ | 解像度（偶数）。縦型 1080×1920、横型 1920×1080、正方形 1080×1080 など |
| `durationSec` | ○ | 動画の長さ（秒） |

この 5 項目以外は省略できます。字幕・エンドカードなどの大きさは、短い辺を 1080px とした値で、解像度に合わせて拡大・縮小します。

### `bgm`（任意）

| 項目 | 説明 |
|---|---|
| `path` | BGM のパス。全編でループ再生します |
| `volume` | 音量（0〜1）。ナレーションと両立させるなら 0.2〜0.3 が目安です |

### `layers[]`（映像・画像レイヤー）

配列の後ろにあるものほど手前に重なります。`startSec` 〜 `endSec` の間だけ表示します。

| 項目 | 対象 | 説明 |
|---|---|---|
| `type` | 共通 | `"video"`・`"image"`・`"scene"`・`"live2d"` |
| `path` | video / image | 素材のパス |
| `startSec` / `endSec` | 共通 | 表示する区間（秒） |
| `opacity` | 共通 | 不透明度（0〜1、既定 1）。オーバーレイ映像は 0.25 前後が目安です |
| `volume` | video | 映像の音量（既定 0。BGM とナレーションを別に扱うため通常は 0） |
| `name` / `props` | scene | [独自シーン](#独自シーン)の名前と、渡す値 |
| `model` | live2d | `assets/live2d/<model>/<model>.model3.json` のフォルダ名（[Live2D キャラクター](#live2d-キャラクター)） |
| `expr` / `exprs` | live2d | 既定の表情名、時刻ごとの表情の切り替え（`[{ startSec, name }]`） |
| `height` / `align` / `flip` | live2d | 表示する高さ（px。既定は画面の高さの 8 割）・置く位置（`left` / `center` / `right`）・左右反転 |
| `offsetX` / `offsetY` | live2d | 位置の微調整（px。正で右・下へ） |
| `moves` | live2d | 位置と大きさのキーフレーム `[{ startSec, offsetX?, offsetY?, height? }]`。間は線形でつなぎ、省略した項目は前の値を引き継ぎます |
| `params` | live2d | モデルのパラメータを絶対値で上書き（例: `{ "ParamAngleX": 15 }`）。表情と重ねて指定できます |
| `sway` | live2d | 呼吸と体の揺れを付ける（既定 `false` で静止。`true` で付く） |
| `audio` / `audioStartSec` | live2d | 口パクに使う音声。1 本のファイル（`audioStartSec` が始まる秒）か、行ごとの `{ path, startSec }` の配列 |
| `loop` | video | `true` で素材が区間より短いときに繰り返します。AI 生成クリップのように短い素材の延長に使います |

`image` は区間のあいだ、ゆっくりズームします（1.0 倍 → 1.08 倍）。

#### Live2D キャラクター

`type: "live2d"` のレイヤーで、Live2D モデル（Cubism 3/4 の `.moc3`）をキャラクターとして表示できます。表情・口パク（音声の音量から）・まばたきが付きます。呼吸と体の揺れは `sway: true` のときだけ付き、既定では体を静止させます。

```json
{
  "type": "live2d",
  "model": "sample",
  "startSec": 2,
  "endSec": 10,
  "exprs": [
    { "startSec": 2, "name": "smile" },
    { "startSec": 6, "name": "surprised" }
  ],
  "height": 900,
  "align": "right",
  "audio": "current/audio/narration_01.wav",
  "audioStartSec": 0
}
```

モデルは `assets/live2d/<モデル名>/` に置きます（その動画だけで使う場合も同じ場所です）。必要なファイルは次のとおりです。

- `live2dcubismcore.min.js`: Live2D Cubism Core（Live2D の公式サイトから取得し、`assets/live2d/` 直下に 1 つ置く。Live2D Cubism SDK の利用条件への同意が必要）
- `<モデル名>/<モデル名>.model3.json`: モデル定義（`FileReferences.Expressions` に表情、`Motions` にモーションを書く）
- `<モデル名>/<モデル名>.moc3`、`textures/`、`physics3.json`、`cdi3.json`、表情の `*.exp3.json`、モーションの `*.motion3.json`
- `<モデル名>/base.exp3.json`（任意）: モデルの既定の見た目にする基準のパラメータ。置き換えではなく毎回適用され、表情はその上に重なります（衣装や髪色の切り替えを常に適用したいときに使います）

表情名は表情ファイルの名前から `.exp3.json` を除いたものです。`exprs` の時刻は動画全体の秒で、`startSec` から 0.25 秒かけて切り替わります。`exprs` の `name` を空文字にすると、その時刻から表情を外してモデルの既定の見た目に戻します。`expr` も `exprs` も省略すると表情を付けず、モデルの既定の見た目（`base.exp3.json` があれば適用したもの）になります。`base.exp3.json` の上に表情が重なるので、髪色や衣装の切り替えを表情ごとに用意する必要はありません。

キャラクターの位置は `align` と `height` で決まり、`offsetX` / `offsetY` で px 単位にずらせます（下端は画面の下端に合わせた位置が基準です）。ゆっくりした呼吸と体の揺れを付けたいときは `"sway": true` にします。

`params` を使うと、モデルのパラメータを絶対値で直接指定できます。表情は1つしか同時に当たらないので、顔の向き（`ParamAngleX` / `ParamAngleY`）などを表情と重ねたいときに使います。`audio` の口パク（`ParamMouthOpenY`）とまばたき（`ParamEyeLOpen` / `ParamEyeROpen`）は上書きの後に適用されるので、そのまま動きます。

```json
{ "type": "live2d", "model": "sample", "params": { "ParamAngleX": 15 } }
```

`moves` で、位置と大きさを時刻ごとに変えられます（`startSec` は動画全体の秒）。キーフレームの間は線形になめらかにつながり、省略した項目はその前の値を引き継ぎます。最初のキーフレームより前は `height`・`offsetX`・`offsetY` の値のままです。次の例は、右端から 0.8 秒でスライドインします。

```json
"moves": [
  { "startSec": 0, "offsetX": 260, "offsetY": -40, "height": 780 },
  { "startSec": 0.8, "offsetX": 0, "offsetY": -40, "height": 780 }
]
```

`audio` を指定すると、その音声の音量に合わせて口（`ParamMouthOpenY`）が動きます。`make narrate` は台詞ごとに `narration_01.wav`・`narration_02.wav`… と音声を作るので、複数行を 1 人のキャラクターにしゃべらせるときは、`audioTracks[]` と同じ `startSec` を並べて配列で指定します。

```json
"audio": [
  { "path": "current/audio/narration_01.wav", "startSec": 0 },
  { "path": "current/audio/narration_02.wav", "startSec": 3.529 }
]
```

音声が 1 本のときは `"audio": "current/audio/talk.wav"` と文字列で書き、`audioStartSec` にその音声が始まる秒（`audioTracks[].startSec` と同じ値）を指定します。

#### VTube Studio のモデルを移行する

VTube Studio 用のモデルは、`VTubeStudio_Config/<モデル名>/` のフォルダから次のファイルを `assets/live2d/<モデル名>/` にコピーします。

- `<モデル名>.moc3`（Cubism 3/4 のモデル。先頭が `MOC3`。Cubism 2.1 の `.model.json` には非対応）
- `textures/`（model3.json が参照するテクスチャ）
- `<モデル名>.physics3.json`、`<モデル名>cdi3.json`、`*.exp3.json`、`*.motion3.json`
- `<モデル名>base.exp3.json`（任意。モデルの既定の見た目にする基準のパラメータ。exp3 と同じ形式で書き、`Expressions` には登録しない）

VTube Studio の `<モデル名>.model3.json` は `Expressions` と `Motions` を持たない（`.vtube.json` 側で管理している）ため、**元ファイルは変えず、ラッパーの `<モデル名>.model3.json` を書きます**。

```json
{
  "Version": 3,
  "FileReferences": {
    "Moc": "<モデル名>.moc3",
    "Textures": ["textures/texture_00.png"],
    "Physics": "<モデル名>.physics3.json",
    "DisplayInfo": "<モデル名>cdi3.json",
    "Expressions": [{ "Name": "smile", "File": "smile.exp3.json" }],
    "Motions": { "Jump": [{ "File": "Jump.motion3.json" }] }
  },
  "Groups": [
    { "Target": "Parameter", "Name": "EyeBlink", "Ids": [] },
    { "Target": "Parameter", "Name": "LipSync", "Ids": [] }
  ]
}
```

- `Expressions[].Name` は表情名（exp3 ファイル名から `.exp3.json` を除いたもの）
- `Groups` の `EyeBlink` と `LipSync` は**空のまま**にします。Id を入れるとライブラリの自動まばたき（タイミングを乱数で決める）が有効になり、同じフレームの絵が毎回変わったり、`wink` などの目を上書きしたりします。まばたきと口パクはコンポーネントが駆動します

注意点:

- WebGL が使えないと描画に失敗します。Remotion の Chrome は通常 swangle（ソフトウェア）で動きますが、失敗したら `remotion/remotion.config.ts` に `Config.setChromiumOpenGlRenderer("swangle");` を足して確認します
- 2 人同時に出すときは live2d レイヤーを 2 つ置きます（モデルはレイヤーごとに読み込みます）
- モデルのキャンバスには透明な余白があるので、同じ `height`・`align`・`offsetX`/`offsetY` を指定してもモデルが変わると見た目の位置がずれます。位置合わせは元動画や背景との差分から髪の上端・足の下端・中心 x を測って決めます

### `audioTracks[]`（ナレーションなどの音声）

| 項目 | 説明 |
|---|---|
| `path` | 音声ファイルのパス |
| `startSec` | 再生を始める秒数。`make narrate` を使うと自動で入ります。手で書く場合は、直前の音声の長さ（`ffprobe` で測った実測値）から決めます |
| `volume` | 音量（既定 1） |

### `subtitles[]`（字幕）

| 項目 | 説明 |
|---|---|
| `startSec` / `endSec` | 表示区間（秒）。前後 5 フレームでフェードします |
| `text` | 字幕。`\n` で改行します |

縦型は画面の上から 38% の位置、横型と正方形は下側に、80px の白文字で表示します。1 行の目安は、縦型と正方形で 11 文字前後、横型で 22 文字前後です。

### `endcard`（最後の画面）

`startSec` から動画の終わりまで表示します。

| 項目 | 説明 |
|---|---|
| `startSec` | 表示を始める秒数 |
| `mainText` | 画面中央の大きな文章（80px、`\n` で改行可） |
| `ctaText` | その下の行動喚起（44px、金色） |
| `disclaimerText` | 下側の小さな文章（30px、灰色。免責・出典などに使います） |
| `logoPath` | 最下部のロゴ（幅 300px）。省略可 |

### `logoMini`（任意）

画面右下（下から 20px、右から 20px、幅 140px）に小さなロゴを重ねます。`ranges` に書いた区間だけ表示します。
映像クリップの隅に何かを重ねたい区間がある場合などに使います。重ねる内容が、素材の提供元の規約に反しないか確認してください。

| 項目 | 説明 |
|---|---|
| `path` | ロゴ画像のパス |
| `ranges[]` | 表示する区間（`startSec` / `endSec`）の配列 |

### `persistentDisclaimer`（任意）

動画の最初から `endcard.startSec` の直前まで、画面下部に常時表示する免責テロップです。
広告向けの短い尺（6 秒のバンパー広告など）では、エンドカードを長く出せません。そのような場合に設定すると、動画全体で免責が途切れません。

## 素材のパス

設定ファイルのパスは、`make copy-assets` が素材を取り込んだあとの場所（`remotion/public/current/`）を基準に書きます。

| 素材 | 置き場所 | 設定ファイルでのパス |
|---|---|---|
| ナレーション音声 | `works/<作業フォルダ>/audio/` | `current/audio/<ファイル名>` |
| この動画だけの素材（画面録画など） | `works/<作業フォルダ>/assets/` | `current/assets/<ファイル名>` |
| 共有の BGM | `assets/bgm/` | `current/bgm/<ファイル名>` |
| 共有の映像クリップ | `assets/clips/` | `current/clips/<ファイル名>` |
| 共有の画像（ロゴなど） | `assets/images/` | `current/images/<ファイル名>` |

`current/` の下にサブフォルダは作れません。取り込み時に設定を検査し、素材の置き忘れや書き間違いがあれば一覧を表示して止まります。すべての mp4 は `faststart` 形式に変換します。

## `narration`（台本から音声を作る）

`make narrate WORK=works/〇〇` が、台詞ごとに VOICEVOX で音声を作り、次の内容を `video.config.json` に書き込みます。

- `audioTracks`: 作った音声（`audio/narration_01.wav` から連番）
- `subtitles`: 台詞ごとの字幕（`"auto": true` が付きます）
- `endcard.startSec` と `durationSec`: 最後の音声の後にエンドカードを表示し、その長さは変えません。エンドカードが無ければ、最後の音声の 0.5 秒後で終わります

もう一度実行すると、前回作った音声と字幕だけを作り直します。手で書いた音声と字幕は残ります。`layers` の秒数は変えないので、必要に応じて直してください。

| 項目 | 説明 |
|---|---|
| `speaker` | 話者のスタイル ID（`make voicevox-speakers` で確認。省略時は 1） |
| `startSec` | 最初の台詞を始める秒数（省略時は 0） |
| `gapSec` | 台詞の間の秒数（省略時は 0.3） |
| `lines[].text` | 読み上げる文章 |
| `lines[].subtitle` | 字幕（省略時は `text`。`""` で字幕なし） |
| `lines[].speaker` | この台詞だけの話者 |

## 独自シーン

React コンポーネントを `layers[]` から呼び出せます。

```json
{ "type": "scene", "name": "BarChart", "startSec": 0, "endSec": 6, "props": { "title": "例" } }
```

- 置き場所は、`scenes/`（共有）か `works/〇〇/scenes/`（その動画だけ）です。同じ名前があれば、作業フォルダ側を使います
- 大文字で始まる `.tsx` がシーンになります（`BarChart.tsx` → `"name": "BarChart"`）。default export してください
- 補助のファイルは、小文字で始まる名前にするか、サブフォルダに置きます
- import できるのは、`react`、`remotion`、`remotion/package.json` にあるパッケージ、シーンのフォルダ内のファイルです
- `useCurrentFrame()` は、レイヤーの `startSec` を 0 とします
- シーンは画面全体に描画します。解像度は `useVideoConfig()` で調べます
- シーンを直したら、`make copy-assets WORK=...` を実行し直します

例は [`examples/custom-scene`](../examples/custom-scene) と [`examples/finance`](../examples/finance) にあります。

## Infographic コンポジション

`DynamicVideo` とは別に、静止画（PNG）を作る `Infographic` コンポジションがあります。
作った PNG は `layers` の `image` として使えます。

```bash
echo '{"template":"list","title":"注意点","items":["一つ目","二つ目"]}' > works/card.json
make infographic PROPS=works/card.json OUT=output/card.png
```

`--props` に渡す JSON の `template` で見た目を選びます。

| `template` | 使う項目 | 用途 |
|---|---|---|
| `hook` | `headline` | 冒頭の大きな見出し |
| `steps` | `title`, `steps[{label, sub}]` | 手順の一覧 |
| `compare` | `title`, `left{head, body}`, `right{head, body}` | 左右の比較 |
| `list` | `title`, `items[]` | 注意点などのリスト |
| `summary` | `title`, `headline` | まとめの見出し |

共通の項目は次のとおりです。

| 項目 | 説明 |
|---|---|
| `bgImage` | 背景に敷く画像のパス（`remotion/public/` 基準） |
| `width` / `height` | 解像度（省略時は 1080 / 1920） |

価格一覧やニュースカードは、[`examples/finance`](../examples/finance) の独自シーンを使います。
