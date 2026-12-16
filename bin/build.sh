#!/usr/bin/env bash

# 国土数値情報 行政区域（N03）から z10 のベクトルタイル（非圧縮）を docs/tiles に生成する
# 参考: https://github.com/sanak/jp-address-data-sandbox/blob/main/bin/build.sh

set -ex

N03_YEAR=2026
N03_NAME=N03-${N03_YEAR}0101
MAPSHAPER_VERSION=0.8.23

DIR=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$DIR/tmp"
cd "$DIR/tmp"

if [ ! -e "${N03_NAME}.shp" ]; then
  if [ ! -e "${N03_NAME}_GML.zip" ]; then
    curl -fL -o "${N03_NAME}_GML.zip" \
      "https://nlftp.mlit.go.jp/ksj/gml/data/N03/N03-${N03_YEAR}/${N03_NAME}_GML.zip"
  fi
  # 全国版の zip には XML / GeoJSON / 都道府県別 shp も同梱されているため、市区町村の shp だけ展開する
  unzip -o "${N03_NAME}_GML.zip" "${N03_NAME}.shp" "${N03_NAME}.shx" "${N03_NAME}.dbf" "${N03_NAME}.prj" "${N03_NAME}.cpg"
fi

# 団体コードでディゾルブし、Douglas-Peucker 法で 1m 間隔に簡素化する
npx -y "mapshaper@${MAPSHAPER_VERSION}" -i "${N03_NAME}.shp" encoding=utf8 \
  -dissolve N03_007 copy-fields=N03_001,N03_003,N03_004,N03_005 \
  -simplify dp interval=1m keep-shapes \
  -sort 'this.N03_007' ascending \
  -o format=geojson ndjson precision=0.000001 admins.geojsonl force

node "$DIR/bin/optimize-geojson.js" < admins.geojsonl > _admins.geojsonl

# 静的ホスティング（GitHub Pages）からそのまま読めるよう、タイルは圧縮しない
tippecanoe --no-tile-compression --maximum-zoom=10 --minimum-zoom=10 -l japanese-admins \
  -o admins.mbtiles _admins.geojsonl --force
rm -fr "$DIR/docs/tiles" && mb-util --image_format=pbf admins.mbtiles "$DIR/docs/tiles"
