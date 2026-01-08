import { streamText, Output } from 'ai';
import { bedrock } from '@/lib/providers/bedrock-providers';
import { EpisodeSchema } from '@/lib/schemas/episode';
import { z } from 'zod';

// リクエストバリデーションスキーマ
const ParseRequestSchema = z.object({
  script: z.string().min(1, '脚本を入力してください'),
});

// システムプロンプト
const SYSTEM_PROMPT = `あなたはビジュアルノベル脚本の解析エキスパートです。
与えられたテキスト脚本を解析し、構造化されたエピソードJSONに変換してください。

## 解析ルール

### セリフの検出 (dialogue)
- 「」で囲まれたテキストはセリフ（dialogue）として抽出
- 「」の直前にあるキャラクター名を発話者として認識
- 例: ミライ「こんにちは」→ character_id: "mirai", text: "こんにちは"

### 地の文の検出 (narration)
- 「」で囲まれていないテキストは地の文（narration）
- 情景描写や心理描写を含む

### キャラクター情報
- 検出したキャラクターはassetsのcharactersに登録
- character_idはローマ字小文字で生成（例: ミライ → mirai）
- default_image_urlはnullに設定

### 感情の推測 (emotion)
- セリフの内容と文脈から感情を推測
- 使用可能な感情: smile, neutral, angry, sad, surprised, embarrassed
- デフォルトはneutral

### 立ち位置 (position)
- 最初に登場するキャラクターはcenter
- 2人目以降は交互にleft, right
- 一人称視点の主人公はhidden

### 背景
- 場所の描写があればbackgroundsに登録
- background_idはローマ字小文字（例: 教室 → classroom）
- urlはnullに設定

### フレーム番号
- idは1から順番に付与`;

/**
 * POST /api/parse
 * テキスト脚本をEpisode JSONに変換するAPIエンドポイント（ストリーミング対応）
 * Requirements: 2.5, 2.6
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Zodバリデーション
    const parseResult = ParseRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return new Response(
        JSON.stringify({
          error: parseResult.error.issues[0]?.message || '入力が不正です',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const { script } = parseResult.data;

    // streamTextでストリーミングレスポンス
    const result = streamText({
      model: bedrock('us.anthropic.claude-sonnet-4-5-20250929-v1:0'),
      system: SYSTEM_PROMPT,
      output: Output.object({ schema: EpisodeSchema }),
      prompt: `以下のテキスト脚本を解析してください:\n\n${script}`,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error('Parse API error:', error);
    return new Response(
      JSON.stringify({
        error: '解析に失敗しました。再試行してください',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
