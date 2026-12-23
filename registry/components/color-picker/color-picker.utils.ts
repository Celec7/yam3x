import type { HsvColor, RgbColor } from './color-picker.types'

const HEX_PATTERN = /^#?([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i

interface ParsedHex {
  r: number
  g: number
  b: number
  a: number
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}

function parseHex(value: string): ParsedHex | null {
  if (typeof value !== 'string') return null
  const match = HEX_PATTERN.exec(value.trim())
  if (!match) return null
  let hex = match[1]!.toLowerCase()
  if (hex.length === 3 || hex.length === 4)
    hex = [...hex].map((character) => character + character).join('')
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
    a: hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) : 255,
  }
}

function byteHex(value: number): string {
  return Math.round(clamp(value, 0, 255))
    .toString(16)
    .padStart(2, '0')
}

/** Returns the canonical lowercase hex value for the requested alpha mode. */
export function normalizeHex(value: string, alpha = false): string | null {
  const parsed = parseHex(value)
  if (!parsed) return null
  const base = `#${byteHex(parsed.r)}${byteHex(parsed.g)}${byteHex(parsed.b)}`
  return alpha ? `${base}${byteHex(parsed.a)}` : base
}

export function hexToRgb(value: string): RgbColor {
  const parsed = parseHex(value) ?? { r: 0, g: 0, b: 0, a: 255 }
  return { r: parsed.r, g: parsed.g, b: parsed.b }
}

export function hexToAlphaByte(value: string): number {
  return parseHex(value)?.a ?? 255
}

function rgbToHsv(rgb: RgbColor): HsvColor {
  const red = clamp(rgb.r, 0, 255) / 255
  const green = clamp(rgb.g, 0, 255) / 255
  const blue = clamp(rgb.b, 0, 255) / 255
  const maximum = Math.max(red, green, blue)
  const minimum = Math.min(red, green, blue)
  const delta = maximum - minimum
  let hue = 0
  if (delta !== 0) {
    if (maximum === red) hue = ((green - blue) / delta) % 6
    else if (maximum === green) hue = (blue - red) / delta + 2
    else hue = (red - green) / delta + 4
    hue *= 60
    if (hue < 0) hue += 360
  }
  return {
    h: hue,
    s: maximum === 0 ? 0 : (delta / maximum) * 100,
    v: maximum * 100,
  }
}

function hsvToRgb(hsv: HsvColor): RgbColor {
  const hue = (((hsv.h % 360) + 360) % 360) / 60
  const saturation = clamp(hsv.s, 0, 100) / 100
  const value = clamp(hsv.v, 0, 100) / 100
  const chroma = value * saturation
  const secondary = chroma * (1 - Math.abs((hue % 2) - 1))
  const offset = value - chroma
  let red = 0
  let green = 0
  let blue = 0
  if (hue < 1) [red, green] = [chroma, secondary]
  else if (hue < 2) [red, green] = [secondary, chroma]
  else if (hue < 3) [green, blue] = [chroma, secondary]
  else if (hue < 4) [green, blue] = [secondary, chroma]
  else if (hue < 5) [red, blue] = [secondary, chroma]
  else [red, blue] = [chroma, secondary]
  return {
    r: Math.round((red + offset) * 255),
    g: Math.round((green + offset) * 255),
    b: Math.round((blue + offset) * 255),
  }
}

export function hexToHsv(value: string): HsvColor {
  return rgbToHsv(hexToRgb(value))
}

export function hsvToHex(hsv: HsvColor, alphaByte = 255, alpha = false): string {
  const rgb = hsvToRgb(hsv)
  const base = `#${byteHex(rgb.r)}${byteHex(rgb.g)}${byteHex(rgb.b)}`
  return alpha ? `${base}${byteHex(alphaByte)}` : base
}

/** Converts a hex value to HSV while retaining hue/chroma for achromatic results. */
export function hsvFromHex(value: string, previous?: HsvColor): HsvColor {
  const next = hexToHsv(value)
  if (!previous) return next
  if (next.v === 0) return { h: previous.h, s: previous.s, v: 0 }
  if (next.s === 0) return { h: previous.h, s: 0, v: next.v }
  return next
}

export function rgbToHex(rgb: RgbColor, alphaByte = 255, alpha = false): string {
  const base = `#${byteHex(rgb.r)}${byteHex(rgb.g)}${byteHex(rgb.b)}`
  return alpha ? `${base}${byteHex(alphaByte)}` : base
}

export function rgbaCss(value: string, alpha = false): string {
  const rgb = hexToRgb(value)
  const alphaValue = alpha ? hexToAlphaByte(value) / 255 : 1
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alphaValue.toFixed(3)})`
}

export function alphaPercent(alphaByte: number): number {
  return Math.round((clamp(alphaByte, 0, 255) * 100) / 255)
}

export function alphaByteFromPercent(percent: number): number {
  return Math.round((clamp(percent, 0, 100) * 255) / 100)
}

export function parseChannel(value: string, minimum: number, maximum: number): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return null
  return Math.round(clamp(parsed, minimum, maximum))
}
