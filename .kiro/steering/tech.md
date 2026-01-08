# 技術スタック

## アーキテクチャ

Next.js App Routerベースのフルスタックアプリケーション。サーバーコンポーネントとクライアントコンポーネントを適切に使い分け、AI SDKによるストリーミングレスポンスを活用する。

## コア技術

- **言語**: TypeScript (strict mode)
- **フレームワーク**: Next.js 16.x (App Router)
- **ランタイム**: Node.js 20+
- **UI**: React 19.x

## 主要ライブラリ

- **AI SDK** (`ai`, `@ai-sdk/react`): AIモデルとの統合、ストリーミングレスポンス
- **Zod**: スキーマバリデーション、型安全なデータ処理
- **Tailwind CSS v4**: ユーティリティファーストのスタイリング

## 開発標準

### 型安全性
- TypeScript strict mode有効
- Zodによるランタイムバリデーション
- 明示的な型定義を推奨

### コード品質
- ESLint (Next.js設定)
- Prettier (暗黙的)

### テスト
- （今後設定予定）

## 開発環境

### 必要ツール
- Node.js 20+
- pnpm (推奨パッケージマネージャー)

### 共通コマンド
```bash
# 開発: pnpm dev
# ビルド: pnpm build
# リント: pnpm lint
```

## 主要な技術決定

- **App Router採用**: サーバーコンポーネントによるパフォーマンス最適化
- **AI SDK選定**: Vercelエコシステムとの親和性、ストリーミング対応
- **Tailwind CSS v4**: 最新のCSS機能活用、ゼロランタイム

---
_標準とパターンを文書化、すべての依存関係ではない_
