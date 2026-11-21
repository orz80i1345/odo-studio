import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

function paeth(a, b, c) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

function readPng(filename) {
  const file = fs.readFileSync(filename)
  if (!file.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`${filename} is not a PNG`)

  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 0
  const idat = []

  while (offset < file.length) {
    const length = file.readUInt32BE(offset)
    const type = file.toString('ascii', offset + 4, offset + 8)
    const data = file.subarray(offset + 8, offset + 8 + length)
    offset += 12 + length

    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
  }

  if (bitDepth !== 8 || colorType !== 6 || interlace !== 0) {
    throw new Error(`${filename} must be a non-interlaced 8-bit RGBA PNG`)
  }

  const packed = zlib.inflateSync(Buffer.concat(idat))
  const stride = width * 4
  const pixels = Buffer.alloc(stride * height)
  let sourceOffset = 0

  for (let y = 0; y < height; y += 1) {
    const filter = packed[sourceOffset]
    sourceOffset += 1
    const rowOffset = y * stride

    for (let x = 0; x < stride; x += 1) {
      const raw = packed[sourceOffset + x]
      const left = x >= 4 ? pixels[rowOffset + x - 4] : 0
      const up = y > 0 ? pixels[rowOffset - stride + x] : 0
      const upperLeft = y > 0 && x >= 4 ? pixels[rowOffset - stride + x - 4] : 0
      let value = raw

      if (filter === 1) value = raw + left
      else if (filter === 2) value = raw + up
      else if (filter === 3) value = raw + Math.floor((left + up) / 2)
      else if (filter === 4) value = raw + paeth(left, up, upperLeft)
      else if (filter !== 0) throw new Error(`Unsupported PNG filter: ${filter}`)

      pixels[rowOffset + x] = value & 255
    }
    sourceOffset += stride
  }

  return { width, height, pixels }
}

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value
  for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1)
  return crc >>> 0
})

function crc32(buffer) {
  let crc = 0xffffffff
  for (const value of buffer) crc = crcTable[(crc ^ value) & 255] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data = Buffer.alloc(0)) {
  const name = Buffer.from(type)
  const output = Buffer.alloc(12 + data.length)
  output.writeUInt32BE(data.length, 0)
  name.copy(output, 4)
  data.copy(output, 8)
  output.writeUInt32BE(crc32(Buffer.concat([name, data])), 8 + data.length)
  return output
}

function writePng(filename, width, height, pixels) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y += 1) {
    const outputOffset = y * (stride + 1)
    raw[outputOffset] = 0
    pixels.copy(raw, outputOffset + 1, y * stride, (y + 1) * stride)
  }

  fs.mkdirSync(path.dirname(filename), { recursive: true })
  fs.writeFileSync(filename, Buffer.concat([
    PNG_SIGNATURE,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND'),
  ]))
}

function pixelAt(image, x, y) {
  const offset = (y * image.width + x) * 4
  return Array.from(image.pixels.subarray(offset, offset + 4))
}

function removeBackground(image) {
  const corners = [
    pixelAt(image, 0, 0),
    pixelAt(image, image.width - 1, 0),
    pixelAt(image, 0, image.height - 1),
    pixelAt(image, image.width - 1, image.height - 1),
  ]
  const background = [0, 1, 2].map((channel) => (
    corners.reduce((sum, color) => sum + color[channel], 0) / corners.length
  ))
  const cornersAlreadyTransparent = corners.every((color) => color[3] <= 8)
  const output = Buffer.from(image.pixels)

  if (!cornersAlreadyTransparent) {
    const clearDistance = 3
    const opaqueDistance = 38

    for (let offset = 0; offset < output.length; offset += 4) {
      const differences = [0, 1, 2].map((channel) => output[offset + channel] - background[channel])
      const distance = Math.sqrt(differences.reduce((sum, value) => sum + value * value, 0))
      const originalAlpha = output[offset + 3] / 255
      const normalized = Math.max(0, Math.min(1, (distance - clearDistance) / (opaqueDistance - clearDistance)))
      const edgeAlpha = normalized * normalized * (3 - 2 * normalized)
      const alpha = originalAlpha * edgeAlpha

      if (alpha <= 0.002) {
        output[offset] = 0
        output[offset + 1] = 0
        output[offset + 2] = 0
        output[offset + 3] = 0
        continue
      }

      if (edgeAlpha < 0.999) {
        for (let channel = 0; channel < 3; channel += 1) {
          const foreground = (output[offset + channel] - background[channel] * (1 - edgeAlpha)) / edgeAlpha
          output[offset + channel] = Math.max(0, Math.min(255, Math.round(foreground)))
        }
      }
      output[offset + 3] = Math.round(alpha * 255)
    }
  }

  let minX = image.width
  let minY = image.height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const alpha = output[(y * image.width + x) * 4 + 3]
      if (alpha < 8) continue
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }
  }

  if (maxX < minX || maxY < minY) throw new Error('No visible logo pixels remain')

  const padding = 12
  minX = Math.max(0, minX - padding)
  minY = Math.max(0, minY - padding)
  maxX = Math.min(image.width - 1, maxX + padding)
  maxY = Math.min(image.height - 1, maxY + padding)
  const width = maxX - minX + 1
  const height = maxY - minY + 1
  const cropped = Buffer.alloc(width * height * 4)

  for (let y = 0; y < height; y += 1) {
    const sourceStart = ((minY + y) * image.width + minX) * 4
    output.copy(cropped, y * width * 4, sourceStart, sourceStart + width * 4)
  }

  return { width, height, pixels: cropped, background, corners, cornersAlreadyTransparent }
}

if (process.argv.length !== 4) {
  console.error('Usage: node scripts/prepare-brand-logo.mjs INPUT.png OUTPUT.png')
  process.exit(1)
}

const source = readPng(process.argv[2])
const result = removeBackground(source)
writePng(process.argv[3], result.width, result.height, result.pixels)
console.log(JSON.stringify({
  input: process.argv[2],
  output: process.argv[3],
  sourceSize: `${source.width}x${source.height}`,
  outputSize: `${result.width}x${result.height}`,
  sourceCorners: result.corners,
  sampledBackground: result.background.map(Math.round),
  cornersAlreadyTransparent: result.cornersAlreadyTransparent,
}))
