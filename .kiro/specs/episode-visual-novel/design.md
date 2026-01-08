# Technical Design: Episode Visual Novel

## Overview

**Purpose**: テキスト形式の脚本をLLMで構造化解析し、ビジュアルノベル形式で再生可能なインタラクティブ体験を提供する。

**Users**: 物語を創作するクリエイターが、技術的知識なしにビジュアルノベルを作成・プレビューできる。

**Impact**: 新規機能として、脚本入力→LLM解析→ビジュアルノベル再生の一連のフローを実装する。

### Goals
- テキスト脚本からEpisode JSONへの自動変換
- ビジュアルノベル形式でのリアルタイムプレビュー
- レスポンシブUIによるマルチデバイス対応

### Non-Goals
- 画像生成AI統合（将来スコープ）
- 音声合成統合（将来スコープ）
- エピソードの永続化・DB保存（将来スコープ）
- ユーザー認証・マルチユーザー対応

## Architecture

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Client
        ScriptEditor[ScriptEditor]
        NovelPlayer[NovelPlayer]
    end

    subgraph Server
        ParseAPI[Parse API Route]
        AIService[AI Service]
    end

    subgraph External
        LLM[LLM Provider]
    end

    ScriptEditor -->|POST text| ParseAPI
    ParseAPI -->|generateText| AIService
    AIService -->|API call| LLM
    LLM -->|structured output| AIService
    AIService -->|Episode JSON| ParseAPI
    ParseAPI -->|stream response| ScriptEditor
    ScriptEditor -->|episode data| NovelPlayer
```

**Architecture Integration**:
- **Selected pattern**: Feature-First（Steering準拠）- 関連ファイルをコロケーション
- **Domain boundaries**: 入力（ScriptEditor）、解析（ParseAPI）、表示（NovelPlayer）の3ドメイン
- **Existing patterns preserved**: App Router規約、TypeScript strict mode
- **New components rationale**: 各要件を単一責務で実現
- **Steering compliance**: Zod型安全、AI SDK統合

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Frontend | React 19 | UIコンポーネント | Client Components for interactivity |
| Framework | Next.js 16 App Router | ルーティング、API | Route Handlers for streaming |
| AI Integration | AI SDK v6 (`ai`) | LLM統合 | generateText with output property |
| Schema | Zod v4 | 型定義・バリデーション | Episode/Frame schemas |
| Styling | Tailwind CSS v4 | UI styling | Responsive utilities |

## System Flows

### 脚本解析フロー

```mermaid
sequenceDiagram
    participant User
    participant ScriptEditor
    participant ParseAPI
    participant AIService
    participant LLM

    User->>ScriptEditor: テキスト入力
    User->>ScriptEditor: 変換ボタンクリック
    ScriptEditor->>ParseAPI: POST /api/parse
    ParseAPI->>AIService: parseScript(text)
    AIService->>LLM: generateText with Episode schema
    LLM-->>AIService: structured Episode JSON
    AIService-->>ParseAPI: Episode data
    ParseAPI-->>ScriptEditor: JSON response
    ScriptEditor->>NovelPlayer: episode prop
```

### ビジュアルノベル再生フロー

```mermaid
stateDiagram-v2
    [*] --> Loading: エピソードロード
    Loading --> Playing: データ取得完了
    Playing --> Playing: クリック/タップ
    Playing --> Ended: 最終フレーム到達
    Ended --> Playing: リプレイ
    Ended --> [*]: 終了
```

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1-1.4 | テキスト脚本入力 | ScriptEditor | - | 解析フロー |
| 2.1-2.6 | LLM構造化解析 | ParseAPI, AIService | ParseRequest/Response | 解析フロー |
| 3.1-3.7 | エピソードデータ構造 | Episode Schema | Episode, ScriptFrame | - |
| 4.1-4.8 | ビジュアルノベルプレイヤー | NovelPlayer | NovelPlayerProps | 再生フロー |
| 5.1-5.4 | キャラクター管理 | CharacterAsset Schema | CharacterAsset | - |
| 6.1-6.3 | 背景管理 | BackgroundAsset Schema | BackgroundAsset | - |
| 7.1-7.4 | レスポンシブUI | NovelPlayer | - | - |

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| ScriptEditor | UI/Input | テキスト入力と変換トリガー | 1.1-1.4 | ParseAPI (P0) | State |
| ParseAPI | Server/API | LLM解析エンドポイント | 2.1-2.6 | AIService (P0) | API |
| AIService | Server/Domain | AI SDK統合ロジック | 2.1-2.6 | LLM Provider (P0) | Service |
| NovelPlayer | UI/Display | ビジュアルノベル再生 | 4.1-4.8, 7.1-7.4 | - | State |
| Episode Schema | Shared/Types | データ構造定義 | 3.1-3.7, 5.1-5.4, 6.1-6.3 | Zod (P0) | - |

### UI Layer

#### ScriptEditor

| Field | Detail |
|-------|--------|
| Intent | テキスト脚本の入力と変換トリガーを提供 |
| Requirements | 1.1, 1.2, 1.3, 1.4 |

**Responsibilities & Constraints**
- テキストエリアでの脚本入力管理
- 変換ボタンによるAPI呼び出し
- ローディング状態とエラー表示

**Dependencies**
- Outbound: ParseAPI — 脚本解析リクエスト (P0)

**Contracts**: State [x]

##### State Management
```typescript
interface ScriptEditorState {
  script: string;
  isLoading: boolean;
  error: string | null;
  episode: Episode | null;
}
```

**Implementation Notes**
- `'use client'`ディレクティブ必須
- `useState`でローカル状態管理
- `fetch`でAPI呼び出し、エラーハンドリング

---

#### NovelPlayer

| Field | Detail |
|-------|--------|
| Intent | Episode JSONをビジュアルノベル形式で再生 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 7.1, 7.2, 7.3, 7.4 |

**Responsibilities & Constraints**
- フレーム順次表示（index管理）
- 背景・キャラクター・テキストのレイヤー表示
- クリック/タップ/キーボードによる進行操作
- レスポンシブレイアウト対応

**Dependencies**
- Inbound: ScriptEditor — episode prop (P0)

**Contracts**: State [x]

##### State Management
```typescript
interface NovelPlayerState {
  currentFrameIndex: number;
  isEnded: boolean;
}

interface NovelPlayerProps {
  episode: Episode;
  onEnd?: () => void;
}
```

**Implementation Notes**
- 背景: `position: absolute; inset: 0; z-index: 0`
- キャラクター: `position: absolute; z-index: 10` + position属性で配置
- メッセージボックス: `position: absolute; bottom: 0; z-index: 20`
- キーボードイベント: `useEffect`で`keydown`リスナー登録

---

### Server Layer

#### ParseAPI

| Field | Detail |
|-------|--------|
| Intent | テキスト脚本をEpisode JSONに変換するAPIエンドポイント |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5, 2.6 |

**Responsibilities & Constraints**
- POSTリクエストの受信とバリデーション
- AIServiceへの委譲
- レスポンスの返却

**Dependencies**
- Inbound: ScriptEditor — HTTP POST (P0)
- Outbound: AIService — parseScript呼び出し (P0)

**Contracts**: API [x]

##### API Contract

| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| POST | /api/parse | ParseRequest | Episode | 400, 500 |

```typescript
interface ParseRequest {
  script: string;
}

interface ParseResponse {
  success: true;
  episode: Episode;
} | {
  success: false;
  error: string;
}
```

**Implementation Notes**
- Route Handler: `app/api/parse/route.ts`
- 入力バリデーション: Zodでscriptフィールド検証
- エラー時: 400（入力エラー）または500（解析失敗）

---

#### AIService

| Field | Detail |
|-------|--------|
| Intent | AI SDKを使用したテキスト解析ロジック |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5, 2.6 |

**Responsibilities & Constraints**
- AI SDK `generateText`によるLLM呼び出し
- Zodスキーマによる構造化出力
- プロンプトエンジニアリング

**Dependencies**
- Inbound: ParseAPI — parseScript呼び出し (P0)
- External: LLM Provider — API呼び出し (P0)

**Contracts**: Service [x]

##### Service Interface
```typescript
interface AIServiceInterface {
  parseScript(script: string): Promise<Result<Episode, ParseError>>;
}

type ParseError = {
  code: 'EMPTY_SCRIPT' | 'PARSE_FAILED' | 'VALIDATION_FAILED';
  message: string;
};
```

**Implementation Notes**
- `generateText`の`output`プロパティにZodスキーマ指定
- プロンプト: 日本語テキスト解析の指示、キャラクター抽出、感情推測
- エラー: `AI_NoObjectGeneratedError`をキャッチして適切なエラーコードに変換

---

### Shared Types

#### Episode Schema

| Field | Detail |
|-------|--------|
| Intent | エピソードデータの型定義とバリデーション |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3 |

## Data Models

### Domain Model

```mermaid
erDiagram
    Episode ||--o{ ScriptFrame : contains
    Episode ||--o{ CharacterAsset : defines
    Episode ||--o{ BackgroundAsset : defines
    ScriptFrame }o--|| CharacterAsset : references
    ScriptFrame }o--|| BackgroundAsset : references

    Episode {
        string episode_id
        string title
        object assets
        array script
    }

    ScriptFrame {
        number id
        string type
        string text
        string character_id
        string background_id
        string position
        string emotion
        string effect_type
        string sound_effect
    }

    CharacterAsset {
        string id
        string name
        string default_image_url
        string voice_id
        object emotion_images
    }

    BackgroundAsset {
        string id
        string name
        string url
    }
```

### Logical Data Model

```typescript
// lib/schemas/episode.ts

import { z } from 'zod';

export const CharacterAssetSchema = z.object({
  id: z.string().describe('キャラクターの一意識別子'),
  name: z.string().describe('キャラクター名'),
  default_image_url: z.string().url().nullable().describe('デフォルト画像URL'),
  voice_id: z.string().optional().describe('AI音声生成用ID'),
  emotion_images: z.record(z.string(), z.string().url()).optional()
    .describe('表情別画像URL（キー: emotion, 値: URL）'),
});

export const BackgroundAssetSchema = z.object({
  id: z.string().describe('背景の一意識別子'),
  name: z.string().describe('背景名（例: 教室(夕方)）'),
  url: z.string().url().nullable().describe('背景画像URL'),
});

export const ScriptFrameSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.number().describe('フレーム番号（1から順番）'),
    type: z.literal('dialogue').describe('会話フレーム'),
    text: z.string().describe('セリフテキスト'),
    character_id: z.string().describe('発話キャラクターID'),
    position: z.enum(['left', 'center', 'right', 'hidden'])
      .describe('キャラクター立ち位置'),
    emotion: z.string().describe('表情（smile, angry, sad等）'),
    background_id: z.string().optional().describe('背景ID（変更時のみ）'),
  }),
  z.object({
    id: z.number().describe('フレーム番号'),
    type: z.literal('narration').describe('ナレーションフレーム'),
    text: z.string().describe('地の文テキスト'),
    background_id: z.string().optional().describe('背景ID'),
  }),
  z.object({
    id: z.number().describe('フレーム番号'),
    type: z.literal('effect').describe('演出フレーム'),
    text: z.string().describe('テキスト（空可）'),
    effect_type: z.enum(['shake', 'flash', 'fade']).describe('演出タイプ'),
    sound_effect: z.string().optional().describe('効果音ID'),
  }),
]);

export const EpisodeSchema = z.object({
  episode_id: z.string().describe('エピソードの一意識別子'),
  title: z.string().describe('エピソードタイトル'),
  assets: z.object({
    characters: z.record(z.string(), CharacterAssetSchema)
      .describe('キャラクター定義（キー: character_id）'),
    backgrounds: z.record(z.string(), BackgroundAssetSchema)
      .describe('背景定義（キー: background_id）'),
  }),
  script: z.array(ScriptFrameSchema).describe('ストーリー進行フレーム配列'),
});

export type Episode = z.infer<typeof EpisodeSchema>;
export type ScriptFrame = z.infer<typeof ScriptFrameSchema>;
export type CharacterAsset = z.infer<typeof CharacterAssetSchema>;
export type BackgroundAsset = z.infer<typeof BackgroundAssetSchema>;
```

## Error Handling

### Error Strategy

| Error Category | Condition | Response | User Feedback |
|---------------|-----------|----------|---------------|
| 入力エラー | script空 | 400 | 「脚本を入力してください」 |
| 解析失敗 | LLM出力不正 | 500 | 「解析に失敗しました。再試行してください」 |
| ネットワーク | API接続失敗 | - | 「接続エラーが発生しました」 |

### Error Categories and Responses

**User Errors (4xx)**:
- 空の脚本 → フィールドバリデーションエラー表示
- 不正なリクエスト → 入力確認を促す

**System Errors (5xx)**:
- LLM API障害 → 再試行ボタン表示
- スキーマバリデーション失敗 → エラーログ + ユーザーへの一般エラー

## Testing Strategy

### Unit Tests
- `EpisodeSchema`のバリデーション（有効/無効データ）
- `AIService.parseScript`のモック付きテスト
- `ScriptFrame`の各type別バリデーション

### Integration Tests
- `/api/parse`エンドポイントのリクエスト/レスポンス
- ScriptEditor → ParseAPI → NovelPlayerのデータフロー

### E2E Tests
- 脚本入力 → 変換 → プレビュー表示の一連フロー
- フレーム進行（クリック、キーボード）
- レスポンシブ表示（モバイル/デスクトップ）

## Performance & Scalability

**Target Metrics**:
- LLM解析レスポンス: < 10秒（中規模脚本）
- フレーム遷移: < 16ms（60fps維持）
- 初期表示: < 1秒

**Optimization**:
- プレースホルダー画像による即時プレビュー
- 画像の遅延ロード（IntersectionObserver）
