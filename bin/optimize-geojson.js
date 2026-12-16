// mapshaper が出力した GeoJSON（1 行 1 feature）を標準入力から読み、
// タイルに載せるプロパティ（prefecture / city）に整形して標準出力に書き出す
const readline = require('node:readline')

const reader = readline.createInterface({ input: process.stdin })

reader.on('line', (line) => {
  if (!line.trim()) return
  const f = JSON.parse(line)

  for (const key in f.properties) {
    const value = f.properties[key]
    if (null === value || '所属未定地' === value || /支庁$/.test(value)) {
      f.properties[key] = ''
    }
  }

  // N03 の 2024 年版以降は、郡名（N03_003）・市区町村名（N03_004）・政令指定都市の区名（N03_005）に分かれている
  f.id = Number(f.properties.N03_007)
  f.properties = {
    prefecture: f.properties.N03_001,
    city: `${f.properties.N03_003}${f.properties.N03_004}${f.properties.N03_005}`,
  }

  process.stdout.write(`${JSON.stringify(f)}\n`)
})
