'use client';

import { useState, useEffect, useRef } from 'react';
import { experimental_useObject as useObject } from '@ai-sdk/react';
import { motion, AnimatePresence } from 'framer-motion';
import { EpisodeSchema, type Episode } from '@/lib/schemas/episode';
import { StreamingPreview } from './streaming-preview';
import { NovelPlayer } from './novel-player';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Play, RotateCcw, ArrowLeft, Loader2, X } from 'lucide-react';

interface ScriptEditorProps {
  onEpisodeGenerated?: (episode: Episode) => void;
}

/**
 * ScriptEditor - テキスト脚本の入力コンポーネント（ストリーミング対応）
 * Requirements: 1.1, 1.2, 1.3, 1.4
 */
export function ScriptEditor({ onEpisodeGenerated }: ScriptEditorProps) {
  // 状態管理 (Requirement: 1.1)
  const [script, setScript] = useState('');

  // 再生モード状態
  const [generatedEpisode, setGeneratedEpisode] = useState<Episode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const prevIsLoadingRef = useRef(false);

  // useObject フックでストリーミングオブジェクト生成
  const { object, submit, isLoading, error, stop } = useObject({
    api: '/api/parse',
    schema: EpisodeSchema,
  });

  // ストリーミング完了検出
  useEffect(() => {
    // isLoading が true → false に変わり、object が存在する場合
    if (prevIsLoadingRef.current && !isLoading && object) {
      // 最低限の構造チェック
      const obj = object as Partial<Episode>;
      if (obj.title && obj.script && Array.isArray(obj.script) && obj.script.length > 0) {
        setGeneratedEpisode(obj as Episode);
        onEpisodeGenerated?.(obj as Episode);
      }
    }
    prevIsLoadingRef.current = isLoading;
  }, [isLoading, object, onEpisodeGenerated]);

  // 変換処理 (Requirements: 1.2, 1.3)
  const handleConvert = () => {
    if (!script.trim()) {
      return;
    }
    // 新しい変換開始時にリセット
    setGeneratedEpisode(null);
    setIsPlaying(false);
    submit({ script });
  };

  // 再生開始
  const handlePlay = () => {
    setIsPlaying(true);
  };

  // 再生終了
  const handlePlayEnd = () => {
    setIsPlaying(false);
  };

  // 編集に戻る
  const handleBackToEdit = () => {
    setIsPlaying(false);
    setGeneratedEpisode(null);
  };

  // 再生モード表示
  if (isPlaying && generatedEpisode) {
    return (
      <div className="flex flex-col gap-4 w-full max-w-4xl">
        <NovelPlayer episode={generatedEpisode} onEnd={handlePlayEnd} />

        {/* 戻るボタン */}
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="lg"
            onClick={handleBackToEdit}
            className="flex-1"
          >
            <ArrowLeft />
            編集に戻る
          </Button>
          <Button
            size="lg"
            onClick={() => {
              setIsPlaying(false);
              setTimeout(() => setIsPlaying(true), 100);
            }}
          >
            <RotateCcw />
            最初から再生
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 w-full max-w-2xl">
      {/* テキスト入力エリア (Requirements: 1.1, 1.4) */}
      <Textarea
        value={script}
        onChange={(e) => setScript(e.target.value)}
        placeholder={`ここに脚本を入力してください...

例:
放課後のチャイムが鳴り響く。
ミライ「ねえ、まだ残ってたんだ」
僕「うん、ちょっと考え事をしていて...」`}
        className="h-64 resize-none overflow-y-auto font-sans text-base leading-relaxed"
        disabled={isLoading}
      />

      {/* ストリーミングビジュアルプレビュー */}
      <AnimatePresence>
        {object && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <StreamingPreview episode={object} isLoading={isLoading} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 再生開始ボタン（ストリーミング完了後） */}
      <AnimatePresence>
        {generatedEpisode && !isLoading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <Button
              onClick={handlePlay}
              size="lg"
              className="w-full h-14 text-lg bg-green-600 hover:bg-green-700"
            >
              <Play className="size-6" />
              ビジュアルノベルを再生
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* エラー表示 (Requirement: 1.3) */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>
            {error.message || '接続エラーが発生しました'}
          </AlertDescription>
        </Alert>
      )}

      {/* ボタン群 */}
      <div className="flex gap-2">
        {/* 変換ボタン (Requirement: 1.2) */}
        <Button
          onClick={handleConvert}
          disabled={isLoading || !script.trim()}
          size="lg"
          className="flex-1"
        >
          {isLoading ? (
            <>
              <Loader2 className="animate-spin" />
              変換中...
            </>
          ) : (
            'ビジュアルノベルに変換'
          )}
        </Button>

        {/* キャンセルボタン */}
        {isLoading && (
          <Button variant="outline" size="lg" onClick={stop}>
            <X />
            キャンセル
          </Button>
        )}
      </div>
    </div>
  );
}
