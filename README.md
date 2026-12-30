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

- フローティングボタンで今日の記録を保存します。記録済みの場合は編集画面が開きます。
- カレンダーの日付をタップすると、過去・未来の日付も記録の追加や取り消しができます。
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

## GitHub Pages で公開する

このアプリは静的 HTML・CSS・JavaScript です。`.github/workflows/pages.yml` が `main` への Push または手動実行でテストを行い、ブラウザに必要なファイルだけを Pages に配信します。サーバー側のビルド環境は不要です。

### GitHub 側の設定

1. リポジトリの **Settings → Pages** を開きます。
2. **Build and deployment → Source** で **GitHub Actions** を選びます。
3. **Settings → Pages** に **Enforce HTTPS** が表示される場合は有効にします。証明書の準備中は利用できない場合があります。
4. ローカルの変更をコミットして `main` に Push します。
5. **Actions → Deploy PWA to GitHub Pages** で実行結果を確認します。失敗した場合はログを確認し、設定後に **Run workflow** から `main` を再実行できます。

通常の公開 URL は https://okuyosi.github.io/Medication-management/ です。実際の URL は Pages 設定またはワークフローのデプロイ結果で確認してください。GitHub Pages の公開サイトは原則インターネットからアクセスできます。服薬記録は各ブラウザの localStorage に保存され、配信ファイルには含まれません。

### ローカルの確認と公開

```sh
node tests/pwa-assets.cjs
node tests/service-worker.cjs
node tests/medication-actions.cjs
node tests/pages-paths.cjs
git status
git add .github/workflows/pages.yml scripts/build-pages.cjs tests/pages-paths.cjs .gitignore README.md
git diff --cached --stat
git commit -m "ci: deploy PWA to GitHub Pages"
git push origin main
```

すでにある未 Push のコミットも `git push origin main` で送信されます。認証が必要な場合は GitHub の認証手順に従ってください。

手動で配信ファイルを組み立てる場合は、存在しない出力先を指定して `node scripts/build-pages.cjs _site` を実行します。続いて `node tests/pages-paths.cjs _site` で検証できます。出力先は Git 管理から除外しています。

公開後は HTTPS の URL を iPhone の Safari で開き、「オフライン利用の準備完了」を確認します。共有メニューから「ホーム画面に追加」し、機内モードで基本画面と記録操作を確認してください。アプリのファイルを変更するときは `sw.js` の `VERSION` も更新します。
