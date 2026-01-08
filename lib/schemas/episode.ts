import { z } from 'zod';

// キャラクターアセットスキーマ (Requirements: 5.1, 5.2, 5.4)
export const CharacterAssetSchema = z.object({
  id: z.string().describe('キャラクターの一意識別子'),
  name: z.string().describe('キャラクター名'),
  default_image_url: z.string().url().nullable().describe('デフォルト画像URL'),
  voice_id: z.string().optional().describe('AI音声生成用ID'),
  emotion_images: z
    .record(z.string(), z.string().url())
    .optional()
    .describe('表情別画像URL（キー: emotion, 値: URL）'),
});

// 背景アセットスキーマ (Requirements: 6.1, 6.2, 6.3)
export const BackgroundAssetSchema = z.object({
  id: z.string().describe('背景の一意識別子'),
  name: z.string().describe('背景名（例: 教室(夕方)）'),
  url: z.string().url().nullable().describe('背景画像URL'),
});

// 会話フレームスキーマ (Requirements: 3.4, 3.5)
const DialogueFrameSchema = z.object({
  id: z.number().describe('フレーム番号（1から順番）'),
  type: z.literal('dialogue').describe('会話フレーム'),
  text: z.string().describe('セリフテキスト'),
  character_id: z.string().describe('発話キャラクターID'),
  position: z
    .enum(['left', 'center', 'right', 'hidden'])
    .describe('キャラクター立ち位置'),
  emotion: z.string().describe('表情（smile, angry, sad等）'),
  background_id: z.string().optional().describe('背景ID（変更時のみ）'),
});

// ナレーションフレームスキーマ (Requirements: 3.4, 3.6)
const NarrationFrameSchema = z.object({
  id: z.number().describe('フレーム番号'),
  type: z.literal('narration').describe('ナレーションフレーム'),
  text: z.string().describe('地の文テキスト'),
  background_id: z.string().optional().describe('背景ID'),
});

// 演出フレームスキーマ (Requirements: 3.4, 3.7)
const EffectFrameSchema = z.object({
  id: z.number().describe('フレーム番号'),
  type: z.literal('effect').describe('演出フレーム'),
  text: z.string().describe('テキスト（空可）'),
  effect_type: z.enum(['shake', 'flash', 'fade']).describe('演出タイプ'),
  sound_effect: z.string().optional().describe('効果音ID'),
});

// スクリプトフレームスキーマ - discriminatedUnion (Requirements: 3.4, 3.5, 3.6, 3.7)
export const ScriptFrameSchema = z.discriminatedUnion('type', [
  DialogueFrameSchema,
  NarrationFrameSchema,
  EffectFrameSchema,
]);

// エピソードスキーマ (Requirements: 3.1, 3.2, 3.3)
export const EpisodeSchema = z.object({
  episode_id: z.string().describe('エピソードの一意識別子'),
  title: z.string().describe('エピソードタイトル'),
  assets: z.object({
    characters: z
      .record(z.string(), CharacterAssetSchema)
      .describe('キャラクター定義（キー: character_id）'),
    backgrounds: z
      .record(z.string(), BackgroundAssetSchema)
      .describe('背景定義（キー: background_id）'),
  }),
  script: z.array(ScriptFrameSchema).describe('ストーリー進行フレーム配列'),
});

// TypeScript型エクスポート
export type Episode = z.infer<typeof EpisodeSchema>;
export type ScriptFrame = z.infer<typeof ScriptFrameSchema>;
export type DialogueFrame = z.infer<typeof DialogueFrameSchema>;
export type NarrationFrame = z.infer<typeof NarrationFrameSchema>;
export type EffectFrame = z.infer<typeof EffectFrameSchema>;
export type CharacterAsset = z.infer<typeof CharacterAssetSchema>;
export type BackgroundAsset = z.infer<typeof BackgroundAssetSchema>;
