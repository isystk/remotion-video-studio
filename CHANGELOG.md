# 変更履歴

## 2.2.0

- Live2D のモデルフォルダに `<モデル名>/base.exp3.json`（任意）を置くと、モデルの既定の見た目として毎回適用され、`expr` / `exprs` の表情はその上に重なるようにしました。髪色や衣装の切り替えと表情を組み合わせるためのマージ済み exp3 が不要になります
- `exprs` の `name` に空文字を指定すると、その時刻から表情を外して既定の見た目に戻せるようにしました（設定の検査も通します）
- 設定のリファレンスから、既定の見た目を選ぶための `expr` の例を外し、`base.exp3.json` の説明を追加しました

## 2.1.1

- Live2D レイヤーの既定の動きを、口パク・まばたき・表情だけで体は静止するように変えました（2.1.0 は呼吸と体の揺れが常に付いていました）
- Live2D レイヤーに `sway` を追加しました。`true` で呼吸と体の揺れを付けます（既定 `false`）
- Live2D レイヤーに `offsetX` / `offsetY` を追加しました。キャラクターの位置を px 単位で微調整できます
- Live2D レイヤーに `params` を追加しました。モデルのパラメータを絶対値で上書きでき、顔の向きなどを表情と重ねられます
- Live2D レイヤーに `moves` を追加しました。位置と大きさをキーフレームで変えられます（`[{ startSec, offsetX?, offsetY?, height? }]`）
- 設定の検査で `sway`・`offsetX`・`offsetY`・`params`・`moves` を確かめるようにしました

## 2.1.0

- `layers[]` に `type: "live2d"` を追加しました。Live2D モデル（Cubism 3/4 の `.moc3`）をキャラクターとして表示し、表情（`expr` / `exprs`）・口パク（`audio` の音量から。台詞ごとの複数音声は配列で指定）・まばたき・呼吸と体の揺れを付けます
- 描画に `pixi-live2d-display` と `pixi.js`（6 系）を使います。Live2D Cubism Core（`live2dcubismcore.min.js`）は含めていません。Live2D の公式サイトから取得し、`assets/live2d/` に置いてください（利用規約への同意が必要です）
- モデルは `assets/live2d/<モデル名>/` に置きます。`make copy-assets` が `remotion/public/current/live2d/` へ再帰コピーします
- 設定の検査（`validate-config.mjs`）で、Live2D のモデル・実行ファイル・表情・音声の有無を確かめるようにしました
- 独自シーンから直接使える `Live2D` コンポーネント（`remotion/src/components/Live2D.tsx`）を追加しました

## 2.0.1

- サンプル `examples/sample` の字幕と、手順書・設定リファレンスの説明を、汎用の動画生成テンプレートと `make narrate` に合わせて直しました
- 手順書で、`video.config.json` を作る前に `make narrate` を実行する順序になっていた点を直しました

## 2.0.0

縦型ショート専用から、汎用の動画生成テンプレートになりました。

### 追加

- 横型・正方形の解像度に対応（字幕・エンドカード・図解の配置を解像度に合わせます）
- 独自シーン: `scenes/` か `works/〇〇/scenes/` に置いた React コンポーネントを、`layers[]` の `type: "scene"` で呼び出せます
- `make narrate`: `narration` に書いた台詞から、音声・字幕・表示秒数を作ります
- 描画前の設定検査（素材の置き忘れや書き間違いを一覧で表示）
- `make still`（1 場面を PNG に）、`make infographic`（図解を PNG に）
- Studio のポートを `STUDIO_PORT` で変更可能
- サンプル: `landscape`・`square`・`custom-scene`・`narration`・`finance`

### 変更（1.x から更新するときに確認してください）

- `Infographic` の `priceBoard` と `newsCard`、ローソク足の背景、`bg`・`brand`・`credit` の項目は本体から外しました。`examples/finance/scenes/` の独自シーンとして使えます
- 素材が見つからない設定は、描画前にエラーになります
- Compose のプロジェクト名が、固定の `docker` から展開先のフォルダ名に変わりました。**古いフォルダで `make down` してから**、新しい版に移ってください
- VOICEVOX の 50021 番ポートはホストに公開しません
- Node.js 26、Remotion 4.0.553 に更新しました

`video.config.json` の書式は 1.x のまま使えます。`endcard`・`layers`・`audioTracks`・`subtitles` は省略できるようになりました。
