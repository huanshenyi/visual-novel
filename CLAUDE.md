# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

AIを使用してテキスト脚本をビジュアルノベル形式に変換するNext.jsアプリケーション。
AI SDK (`@ai-sdk/react`) の `useObject` フックでストリーミング対応のオブジェクト生成を実装。

## 開発コマンド

```bash
pnpm dev          # 開発サーバー起動 (localhost:3000)
pnpm build        # 本番ビルド
pnpm lint         # ESLint実行
pnpm test         # Vitest watch モード
pnpm test:run     # Vitest 単発実行
```

## アーキテクチャ

### データフロー

```
テキスト脚本 → ScriptEditor → POST /api/parse → AI (Bedrock Claude)
                                                    ↓ ストリーミング
                                              Episode JSON
                                                    ↓
                              StreamingPreview (リアルタイムプレビュー)
                                                    ↓ 完了後
                              NovelPlayer (ビジュアルノベル再生)
```

### コアファイル

| ファイル | 役割 |
|----------|------|
| `lib/schemas/episode.ts` | Episode JSON スキーマ (Zod) - すべての型定義の源泉 |
| `app/api/parse/route.ts` | AI解析APIエンドポイント - `streamText` + `Output.object` |
| `components/script-editor.tsx` | 入力UI - `useObject` でストリーミング受信 |
| `components/streaming-preview.tsx` | ストリーミング中のプレビュー表示 |
| `components/novel-player.tsx` | ビジュアルノベル再生 - タイプライター効果、履歴、自動再生 |
| `lib/providers/bedrock-providers.ts` | Amazon Bedrock プロバイダー設定 |

### Episode JSON 構造

```typescript
Episode {
  episode_id: string
  title: string
  assets: {
    characters: { [id]: { name, default_image_url, emotion_images } }
    backgrounds: { [id]: { name, url } }
  }
  script: ScriptFrame[]  // dialogue | narration | effect
}
```

### UI コンポーネント

- shadcn/ui (new-york スタイル) - `components/ui/`
- Framer Motion - アニメーション
- Lucide React - アイコン

## 環境変数

AI SDK が Bedrock 認証情報を使用 (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION)

## Kiro ワークフロー

仕様駆動開発を採用。詳細は `.kiro/` を参照。
