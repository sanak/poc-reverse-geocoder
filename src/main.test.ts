import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  DEFAULT_OPTIONS,
  openReverseGeocoder,
  type ReverseGeocodingOptions,
} from './main'

// TILES_BASE_URL を指定すると、公開中の GitHub Pages の代わりにそのベース URL のタイルを参照する。
// CI ではリポジトリの docs/ をローカルで配信し、デプロイ前のタイルでテストする
const PAGES_BASE_URL = 'https://sanak.github.io/poc-reverse-geocoder'
const tilesBaseUrl = process.env.TILES_BASE_URL
const options: ReverseGeocodingOptions = tilesBaseUrl
  ? {
      sources: DEFAULT_OPTIONS.sources.map((source) => ({
        ...source,
        tileUrl: source.tileUrl.replace(PAGES_BASE_URL, tilesBaseUrl),
      })),
    }
  : DEFAULT_OPTIONS

const geocoder = (lnglat: [number, number]) =>
  openReverseGeocoder(lnglat, options)

test('東京駅 [139.7673068, 35.6809591]', async () => {
  const res = await geocoder([139.7673068, 35.6809591])
  assert.deepStrictEqual(res, {
    code: '13101',
    prefecture: '東京都',
    city: '千代田区',
    town: '丸の内一丁目',
    town_code: '13101001001',
  })
})

test('大阪駅 [135.4983028, 34.7055051]', async () => {
  const res = await geocoder([135.4983028, 34.7055051])
  assert.deepStrictEqual(res, {
    code: '27127',
    prefecture: '大阪府',
    city: '大阪市北区',
    town: '芝田一丁目',
    town_code: '27127016001',
  })
})

test('串本町 [135.781478, 33.472551]', async () => {
  const res = await geocoder([135.781478, 33.472551])
  assert.deepStrictEqual(res, {
    code: '30428',
    prefecture: '和歌山県',
    city: '東牟婁郡串本町',
    town: '串本',
    town_code: '304280070',
  })
})

test('北海道羅臼町 [145.189681, 44.021866]', async () => {
  const res = await geocoder([145.189681, 44.021866])
  assert.deepStrictEqual(res, {
    code: '01694',
    prefecture: '北海道',
    city: '目梨郡羅臼町',
    town: '栄町',
    town_code: '016940010',
    chiban: '100-83',
    oaza: '栄町',
  })
})

test('八丈町 [139.785231, 33.115122]', async () => {
  const res = await geocoder([139.785231, 33.115122])
  assert.deepStrictEqual(res, {
    code: '13401',
    prefecture: '東京都',
    city: '八丈町',
    town: '大賀郷',
    town_code: '134010020',
    oaza: '大賀郷',
    chiban: '2928-2',
  })
})

test('屋久島町役場 [130.651523, 30.390173]', async () => {
  const res = await geocoder([130.651523, 30.390173])
  assert.deepStrictEqual(res, {
    code: '46505',
    prefecture: '鹿児島県',
    city: '熊毛郡屋久島町',
    town: '長峰',
    town_code: '465050010',
    oaza: '小瀬田',
    chiban: '849-20',
  })
})
