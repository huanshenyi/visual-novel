# ビジュアルノベル表示 - データ連携と画像設計

## 概要

既存DBシステム (Drizzle) からビジュアルノベルプレイヤーにデータを渡す設計。
キャラクター画像の種類と表示方法を定義する。

---

## 1. キャラクター画像の種類

### 現状

| 種類 | 用途 | サイズ目安 |
|------|------|-----------|
| 三面図 | キャラクター設定資料 | - |
| アイコン | 一覧表示、プロフィール | 128x128 |

### 追加が必要な画像

| 種類 | 用途 | サイズ目安 | 説明 |
|------|------|-----------|------|
| **立ち絵 (バストアップ)** | 会話シーン | 512x768 | 表情差分の基本 |
| **表情差分** | 感情表現 | 同上 | neutral, smile, angry, sad, surprised, embarrassed |
| **全身立ち絵** | 登場/退場演出 | 384x1024 | オプション |
| **シルエット** | 未解放キャラ | - | オプション |

### 表情一覧

| emotion | 説明 | 使用シーン |
|---------|------|-----------|
| `neutral` | 通常 | デフォルト |
| `smile` | 笑顔 | 喜び、挨拶 |
| `angry` | 怒り | 戦闘、口論 |
| `sad` | 悲しみ | 別れ、失敗 |
| `surprised` | 驚き | 発見、衝撃 |
| `embarrassed` | 照れ | 恋愛シーン |
| `serious` | 真剣 | 重要な場面 |

### サンプルエピソード (docs/1.md) のキャラクター

| キャラクター | 必要な表情 |
|-------------|-----------|
| レイヴン | neutral, nervous, determined, surprised |
| リリア | neutral, worried, relieved |
| ガルディウス | neutral, smile, serious |

---

## 2. DBスキーマ (character_images)

```typescript
// Drizzle スキーマ
export const characterImages = pgTable('character_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  characterId: uuid('character_id').references(() => characters.id),

  // 画像種別
  imageType: varchar('image_type', { length: 50 }).notNull(),
  // 'icon' | 'reference_sheet' | 'portrait' | 'full_body' | 'silhouette'

  // 表情 (portrait/full_body の場合のみ)
  emotion: varchar('emotion', { length: 50 }),
  // 'neutral' | 'smile' | 'angry' | 'sad' | 'surprised' | 'embarrassed'

  imageUrl: text('image_url').notNull(),
  isDefault: boolean('is_default').default(false),

  createdAt: timestamp('created_at').defaultNow(),
});

// インデックス
// UNIQUE (character_id, image_type, emotion)
```

---

## 3. データの渡し方

### API レスポンス形式

```typescript
// GET /api/episodes/:id/play

interface EpisodePlayData {
  episode: {
    id: string;
    title: string;
    script: ScriptFrame[];
  };

  // キャラクター: ID → データマップ
  characters: {
    [characterId: string]: {
      id: string;
      name: string;
      images: {
        icon?: string;
        portrait: {
          [emotion: string]: string;  // emotion → URL
        };
      };
    };
  };

  // 背景: ID → データマップ
  backgrounds: {
    [backgroundId: string]: {
      id: string;
      name: string;
      url: string;
    };
  };
}
```

### フロントエンドでの使用

```typescript
// NovelPlayer での画像取得
const getCharacterImage = (characterId: string, emotion: string) => {
  const character = playData.characters[characterId];
  if (!character) return null;

  // 指定された表情があればそれを、なければ neutral
  return character.images.portrait[emotion]
      || character.images.portrait['neutral']
      || null;
};

// 背景取得
const getBackgroundImage = (backgroundId: string) => {
  return playData.backgrounds[backgroundId]?.url || null;
};
```

---

## 4. データフロー

```
┌─────────────────────────────────────────────────────────────┐
│                        DB (Drizzle)                         │
├─────────────────────────────────────────────────────────────┤
│  episodes        characters       character_images          │
│  ─────────       ──────────       ────────────────          │
│  id              id               character_id              │
│  title           name             image_type                │
│  script_json     ...              emotion                   │
│                                   image_url                 │
│                                                             │
│  episode_characters (中間)        backgrounds               │
│  ──────────────────               ───────────               │
│  episode_id                       id                        │
│  character_id                     name                      │
│                                   image_url                 │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼ API呼び出し
┌─────────────────────────────────────────────────────────────┐
│              GET /api/episodes/:id/play                     │
├─────────────────────────────────────────────────────────────┤
│  1. episodes から script_json 取得                          │
│  2. episode_characters で関連キャラクター取得               │
│  3. character_images で各キャラの portrait 画像取得         │
│  4. episode_backgrounds で関連背景取得                      │
│  5. EpisodePlayData 形式で組み立てて返却                    │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼ JSON レスポンス
┌─────────────────────────────────────────────────────────────┐
│                    NovelPlayer                              │
├─────────────────────────────────────────────────────────────┤
│  - script からフレーム順に表示                              │
│  - character_id で characters マップから画像URL取得         │
│  - emotion で該当表情の画像を選択                           │
│  - background_id で backgrounds マップから背景URL取得       │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. 画像プリロード

```typescript
const preloadEpisodeAssets = async (playData: EpisodePlayData) => {
  const imageUrls: string[] = [];

  // キャラクター画像
  Object.values(playData.characters).forEach(char => {
    if (char.images.icon) imageUrls.push(char.images.icon);
    Object.values(char.images.portrait).forEach(url => {
      imageUrls.push(url);
    });
  });

  // 背景画像
  Object.values(playData.backgrounds).forEach(bg => {
    imageUrls.push(bg.url);
  });

  // 並列プリロード
  await Promise.all(imageUrls.map(url => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
  }));
};
```

---

## 6. 必要な画像まとめ

### キャラクター (1体あたり)

| 必須 | 種類 | 枚数 |
|------|------|------|
| ✅ | アイコン | 1枚 |
| ⬜ | 立ち絵 (neutral) | 1枚 |
| ⬜ | 立ち絵 (smile) | 1枚 |
| ⬜ | 立ち絵 (angry) | 1枚 |
| ⬜ | 立ち絵 (sad) | 1枚 |
| ⬜ | 立ち絵 (surprised) | 1枚 |
| ⬜ | 三面図 (資料用) | 1枚 |

**最小構成: アイコン + 立ち絵2枚 (neutral, smile)**

### 背景

| 必須 | 種類 | 説明 |
|------|------|------|
| ⬜ | 場所別 | 森、教会施設、陣地など |
| ⬜ | 時間帯差分 | 夜明け前、朝、昼、夕、夜 |
| ⬜ | 天候差分 | 霧、晴れ、雨 |

### サンプルエピソード用背景

| background_id | 名前 | 説明 |
|---------------|------|------|
| `forest_dawn` | 夜明け前の森 | 霧に包まれた森 |
| `forest_battle` | 森（戦闘中） | 戦闘シーン用 |
| `church_exterior` | 古い教会施設 | 禁止された場所 |

---

## 7. 今後の検討事項

- [ ] AI で表情差分を自動生成する仕組み
- [ ] 画像サイズ・解像度の統一基準
- [ ] 既存三面図から立ち絵を生成する方法
- [ ] 画像ストレージ (S3/R2) との連携
- [ ] 画像のキャッシュ戦略
