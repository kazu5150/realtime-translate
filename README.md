# リアルタイム翻訳アプリ

海外のYouTube動画や外国語の音声を、リアルタイムで日本語に翻訳するWebアプリです。
MacBookやiPhoneのブラウザから使えます。

OpenAI の Realtime Translation API（`gpt-realtime-translate`）を使用しています。

---

## 必要なもの

- **Node.js**（v18以上）
- **OpenAI APIキー**（有料アカウント・残高が必要）
- **ngrok**（iPhoneから使う場合）

---

## セットアップ

### 1. パッケージをインストール

```bash
cd realtime-api
npm install
```

### 2. APIキーを設定

`.env` ファイルを開いて、OpenAIのAPIキーを設定します。

```
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxx
```

APIキーは [OpenAI Platform](https://platform.openai.com/api-keys) から取得できます。

### 3. サーバーを起動

```bash
npm start
```

`Server running at http://localhost:3000` と表示されたら準備完了です。

---

## 使い方

### MacBookで使う

1. ブラウザで `http://localhost:3000` を開く
2. テレビやPCでYouTube動画を再生する
3. 「**翻訳開始**」ボタンをクリック
4. マイクの使用を許可する
5. 日本語字幕がリアルタイムで表示されます！

### iPhoneで使う

iPhoneではHTTPS接続が必要なため、ngrokを使います。

#### ステップ1: ngrokを起動

`npm start` とは**別のターミナル**を開いて実行します。

```bash
ngrok http 3000
```

#### ステップ2: iPhoneからアクセス

ngrokが表示するHTTPSのURL（例: `https://xxxx.ngrok-free.app`）を
iPhoneのSafariで開きます。

> ngrokの警告ページが出たら「**Visit Site**」をタップしてください。

#### ステップ3: 翻訳開始

1. 「**翻訳開始**」をタップ
2. マイクの使用を「**許可**」する
3. テレビやPCで再生中の動画が日本語に翻訳されます！

---

## 出力モード

画面下部のセレクトボックスで、翻訳音声の出力方法を選べます。

| モード | 説明 | おすすめの場面 |
|--------|------|--------------|
| **字幕のみ** | 翻訳テキストだけ表示（音声なし） | 静かに字幕だけ見たい時 |
| **スピーカー再生** | 翻訳音声をスピーカーから再生 | テレビで動画を見ている時 |
| **イヤホン再生** | 翻訳音声をイヤホンで聴く | イヤホンをつけて使う時 |

---

## おすすめの使い方

### テレビでYouTubeを見ながら翻訳（おすすめ！）

```
テレビ（YouTube再生）🔊 → → → iPhoneのマイク🎤 → 日本語字幕📱
```

1. テレビでYouTube動画を再生
2. iPhoneで翻訳アプリを開いて「翻訳開始」
3. iPhoneをテレビのスピーカー近くに置く
4. 日本語字幕がiPhoneに表示される

### MacBookで動画を見ながら翻訳

```
動画の音声🔊 → → → MacBookのマイク🎤 → 日本語字幕💻
```

1. MacBookで翻訳アプリを開いて「翻訳開始」
2. 別タブやテレビで動画を再生
3. 日本語字幕がブラウザに表示される
4. 「スピーカー再生」にすれば翻訳音声も聴ける

---

## コツ

- デバイスを**スピーカーの近く**に置くと翻訳精度が上がります
- iPhoneで使う時は**画面をロックしない**でください（WebRTC接続が切れます）
- 翻訳音声をスピーカーで再生すると、マイクが翻訳音声も拾ってしまうことがあります。その場合は「**字幕のみ**」モードにするか、**イヤホン**を使ってください

---

## トラブルシューティング

| 症状 | 対処法 |
|------|--------|
| 「マイクへのアクセスが拒否されました」 | ブラウザの設定でマイクを許可してください |
| iPhoneでマイクが使えない | ngrokのHTTPS URL（`https://...`）でアクセスしているか確認 |
| 「クライアントシークレットが取得できませんでした」 | `.env` のAPIキーが正しいか確認 |
| 「insufficient_quota」エラー | OpenAIアカウントの残高を確認・チャージしてください |
| ポート3000が使用中 | `lsof -i :3000 -t` で確認し、`kill <PID>` で終了 |

---

## 技術構成

```
realtime-api/
├── server.js          # Express サーバー（APIキーのプロキシ）
├── public/
│   ├── index.html     # メインUI
│   ├── css/style.css  # スタイル（ダークテーマ）
│   └── js/
│       ├── app.js     # UIコントローラー
│       ├── webrtc.js  # WebRTC接続管理
│       └── transcript.js  # 字幕表示
├── package.json
└── .env               # APIキー（※Gitにコミットしない）
```

- **API:** OpenAI Realtime Translation API（WebRTC接続）
- **モデル:** `gpt-realtime-translate`
- **翻訳の仕組み:** マイクで拾った音声 → OpenAI API → 日本語テキスト＋音声をリアルタイム返却
