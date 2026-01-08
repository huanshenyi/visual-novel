# ビジュアルノベルエディタ

AIを使用してテキスト脚本をビジュアルノベル形式に変換・再生するWebアプリケーション。

## 機能

- **脚本入力** - テキストで脚本を入力
- **AI解析** - Claude (Amazon Bedrock) がセリフ・ナレーション・演出を自動解析
- **ストリーミングプレビュー** - リアルタイムで変換結果を確認
- **ビジュアルノベル再生** - タイプライター効果、自動再生、履歴表示

## 技術スタック

- **フレームワーク**: Next.js 16 (App Router)
- **AI**: AI SDK + Amazon Bedrock (Claude)
- **UI**: shadcn/ui, Framer Motion, Tailwind CSS
- **テスト**: Vitest, Testing Library

## セットアップ

```bash
# 依存関係インストール
pnpm install

# 環境変数設定 (AWS認証情報)
export AWS_ACCESS_KEY_ID=xxx
export AWS_SECRET_ACCESS_KEY=xxx
export AWS_REGION=us-east-1

# 開発サーバー起動
pnpm dev
```

http://localhost:3000 を開く

## 使い方

1. テキストエリアに脚本を入力
   ```
   夜明け前の森は、霧に包まれていた。
   レイヴン「緊張しているのか」
   リリア「大丈夫？」
   ```

2. 「ビジュアルノベルに変換」をクリック

3. ストリーミングでプレビュー表示

4. 「ビジュアルノベルを再生」で再生開始

## 開発コマンド

```bash
pnpm dev        # 開発サーバー
pnpm build      # 本番ビルド
pnpm lint       # Lint
pnpm test       # テスト (watch)
pnpm test:run   # テスト (単発)
```

## ドキュメント

- `docs/visual-novel-design.md` - データ連携・画像設計
- `docs/1.md` - サンプルエピソード

## ライセンス

MIT
