// mapshaper が出力した国勢調査 小地域の GeoJSON（1 行 1 feature）を標準入力から読み、
// タイルに載せるプロパティ（town / town_code）に整形して標準出力に書き出す
const readline = require('node:readline')

const reader = readline.createInterface({ input: process.stdin })

reader.on('line', (line) => {
  if (!line.trim()) return
  const f = JSON.parse(line)

  // KEY_CODE は 9 桁（都道府県 2 + 市区町村 3 + 大字・町 4）または 11 桁（さらに丁目・字 2）。feature id にすると
  // クライアントが団体コード（code）として扱うため、id は付けずに文字列のプロパティとして持つ
  f.properties = {
    town: f.properties.S_NAME || '',
    town_code: f.properties.KEY_CODE,
  }
  delete f.id

  process.stdout.write(`${JSON.stringify(f)}\n`)
})
