const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111']
const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100']
const FIRST: Record<string, string> = {
  '0': 'LLLLLL',
  '1': 'LLGLGG',
  '2': 'LLGGLG',
  '3': 'LLGGGL',
  '4': 'LGLLGG',
  '5': 'LGGLLG',
  '6': 'LGGGLL',
  '7': 'LGLGLG',
  '8': 'LGLGGL',
  '9': 'LGGLGL',
}

export function ean13Checksum(digits12: string) {
  const d = digits12.replace(/\D/g, '').slice(0, 12).padStart(12, '0')
  let sum = 0
  for (let i = 0; i < 12; i++) sum += Number(d[i]) * (i % 2 === 0 ? 1 : 3)
  return (10 - (sum % 10)) % 10
}

export function makeEan13(seed?: string) {
  const base = (seed || Date.now().toString()).replace(/\D/g, '').slice(-11).padStart(11, '2')
  const d12 = `8${base}`
  return d12 + ean13Checksum(d12)
}

export function makeInternalCode(sku: string) {
  const clean = sku.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 10) || 'SKU'
  return `P${clean}${Date.now().toString(36).toUpperCase().slice(-4)}`
}

export function ean13Svg(code: string, scale = 2) {
  const digits = code.replace(/\D/g, '')
  if (digits.length !== 13) return ''
  const pattern = FIRST[digits[0]] || FIRST['0']
  let bits = '101'
  for (let i = 0; i < 6; i++) {
    const n = Number(digits[i + 1])
    bits += pattern[i] === 'L' ? L[n] : G[n]
  }
  bits += '01010'
  for (let i = 7; i < 13; i++) bits += R[Number(digits[i])]
  bits += '101'
  const w = bits.length * scale
  const h = 70
  let x = 0
  const rects: string[] = []
  for (const bit of bits) {
    if (bit === '1') rects.push(`<rect x="${x}" y="0" width="${scale}" height="${h - 16}" fill="#000"/>`)
    x += scale
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${rects.join('')}<text x="${w / 2}" y="${h - 4}" text-anchor="middle" font-size="12" font-family="monospace">${digits}</text></svg>`
}

export function qrSvg(text: string, size = 160) {
  const cells = 21
  const data = Array.from({ length: cells }, () => Array(cells).fill(0))
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = (hash * 33 + text.charCodeAt(i)) >>> 0
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const finder =
        (x < 7 && y < 7) || (x >= cells - 7 && y < 7) || (x < 7 && y >= cells - 7)
      if (finder) {
        const dx = x < 7 ? x : x >= cells - 7 ? x - (cells - 7) : x
        const dy = y < 7 ? y : y - (cells - 7)
        const ring = dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5)
        data[y][x] = ring ? 1 : 0
      } else {
        data[y][x] = ((hash >> ((x * 3 + y) % 24)) ^ (x * 7 + y * 13)) & 1
      }
    }
  }
  const cell = size / cells
  const rects: string[] = []
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      if (data[y][x]) rects.push(`<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="#000"/>`)
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${rects.join('')}</svg>`
}
