# プロジェクト構造

## 組織方針

Next.js App Routerの規約に従ったファイルシステムベースのルーティング。機能単位でのコロケーション（関連ファイルを近くに配置）を推奨。

## ディレクトリパターン

### ルートとページ (`/app/`)
**場所**: `/app/`
**目的**: ページコンポーネント、レイアウト、ルーティング
**例**: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`

### 静的アセット (`/public/`)
**場所**: `/public/`
**目的**: 画像、フォント、その他の静的ファイル
**例**: `next.svg`, `vercel.svg`

### 共有コンポーネント (今後作成)
**場所**: `/components/` または `/app/_components/`
**目的**: 再利用可能なUIコンポーネント
**パターン**: 機能別にグループ化

### AI関連ロジック (今後作成)
**場所**: `/lib/ai/` または `/app/api/`
**目的**: AI SDK統合、プロンプト管理
**パターン**: サーバーサイドのAI処理

## 命名規則

- **ファイル**: kebab-case (`my-component.tsx`)
- **コンポーネント**: PascalCase (`MyComponent`)
- **関数**: camelCase (`handleClick`)
- **定数**: UPPER_SNAKE_CASE (`API_URL`)

## インポート構成

```typescript
// 外部ライブラリ
import { useChat } from '@ai-sdk/react';
import { z } from 'zod';

// 絶対パス（エイリアス）
import { Button } from '@/components/ui/button';

// 相対パス（同一機能内）
import { formatMessage } from './utils';
```

**パスエイリアス**:
- `@/*`: プロジェクトルートからの絶対パス

## コード構成原則

- **コロケーション**: 関連ファイルは近くに配置
- **サーバー/クライアント分離**: `'use client'`ディレクティブで明示
- **型定義**: 共有型は`/types/`または使用箇所に近接

---
_パターンを文書化、ファイルツリーではない。パターンに従う新規ファイルは更新不要_
