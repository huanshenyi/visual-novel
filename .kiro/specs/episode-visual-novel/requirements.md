# Requirements Document

## Introduction

本仕様は「エピソードのビジュアルノベル化」機能を定義する。ユーザーが入力したテキスト形式の脚本を、LLMによって構造化JSONに変換し、ビジュアルノベル形式でインタラクティブに再生できるシステムを構築する。

### スコープ
- テキスト脚本のLLMによる構造化解析
- エピソードJSON形式でのデータ管理
- ビジュアルノベルUIでの再生体験
- キャラクター・背景アセットの管理

### 対象ユーザー
- 物語を創作するクリエイター
- ビジュアルノベル形式で作品を公開したいユーザー

## Requirements

### Requirement 1: テキスト脚本の入力
**Objective:** As a クリエイター, I want 自由形式でテキスト脚本を入力できる, so that 技術的な知識なしに物語を作成できる

#### Acceptance Criteria
1. When ユーザーがテキストエリアに脚本を入力する, the ScriptEditor shall リアルタイムで入力内容を保持する
2. When ユーザーが「変換」ボタンをクリックする, the ScriptEditor shall 入力テキストをLLM解析APIに送信する
3. If テキストが空の状態で変換ボタンがクリックされた, then the ScriptEditor shall エラーメッセージを表示し変換を中止する
4. The ScriptEditor shall 日本語テキストの入力に対応する

### Requirement 2: LLMによる構造化解析
**Objective:** As a システム, I want テキスト脚本を構造化JSONに変換できる, so that ビジュアルノベルとして再生可能なデータを生成できる

#### Acceptance Criteria
1. When テキスト脚本が送信される, the ParseService shall セリフ（「」内）をtype: "dialogue"として抽出する
2. When テキスト脚本が送信される, the ParseService shall 地の文をtype: "narration"として抽出する
3. When セリフが検出される, the ParseService shall 発話者名をcharacter_idにマッピングする
4. When セリフが検出される, the ParseService shall 文脈からemotion（表情）を推測して付与する
5. The ParseService shall 解析結果をEpisode JSON形式で返却する
6. If 解析に失敗した, then the ParseService shall エラー理由とともに失敗レスポンスを返却する

### Requirement 3: エピソードデータ構造
**Objective:** As a 開発者, I want 標準化されたデータ構造でエピソードを管理できる, so that フロントエンドとバックエンドで一貫した処理が可能になる

#### Acceptance Criteria
1. The Episode shall episode_id, title, assets, scriptフィールドを持つ
2. The Episode.assets shall characters（キャラクター定義）とbackgrounds（背景定義）を含む
3. The Episode.script shall フレームの配列として順序付けられたストーリー進行データを保持する
4. The ScriptFrame shall id, type, textを必須フィールドとして持つ
5. Where type が "dialogue" の場合, the ScriptFrame shall character_id, position, emotionを含む
6. Where type が "narration" の場合, the ScriptFrame shall background_idを含む
7. Where type が "effect" の場合, the ScriptFrame shall effect_type, sound_effectを含む

### Requirement 4: ビジュアルノベルプレイヤー
**Objective:** As a ユーザー, I want エピソードをビジュアルノベル形式で閲覧できる, so that 没入感のある物語体験ができる

#### Acceptance Criteria
1. When エピソードデータがロードされる, the NovelPlayer shall 最初のフレーム（index: 0）を表示する
2. When ユーザーが画面をクリックまたはタップする, the NovelPlayer shall 次のフレームに進む
3. While フレームが表示されている, the NovelPlayer shall 背景画像を全画面で表示する
4. While dialogueフレームが表示されている, the NovelPlayer shall キャラクター画像をposition指定の位置に表示する
5. While dialogueフレームが表示されている, the NovelPlayer shall テキストを画面下部のメッセージボックスに表示する
6. While narrationフレームが表示されている, the NovelPlayer shall テキストを画面中央に表示する
7. When effectフレームが表示される, the NovelPlayer shall effect_typeに応じた演出を実行する
8. When 最後のフレームに到達した, the NovelPlayer shall エピソード終了を示すUIを表示する

### Requirement 5: キャラクター管理
**Objective:** As a クリエイター, I want キャラクターを定義・管理できる, so that エピソード作成時に登場人物を設定できる

#### Acceptance Criteria
1. The CharacterAsset shall id, name, default_image_urlを必須フィールドとして持つ
2. Where voice_idが設定されている場合, the CharacterAsset shall AI音声生成に使用可能なvoice_idを保持する
3. When キャラクター画像がまだ生成されていない, the NovelPlayer shall プレースホルダー画像を表示する
4. The CharacterAsset shall emotionごとの表情差分画像URLをオプションで保持できる

### Requirement 6: 背景管理
**Objective:** As a クリエイター, I want 背景画像を定義・管理できる, so that シーンに合った舞台設定ができる

#### Acceptance Criteria
1. The BackgroundAsset shall id, name, urlを必須フィールドとして持つ
2. When 背景画像がまだ生成されていない, the NovelPlayer shall デフォルト背景を表示する
3. The NovelPlayer shall 背景画像をフレームサイズに合わせてリサイズ表示する

### Requirement 7: レスポンシブUI
**Objective:** As a ユーザー, I want 様々なデバイスでビジュアルノベルを閲覧できる, so that PCでもスマートフォンでも快適に利用できる

#### Acceptance Criteria
1. The NovelPlayer shall デスクトップ（横長）とモバイル（縦長）の両方のビューポートに対応する
2. While モバイルビューポートで表示されている, the NovelPlayer shall タップ操作でフレーム進行できる
3. While デスクトップビューポートで表示されている, the NovelPlayer shall クリックおよびキーボード操作でフレーム進行できる
4. The NovelPlayer shall テキストサイズをビューポートに応じて調整する
