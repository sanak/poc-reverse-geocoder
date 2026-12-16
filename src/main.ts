// import type { Feature } from 'geojson'
import { booleanPointInPolygon as turfBooleanPointInPolygon } from '@turf/boolean-point-in-polygon'
import { lngLatToGoogle } from 'global-mercator'
import { PbfReader } from 'pbf'
import { VectorTile } from '@mapbox/vector-tile'
import type { Feature, GeoJsonProperties, MultiPolygon, Polygon } from 'geojson'

const isBrowser = !(
  typeof process === 'object' &&
  typeof process.versions === 'object' &&
  typeof process.versions.node !== 'undefined'
)

// Node.js (>= 18) の標準 fetch は、ブラウザでは禁止ヘッダーの Origin も送信できる
const DEFAULT_FETCH_HEADERS: HeadersInit = isBrowser
  ? {}
  : {
      Origin: 'http://localhost:8000',
    }

export interface ReverseGeocodingResult {
  code: string
  prefecture: string
  city: string
  oaza?: string
  koaza?: string
  chiban?: string
  chome?: string
  /** 国勢調査 小地域（町丁・字等）の名称 */
  town?: string
  /** 国勢調査 小地域（町丁・字等）のコード（9 桁または 11 桁） */
  town_code?: string
}

type LngLat = [number, number]

export interface ReverseGeocodingSource {
  /** どのズームを使うか。デフォルトは 10 */
  zoomBase: number

  /** タイルが入ってるURLフォーマット。 */
  tileUrl: string

  // 検索するレイヤーのID
  layer: string

  attributeMap: Partial<ReverseGeocodingResult>
}

export interface ReverseGeocodingOptions {
  sources: ReverseGeocodingSource[]
}

const DEFAULT_ADMIN_SOURCE: ReverseGeocodingSource = {
  zoomBase: 10,
  tileUrl: `https://sanak.github.io/poc-reverse-geocoder/admin/tiles/{z}/{x}/{y}.pbf`,
  layer: 'admin',
  attributeMap: {
    code: 'code',
    prefecture: 'prefecture',
    city: 'city',
  },
}

const DEFAULT_CENSUS_SOURCE: ReverseGeocodingSource = {
  zoomBase: 13,
  tileUrl: `https://sanak.github.io/poc-reverse-geocoder/census/tiles/{z}/{x}/{y}.pbf`,
  layer: 'census',
  attributeMap: {
    town: 'town',
    town_code: 'town_code',
  },
}

const DEFAULT_MOJ_SOURCE: ReverseGeocodingSource = {
  zoomBase: 15,
  tileUrl: `https://tileserver-dev.geolonia.com/moj_regmap/tiles.json?key=YOUR-API-KEY`,
  layer: 'moj_regmap',
  attributeMap: {
    chiban: '地番',
    koaza: '小字名',
    oaza: '大字名',
    chome: '丁目名',
  },
}

export const DEFAULT_OPTIONS: ReverseGeocodingOptions = {
  sources: [DEFAULT_ADMIN_SOURCE, DEFAULT_CENSUS_SOURCE, DEFAULT_MOJ_SOURCE],
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TILEJSON_CACHE: { [key: string]: any } = {}
const TILE_CACHE: { [key: string]: VectorTile | false } = {}
async function getTile(
  tileUrl: string,
  x: number,
  y: number,
  z: number,
): Promise<VectorTile | false> {
  let _tileUrl = tileUrl

  if (new URL(tileUrl).pathname.endsWith('.json')) {
    let tilejson = TILEJSON_CACHE[tileUrl]
    if (!tilejson) {
      const res = await fetch(tileUrl, {
        headers: DEFAULT_FETCH_HEADERS,
      })
      tilejson = TILEJSON_CACHE[tileUrl] = await res.json()
    }
    _tileUrl = tilejson.tiles[0]
  }

  const requestUrl = _tileUrl
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y))

  let tile = TILE_CACHE[requestUrl]
  if (typeof tile !== 'undefined') {
    return tile
  }
  const res = await fetch(requestUrl, {
    headers: DEFAULT_FETCH_HEADERS,
  })
  if (res.status !== 200) {
    tile = false
  } else {
    const buffer = await res.arrayBuffer()
    try {
      tile = new VectorTile(new PbfReader(buffer))
    } catch (e) {
      console.warn('Caught error when parsing vector tile, ignoring...', e)
      tile = false
    }
  }
  TILE_CACHE[requestUrl] = tile
  return tile
}

export const singleGeocode: (
  input: LngLat,
  options?: Partial<ReverseGeocodingSource>,
) => Promise<Partial<ReverseGeocodingResult> | undefined> = async (
  lnglat,
  inputOptions = {},
) => {
  const options: ReverseGeocodingSource = {
    ...DEFAULT_ADMIN_SOURCE,
    ...inputOptions,
  }

  const z = options.zoomBase
  const [x, y] = lngLatToGoogle(lnglat, options.zoomBase)

  const tile = await getTile(options.tileUrl, x, y, z)
  if (!tile) {
    return undefined
  }
  let layers = Object.keys(tile.layers)

  if (!Array.isArray(layers)) layers = [layers]

  for (const layerID of layers) {
    const layer = tile.layers[layerID]
    if (!layer || options.layer !== layer.name) {
      continue
    }
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i).toGeoJSON(x, y, z)
      // if (layers.length > 1) feature.properties.vt_layer = layerID

      if (
        feature.geometry.type !== 'Polygon' &&
        feature.geometry.type !== 'MultiPolygon'
      ) {
        continue
      }

      const res = turfBooleanPointInPolygon(
        {
          type: 'Point',
          coordinates: lnglat,
        },
        feature as Feature<Polygon | MultiPolygon, GeoJsonProperties>,
      )
      if (!res) {
        continue
      }

      const props: { [key: string]: string } = {
        code:
          5 === String(feature.id).length
            ? String(feature.id)
            : `0${String(feature.id)}`,
        ...feature.properties,
      }

      const output: { [key: string]: string } = {}
      for (const [destKey, srcKey] of Object.entries(options.attributeMap)) {
        if (!srcKey || !props[srcKey]) continue
        output[destKey] = props[srcKey]
      }
      return output
    }
  }

  return undefined
}

export async function openReverseGeocoder(
  input: LngLat,
  options: ReverseGeocodingOptions = DEFAULT_OPTIONS,
): Promise<Partial<ReverseGeocodingResult> | undefined> {
  const rawResults = await Promise.all(
    options.sources.map((options) => singleGeocode(input, options)),
  )
  const output: Partial<ReverseGeocodingResult> = {}
  for (const result of rawResults) {
    if (result === undefined) continue
    Object.assign(output, result)
  }
  if ('code' in output && 'prefecture' in output && 'city' in output) {
    return output
  } else {
    return undefined
  }
}
