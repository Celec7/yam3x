export type ColorPickerLayout = 'popover' | 'inline' | 'dialog'

export type ColorPickerFormat = 'hex' | 'rgb' | 'hsv'

export interface RgbColor {
  r: number
  g: number
  b: number
}

export interface HsvColor {
  h: number
  s: number
  v: number
}
