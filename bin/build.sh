#!/usr/bin/env bash

# tmp/ にダウンロードした元データから、非圧縮のベクトルタイルを docs/<name>/tiles に生成する
# 使い方: bash bin/build.sh [admin|census]（省略時は両方。先に bin/download.sh を実行しておく）
# 参考: https://github.com/sanak/jp-address-data-sandbox/blob/main/bin/build.sh

set -ex

TARGET=${1:-all}
DIR=$(cd "$(dirname "$0")/.." && pwd)
MAPSHAPER="$DIR/node_modules/.bin/mapshaper"

# 全国分のポリゴンを一度に読み込むため、Node.js のヒープを広げる
export NODE_OPTIONS=--max-old-space-size=8192

################################################################################
# admin: 行政区域（都道府県・市区町村）、z10
if [ "$TARGET" = all ] || [ "$TARGET" = admin ]; then
  cd "$DIR/tmp/admin"

  # 団体コードでディゾルブし、Douglas-Peucker 法で 1m 間隔に簡素化する
  "$MAPSHAPER" -i N03-20260101.shp encoding=utf8 \
    -dissolve N03_007 copy-fields=N03_001,N03_003,N03_004,N03_005 \
    -simplify dp interval=1m keep-shapes \
    -sort 'this.N03_007' ascending \
    -o format=geojson ndjson precision=0.000001 admin.geojsonl force

  node "$DIR/bin/optimize-admin.js" < admin.geojsonl > _admin.geojsonl

  # 静的ホスティング（GitHub Pages）からそのまま読めるよう、タイルは圧縮しない
  tippecanoe --no-tile-compression --minimum-zoom=10 --maximum-zoom=10 -l admin \
    -o admin.mbtiles _admin.geojsonl --force
  rm -fr "$DIR/docs/admin/tiles" && mkdir -p "$DIR/docs/admin" && mb-util --image_format=pbf admin.mbtiles "$DIR/docs/admin/tiles"
fi

################################################################################
# census: 国勢調査 小地域（町丁・字等）、z13
if [ "$TARGET" = all ] || [ "$TARGET" = census ]; then
  cd "$DIR/tmp/census"

  # 都道府県別の shp を 1 レイヤーにまとめ、水面調査区（HCODE=8154）を除いてから、
  # 町丁・字等のコード（KEY_CODE）でディゾルブし、1m 間隔に簡素化する
  "$MAPSHAPER" -i shp/r2ka*.shp combine-files encoding=cp932 \
    -merge-layers force \
    -filter 'HCODE !== 8154' \
    -dissolve KEY_CODE copy-fields=S_NAME \
    -simplify dp interval=1m keep-shapes \
    -sort 'this.KEY_CODE' ascending \
    -o format=geojson ndjson precision=0.000001 census.geojsonl force

  node "$DIR/bin/optimize-census.js" < census.geojsonl > _census.geojsonl

  # 1 つのズームレベルだけで判定するため、地物やタイルサイズの上限による間引きを無効にする
  tippecanoe --no-tile-compression --minimum-zoom=13 --maximum-zoom=13 -l census \
    --no-feature-limit --no-tile-size-limit --no-tiny-polygon-reduction --detect-shared-borders \
    -o census.mbtiles _census.geojsonl --force
  rm -fr "$DIR/docs/census/tiles" && mkdir -p "$DIR/docs/census" && mb-util --image_format=pbf census.mbtiles "$DIR/docs/census/tiles"
fi
