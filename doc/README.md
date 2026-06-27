# Markdown Viewer with Mermaid — ドキュメント

Chrome拡張機能「Markdown Viewer with Mermaid」の公開向けドキュメントです。

**作成者**: 76Hata  
**最終更新**: 2026-06-27

---

## ユーザ向け

| ドキュメント | 内容 |
|---|---|
| [ユーザーガイド](guides/USER_GUIDE.md) | 機能説明・操作方法・ショートカット・トラブルシューティング |
| [セットアップガイド](guides/SETUP_GUIDE.md) | インストールとローカルファイル利用の初期設定 |

## 開発者向け

| ドキュメント | 内容 |
|---|---|
| [API ドキュメント](type-doc/API-Documentation.md) | 主要クラス・モジュールの API 概要 |
| [テスト手順（内部）](guides/TESTING_GUIDE.md) | ファイルアクセス権限チェックの検証手順 |

## 画像

スクリーンショットは [images/](images/) に格納しています。ユーザーガイドから参照されます。

---

## ドキュメント構成

```mermaid
flowchart TD
  A["doc/README.md"] --> B["guides/USER_GUIDE.md"]
  A --> C["guides/SETUP_GUIDE.md"]
  A --> D["type-doc/API-Documentation.md"]
  B --> E["images/*.png"]
  C --> E
```

## 関連リンク

- プロジェクト概要: リポジトリ直下の [README.md](../README.md)
- インストール: [SETUP_GUIDE.md](guides/SETUP_GUIDE.md)
