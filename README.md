# RC回路計算機

抵抗と静電容量を入力すると、時定数、遮断周波数、コンデンサ電圧を確認できます。充電・放電ボタンで電圧を切り替え、観測時刻のスライダーを矢印キーで動かせます。周波数グラフはコンデンサ出力の振幅利得です。

## ビルドと確認

Node.js 20 以降で、プロジェクトのルートから実行します。パッケージのインストールは不要です。

```sh
node --test tests/model.test.mjs
node scripts/build.mjs
node scripts/build.mjs --check
```

`dist/` 直下の4ファイルが配布物です。ローカルの静的 HTTP サーバーで `/rc-circuit/` にこのディレクトリを割り当て、同じパスをブラウザで開きます。`.mjs` は JavaScript の MIME タイプで配信してください。ページは相対パスで CSS とモジュールを読み込み、計算はブラウザ内で完結します。

`--check` はファイル名と全バイトの一致を検査します。初期条件で τ は 100 µs、fc は約 1.592 kHz です。モデルの前提は [設計記録](docs/adr/0001-ideal-rc.md)、画面の確認手順は [確認ガイド](docs/skills/check-ideal-rc/SKILL.md) にあります。
