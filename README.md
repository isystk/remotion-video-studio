# remotion-video-studio

JSON の設定ファイルと Docker だけで、動画を作るテンプレートです。縦型・横型・正方形のどの解像度でも使えます。
映像の合成に [Remotion](https://www.remotion.dev/)、ナレーションの生成に [VOICEVOX](https://voicevox.hiroshiba.jp/) を使います。
台本や設定ファイルを Claude Code などの AI に書かせる運用を想定していますが、手で書いても使えます。

## 特長

- **JSON 駆動**: `video.config.json` を書くだけで動画になります。
- **台本から自動で組み立て**: 台詞を書いて `make narrate` を実行すると、音声・字幕・表示秒数が入ります。
- **好きな解像度**: 1080×1920、1920×1080、1080×1080 などを指定できます。
- **独自シーンで拡張**: React コンポーネントを `scenes/` に置くと、設定ファイルから呼び出せます。
- **描画前の検査**: 素材の置き忘れや書き間違いを、書き出す前にまとめて表示します。
- **Docker だけで動作**: Node.js・ffmpeg・jq・日本語フォントはコンテナに入っています。
- **部品**: 字幕、エンドカード、常時表示テロップ、BGM、複数の音声トラック、動画・静止画レイヤー（静止画はゆっくりズーム）、図解の PNG 出力。

## 必要な環境

- Docker（Docker Compose v2）
- make
- ディスクの空き容量（目安 10GB 以上。VOICEVOX のイメージが約 4.7GB、Remotion 用のイメージが約 2.5GB です）
- Node.js 22 以上（テンプレートを展開するときの `npx` で使います）

## クイックスタート

```bash
# テンプレートを展開します（展開先は、空か未作成のフォルダを指定します）
npx -y @isystk/remotion-video-studio@2.2.0 init my-studio
cd my-studio

# コンテナをビルドして起動します（初回はイメージの取得とビルドに数分かかります）
make up

# 同梱のサンプルを動画にします → output/sample.mp4
make render-work WORK=examples/sample
```

Remotion Studio（ブラウザのプレビュー）で確認するには、次を実行して <http://localhost:3000> を開きます。

```bash
make copy-assets WORK=examples/sample
make studio
```

使い終わったら `make down` でコンテナを停止します。
3000 番ポートが使用中の場合は、`docker/.env` に `STUDIO_PORT=3001` のように書いてから `make up` してください。

展開したフォルダは Git リポジトリではないため、`git pull` では更新できません。新しい版を使うときは、古いフォルダで `make down` してから別のフォルダに展開し、`works/`・`output/`・`assets/`・`scenes/`・`docker/.env` を移します。版ごとの変更は [CHANGELOG.md](CHANGELOG.md) を参照してください。

## サンプル

| フォルダ | 内容 |
|---|---|
| `examples/sample` | 縦型（1080×1920）の最小の例 |
| `examples/landscape` | 横型（1920×1080） |
| `examples/square` | 正方形（1080×1080） |
| `examples/narration` | 台本から音声を作る例 |
| `examples/custom-scene` | 独自シーン（棒グラフ） |
| `examples/finance` | 価格一覧とニュースカードの独自シーン |

どれも素材なしで書き出せます（`examples/narration` は、先に下の手順で音声を作ります）。

## 自分の動画を作る

### 1. 作業フォルダを作る

```bash
mkdir -p works
cp -r examples/narration works/my-video
```

### 2. 台詞を書いて、音声を作る

`works/my-video/video.config.json` の `narration` を書き換えます。

```json
"narration": {
  "speaker": 3,
  "lines": [
    { "text": "読み上げる文章です。", "subtitle": "画面に出す\n字幕" }
  ]
}
```

```bash
make voicevox-speakers               # 話者の一覧（speaker にはスタイル ID を指定します）
make narrate WORK=works/my-video     # 音声を作り、字幕と表示秒数を書き込みます
```

### 3. 映像や素材を足す

素材は `works/my-video/assets/` か、共有の `assets/` に置き、`layers` に書きます。各項目の意味は [docs/video-config.md](docs/video-config.md) を参照してください。

### 4. 確認して書き出す

```bash
make still WORK=works/my-video SEC=1    # 1 秒の場面を PNG で確認
make render-work WORK=works/my-video    # → output/my-video.mp4
```

制作手順の詳細とトラブル対応は [docs/動画制作手順書.md](docs/動画制作手順書.md) にまとめています。

## 独自シーン

`works/my-video/scenes/`（その動画だけ）か `scenes/`（全部の動画で共有）に、大文字で始まる `.tsx` を置きます。ファイル名がシーン名です。

```tsx
// works/my-video/scenes/Hello.tsx
import { AbsoluteFill } from "remotion";

export default ({ name }: { name: string }) => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontSize: 80, color: "#fff" }}>
    こんにちは、{name}さん
  </AbsoluteFill>
);
```

```json
"layers": [
  { "type": "scene", "name": "Hello", "startSec": 0, "endSec": 3, "props": { "name": "山田" } }
]
```

詳しくは [docs/video-config.md](docs/video-config.md#独自シーン) を参照してください。

> 独自シーンは、あなたの PC のコンテナで実行されるプログラムです。他の人から受け取った `scenes/` は、内容を確認してから使ってください。

## ディレクトリ構成

```
.
├── assets/                  # 複数の動画で共有する素材（各自で用意。中身は Git 管理外）
│   ├── bgm/                 #   BGM
│   ├── clips/               #   映像クリップ
│   └── images/              #   ロゴなどの画像
├── scenes/                  # 複数の動画で共有する独自シーン
├── works/                   # 動画ごとの作業フォルダ（Git 管理外）
│   └── YYYY-MM-DD_タイトル/
│       ├── video.config.json  # 動画の設定
│       ├── audio/             # ナレーション音声
│       ├── assets/            # この動画だけで使う素材（画面録画など）
│       └── scenes/            # この動画だけで使う独自シーン
├── output/                  # 書き出した動画（Git 管理外）
├── examples/                # サンプル
├── remotion/                # Remotion プロジェクト
├── docker/                  # docker-compose.yml・Dockerfile・補助スクリプト
├── docs/                    # 手順書・設定リファレンス
└── Makefile                 # 操作コマンド
```

`works/` と `output/` は、別の場所（外付けドライブなど）に置くこともできます。
`docker/.env.example` を `docker/.env` にコピーして、実際のパスを書いてください。未設定ならリポジトリ直下の `works/` と `output/` を使います。

## コマンド一覧

`make help` で一覧を表示できます。

| コマンド | 内容 |
|---|---|
| `make up` / `make down` | コンテナの起動 / 停止 |
| `make init` | コンテナ・ローカルイメージ・ボリュームを削除して初期化 |
| `make narrate` | `narration` から音声・字幕・表示秒数を作る（`WORK` 必須） |
| `make voicevox-gen` | 1 文だけ音声を作る（`TEXT` `OUT` `SPEAKER`） |
| `make voicevox-speakers` | 話者の一覧を表示 |
| `make copy-assets` | 設定を検査し、素材と独自シーンを Remotion に取り込む（`WORK` 省略時は最新の作業フォルダ） |
| `make studio` | Remotion Studio を起動 |
| `make still` | 1 場面を PNG にする（`WORK` `SEC`） |
| `make render-work` | 設定ファイルから動画を書き出す（`WORK` 必須） |
| `make infographic` | 図解の PNG を作る（`PROPS` `OUT`） |
| `make generate-registry` | `video.config.json` から Composition の一覧を生成 |
| `make render` | Composition の ID を指定して書き出す（`COMP` `OUT`） |

## 素材とライセンスの注意

このリポジトリには、BGM・映像クリップ・ロゴ・音声などの素材は含まれていません。`assets/` は空です。
素材やツールの利用条件は、利用者の責任で確認してください。

- **Remotion**: 独自ライセンスです。個人・3 名以下のチーム・非営利団体は無償で、それ以外は有償の Company License が必要です。最新の条件は [License FAQ](https://www.remotion.dev/docs/license/faq) を確認してください。
- **VOICEVOX**: 商用利用できますが、VOICEVOX を利用したことが分かる表記が必要です。音声ライブラリ（キャラクター）ごとの規約にも従います。[利用規約](https://voicevox.hiroshiba.jp/term/)
- **BGM**: 配布サイトの規約に従います。たとえば DOVA-SYNDROME は音源ファイルの再配布を禁止しているため、BGM を公開リポジトリにコミットしないでください。
- **AI 生成の映像**（Google Flow など）: 各サービスの規約に従います。
- **Live2D**: モデルの描画に `pixi-live2d-display`（MIT ライセンス）と Live2D Cubism Core（Live2D 社のライブラリ）を使います。Cubism Core はこのリポジトリに含めていません。Live2D Cubism SDK の利用規約に同意のうえ、Live2D の公式サイトから取得して `assets/live2d/live2dcubismcore.min.js` に置いてください。Live2D モデル自体の利用条件（動画での利用を含む）は、モデルの配布元の規約に従います。
- **価格・ニュースの表示**: データ提供元の利用規約と出典表記を確認してください。

## ライセンス

このリポジトリのコードは [MIT License](LICENSE) です。上記の依存ツール・素材には、それぞれ別のライセンスが適用されます。

## Author

[isystk](https://github.com/isystk)
