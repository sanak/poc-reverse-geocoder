#!/usr/bin/env bash

# タイルの元データを tmp/ にダウンロードして展開する
# 使い方: bash bin/download.sh [admin|census]（省略時は両方）
# 参考: https://github.com/sanak/jp-address-data-sandbox/blob/main/bin/download.sh

set -ex

TARGET=${1:-all}
DIR=$(cd "$(dirname "$0")/.." && pwd)

################################################################################
# admin: 国土数値情報 行政区域（N03）2026 年版
# https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html
if [ "$TARGET" = all ] || [ "$TARGET" = admin ]; then
  N03_NAME=N03-20260101
  mkdir -p "$DIR/tmp/admin"
  cd "$DIR/tmp/admin"
  if [ ! -e "${N03_NAME}.shp" ]; then
    if [ ! -e "${N03_NAME}_GML.zip" ]; then
      curl -fL -o "${N03_NAME}_GML.zip" \
        "https://nlftp.mlit.go.jp/ksj/gml/data/N03/N03-2026/${N03_NAME}_GML.zip"
    fi
    # 全国版の zip には XML / GeoJSON / 都道府県別 shp も同梱されているため、市区町村の shp だけ展開する
    unzip -o "${N03_NAME}_GML.zip" \
      "${N03_NAME}.shp" "${N03_NAME}.shx" "${N03_NAME}.dbf" "${N03_NAME}.prj" "${N03_NAME}.cpg"
  fi
fi

################################################################################
# census: e-Stat 国勢調査 小地域（町丁・字等）境界データ 2020 年（JGD2011、世界測地系緯度経度・Shapefile）
# https://www.e-stat.go.jp/gis/statmap-search?page=1&type=2&aggregateUnitForBoundary=A&toukeiCode=00200521&toukeiYear=2020&serveyId=A002005212020&datum=2011
if [ "$TARGET" = all ] || [ "$TARGET" = census ]; then
  mkdir -p "$DIR/tmp/census/zip" "$DIR/tmp/census/shp"
  cd "$DIR/tmp/census"
  for no in $(seq -w 1 47); do
    zip="zip/A002005212020DDSWC${no}-JGD2011.zip"
    if [ ! -s "$zip" ]; then
      curl -fL -o "$zip" \
        "https://www.e-stat.go.jp/gis/statmap-search/data?dlserveyId=A002005212020&code=${no}&coordSys=1&format=shape&downloadType=5&datum=2011"
    fi
    if [ ! -e "shp/r2ka${no}.shp" ]; then
      unzip -jo "$zip" -d shp
    fi
  done
fi
