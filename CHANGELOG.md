# 変更履歴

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
