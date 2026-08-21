# Markdown Viewer with Mermaid - Chrome Extension

[Chrome web store](https://chromewebstore.google.com/detail/apalfgcfgipkeohbfmjicghlpapncgbj?utm_source=item-share-cb)

**Markdown Viewer with Mermaid**は、Chromeブラウザで Markdownファイル（.md / .mkd / .mdx / .markdown）を美しく表示するための高機能な拡張機能です。

Mermaid図表の動的レンダリング、自動生成される階層目次、リアルタイム全文検索、カスタマイズ可能なテーマ、PDF/HTMLエクスポートなど、開発者やドキュメント作成者のワークフローを効率化する豊富な機能を搭載しています。

---

## 主な機能

| 機能 | 説明 |
|---|---|
| **Markdownレンダリング** | marked.jsによる高速パース、GFM対応 |
| **Mermaid図表サポート** | フローチャート、シーケンス図、クラス図などを動的レンダリング。クリックで拡大表示（ライトボックス） |
| **自動目次生成（TOC）** | 見出しを解析して階層目次を自動生成。スムーズスクロール＆アクティブ追従 |
| **全文検索** | リアルタイム検索と一致箇所のハイライト表示 |
| **テーマ切替** | ライト / ダーク / セピア の3テーマ |
| **エクスポート** | PDF形式またはHTML形式での出力 |
| **編集/プレビュー 2ペインモード** | 左右分割で Markdown ソースとプレビューを同時表示・編集可能 |
| **タスクリスト** | `- [ ]` / `- [x]` 形式のチェックボックスをレンダリング |
| **シンタックスハイライト** | コードブロックの言語別色分け表示＋コピーボタン |
| **画像ライトボックス** | 画像クリックで拡大表示 |
| **見出しアンカー** | 各見出しにリンク可能なアンカーを自動付与 |
| **ファイル選択ビューア** | 拡張機能ページ（viewer.html）でローカル Markdown ファイルを開いて表示 |
| **Back to Top** | 画面下部に固定表示されるトップへ戻るボタン |
| **レスポンシブ対応** | デスクトップ・モバイル両対応のレイアウト |

```mermaid
flowchart TD
  A["ユーザー"] --> B["Markdownファイルを開く"]
  B --> C["content.js / viewer-main.js"]
  C --> D["marked.js でHTML変換"]
  D --> E["Mermaid図表をレンダリング"]
  D --> F["TOCを生成"]
  D --> G["シンタックスハイライト"]
  D --> H["タスクリスト整形"]
  D --> I["画像ライトボックス"]
  E --> J["表示完了"]
  F --> J
  G --> J
  H --> J
  I --> J
  J --> K["ユーザー操作"]
  K --> L["テーマ切替"]
  K --> M["全文検索"]
  K --> N["PDF/HTMLエクスポート"]
  K --> O["編集モード（2ペイン）"]
  K --> P["Mermaid/画像 拡大表示"]
```

---

## インストール

### Chrome拡張機能として使用

```mermaid
flowchart LR
  A["chrome://extensions/"] --> B["デベロッパーモード ON"]
  B --> C["パッケージ化されていない\n拡張機能を読み込む"]
  C --> D["フォルダを選択"]
  D --> E["ファイルURLへのアクセス\nを許可する"]
  E --> F["Markdownファイルを開く"]
```

1. Chrome で `chrome://extensions/` を開く
2. 右上の「**デベロッパーモード**」を有効にする
3. 「**パッケージ化されていない拡張機能を読み込む**」をクリックし、プロジェクトフォルダを選択
4. 拡張機能カードの「**詳細**」→「**ファイルのURLへのアクセスを許可する**」を ON にする
5. ローカルの `.md` ファイルを Chrome で開く（または拡張機能アイコン→ファイル選択ビューアを使用）

> **💡 補足**: 拡張機能アイコンをクリックするとポップアップが開き、設定状態の確認やセットアップ手順の案内が表示されます。

---

## 使い方

### 通常の表示 (Content Script)
- Chrome で `.md` ファイルを開くと自動的に拡張機能が適用されます
- ツールバーからテーマ切替、検索、エクスポートなどが行えます

### ファイル選択ビューア
1. 拡張機能アイコンをクリックしてポップアップを開く
2. （旧バージョン）「ファイルビューアを開く」ボタンから viewer.html を起動
3. **起動時に自動でファイル選択ダイアログが開きます**（「ファイルを開く」ボタンは不要のため削除済み）
4. ローカルの `.md` ファイルを選択すると、content.js と同一のモジュール群でレンダリングされます

---

## 機能詳細

### 編集/プレビューモード
ツールバーの「編集」ボタンをクリックすると、画面が左右2ペインに分割されます。
- **左ペイン**: Markdown ソースを直接編集可能
- **右ペイン**: 編集内容がリアルタイムでプレビュー表示
- ペイン間の区切りはドラッグで幅を調整可能
- 各ペインは独立してスクロール可能

### Mermaid図表
コードブロックに `mermaid` 言語指定することで、Mermaid図表が描画されます。

```mermaid
flowchart LR
  A["Markdown"] --> B["mermaid.js"]
  B --> C["SVG描画"]
  C --> D["クリックで拡大"]
```

**機能**:
- クリックでライトボックス拡大表示（デフォルトズーム100%）
- 拡大表示画面いっぱいに図表を表示
- 閉じる・枠外クリックで元に戻る

### テーマ
ツールバーのテーマボタンで3種類のテーマを切り替えられます。
- **ライト**: 白ベース（デフォルト）
- **ダーク**: 暗色ベース
- **セピア**: セピア調

設定は Chrome の `storage.local` に保存され、次回起動時も維持されます。

### 検索
ツールバーの検索ボタン（🔍）をクリックすると検索バーが表示されます。
- 入力と同時にリアルタイム検索
- 一致箇所がハイライト表示
- 前/次の一致箇所へジャンプ

### エクスポート
- **PDF出力**: 現在の表示をPDFとして保存（jsPDF + html2canvas）
- **HTML出力**: 現在の表示をHTMLファイルとして保存

---

## ファイル構成

```
markdown-viewer/
│
├── manifest.json              # Chrome拡張機能設定（Manifest V3）
├── content.js                 # メインコンテンツスクリプト
├── background.js              # バックグラウンドサービスワーカー
├── popup.html / popup.js      # 拡張機能ポップアップ
├── viewer.html                # ファイル選択ビューアページ
│
├── css/
│   └── main.css              # メインスタイルシート（テーマ変数定義含む）
│
├── js/                        # JavaScript 機能モジュール
│   ├── constants.js           # 定数・設定値
│   ├── back-to-top.js         # トップへ戻るボタン
│   ├── heading-anchors.js     # 見出しアンカーリンク
│   ├── image-lightbox.js      # 画像拡大表示
│   ├── mermaid-lightbox.js    # Mermaid図表拡大表示
│   ├── search-engine.js       # 全文検索エンジン
│   ├── syntax-highlighter.js  # コードシンタックスハイライト
│   ├── task-list.js           # タスクリストチェックボックス
│   ├── theme-manager.js       # テーマ切替管理
│   ├── toc-generator.js       # 目次自動生成
│   ├── toolbar.js             # ツールバー機能統合
│   └── viewer-main.js         # ファイル選択ビューアメイン
│
├── lib/                       # 外部ライブラリ
│   ├── marked.min.js          # Markdown パーサー
│   ├── mermaid.min.js         # Mermaid 図表レンダリング
│   ├── jspdf.umd.min.js       # PDF 生成
│   └── html2canvas.min.js     # HTML→Canvas 変換
│
├── icons/                     # アイコンファイル
│
├── doc/                       # ユーザーガイド・API ドキュメント
│   ├── guides/USER_GUIDE.md   # ユーザーガイド（スクリーンショット付き）
│   └── guides/SETUP_GUIDE.md  # セットアップ手順
├── after_doc/                 # プロジェクト完了文書
├── tests/                     # Jest テスト
├── release/                   # リリース用コピー
│
├── .github/workflows/
│   └── ci.yml                 # GitHub Actions CI
│
├── package.json               # npm 依存関係・スクリプト
├── tsconfig.json              # TypeScript 設定（型チェック用）
├── typedoc.json               # ドキュメント生成設定
├── eslint.config.js           # ESLint 設定
├── .prettierrc.js             # Prettier 設定
├── web-ext-config.js          # web-ext 設定
├── CLAUDE.md                  # Claude Code プロジェクト定義
└── AGENTS.md                  # エージェントチーム定義（自動生成）
```

---

## 開発

### セットアップ

```bash
# 依存関係のインストール
npm install

# コード品質チェック
npm run lint                  # ESLint コードチェック
npm run format:check          # Prettier 整形チェック
npm run type-check            # TypeScript 型チェック

# コード修正
npm run lint:fix              # ESLint 自動修正
npm run format                # Prettier 自動整形

# テスト
npm run test                  # Jest テスト実行
npm run test:coverage         # カバレッジ計測

# 全検証（lint + format + type-check + test）
npm run validate

# ドキュメント生成
npm run docs

# パッケージング
npm run package:chrome        # Chrome Web Store 提出用パッケージ作成
npm run package:minimal       # 最小構成のパッケージ作成（release/ にコピー）

# 開発実行（自動リロード）
npm run dev                   # Chrome で起動
npm run start-firefox         # Firefox で起動
```

## 技術仕様

| 項目 | 内容 |
|---|---|
| **対応ブラウザ** | Chrome / Chromium 系（Manifest V3） |
| **対応ファイル形式** | .md, .markdown, .mkd, .mdx |
| **依存ライブラリ** | marked.js, mermaid.js, jsPDF, html2canvas |
| **テスト** | Jest（jsdom 環境） |
| **コード品質** | ESLint + Prettier + TypeScript（型チェック） |
| **パッケージング** | web-ext |
| **ドキュメント** | TypeDoc |
| **CI/CD** | GitHub Actions |

---

## ドキュメント

| ドキュメント | 内容 |
|---|---|
| [ユーザーガイド](doc/guides/USER_GUIDE.md) | 機能説明・ショートカット・ツールバー設定 |
| [セットアップガイド](doc/guides/SETUP_GUIDE.md) | インストールと file URL 権限の設定 |
| [doc/README.md](doc/README.md) | ドキュメント一覧 |

---

## 変更履歴

| 日付 | 変更内容 |
|---|---|
| 2026-06-27 | doc/ ユーザーガイド更新（ツールバー設定・全ショートカット反映） |
| 2026-06-21 | Ver 2.0 リリース |
| 2025-08-08 | Ver 1.1.0 リリース |

---

## ライセンス

ISC License

## 開発情報

- **バージョン**: 2.0
- **開発者**: 76Hata
- **リポジトリ**: [GitHub](https://github.com/76Hata/markdown-viewer-with-mermaid_chrome-plugin)
