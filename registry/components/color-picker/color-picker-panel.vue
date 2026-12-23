<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ButtonGroupSelection } from '../button-group'
import type { ButtonGroupOption, ButtonGroupValue } from '../button-group'
import IconButton from '../icon-button/icon-button.vue'
import Icon from '../icon/icon.vue'
import { useComponentLocale } from '../localization/context'
import type { ColorPickerFormat, HsvColor } from './color-picker.types'
import {
  alphaByteFromPercent,
  alphaPercent,
  hexToAlphaByte,
  hexToRgb,
  hsvFromHex,
  hsvToHex,
  normalizeHex,
  parseChannel,
  rgbToHex,
  rgbaCss,
} from './color-picker.utils'
import ColorPickerSlider from './color-picker-slider.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue: string
    label: string
    alpha?: boolean
    disabled?: boolean
    locale?: string
    showClose?: boolean
  }>(),
  {
    alpha: false,
    disabled: false,
    locale: undefined,
    showClose: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
  close: []
}>()

defineSlots<{ footer?(): unknown }>()

const { messages } = useComponentLocale(
  'colorPicker',
  () => props.locale,
  () => undefined,
)
const { messages: actionMessages } = useComponentLocale(
  'actions',
  () => props.locale,
  () => undefined,
)

const initialHex =
  normalizeHex(props.modelValue, props.alpha) ?? (props.alpha ? '#000000ff' : '#000000')
const hsv = ref<HsvColor>(hsvFromHex(initialHex))
const alphaByte = ref(props.alpha ? hexToAlphaByte(initialHex) : 255)
const format = ref<ColorPickerFormat>('hex')
const pad = ref<HTMLElement | null>(null)
const activePadPointer = ref<number | null>(null)

const currentHex = computed(() =>
  hsvToHex(hsv.value, props.alpha ? alphaByte.value : 255, props.alpha),
)
const rgbHex = computed(() => hsvToHex(hsv.value))
const rgb = computed(() => hexToRgb(currentHex.value))
const padHue = computed(() => `hsl(${hsv.value.h.toFixed(2)}, 100%, 50%)`)
const hueTrack =
  'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)'
const alphaTrack = computed(() => {
  const { r, g, b } = rgb.value
  return `linear-gradient(to right, rgba(${r}, ${g}, ${b}, 0), rgb(${r}, ${g}, ${b}))`
})
const padStyle = computed(() => ({ '--_yam3x-color-picker-pad-hue': padHue.value }))
const padThumbStyle = computed(() => ({
  left: `${hsv.value.s.toFixed(3)}%`,
  top: `${(100 - hsv.value.v).toFixed(3)}%`,
  backgroundColor: rgbHex.value,
}))
const previewStyle = computed(() => ({ backgroundColor: rgbaCss(currentHex.value, props.alpha) }))
const formatOptions = computed<ButtonGroupOption[]>(() => [
  { value: 'hex', label: messages.value.hex, disabled: props.disabled },
  { value: 'rgb', label: messages.value.rgb, disabled: props.disabled },
  { value: 'hsv', label: messages.value.hsv, disabled: props.disabled },
])
const hueValueText = computed(() => `${Math.round(hsv.value.h)}°`)
const alphaValueText = computed(() => `${alphaPercent(alphaByte.value)}%`)

const channelFields = computed(() => {
  if (format.value === 'rgb')
    return [
      {
        key: 'r' as const,
        short: 'R',
        ariaLabel: messages.value.red,
        max: 255,
      },
      {
        key: 'g' as const,
        short: 'G',
        ariaLabel: messages.value.green,
        max: 255,
      },
      {
        key: 'b' as const,
        short: 'B',
        ariaLabel: messages.value.blue,
        max: 255,
      },
    ]
  return [
    {
      key: 'h' as const,
      short: 'H',
      ariaLabel: messages.value.hue,
      max: 360,
    },
    {
      key: 's' as const,
      short: 'S',
      ariaLabel: messages.value.saturation,
      max: 100,
    },
    {
      key: 'v' as const,
      short: 'V',
      ariaLabel: messages.value.value,
      max: 100,
    },
  ]
})

interface EyeDropperResult {
  sRGBHex: string
}
interface EyeDropperInstance {
  open(options?: { signal?: AbortSignal }): Promise<EyeDropperResult>
}
interface EyeDropperConstructor {
  new (): EyeDropperInstance
}
type EyeDropperWindow = Window & { EyeDropper?: EyeDropperConstructor }
const EyeDropperCtor =
  typeof window === 'undefined' ? undefined : (window as EyeDropperWindow).EyeDropper
const embeddedElectron =
  typeof navigator !== 'undefined' && /\bElectron\//.test(navigator.userAgent)
const eyedropperAvailable = typeof EyeDropperCtor === 'function' && !embeddedElectron
const eyedropperError = ref('')

type ChannelField = 'hex' | 'r' | 'g' | 'b' | 'h' | 's' | 'v' | 'a'

function emitUpdate() {
  const value = currentHex.value
  if (value === normalizeHex(props.modelValue, props.alpha)) return
  emit('update:modelValue', value)
}

function commit() {
  emit('change', currentHex.value)
}

function applyHex(raw: string): boolean {
  const next = normalizeHex(raw, props.alpha)
  if (!next) return false
  hsv.value = hsvFromHex(next, hsv.value)
  alphaByte.value = props.alpha ? hexToAlphaByte(next) : 255
  emitUpdate()
  return true
}

function fieldValue(key: ChannelField): string {
  switch (key) {
    case 'hex':
      return currentHex.value
    case 'r':
      return String(rgb.value.r)
    case 'g':
      return String(rgb.value.g)
    case 'b':
      return String(rgb.value.b)
    case 'h':
      return String(Math.round(hsv.value.h))
    case 's':
      return String(Math.round(hsv.value.s))
    case 'v':
      return String(Math.round(hsv.value.v))
    case 'a':
      return String(alphaPercent(alphaByte.value))
  }
}

const drafts = reactive<Record<ChannelField, string>>({
  hex: '',
  r: '',
  g: '',
  b: '',
  h: '',
  s: '',
  v: '',
  a: '',
})

function syncDrafts() {
  for (const key of Object.keys(drafts) as ChannelField[]) drafts[key] = fieldValue(key)
}

syncDrafts()

function onFormatChange(value: ButtonGroupValue) {
  if (value === 'hex' || value === 'rgb' || value === 'hsv') format.value = value
}

function onFieldInput(key: ChannelField, event: Event) {
  drafts[key] = (event.target as HTMLInputElement).value
}

function onFieldKeydown(event: KeyboardEvent, key: ChannelField) {
  const input = event.target as HTMLInputElement
  if (event.key === 'Enter') {
    event.preventDefault()
    input.blur()
  } else if (event.key === 'Escape') {
    // Revert the field without preventing the platform Escape action (for example a modal dialog cancel).
    drafts[key] = fieldValue(key)
    input.value = fieldValue(key)
  }
}

function onHexChange(event: Event) {
  const input = event.target as HTMLInputElement
  if (!props.disabled && applyHex(input.value)) commit()
  syncDrafts()
}

function onChannelChange(key: 'r' | 'g' | 'b' | 'h' | 's' | 'v', event: Event) {
  const input = event.target as HTMLInputElement
  if (!props.disabled) {
    if (key === 'r' || key === 'g' || key === 'b') {
      const parsed = parseChannel(input.value, 0, 255)
      if (parsed !== null) {
        const next = rgbToHex({ ...rgb.value, [key]: parsed }, alphaByte.value, props.alpha)
        hsv.value = hsvFromHex(next, hsv.value)
        emitUpdate()
        commit()
      }
    } else {
      const parsed = parseChannel(input.value, 0, key === 'h' ? 360 : 100)
      if (parsed !== null) {
        hsv.value = { ...hsv.value, [key]: parsed }
        emitUpdate()
        commit()
      }
    }
  }
  syncDrafts()
}

function onAlphaChange(event: Event) {
  const input = event.target as HTMLInputElement
  if (!props.disabled) {
    const parsed = parseChannel(input.value, 0, 100)
    if (parsed !== null) {
      alphaByte.value = alphaByteFromPercent(parsed)
      emitUpdate()
      commit()
    }
  }
  syncDrafts()
}

function onHueInput(value: number) {
  hsv.value = { ...hsv.value, h: value }
  emitUpdate()
}

function onAlphaInput(value: number) {
  alphaByte.value = value
  emitUpdate()
}

function updateFromPad(event: PointerEvent) {
  const rect = pad.value?.getBoundingClientRect()
  if (!rect || rect.width === 0 || rect.height === 0) return
  const saturation = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100))
  const value = Math.min(100, Math.max(0, (1 - (event.clientY - rect.top) / rect.height) * 100))
  hsv.value = { ...hsv.value, s: saturation, v: value }
  emitUpdate()
}

function onPadPointerDown(event: PointerEvent) {
  if (
    activePadPointer.value !== null ||
    props.disabled ||
    (event.pointerType === 'mouse' && event.button !== 0)
  )
    return
  event.preventDefault()
  activePadPointer.value = event.pointerId
  pad.value?.setPointerCapture?.(event.pointerId)
  updateFromPad(event)
}

function onPadPointerMove(event: PointerEvent) {
  if (activePadPointer.value !== event.pointerId) return
  updateFromPad(event)
}

function finishPadPointer(event: PointerEvent) {
  if (activePadPointer.value !== event.pointerId) return
  if (pad.value?.hasPointerCapture?.(event.pointerId))
    pad.value.releasePointerCapture(event.pointerId)
  activePadPointer.value = null
  commit()
}

function onPadPointerUp(event: PointerEvent) {
  if (activePadPointer.value !== event.pointerId) return
  updateFromPad(event)
  finishPadPointer(event)
}

function applyPickedColor(sRGBHex: string) {
  const parsed = normalizeHex(sRGBHex, false)
  if (!parsed) return
  const next = rgbToHex(hexToRgb(parsed), alphaByte.value, props.alpha)
  hsv.value = hsvFromHex(next, hsv.value)
  emitUpdate()
  commit()
}

async function pickFromScreen() {
  if (!EyeDropperCtor || props.disabled) return
  eyedropperError.value = ''
  const started = performance.now()
  try {
    const result = await new EyeDropperCtor().open()
    applyPickedColor(result.sRGBHex)
  } catch (error) {
    const name = error instanceof DOMException || error instanceof Error ? error.name : ''
    if (name === 'AbortError' && performance.now() - started > 700) return
    eyedropperError.value = messages.value.eyedropperUnavailable
  }
}

watch(
  () => [props.modelValue, props.alpha] as const,
  ([value, alpha]) => {
    const normalized = normalizeHex(value, alpha)
    if (!normalized || normalized === currentHex.value) return
    hsv.value = hsvFromHex(normalized, hsv.value)
    alphaByte.value = alpha ? hexToAlphaByte(normalized) : 255
  },
)

watch([hsv, alphaByte, format], syncDrafts)
</script>

<template>
  <div
    class="yam3x-color-picker-panel"
    :class="{ 'yam3x-color-picker-panel--disabled': disabled }"
  >
    <div
      v-if="showClose"
      class="yam3x-color-picker-panel__header"
    >
      <span class="yam3x-color-picker-panel__title">{{ label }}</span>
      <IconButton
        variant="standard"
        :aria-label="actionMessages.close"
        @click="emit('close')"
      >
        <Icon name="close" />
      </IconButton>
    </div>
    <div
      ref="pad"
      class="yam3x-color-picker-panel__pad"
      :style="padStyle"
      aria-hidden="true"
      @pointerdown="onPadPointerDown"
      @pointermove="onPadPointerMove"
      @pointerup="onPadPointerUp"
      @pointercancel="finishPadPointer"
      @lostpointercapture="finishPadPointer"
    >
      <span
        class="yam3x-color-picker-panel__pad-thumb"
        :style="padThumbStyle"
      />
    </div>
    <div class="yam3x-color-picker-panel__sliders">
      <ColorPickerSlider
        :model-value="Math.round(hsv.h)"
        :min="0"
        :max="360"
        :step="1"
        :label="messages.hue"
        :value-text="hueValueText"
        :track-background="hueTrack"
        :disabled="disabled"
        @update:model-value="onHueInput"
        @change="commit"
      />
      <ColorPickerSlider
        v-if="alpha"
        :model-value="alphaByte"
        :min="0"
        :max="255"
        :step="1"
        :label="messages.alpha"
        :value-text="alphaValueText"
        :track-background="alphaTrack"
        checkerboard
        :disabled="disabled"
        @update:model-value="onAlphaInput"
        @change="commit"
      />
    </div>
    <div class="yam3x-color-picker-panel__controls">
      <span
        class="yam3x-color-picker-panel__preview"
        aria-hidden="true"
      >
        <span
          class="yam3x-color-picker-panel__preview-color"
          :style="previewStyle"
        />
      </span>
      <div class="yam3x-color-picker-panel__formats">
        <ButtonGroupSelection
          :model-value="format"
          :options="formatOptions"
          :label="messages.format"
          variant="connected"
          selection-mode="single"
          selection-required
          @update:model-value="onFormatChange"
        />
      </div>
      <IconButton
        v-if="eyedropperAvailable"
        variant="standard"
        :aria-label="messages.eyedropper"
        :disabled="disabled"
        @click="pickFromScreen"
      >
        <Icon name="colorize" />
      </IconButton>
    </div>
    <p
      v-if="eyedropperError"
      class="yam3x-color-picker-panel__status"
      role="status"
    >
      {{ eyedropperError }}
    </p>
    <div class="yam3x-color-picker-panel__fields">
      <label
        v-if="format === 'hex'"
        class="yam3x-color-picker-panel__channel yam3x-color-picker-panel__channel--hex"
      >
        <input
          class="yam3x-color-picker-panel__input"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          :value="drafts.hex"
          :aria-label="messages.hex"
          :disabled="disabled"
          @input="onFieldInput('hex', $event)"
          @change="onHexChange"
          @keydown="onFieldKeydown($event, 'hex')"
        />
      </label>
      <label
        v-for="field in format === 'hex' ? [] : channelFields"
        :key="field.key"
        class="yam3x-color-picker-panel__channel"
      >
        <span
          class="yam3x-color-picker-panel__channel-label"
          aria-hidden="true"
          >{{ field.short }}</span
        >
        <input
          class="yam3x-color-picker-panel__input yam3x-color-picker-panel__input--number"
          type="number"
          inputmode="numeric"
          min="0"
          :max="field.max"
          step="1"
          :value="drafts[field.key]"
          :aria-label="field.ariaLabel"
          :disabled="disabled"
          @input="onFieldInput(field.key, $event)"
          @change="onChannelChange(field.key, $event)"
          @keydown="onFieldKeydown($event, field.key)"
        />
      </label>
      <label
        v-if="alpha"
        class="yam3x-color-picker-panel__channel yam3x-color-picker-panel__channel--alpha"
      >
        <input
          class="yam3x-color-picker-panel__input yam3x-color-picker-panel__input--number"
          type="number"
          inputmode="numeric"
          min="0"
          max="100"
          step="1"
          :value="drafts.a"
          :aria-label="messages.alpha"
          :disabled="disabled"
          @input="onFieldInput('a', $event)"
          @change="onAlphaChange"
          @keydown="onFieldKeydown($event, 'a')"
        />
        <span
          class="yam3x-color-picker-panel__channel-label"
          aria-hidden="true"
          >%</span
        >
      </label>
    </div>
    <div
      v-if="$slots.footer"
      class="yam3x-color-picker-panel__footer"
    >
      <slot name="footer" />
    </div>
  </div>
</template>

<style scoped>
.yam3x-color-picker-panel {
  display: grid;
  gap: 12px;
  min-inline-size: 0;
  color: var(--md-sys-color-on-surface);
  font-family: var(--md-sys-typescale-body-medium-font-family);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}
.yam3x-color-picker-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-block-size: 48px;
}
.yam3x-color-picker-panel__title {
  font-family: var(--md-sys-typescale-title-small-font-family);
  font-size: var(--md-sys-typescale-title-small-font-size);
  font-weight: var(--md-sys-typescale-title-small-font-weight);
  line-height: var(--md-sys-typescale-title-small-line-height);
  letter-spacing: var(--md-sys-typescale-title-small-tracking);
}
.yam3x-color-picker-panel__pad {
  position: relative;
  block-size: 140px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-small);
  background:
    linear-gradient(to top, #000000, transparent),
    linear-gradient(to right, #ffffff, var(--_yam3x-color-picker-pad-hue));
  cursor: crosshair;
  touch-action: none;
  forced-color-adjust: none;
}
.yam3x-color-picker-panel--disabled .yam3x-color-picker-panel__pad {
  cursor: default;
  opacity: 0.38;
}
.yam3x-color-picker-panel__pad-thumb {
  position: absolute;
  box-sizing: border-box;
  inline-size: 18px;
  block-size: 18px;
  border: 2px solid #ffffff;
  border-radius: var(--md-sys-shape-corner-full, 999px);
  outline: 1px solid #000000;
  box-shadow: 0 0 0 1px #ffffff;
  pointer-events: none;
  transform: translate(-50%, -50%);
}
.yam3x-color-picker-panel__sliders {
  display: grid;
  gap: 0;
}
.yam3x-color-picker-panel__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.yam3x-color-picker-panel__preview {
  display: block;
  box-sizing: border-box;
  flex: none;
  inline-size: 40px;
  block-size: 48px;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-small);
  background-color: #ffffff;
  background-image:
    linear-gradient(45deg, #c7c7c7 25%, transparent 25%),
    linear-gradient(-45deg, #c7c7c7 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #c7c7c7 75%),
    linear-gradient(-45deg, transparent 75%, #c7c7c7 75%);
  background-position:
    0 0,
    0 6px,
    6px -6px,
    -6px 0;
  background-size: 12px 12px;
  forced-color-adjust: none;
}
.yam3x-color-picker-panel__preview-color {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
.yam3x-color-picker-panel__formats {
  flex: 1 1 132px;
  min-inline-size: 0;
}
.yam3x-color-picker-panel__fields {
  display: flex;
  gap: 8px;
  min-inline-size: 0;
}
.yam3x-color-picker-panel__channel {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  min-inline-size: 0;
  min-block-size: 48px;
  padding-inline: 8px;
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-small);
  background: var(--md-sys-color-surface-container-highest);
  color: var(--md-sys-color-on-surface);
}
.yam3x-color-picker-panel__channel:focus-within {
  outline: 2px solid var(--md-sys-color-primary);
  outline-offset: 1px;
}
.yam3x-color-picker-panel__channel--alpha {
  flex: 0 0 68px;
}
.yam3x-color-picker-panel__channel-label {
  flex: none;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-small-font-size);
  user-select: none;
}
.yam3x-color-picker-panel__input {
  inline-size: 100%;
  min-inline-size: 0;
  block-size: 44px;
  padding: 0;
  border: 0;
  outline: none;
  color: inherit;
  background: transparent;
  font: inherit;
  font-variant-numeric: tabular-nums;
}
.yam3x-color-picker-panel__input--number {
  text-align: center;
  appearance: textfield;
}
.yam3x-color-picker-panel__input--number::-webkit-inner-spin-button,
.yam3x-color-picker-panel__input--number::-webkit-outer-spin-button {
  margin: 0;
  appearance: none;
}
.yam3x-color-picker-panel__input:disabled {
  opacity: 0.38;
}
.yam3x-color-picker-panel__footer {
  padding-block-start: 4px;
  border-block-start: 1px solid var(--md-sys-color-outline-variant);
}
.yam3x-color-picker-panel__status {
  margin: 0;
  color: var(--md-sys-color-error);
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
}
@media (forced-colors: active) {
  .yam3x-color-picker-panel__preview,
  .yam3x-color-picker-panel__pad,
  .yam3x-color-picker-panel__pad-thumb {
    forced-color-adjust: none;
  }
  .yam3x-color-picker-panel__pad-thumb {
    outline-color: #000000;
  }
}
</style>
