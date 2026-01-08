# Research & Design Decisions

## Summary
- **Feature**: episode-visual-novel
- **Discovery Scope**: New Feature (グリーンフィールド)
- **Key Findings**:
  - AI SDK v6では`generateText`/`streamText`の`output`プロパティを使用（`generateObject`は非推奨）
  - Zodスキーマに`.describe()`を追加することでLLMの精度向上
  - Next.js 16のApp Router + Server Actionsでストリーミング対応

## Research Log

### AI SDK Structured Output パターン
- **Context**: テキスト脚本をJSON構造に変換するためのLLM統合方式
- **Sources Consulted**:
  - [AI SDK Core: Generating Structured Data](https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data)
  - [Vercel Academy: Structured Data Extraction](https://vercel.com/academy/ai-sdk/structured-data-extraction)
- **Findings**:
  - `generateText`に`Output.object({ schema })`を渡す新パターンを採用
  - `generateObject`/`streamObject`は非推奨（将来のメジャーバージョンで削除予定）
  - Zodスキーマの各プロパティに`.describe()`を追加することでLLMの理解度向上
  - `z.string().nullable()`は`z.string().optional()`より信頼性が高い
  - 深くネストしたスキーマはバリデーションエラーの原因になりやすい
- **Implications**:
  - Episode型をZodスキーマで定義し、各フィールドにdescribeを付与
  - Server Actionでストリーミング解析を実装

### Next.js 16 App Router パターン
- **Context**: サーバー/クライアントコンポーネントの分離とストリーミング
- **Sources Consulted**:
  - [Next.js 16 Blog](https://nextjs.org/blog/next-16)
  - [AI SDK: Next.js App Router Getting Started](https://ai-sdk.dev/docs/getting-started/nextjs-app-router)
- **Findings**:
  - デフォルトでServer Components、インタラクティブ部分のみ`'use client'`
  - `streamText`の結果を`toUIMessageStreamResponse()`でストリーミング返却
  - Server Actionsでデータ変更、Route Handlersでストリーミング
  - Turbopackがデフォルトで高速なFast Refresh
- **Implications**:
  - ScriptEditorはClient Component（ユーザー入力）
  - 解析APIはRoute Handler（ストリーミング対応）
  - NovelPlayerはClient Component（インタラクション）

### ビジュアルノベルUIパターン
- **Context**: ビジュアルノベルの標準的なUI/UXパターン
- **Findings**:
  - フレームベースの順次表示（index管理）
  - メッセージボックス + キャラクター立ち絵 + 背景の3レイヤー構成
  - クリック/タップで次フレームへ進行
  - キーボード操作（Space, Enter）対応
- **Implications**:
  - React StateでcurrentFrameIndexを管理
  - CSSレイヤー（z-index）で重ね合わせ
  - イベントリスナーでマルチ入力対応

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| Feature-First | 機能単位でファイルをコロケーション | 関連ファイルが近接、理解しやすい | 共有コンポーネントの配置判断が必要 | Steering準拠 |
| Layered | UI/Domain/Infraで分離 | 責務明確 | ファイル分散、小規模には過剰 | 不採用 |

**Selected**: Feature-First（Steering準拠）

## Design Decisions

### Decision: LLM解析のAPI設計
- **Context**: テキスト脚本をEpisode JSONに変換するAPIの設計
- **Alternatives Considered**:
  1. Server Action — シンプルだがストリーミング制限
  2. Route Handler — ストリーミング対応、標準的なREST
- **Selected Approach**: Route Handler (`/api/parse`)
- **Rationale**: ストリーミングレスポンスによる進捗表示、将来のWebhook対応
- **Trade-offs**: Server Actionより若干複雑だが、UX向上
- **Follow-up**: エラーハンドリングのテスト

### Decision: Episode型の設計
- **Context**: フロントエンド/バックエンドで共有するデータ構造
- **Alternatives Considered**:
  1. JSON型をそのまま使用 — 型安全性なし
  2. Zod + TypeScript推論 — 型安全＋ランタイムバリデーション
- **Selected Approach**: Zodスキーマ定義 + `z.infer<typeof schema>`で型推論
- **Rationale**: LLM出力のバリデーション必須、Steeringの型安全方針
- **Trade-offs**: スキーマ定義の手間 vs 型安全性
- **Follow-up**: スキーマをlib/schemas/に配置

### Decision: クライアント状態管理
- **Context**: NovelPlayerのフレーム進行状態管理
- **Alternatives Considered**:
  1. useState — シンプル、単一コンポーネント向け
  2. useReducer — 複雑なロジック向け
  3. Zustand — グローバル状態向け
- **Selected Approach**: useState + useCallback
- **Rationale**: 単一コンポーネント内で完結、外部ライブラリ不要
- **Trade-offs**: 状態が複雑化した場合はuseReducerに移行検討
- **Follow-up**: 履歴機能追加時に再評価

## Risks & Mitigations
- **LLM出力の不安定性** — Zodバリデーション + エラーフォールバック
- **大量フレームのパフォーマンス** — 遅延ロード、仮想化検討
- **画像未生成時のUX** — プレースホルダー表示で即座にプレビュー可能

## References
- [AI SDK Structured Data](https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data) — generateText output pattern
- [Next.js 16 Blog](https://nextjs.org/blog/next-16) — App Router, Server Actions
- [Vercel Academy AI SDK](https://vercel.com/academy/ai-sdk) — ベストプラクティス
