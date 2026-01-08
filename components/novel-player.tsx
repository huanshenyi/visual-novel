'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Episode, ScriptFrame, DialogueFrame } from '@/lib/schemas/episode';

interface NovelPlayerProps {
  episode: Episode;
  onEnd?: () => void;
}

/**
 * TypeWriter - タイプライター効果でテキストを表示
 */
function TypeWriter({
  text,
  speed = 30,
  onComplete,
  skip = false,
}: {
  text: string;
  speed?: number;
  onComplete?: () => void;
  skip?: boolean;
}) {
  const [displayed, setDisplayed] = useState('');
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    // スキップモードまたはテキストが空の場合は即時表示
    if (skip || !text) {
      setDisplayed(text);
      setIsComplete(true);
      onComplete?.();
      return;
    }

    // テキストが変わったらリセット
    setDisplayed('');
    setIsComplete(false);

    let i = 0;
    const timer = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1));
        i++;
      } else {
        clearInterval(timer);
        setIsComplete(true);
        onComplete?.();
      }
    }, speed);

    return () => clearInterval(timer);
  }, [text, speed, skip, onComplete]);

  return (
    <span>
      {displayed}
      {!isComplete && <span className="animate-pulse">|</span>}
    </span>
  );
}

/**
 * HistoryModal - 過去のセリフを表示するモーダル
 */
function HistoryModal({
  history,
  episode,
  onClose,
}: {
  history: ScriptFrame[];
  episode: Episode;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 bg-black/90 overflow-auto p-4"
      onClick={onClose}
    >
      <div className="max-w-2xl mx-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-white text-lg font-bold">履歴</h3>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>
        <div className="space-y-3">
          {history.map((frame, index) => (
            <div key={index} className="bg-zinc-800 rounded-lg p-3">
              {frame.type === 'dialogue' && (
                <>
                  <div className="text-blue-400 text-sm font-bold mb-1">
                    {episode.assets.characters[frame.character_id]?.name ||
                      frame.character_id}
                  </div>
                  <p className="text-white">{frame.text}</p>
                </>
              )}
              {frame.type === 'narration' && (
                <p className="text-zinc-300 italic">{frame.text}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/**
 * NovelPlayer - ビジュアルノベル再生コンポーネント
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 7.2, 7.3
 */
export function NovelPlayer({ episode, onEnd }: NovelPlayerProps) {
  // フレーム状態管理 (Requirement 4.1)
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isEnded, setIsEnded] = useState(false);

  // 新機能: タイプライター・自動再生・履歴
  const [isTyping, setIsTyping] = useState(true);
  const [skipMode, setSkipMode] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<ScriptFrame[]>([]);

  // 現在のフレームを取得
  const currentFrame: ScriptFrame | undefined = episode.script[currentFrameIndex];

  // 現在の背景IDを計算（直近のbackground_idを使用）
  const currentBackgroundId = useMemo(() => {
    for (let i = currentFrameIndex; i >= 0; i--) {
      const frame = episode.script[i];
      if (frame && (frame.type === 'narration' || frame.type === 'dialogue')) {
        if (frame.background_id) {
          return frame.background_id;
        }
      }
    }
    return null;
  }, [currentFrameIndex, episode.script]);

  // 背景アセットを取得
  const backgroundAsset = currentBackgroundId
    ? episode.assets.backgrounds[currentBackgroundId]
    : null;

  // タイプライター完了時のコールバック
  const handleTypeComplete = useCallback(() => {
    setIsTyping(false);
    // 自動再生モードなら2秒後に次へ
    if (autoPlay) {
      const timer = setTimeout(() => {
        if (!isEnded) {
          advanceFrame();
        }
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [autoPlay, isEnded]);

  // 次のフレームに進行 (Requirements 4.2, 7.2, 7.3)
  const advanceFrame = useCallback(() => {
    if (isEnded) return;

    // タイプライター中ならスキップ
    if (isTyping && !skipMode) {
      setSkipMode(true);
      return;
    }

    // 履歴に追加
    if (currentFrame) {
      setHistory((prev) => [...prev, currentFrame]);
    }

    if (currentFrameIndex >= episode.script.length - 1) {
      setIsEnded(true);
      onEnd?.();
    } else {
      setCurrentFrameIndex((prev) => prev + 1);
      setIsTyping(true);
      setSkipMode(false);
    }
  }, [currentFrameIndex, episode.script.length, isEnded, onEnd, currentFrame, isTyping, skipMode]);

  // キーボードイベントリスナー (Requirement 4.3)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showHistory) {
        if (e.key === 'Escape') setShowHistory(false);
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advanceFrame();
      } else if (e.key === 'a' || e.key === 'A') {
        setAutoPlay((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H') {
        setShowHistory(true);
      } else if (e.key === 's' || e.key === 'S') {
        setSkipMode(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [advanceFrame, showHistory]);

  // フレームが存在しない場合
  if (!currentFrame) {
    return null;
  }

  // キャラクター情報を取得（dialogueフレームの場合）
  const getCharacterInfo = (frame: DialogueFrame) => {
    const character = episode.assets.characters[frame.character_id];
    return character || null;
  };

  // position別のスタイルクラス
  const getPositionClass = (position: string) => {
    switch (position) {
      case 'left':
        return 'left-8';
      case 'right':
        return 'right-8';
      case 'center':
      default:
        return 'left-1/2 -translate-x-1/2';
    }
  };

  // エフェクトタイプ別のアニメーションクラス
  const getEffectClass = (effectType: string) => {
    switch (effectType) {
      case 'shake':
        return 'animate-shake';
      case 'flash':
        return 'animate-flash';
      case 'fade':
        return 'animate-fade';
      default:
        return '';
    }
  };

  return (
    <div
      data-testid="novel-player"
      className="relative w-full h-[400px] sm:h-[500px] md:h-[600px] overflow-hidden rounded-lg cursor-pointer select-none"
      onClick={advanceFrame}
    >
      {/* 背景レイヤー (Requirement 4.3) */}
      <motion.div
        key={currentBackgroundId || 'default'}
        data-testid="background-layer"
        className="absolute inset-0 z-0 bg-gradient-to-b from-zinc-800 to-zinc-900"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        style={
          backgroundAsset?.url
            ? {
                backgroundImage: `url(${backgroundAsset.url})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : undefined
        }
      />

      {/* エフェクトレイヤー (Requirement 4.7) */}
      <AnimatePresence>
        {currentFrame.type === 'effect' && (
          <motion.div
            data-testid="effect-layer"
            className={`absolute inset-0 z-5 ${getEffectClass(currentFrame.effect_type)}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      {/* キャラクターレイヤー (Requirements 4.4, 5.3, 7.1) */}
      <AnimatePresence mode="wait">
        {currentFrame.type === 'dialogue' && currentFrame.position !== 'hidden' && (
          <motion.div
            key={currentFrame.character_id}
            data-testid="character-layer"
            className={`absolute bottom-24 sm:bottom-28 md:bottom-32 z-10 ${getPositionClass(currentFrame.position)}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {(() => {
              const character = getCharacterInfo(currentFrame);
              const imageUrl = character?.default_image_url;

              if (imageUrl) {
                return (
                  <img
                    src={imageUrl}
                    alt={character?.name || ''}
                    className="h-48 sm:h-72 md:h-96 object-contain"
                  />
                );
              } else {
                // プレースホルダー (Requirement 5.3)
                return (
                  <div
                    data-testid="character-placeholder"
                    className="w-24 h-40 sm:w-28 sm:h-52 md:w-32 md:h-64 bg-zinc-600/50 rounded-lg flex items-center justify-center"
                  >
                    <span className="text-zinc-400 text-2xl sm:text-3xl md:text-4xl">👤</span>
                  </div>
                );
              }
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* テキスト表示レイヤー (Requirement 7.4) */}
      <AnimatePresence mode="wait">
        {currentFrame.type === 'narration' && (
          <motion.div
            key={`narration-${currentFrameIndex}`}
            data-testid="text-display"
            className="absolute inset-0 z-10 flex items-center justify-center p-4 sm:p-6 md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="bg-black/70 rounded-lg p-4 sm:p-5 md:p-6 max-w-2xl w-full text-center">
              <p className="text-white text-base sm:text-lg md:text-xl leading-relaxed">
                <TypeWriter
                  text={currentFrame.text}
                  speed={30}
                  skip={skipMode}
                  onComplete={handleTypeComplete}
                />
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* メッセージボックス（dialogueフレーム用） (Requirements 4.5, 7.4) */}
      <AnimatePresence mode="wait">
        {currentFrame.type === 'dialogue' && (
          <motion.div
            key={`dialogue-${currentFrameIndex}`}
            data-testid="message-box"
            className="absolute bottom-0 left-0 right-0 z-20 p-2 sm:p-3 md:p-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <div className="bg-black/80 rounded-lg p-3 sm:p-4 max-w-4xl mx-auto">
              {/* キャラクター名 */}
              <div className="text-blue-400 font-bold text-sm sm:text-base mb-1 sm:mb-2">
                {getCharacterInfo(currentFrame)?.name || currentFrame.character_id}
              </div>
              {/* セリフ */}
              <p className="text-white text-base sm:text-lg md:text-xl leading-relaxed">
                <TypeWriter
                  text={currentFrame.text}
                  speed={30}
                  skip={skipMode}
                  onComplete={handleTypeComplete}
                />
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* エフェクトフレームのテキスト表示 */}
      <AnimatePresence>
        {currentFrame.type === 'effect' && currentFrame.text && (
          <motion.div
            className="absolute inset-0 z-15 flex items-center justify-center p-4 sm:p-6 md:p-8"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <p className="text-white text-xl sm:text-2xl md:text-3xl font-bold text-center">
              {currentFrame.text}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 操作UI */}
      {!isEnded && (
        <div
          className="absolute top-2 left-2 sm:top-4 sm:left-4 z-20 flex gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 自動再生ボタン */}
          <button
            onClick={() => setAutoPlay(!autoPlay)}
            className={`px-3 py-1 rounded text-sm ${
              autoPlay
                ? 'bg-blue-600 text-white'
                : 'bg-black/50 text-zinc-300 hover:bg-black/70'
            }`}
            title="自動再生 (A)"
          >
            {autoPlay ? '⏸ AUTO' : '▶ AUTO'}
          </button>

          {/* スキップボタン */}
          <button
            onClick={() => setSkipMode(true)}
            className="px-3 py-1 rounded text-sm bg-black/50 text-zinc-300 hover:bg-black/70"
            title="スキップ (S)"
          >
            ⏭ SKIP
          </button>

          {/* 履歴ボタン */}
          <button
            onClick={() => setShowHistory(true)}
            className="px-3 py-1 rounded text-sm bg-black/50 text-zinc-300 hover:bg-black/70"
            title="履歴 (H)"
          >
            📜 LOG
          </button>
        </div>
      )}

      {/* エピソード終了UI (Requirement 4.8) */}
      <AnimatePresence>
        {isEnded && (
          <motion.div
            data-testid="episode-end"
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="text-center px-4">
              <p className="text-white text-xl sm:text-2xl md:text-3xl font-bold mb-2 sm:mb-4">
                {episode.title}
              </p>
              <p className="text-zinc-400 text-sm sm:text-base">End</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* フレームインジケーター */}
      {!isEnded && (
        <div
          data-testid="frame-indicator"
          className="absolute bottom-2 right-2 sm:bottom-4 sm:right-4 z-20 text-white/60 text-xs sm:text-sm"
        >
          {currentFrameIndex + 1} / {episode.script.length}
        </div>
      )}

      {/* 履歴モーダル */}
      <AnimatePresence>
        {showHistory && (
          <HistoryModal
            history={history}
            episode={episode}
            onClose={() => setShowHistory(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
