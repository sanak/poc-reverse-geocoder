# @geolonia/poc-reverse-geocoder

> [!NOTE]
> [`@geolonia/open-reverse-geocoder`](https://github.com/open-geocoding/open-reverse-geocoder) をフォークし、複数のベクトルタイルソース（法務省地図 XML 由来の地番など）を組み合わせられるようにした PoC です。npm には公開していません（`private: true`）。

オープンソースかつ無料で利用できる逆ジオコーダーです。

この NPM モジュールを使用すると、緯度経度から都道府県名および市区町村名を検索することができます。

都道府県名および市区町村名を検索するために必要なデータを、ベクトルタイルフォーマットで GitHub ページ上にホストしていますので、安心して無料でご利用いただけます。

[デモ](https://codepen.io/geolonia/pen/oNZLPQP)

また、GitHub ページ上にホストしたベクトルタイルを使用して都道府県名と市区町村を取得するという仕様のため、このモジュールを開発する Geolonia では個人情報の収集を一切行っておらず、安心してご利用ただけます。

## 仕組み

1. `openReverseGeocoder()` の引数として指定された緯度経度を元に、クライアントサイドでズームレベル10相当（約30km平米）のタイル番号を取得し、ウェブサーバーからベクトルタイルを AJAX でダウンロードします。
2. AJAX でダウンロードしたベクトルタイルの中に含まれる市区町村のポリゴンの中から、指定された緯度経度が含まれるポリゴンをクライアントサイドで検索し、都道府県名及び市区町村名を返します。

## インストール方法

npm には公開していないため、リポジトリをクローンしてビルドする。Node.js 22 以上が必要。

```
$ git clone git@github.com:geolonia/poc-reverse-geocoder.git
$ cd poc-reverse-geocoder
$ npm ci
$ npm run build  # dist/main.js（UMD）を生成
```

## API

```
const { openReverseGeocoder } = require('./dist/main.js')

openReverseGeocoder([139.7673068, 35.6809591]).then(result => {
  console.log(result) // {"code": "13101", "prefecture": "東京都", "city": "千代田区"}
})
```

または

```
const { openReverseGeocoder } = require('./dist/main.js')

const result = await openReverseGeocoder([139.7673068, 35.6809591])
console.log(result) // {"code": "13101", "prefecture": "東京都", "city": "千代田区"}
```

## 開発者向け情報

### 開発用コマンド

```
$ npm run build      # rollup で dist/main.js を生成
$ npm run typecheck  # tsc --noEmit
$ npm run lint       # eslint --fix（prettier 連携）
$ npm test           # node:test + tsx による統合テスト（ネットワーク接続が必要）
```

### タイルのビルド方法

タイルデータを用意するコマンドを実行するために必要な以下のツール群をインストールする。

- ogr2ogr (macOS の場合は `brew install gdal` でインストールできます)
- tippercanoe (macOS の場合は `brew install tippecanoe` でインストールできます)
- mb-util (インストール方法については https://github.com/mapbox/mbutil#installation を参照)

その後、以下のコマンドを実行すること。

```
$ npm run build:tiles
```

#### 上述のコマンドの解説

1. まず国土数値情報から、最新の行政区域データをダウンロードする。最新版は URL が変わるので注意。
2. 解凍
3. `ogr2ogr` で GeoJSON に変換。ファイル名に注意。
4. タイルのプロパティを調整するためのスクリプトを実行。
5. `tippecanoe` で `*.mbtiles` を作成。意図的に圧縮を無効にしている。
6. タイルを分解して静的に利用できるようにする。

## 出典

都道府県及び市区町村データについては、国土数値情報の行政区域ポリゴンを使用しています。

https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-v2_4.html

## ライセンス

MIT
