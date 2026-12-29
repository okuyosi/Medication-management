# 服薬ノート

1日1回の服薬を記録する、レスポンシブな PWA ダッシュボードです。

## ローカルで確認

このフォルダで次を実行します。

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

http://127.0.0.1:8765/ を開きます。終了は Ctrl+C です。

## iPhone で使う

1. このフォルダの静的ファイルを HTTPS 対応の Web サーバーに配置します。
2. iPhone の Safari で HTTPS の URL を開き、オンラインで「オフライン利用の準備完了」と表示されるまで待ちます。
3. 共有メニューから「ホーム画面に追加」を選びます。
4. ホーム画面の「服薬ノート」アイコンから起動します。

Service Worker は HTTPS または localhost で動作します。iPhone の Safari から PC の LAN IP を HTTP で開いても、オフライン機能は有効になりません。ホーム画面からの起動後は iOS のステータス表示が残る場合があります。

## 操作と保存

- 「服薬を記録する」で今日の記録を保存します。重複登録は防止されます。
- 記録の取り消しには確認操作が必要です。
- カレンダーの矢印で月を移動し、「今月」で戻れます。
- 記録は localStorage に保存されます。端末間の同期はありません。Safari とホーム画面アプリで保存領域が異なる場合があります。
- サイトデータを削除すると記録も消えます。オフラインキャッシュも端末の空き容量や OS の判断で削除される場合があります。

## ファイル

- `manifest.json` ホーム画面の名前、アイコン、表示モード
- `sw.js` 基本画面のキャッシュとオフライン表示
- `icons/` iPhone 用 PNG と PWA アイコン
- `generate_icons.py` 標準ライブラリだけでアイコンを再生成
- `index.html`、`style.css`、`app.js` 画面と服薬記録の処理

画面ファイルを更新して配信するときは、`sw.js` の `VERSION` を更新してください。

## PWA の確認

```sh
node tests/pwa-assets.cjs
node tests/service-worker.cjs
node tests/medication-actions.cjs
```

前者は Manifest と PNG のサイズを確認します。2番目は Service Worker のキャッシュ更新と通信失敗時の応答を模擬します。3番目は隔離した保存領域で服薬記録と取り消しを確認します。ブラウザでは開発者ツールの Application または Safari の Web インスペクタで Manifest と Service Worker を確認できます。

初回オンライン起動で基本ファイルを保存します。配信時は画面ファイルと `sw.js` の `VERSION` を一緒に更新してください。新しいキャッシュの保存後に切り替わり、次の起動時に新しい画面が表示されます。
