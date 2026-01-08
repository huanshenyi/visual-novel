'use client';

import { useState } from 'react';
import { ScriptEditor } from '@/components/script-editor';
import { NovelPlayer } from '@/components/novel-player';
import type { Episode } from '@/lib/schemas/episode';

/**
 * ビジュアルノベルエディタ - メインページ
 * Requirements: 1.2, 4.1, 5.1
 */
export default function Home() {
  const [episode, setEpisode] = useState<Episode | null>(null);

  const handleEpisodeGenerated = (newEpisode: Episode) => {
    setEpisode(newEpisode);
  };

  const handleEpisodeEnd = () => {
    // エピソード終了時の処理（オプション）
  };

  const handleBackToEditor = () => {
    setEpisode(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="container mx-auto px-4 py-8">
        {/* ヘッダー */}
        <header className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            ビジュアルノベルエディタ
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 text-sm sm:text-base">
            テキスト脚本を入力して、ビジュアルノベルに変換しましょう
          </p>
        </header>

        {/* メインコンテンツ */}
        <main className="max-w-4xl mx-auto">
          {episode ? (
            /* プレイヤー表示モード */
            <div className="space-y-4">
              <button
                onClick={handleBackToEditor}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-700
                         dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                <span>←</span>
                <span>エディタに戻る</span>
              </button>

              <NovelPlayer episode={episode} onEnd={handleEpisodeEnd} />

              <p className="text-center text-zinc-500 dark:text-zinc-400 text-sm">
                クリックまたはSpace/Enterキーで進行
              </p>
            </div>
          ) : (
            /* エディタ表示モード */
            <div className="flex flex-col items-center">
              <ScriptEditor onEpisodeGenerated={handleEpisodeGenerated} />
            </div>
          )}
        </main>

        {/* フッター */}
        <footer className="mt-12 text-center text-zinc-400 dark:text-zinc-600 text-xs">
          <p>Powered by AI SDK + Next.js</p>
        </footer>
      </div>
    </div>
  );
}
