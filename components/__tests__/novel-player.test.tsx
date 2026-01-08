import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NovelPlayer } from '../novel-player';
import type { Episode } from '@/lib/schemas/episode';

// テスト用のEpisodeデータ
const createTestEpisode = (): Episode => ({
  episode_id: 'test-episode-1',
  title: 'テストエピソード',
  assets: {
    characters: {
      mirai: {
        id: 'mirai',
        name: 'ミライ',
        default_image_url: null,
      },
    },
    backgrounds: {
      classroom: {
        id: 'classroom',
        name: '教室',
        url: null,
      },
    },
  },
  script: [
    {
      id: 1,
      type: 'narration',
      text: '放課後のチャイムが鳴り響く。',
      background_id: 'classroom',
    },
    {
      id: 2,
      type: 'dialogue',
      text: 'こんにちは！',
      character_id: 'mirai',
      position: 'center',
      emotion: 'smile',
    },
    {
      id: 3,
      type: 'narration',
      text: '物語は終わった。',
    },
  ],
});

// タイプライター効果をスキップするヘルパー
const skipTypewriter = () => {
  fireEvent.keyDown(document, { key: 's' });
};

describe('NovelPlayer', () => {
  it('Episodeデータをレンダリングして最初のフレームを表示', () => {
    const episode = createTestEpisode();
    render(<NovelPlayer episode={episode} />);

    expect(screen.getByTestId('novel-player')).toBeInTheDocument();
    skipTypewriter();
    expect(screen.getByText('放課後のチャイムが鳴り響く。')).toBeInTheDocument();
  });

  it('dialogueフレームでキャラクター名とセリフを表示', () => {
    const dialogueEpisode: Episode = {
      episode_id: 'test-dialogue',
      title: 'テスト',
      assets: {
        characters: {
          mirai: { id: 'mirai', name: 'ミライ', default_image_url: null },
        },
        backgrounds: {},
      },
      script: [
        {
          id: 1,
          type: 'dialogue',
          text: 'こんにちは！',
          character_id: 'mirai',
          position: 'center',
          emotion: 'smile',
        },
      ],
    };
    render(<NovelPlayer episode={dialogueEpisode} />);

    expect(screen.getByText('ミライ')).toBeInTheDocument();
    skipTypewriter();
    expect(screen.getByText('こんにちは！')).toBeInTheDocument();
  });

  it('クリックで次フレームに進行', () => {
    const episode = createTestEpisode();
    render(<NovelPlayer episode={episode} />);

    skipTypewriter();
    expect(screen.getByText('放課後のチャイムが鳴り響く。')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('novel-player'));
    skipTypewriter();

    expect(screen.getByText('こんにちは！')).toBeInTheDocument();
  });

  it('最終フレーム到達時にエピソード終了UIを表示', () => {
    const episode = createTestEpisode();
    render(<NovelPlayer episode={episode} />);

    for (let i = 0; i < 3; i++) {
      skipTypewriter();
      fireEvent.click(screen.getByTestId('novel-player'));
    }

    expect(screen.getByTestId('episode-end')).toBeInTheDocument();
  });

  it('onEndコールバックが最終フレーム到達時に呼ばれる', () => {
    const episode = createTestEpisode();
    const onEnd = vi.fn();
    render(<NovelPlayer episode={episode} onEnd={onEnd} />);

    for (let i = 0; i < 3; i++) {
      skipTypewriter();
      fireEvent.click(screen.getByTestId('novel-player'));
    }

    expect(onEnd).toHaveBeenCalled();
  });
});
