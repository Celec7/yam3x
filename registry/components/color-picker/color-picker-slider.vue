<script setup lang="ts">
import { computed, ref } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    step?: number
    label: string
    valueText?: string
    trackBackground?: string
    checkerboard?: boolean
    disabled?: boolean
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    valueText: undefined,
    trackBackground: undefined,
    checkerboard: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
  change: [value: number]
}>()

const fraction = computed(() => {
  const span = props.max - props.min
  if (!Number.isFinite(span) || span <= 0) return 0
  return Math.min(1, Math.max(0, (props.modelValue - props.min) / span))
})
const percent = computed(() => (fraction.value * 100).toFixed(4))
// Keep the thumb centre inside the track while its centre follows the value.
const thumbInset = computed(() => ((0.5 - fraction.value) * 20).toFixed(3))
const paintStyle = computed(() =>
  props.trackBackground ? { background: props.trackBackground } : undefined,
)
const input = ref<HTMLInputElement | null>(null)
let activePointer: number | null = null
let activeValue = props.modelValue

function updateFromPointer(event: PointerEvent): number | null {
  const element = input.value
  if (!element) return null
  const rect = element.getBoundingClientRect()
  if (rect.width <= 0) return null
  const inset = Math.min(10, rect.width / 2)
  const usable = rect.width - inset * 2
  const fraction =
    usable > 0
      ? (event.clientX - rect.left - inset) / usable
      : (event.clientX - rect.left) / rect.width
  const clamped = Math.min(1, Math.max(0, fraction))
  const span = props.max - props.min
  const step = props.step > 0 ? props.step : 1
  const snapped = Math.round((props.min + clamped * span - props.min) / step) * step + props.min
  const value = Math.min(props.max, Math.max(props.min, snapped))
  emit('update:modelValue', value)
  activeValue = value
  return value
}

function onPointerDown(event: PointerEvent) {
  if (
    activePointer !== null ||
    props.disabled ||
    (event.pointerType === 'mouse' && event.button !== 0)
  )
    return
  event.preventDefault()
  const element = input.value
  if (!element) return
  activePointer = event.pointerId
  activeValue = props.modelValue
  element.focus({ preventScroll: true })
  element.setPointerCapture?.(event.pointerId)
  updateFromPointer(event)
}

function onPointerMove(event: PointerEvent) {
  if (activePointer !== event.pointerId) return
  updateFromPointer(event)
}

function onPointerUp(event: PointerEvent) {
  if (activePointer !== event.pointerId) return
  const value = updateFromPointer(event) ?? activeValue
  activePointer = null
  const element = input.value
  if (element?.hasPointerCapture?.(event.pointerId)) element.releasePointerCapture(event.pointerId)
  emit('change', value)
}

function onPointerCancel(event: PointerEvent) {
  if (activePointer !== event.pointerId) return
  activePointer = null
  emit('change', activeValue)
}

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', Number(target.value))
}

function onChange(event: Event) {
  const target = event.target as HTMLInputElement
  emit('change', Number(target.value))
}
</script>

<template>
  <div
    class="yam3x-color-picker-slider"
    :class="{ 'yam3x-color-picker-slider--disabled': disabled }"
  >
    <input
      ref="input"
      class="yam3x-color-picker-slider__input"
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="modelValue"
      :disabled="disabled"
      :aria-label="label"
      :aria-valuetext="valueText"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @lostpointercapture="onPointerCancel"
      @input="onInput"
      @change="onChange"
    />
    <div
      class="yam3x-color-picker-slider__track"
      :class="{ 'yam3x-color-picker-slider__track--checkerboard': checkerboard }"
      aria-hidden="true"
    >
      <span
        class="yam3x-color-picker-slider__paint"
        :style="paintStyle"
      />
    </div>
    <span
      class="yam3x-color-picker-slider__thumb"
      :style="{ left: `calc(${percent}% + ${thumbInset}px)` }"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped>
.yam3x-color-picker-slider {
  position: relative;
  display: flex;
  align-items: center;
  block-size: 48px;
  inline-size: 100%;
  /* Color axes keep their increasing direction in both writing directions. */
  direction: ltr;
}
.yam3x-color-picker-slider--disabled {
  opacity: 0.38;
}
.yam3x-color-picker-slider__input {
  position: absolute;
  z-index: 2;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  opacity: 0;
  cursor: pointer;
  touch-action: none;
}
.yam3x-color-picker-slider--disabled .yam3x-color-picker-slider__input {
  cursor: default;
}
.yam3x-color-picker-slider__track {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  inline-size: 100%;
  block-size: 24px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-full, 999px);
  background: var(--md-sys-color-surface-container-highest);
  forced-color-adjust: none;
}
.yam3x-color-picker-slider__track--checkerboard {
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
}
.yam3x-color-picker-slider__paint {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  border-radius: inherit;
}
.yam3x-color-picker-slider__thumb {
  position: absolute;
  top: 50%;
  z-index: 1;
  box-sizing: border-box;
  inline-size: 20px;
  block-size: 20px;
  border: 2px solid var(--md-sys-color-surface);
  border-radius: var(--md-sys-shape-corner-full, 999px);
  outline: 1px solid var(--md-sys-color-outline);
  background: var(--md-sys-color-surface);
  box-shadow: 0 0 0 1px var(--md-sys-color-outline);
  pointer-events: none;
  transform: translate(-50%, -50%);
}
.yam3x-color-picker-slider__input:focus-visible ~ .yam3x-color-picker-slider__track {
  outline: 3px solid var(--md-sys-color-secondary);
  outline-offset: 2px;
}
@media (forced-colors: active) {
  .yam3x-color-picker-slider__thumb {
    background: CanvasText;
    border-color: Canvas;
    outline-color: CanvasText;
  }
  .yam3x-color-picker-slider__input:focus-visible ~ .yam3x-color-picker-slider__track {
    outline-color: Highlight;
  }
}
</style>
