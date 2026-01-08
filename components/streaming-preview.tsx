'use client';

import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle2 } from 'lucide-react';

// useObjectのPartialObject型と互換性を持たせるため、
// プロパティアクセスを安全に行うヘルパー型とユーティリティを使用

interface StreamingPreviewProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  episode: any;
  isLoading: boolean;
}

// 安全なプロパティアクセス用ヘルパー
function safeGet<T>(obj: unknown, ...keys: string[]): T | undefined {
  let current: unknown = obj;
  for (const key of keys) {
    if (current === null || current === undefined) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current as T | undefined;
}

/**
 * StreamingPreview - ストリーミング中のEpisodeをビジュアルノベル風に表示
 * 部分的なオブジェクトを安全に処理し、リアルタイムでプレビューを更新
 */
export function StreamingPreview({ episode, isLoading }: StreamingPreviewProps) {
  if (!episode) return null;

  // 最新フレームを取得
  const frames = safeGet<unknown[]>(episode, 'script') ?? [];
  const latestFrame = frames.at(-1) as Record<string, unknown> | undefined;
  const frameCount = frames.length;

  // エピソードタイトル
  const title = safeGet<string>(episode, 'title');

  // キャラクター名を取得（dialogueフレームの場合）
  const getCharacterName = (characterId: string | undefined): string => {
    if (!characterId) return '???';
    const name = safeGet<string>(episode, 'assets', 'characters', characterId, 'name');
    return name ?? characterId;
  };

  // フレームタイプに応じたコンテンツをレンダリング
  const renderFrameContent = (): ReactNode => {
    if (!latestFrame) {
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-zinc-500 text-lg">解析開始...</p>
        </div>
      );
    }

    const frameType = latestFrame.type as string | undefined;
    const frameText = latestFrame.text as string | undefined;

    switch (frameType) {
      case 'narration':
        return (
          <div className="absolute inset-0">
            <div className="h-full flex items-center justify-center p-6">
              <div className="bg-black/70 rounded-lg p-5 max-w-xl">
                <p className="text-white text-lg leading-relaxed">
                  {frameText ?? '...'}
                </p>
              </div>
            </div>
          </div>
        );

      case 'dialogue':
        return (
          <div className="absolute inset-0">
            <div className="h-full flex flex-col justify-end pb-4 px-4">
              {/* キャラクタープレースホルダー */}
              <div className="flex-1 flex items-center justify-center">
                <div className="w-20 h-32 bg-zinc-700/50 rounded-lg flex items-center justify-center">
                  <span className="text-zinc-500 text-3xl">👤</span>
                </div>
              </div>

              {/* メッセージボックス */}
              <div className="bg-black/80 rounded-lg p-4 max-w-full">
                <div className="text-blue-400 font-bold text-sm mb-1">
                  {getCharacterName(latestFrame.character_id as string | undefined)}
                </div>
                <p className="text-white text-lg leading-relaxed">
                  {frameText ?? '...'}
                </p>
              </div>
            </div>
          </div>
        );

      case 'effect':
        return (
          <div className="absolute inset-0">
            <div className="h-full flex items-center justify-center p-6">
              <p className="text-white text-2xl font-bold text-center">
                {frameText ?? '---'}
              </p>
            </div>
          </div>
        );

      default:
        // 型が未確定のフレーム（ストリーミング途中）
        if (frameText) {
          return (
            <div className="absolute inset-0">
              <div className="h-full flex items-center justify-center p-6">
                <div className="bg-black/70 rounded-lg p-5 max-w-xl">
                  <p className="text-zinc-400 text-lg animate-pulse">
                    {frameText}
                  </p>
                </div>
              </div>
            </div>
          );
        }
        return (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-zinc-500 text-lg">フレーム生成中...</p>
          </div>
        );
    }
  };

  return (
    <Card data-testid="streaming-preview" className="overflow-hidden">
      {/* ヘッダー: タイトル + 進捗 */}
      <CardHeader className="py-3 px-4 bg-muted/50">
        <div className="flex justify-between items-center">
          <CardTitle className="text-base truncate max-w-[70%]">
            {title ?? 'タイトル生成中...'}
          </CardTitle>
          <span className="text-muted-foreground text-sm whitespace-nowrap">
            {frameCount} フレーム
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="relative w-full h-[250px] bg-gradient-to-b from-zinc-800 to-zinc-900">
          {/* フレームコンテンツ */}
          {renderFrameContent()}

          {/* ローディングインジケーター */}
          {isLoading && (
            <div className="absolute bottom-3 right-3 z-30 flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              <span className="text-sm">解析中...</span>
            </div>
          )}

          {/* 完了インジケーター */}
          {!isLoading && frameCount > 0 && (
            <div className="absolute bottom-3 right-3 z-30 flex items-center gap-2 text-green-500">
              <CheckCircle2 className="size-4" />
              <span className="text-sm">完了</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
