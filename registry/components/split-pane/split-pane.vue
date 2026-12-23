<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { SplitPaneAnchor, SplitPaneOrientation } from './split-pane.types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    min?: number
    max?: number
    step?: number
    detents?: SplitPaneAnchor[]
    wrapDetents?: boolean
    orientation?: SplitPaneOrientation
    contentHeight?: boolean
    label: string
    valueText?: string
    disabled?: boolean
    overshootLimit?: number
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    detents: () => [],
    wrapDetents: false,
    orientation: 'horizontal',
    contentHeight: false,
    valueText: undefined,
    disabled: false,
    overshootLimit: 4,
  },
)

const model = defineModel<number>({ default: 50 })
const compactPane = defineModel<'primary' | 'supporting'>('compactPane', { default: 'primary' })
const emit = defineEmits<{
  beforeinput: [event: Event, value: number]
  input: [event: Event, value: number]
  change: [event: Event, value: number]
}>()
defineSlots<{
  start?(): unknown
  end?(): unknown
}>()

type DragState = {
  pointerId: number
  startValue: number
  lastValue: number
  startX: number
  startY: number
  availableSize: number
  changed: boolean
  moved: boolean
  interruptedSettle: boolean
  velocity: number
  sampleX: number
  sampleY: number
  sampleTime: number
  cancelled: boolean
}

const root = ref<HTMLElement | null>(null)
const startPane = ref<HTMLElement | null>(null)
const endPane = ref<HTMLElement | null>(null)
const hasStart = ref(false)
const hasEnd = ref(false)
const compact = ref(false)
const expanded = ref(false)
const dragging = ref(false)
const settling = ref(false)
const previewValue = ref<number | null>(null)
const measuredSize = ref({ inline: 0, track: 0 })
const startPaneId = `yam3x-split-pane-start-${useId().replace(/:/g, '')}`
const minValue = computed(() => finiteClamp(props.min, 0, 100))
const maxValue = computed(() =>
  Math.max(minValue.value, finiteClamp(props.max, minValue.value, 100)),
)
const stepValue = computed(() => (Number.isFinite(props.step) && props.step > 0 ? props.step : 1))
const overshootLimit = computed(() => finiteClamp(props.overshootLimit, 0, 100))
const value = computed(() => finiteClamp(model.value, minValue.value, maxValue.value))
const visualValue = computed(() => previewValue.value ?? value.value)
const resolvedOrientation = computed<'horizontal' | 'vertical'>(() => {
  if (props.orientation === 'auto') return expanded.value ? 'horizontal' : 'vertical'
  return props.orientation
})
const availableSize = computed(() =>
  Math.max(0, measuredSize.value.inline - measuredSize.value.track),
)
function resolveAnchor(anchor: SplitPaneAnchor): number | null {
  if (typeof anchor === 'number') return Number.isFinite(anchor) ? anchor : null
  if (!anchor || typeof anchor !== 'object') return null
  if ('proportion' in anchor && Number.isFinite(anchor.proportion))
    return finiteClamp(anchor.proportion, 0, 1) * 100
  if (availableSize.value <= 0) return null
  if ('start' in anchor && Number.isFinite(anchor.start))
    return (Math.max(0, anchor.start) / availableSize.value) * 100
  if ('end' in anchor && Number.isFinite(anchor.end))
    return 100 - (Math.max(0, anchor.end) / availableSize.value) * 100
  return null
}
const validDetents = computed(() => {
  const positions = props.detents
    .map(resolveAnchor)
    .filter((position): position is number => position !== null)
    .map(
      (position) => Math.round(finiteClamp(position, minValue.value, maxValue.value) * 100) / 100,
    )
    .sort((a, b) => a - b)
  return positions.filter(
    (position, index) => index === 0 || position - positions[index - 1]! > 1e-4,
  )
})
const collapsedValue = computed(() => validDetents.value[0] ?? minValue.value)
const edge = computed<'start' | 'end' | undefined>(() =>
  value.value <= 0 ? 'start' : value.value >= 100 ? 'end' : undefined,
)
const ariaValueText = computed(
  () =>
    props.valueText ||
    `Start pane ${Math.round(value.value)}%, end pane ${Math.round(100 - value.value)}%`,
)
const style = computed(() => ({
  '--_yam3x-split-pane-start-size': `${Math.max(0, ((measuredSize.value.inline - measuredSize.value.track) * visualValue.value) / 100)}px`,
}))

let compactMedia: MediaQueryList | null = null
let expandedMedia: MediaQueryList | null = null
let observer: MutationObserver | null = null
let resizeObserver: ResizeObserver | null = null
let observedSeparator: HTMLElement | null = null
let drag: DragState | null = null
let pendingPointer: { pointerId: number; clientX: number; clientY: number } | null = null
let dragFrame: number | null = null
let settleTimer: ReturnType<typeof setTimeout> | undefined
let settleListener: ((event: TransitionEvent) => void) | undefined
let longPressTimer: ReturnType<typeof setTimeout> | undefined
let lastTap: { time: number; x: number; y: number } | null = null
let lastExpandedValue = 50

const FLICK_VELOCITY = 200
const TAP_MOVE_LIMIT = 8
const DOUBLE_TAP_INTERVAL = 400
const LONG_PRESS_DELAY = 500

function finiteClamp(value: number, min: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min
}
function paneHasVisibleContent(pane: HTMLElement | null): boolean {
  for (const node of pane?.childNodes ?? []) {
    if (node.nodeType === 3) {
      if (node.textContent?.trim()) return true
      continue
    }
    if (node.nodeType !== 1) continue
    const element = node as HTMLElement
    if (element.hasAttribute('hidden')) continue
    const style = getComputedStyle(element)
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.visibility === 'collapse'
    )
      continue
    return true
  }
  return false
}
function updatePanePresence() {
  const previousPresence = `${hasStart.value}:${hasEnd.value}`
  hasStart.value = paneHasVisibleContent(startPane.value)
  hasEnd.value = paneHasVisibleContent(endPane.value)
  if (previousPresence !== `${hasStart.value}:${hasEnd.value}`) observeSeparator()
}
function updateMeasuredSize() {
  if (!root.value) return
  const rootBounds = root.value.getBoundingClientRect()
  const separatorBounds = root.value
    .querySelector<HTMLElement>('[role="separator"]')
    ?.getBoundingClientRect()
  const horizontal = resolvedOrientation.value === 'horizontal'
  measuredSize.value = {
    inline: horizontal ? rootBounds.width : rootBounds.height,
    track: separatorBounds ? (horizontal ? separatorBounds.width : separatorBounds.height) : 0,
  }
}
function observeSeparator() {
  if (!resizeObserver || !root.value) return
  const next = root.value.querySelector<HTMLElement>('[role="separator"]')
  if (observedSeparator === next) return
  if (observedSeparator) resizeObserver.unobserve(observedSeparator)
  observedSeparator = next
  if (observedSeparator) resizeObserver.observe(observedSeparator)
  updateMeasuredSize()
}
function onMediaChange() {
  compact.value = !!compactMedia?.matches
  expanded.value = !!expandedMedia?.matches
}
function syncOrientation() {
  compactMedia?.removeEventListener('change', onMediaChange)
  expandedMedia?.removeEventListener('change', onMediaChange)
  compactMedia = null
  expandedMedia = null
  if (props.orientation !== 'auto' || typeof window === 'undefined') {
    compact.value = false
    expanded.value = false
    return
  }
  compactMedia = window.matchMedia('(max-width: 599.98px)')
  expandedMedia = window.matchMedia('(min-width: 840px)')
  onMediaChange()
  compactMedia.addEventListener('change', onMediaChange)
  expandedMedia.addEventListener('change', onMediaChange)
}
function dispatchCancelable(type: 'beforeinput', nextValue: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  emit(type, event, nextValue)
  root.value?.dispatchEvent(event)
  return !event.defaultPrevented
}
function dispatchValueEvent(type: 'input' | 'change', nextValue: number) {
  const event = new Event(type, { bubbles: true })
  if (type === 'input') emit('input', event, nextValue)
  else emit('change', event, nextValue)
  root.value?.dispatchEvent(event)
}
function updateValue(nextValue: number, final = false) {
  const next = finiteClamp(nextValue, minValue.value, maxValue.value)
  if (Math.abs(next - value.value) < 0.0001) return false
  if (!dispatchCancelable('beforeinput', next)) return false
  model.value = next
  if (next > collapsedValue.value) lastExpandedValue = next
  dispatchValueEvent('input', next)
  if (final) dispatchValueEvent('change', next)
  return true
}
function startSettling() {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    stopSettling()
    return
  }
  stopSettling()
  settling.value = true
  const element = root.value
  if (!element) return
  settleListener = (event) => {
    if (event.target !== element) return
    if (
      event.propertyName !== 'grid-template-columns' &&
      event.propertyName !== 'grid-template-rows'
    )
      return
    stopSettling()
  }
  element.addEventListener('transitionend', settleListener)
  settleTimer = setTimeout(stopSettling, 600)
}
function stopSettling() {
  if (settleTimer) clearTimeout(settleTimer)
  settleTimer = undefined
  if (settleListener) root.value?.removeEventListener('transitionend', settleListener)
  settleListener = undefined
  settling.value = false
}
function nearestDetent(target: number) {
  const anchors = validDetents.value
  if (!anchors.length) return finiteClamp(target, minValue.value, maxValue.value)
  return anchors.reduce(
    (closest, anchor) =>
      Math.abs(anchor - target) < Math.abs(closest - target) ? anchor : closest,
    anchors[0]!,
  )
}
function adjacentDetent(direction: -1 | 1) {
  const anchors = validDetents.value
  const candidates = direction > 0 ? anchors : [...anchors].reverse()
  return candidates.find((anchor) =>
    direction > 0 ? anchor > value.value + 0.0001 : anchor < value.value - 0.0001,
  )
}
function releaseDetent(position: number, velocity: number) {
  const anchors = validDetents.value
  if (!anchors.length) return finiteClamp(position, minValue.value, maxValue.value)
  if (velocity >= FLICK_VELOCITY) {
    return anchors.find((anchor) => anchor >= position - 0.0001) ?? anchors[anchors.length - 1]!
  }
  if (velocity <= -FLICK_VELOCITY) {
    return [...anchors].reverse().find((anchor) => anchor <= position + 0.0001) ?? anchors[0]!
  }
  return nearestDetent(position)
}
function snapToValue(target: number) {
  updateValue(nearestDetent(target), true)
}
function collapse() {
  snapToValue(minValue.value)
}
function expand() {
  snapToValue(maxValue.value)
}
function toggleCollapse() {
  if (Math.abs(value.value - collapsedValue.value) < 0.0001) snapToValue(lastExpandedValue)
  else {
    lastExpandedValue = value.value
    collapse()
  }
}
function cycleDetent() {
  const anchors = validDetents.value
  if (!anchors.length) return
  const next = anchors.find((anchor) => anchor > value.value + 0.0001)
  const target = next ?? (props.wrapDetents ? anchors[0] : value.value)
  if (target !== value.value) snapToValue(target)
}
function keyboardTarget(key: string) {
  const horizontal = resolvedOrientation.value === 'horizontal'
  const rtl = horizontal && root.value ? getComputedStyle(root.value).direction === 'rtl' : false
  if ((horizontal && key === 'ArrowLeft') || (!horizontal && key === 'ArrowUp'))
    return value.value + (horizontal && rtl ? stepValue.value : -stepValue.value)
  if ((horizontal && key === 'ArrowRight') || (!horizontal && key === 'ArrowDown'))
    return value.value + (horizontal && rtl ? -stepValue.value : stepValue.value)
  return null
}
function onKeydown(event: KeyboardEvent) {
  clearPointerFocus(event.currentTarget)
  if (event.defaultPrevented || event.isComposing || props.disabled) return
  const target = keyboardTarget(event.key)
  if (target !== null) {
    event.preventDefault()
    if (validDetents.value.length) {
      const next = adjacentDetent(target > value.value ? 1 : -1)
      if (next !== undefined) updateValue(next, true)
    } else updateValue(target, true)
    return
  }
  if (event.key === 'Home') {
    event.preventDefault()
    snapToValue(minValue.value)
    return
  }
  if (event.key === 'End') {
    event.preventDefault()
    snapToValue(maxValue.value)
    return
  }
  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    const direction = event.key === 'PageUp' ? -1 : 1
    if (validDetents.value.length) {
      const next = adjacentDetent(direction)
      if (next !== undefined) updateValue(next, true)
    } else updateValue(value.value + direction * Math.max(10, stepValue.value), true)
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    toggleCollapse()
    return
  }
  if (event.key === ' ' && validDetents.value.length) {
    event.preventDefault()
    cycleDetent()
  }
}
function clearPointerFocus(target: EventTarget | null) {
  if (target instanceof HTMLElement) target.removeAttribute('data-pointer-focus')
}
function onSeparatorBlur(event: FocusEvent) {
  clearPointerFocus(event.currentTarget)
}
function clearLongPress() {
  if (longPressTimer !== undefined) clearTimeout(longPressTimer)
  longPressTimer = undefined
}
function recordTap(event: PointerEvent) {
  const now = event.timeStamp || performance.now()
  const last = lastTap
  if (
    last &&
    now - last.time <= DOUBLE_TAP_INTERVAL &&
    Math.hypot(event.clientX - last.x, event.clientY - last.y) <= TAP_MOVE_LIMIT
  ) {
    lastTap = null
    toggleCollapse()
  } else {
    lastTap = { time: now, x: event.clientX, y: event.clientY }
  }
}
function dragDirection() {
  const horizontal = resolvedOrientation.value === 'horizontal'
  return horizontal && root.value && getComputedStyle(root.value).direction === 'rtl' ? -1 : 1
}
function pointerVelocity(event: PointerEvent, state: DragState) {
  const now = event.timeStamp || performance.now()
  const dt = now - state.sampleTime
  if (dt <= 0 || dt > 120) return dt > 120 ? 0 : state.velocity
  const horizontal = resolvedOrientation.value === 'horizontal'
  const delta =
    (horizontal ? event.clientX - state.sampleX : event.clientY - state.sampleY) * dragDirection()
  if (Math.abs(delta) > 0.01) return (delta / dt) * 1000
  return state.velocity
}
function onPointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || !event.isPrimary || !root.value) return
  event.preventDefault()
  clearLongPress()
  const bounds = root.value.getBoundingClientRect()
  const separator = event.currentTarget as HTMLElement
  const separatorBounds = separator.getBoundingClientRect()
  const horizontal = resolvedOrientation.value === 'horizontal'
  const availableSize = horizontal
    ? bounds.width - separatorBounds.width
    : bounds.height - separatorBounds.height
  const interruptedSettle = settling.value
  const paneBounds = startPane.value?.getBoundingClientRect()
  const startValue =
    interruptedSettle && paneBounds
      ? finiteClamp(
          ((horizontal ? paneBounds.width : paneBounds.height) / Math.max(1, availableSize)) * 100,
          minValue.value,
          maxValue.value,
        )
      : value.value
  if (interruptedSettle) previewValue.value = startValue
  stopSettling()
  drag = {
    pointerId: event.pointerId,
    startValue,
    lastValue: startValue,
    startX: event.clientX,
    startY: event.clientY,
    availableSize,
    changed: false,
    moved: false,
    interruptedSettle,
    velocity: 0,
    sampleX: event.clientX,
    sampleY: event.clientY,
    sampleTime: event.timeStamp || performance.now(),
    cancelled: false,
  }
  dragging.value = true
  separator.focus({ preventScroll: true })
  separator.setAttribute('data-pointer-focus', '')
  if (event.pointerType !== 'mouse') {
    const pointerId = event.pointerId
    longPressTimer = setTimeout(() => {
      longPressTimer = undefined
      if (!drag || drag.pointerId !== pointerId || drag.cancelled) return
      if (Math.hypot(drag.sampleX - drag.startX, drag.sampleY - drag.startY) > TAP_MOVE_LIMIT)
        return
      cancelPendingPointerFrame()
      drag = null
      dragging.value = false
      previewValue.value = null
      lastTap = null
      toggleCollapse()
    }, LONG_PRESS_DELAY)
  }
  try {
    separator.setPointerCapture(event.pointerId)
  } catch {
    /* pointer may already be canceled */
  }
}
function applyPointerPosition(clientX: number, clientY: number) {
  if (!drag || props.disabled) return
  const horizontal = resolvedOrientation.value === 'horizontal'
  const direction =
    horizontal && root.value && getComputedStyle(root.value).direction === 'rtl' ? -1 : 1
  const displacement = (horizontal ? clientX - drag.startX : clientY - drag.startY) * direction
  const raw =
    drag.startValue + (drag.availableSize > 0 ? (displacement / drag.availableSize) * 100 : 0)
  const bounded = finiteClamp(raw, minValue.value, maxValue.value)
  const limit = overshootLimit.value
  const overrun =
    raw < minValue.value
      ? minValue.value - (limit * (minValue.value - raw)) / (minValue.value - raw + limit || 1)
      : raw > maxValue.value
        ? maxValue.value + (limit * (raw - maxValue.value)) / (raw - maxValue.value + limit || 1)
        : raw
  previewValue.value = overrun
  const accepted = updateValue(bounded)
  const appliedValue = accepted ? bounded : value.value
  if (accepted) drag.changed ||= Math.abs(appliedValue - drag.startValue) > 0.0001
  drag.lastValue = appliedValue
}
function cancelPendingPointerFrame() {
  if (dragFrame !== null) cancelAnimationFrame(dragFrame)
  dragFrame = null
  pendingPointer = null
}
function onPointerMove(event: PointerEvent) {
  if (!drag || drag.pointerId !== event.pointerId || drag.cancelled || props.disabled) return
  const horizontal = resolvedOrientation.value === 'horizontal'
  const now = event.timeStamp || performance.now()
  const sampleDt = now - drag.sampleTime
  if (sampleDt > 0) {
    const delta =
      (horizontal ? event.clientX - drag.sampleX : event.clientY - drag.sampleY) * dragDirection()
    drag.velocity = (delta / sampleDt) * 1000
    drag.sampleX = event.clientX
    drag.sampleY = event.clientY
    drag.sampleTime = now
  }
  const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY)
  if (!drag.moved && distance > TAP_MOVE_LIMIT) {
    drag.moved = true
    clearLongPress()
  }
  pendingPointer = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY }
  if (dragFrame !== null) return
  dragFrame = requestAnimationFrame(() => {
    dragFrame = null
    const latest = pendingPointer
    pendingPointer = null
    if (latest && drag?.pointerId === latest.pointerId && drag.moved)
      applyPointerPosition(latest.clientX, latest.clientY)
  })
}
function onPointerUp(event: PointerEvent) {
  if (!drag || drag.pointerId !== event.pointerId) return
  cancelPendingPointerFrame()
  clearLongPress()
  const activeDrag = drag
  // Pointer-up can arrive before the queued animation frame. Consume its final
  // coordinates so the divider settles at the actual release position.
  const movedAtRelease =
    Math.hypot(event.clientX - activeDrag.startX, event.clientY - activeDrag.startY) >
    TAP_MOVE_LIMIT
  activeDrag.moved ||= movedAtRelease
  if (!activeDrag.moved) {
    if (activeDrag.interruptedSettle) {
      drag = null
      dragging.value = false
      previewValue.value = null
      startSettling()
      return
    }
    drag = null
    dragging.value = false
    previewValue.value = null
    recordTap(event)
    return
  }
  const releaseVelocity = pointerVelocity(event, activeDrag)
  applyPointerPosition(event.clientX, event.clientY)
  const wasChanged = activeDrag.changed
  const settled = releaseDetent(activeDrag.lastValue, releaseVelocity)
  drag = null
  dragging.value = false
  previewValue.value = null
  const snapped = Math.abs(settled - value.value) > 0.0001 ? updateValue(settled) : false
  if (snapped) startSettling()
  if (wasChanged || snapped) dispatchValueEvent('change', value.value)
}
function onPointerCancel(event: PointerEvent) {
  if (!drag || drag.pointerId !== event.pointerId) return
  cancelPendingPointerFrame()
  clearLongPress()
  const activeDrag = drag
  const startValue = activeDrag.startValue
  const changed = activeDrag.changed
  drag = null
  dragging.value = false
  if (activeDrag.interruptedSettle && !activeDrag.moved) {
    previewValue.value = null
    startSettling()
    return
  }
  previewValue.value = null
  settling.value = false
  if (changed) updateValue(startValue)
}

watch(() => props.orientation, syncOrientation)
watch(resolvedOrientation, () => nextTick(updateMeasuredSize))
onMounted(() => {
  syncOrientation()
  updatePanePresence()
  updateMeasuredSize()
  resizeObserver = new ResizeObserver(() => {
    updateMeasuredSize()
    updatePanePresence()
  })
  if (root.value) resizeObserver.observe(root.value)
  observeSeparator()
  observer = new MutationObserver(updatePanePresence)
  if (root.value)
    observer.observe(root.value, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['hidden', 'style', 'class'],
    })
  lastExpandedValue =
    value.value > collapsedValue.value
      ? value.value
      : nearestDetent(Math.max(minValue.value, Math.min(maxValue.value, 50)))
})
onBeforeUnmount(() => {
  cancelPendingPointerFrame()
  clearLongPress()
  stopSettling()
  compactMedia?.removeEventListener('change', onMediaChange)
  expandedMedia?.removeEventListener('change', onMediaChange)
  observer?.disconnect()
  resizeObserver?.disconnect()
})

defineExpose({
  collapse,
  expand,
  snapToValue,
  separator: computed(() => root.value?.querySelector('[role="separator"]') ?? null),
})
</script>

<template>
  <div
    ref="root"
    class="yam3x-split-pane"
    :class="[
      `yam3x-split-pane--${resolvedOrientation}`,
      {
        'yam3x-split-pane--content-height': contentHeight && resolvedOrientation === 'horizontal',
        'yam3x-split-pane--dragging': dragging,
        'yam3x-split-pane--settling': settling,
        'yam3x-split-pane--single':
          !hasStart || !hasEnd || (props.orientation === 'auto' && compact),
      },
    ]"
    :data-compact-pane="compactPane"
    :data-edge="edge"
    :style="style"
    v-bind="$attrs"
  >
    <div
      v-show="props.orientation !== 'auto' || !compact || !hasEnd || compactPane === 'primary'"
      :id="startPaneId"
      ref="startPane"
      class="yam3x-split-pane__start"
      :class="{ 'yam3x-split-pane__pane--empty': !hasStart }"
      :inert="hasEnd && value <= 0"
    >
      <slot name="start" />
    </div>
    <div
      v-if="hasStart && hasEnd && !(props.orientation === 'auto' && compact)"
      class="yam3x-split-pane__separator"
      role="separator"
      :tabindex="disabled ? -1 : 0"
      :aria-label="label"
      :aria-controls="startPaneId"
      :aria-disabled="disabled ? 'true' : undefined"
      :aria-orientation="resolvedOrientation === 'horizontal' ? 'vertical' : 'horizontal'"
      :aria-valuemin="minValue"
      :aria-valuemax="maxValue"
      :aria-valuenow="value"
      :aria-valuetext="ariaValueText"
      @keydown="onKeydown"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @lostpointercapture="onPointerCancel"
      @blur="onSeparatorBlur"
    >
      <span
        class="yam3x-split-pane__hit"
        aria-hidden="true"
      />
      <span
        class="yam3x-split-pane__handle"
        aria-hidden="true"
      />
    </div>
    <div
      v-show="props.orientation !== 'auto' || !compact || !hasStart || compactPane === 'supporting'"
      ref="endPane"
      class="yam3x-split-pane__end"
      :class="{ 'yam3x-split-pane__pane--empty': !hasEnd }"
      :inert="hasStart && value >= 100"
    >
      <slot name="end" />
    </div>
  </div>
</template>

<style>
.yam3x-split-pane[hidden] {
  display: none;
}
.yam3x-split-pane {
  --_yam3x-split-pane-system-color-on-surface: var(--md-sys-color-on-surface);
  --_yam3x-split-pane-system-color-outline: var(--md-sys-color-outline);
  --_yam3x-split-pane-system-color-outline-variant: var(--md-sys-color-outline-variant);
  --_yam3x-split-pane-system-color-primary: var(--md-sys-color-primary);
  --_yam3x-split-pane-system-color-secondary: var(--md-sys-color-secondary);
  --_yam3x-split-pane-system-shape-corner-medium: var(--md-sys-shape-corner-medium, 12px);
  --_yam3x-split-pane-system-motion-default-spatial: var(--md-sys-motion-spring-default-spatial);
  --_yam3x-split-pane-system-motion-fast-effects: var(--md-sys-motion-spring-fast-effects);
  --_yam3x-split-pane-system-state-hover-opacity: var(--md-sys-state-hover-opacity, 0.08);
  --_yam3x-split-pane-system-state-focus-opacity: var(--md-sys-state-focus-opacity, 0.1);
  --_yam3x-split-pane-handle-track: var(--yam3x-split-pane-drag-handle-container-width, 24px);
  --_yam3x-split-pane-handle-color: var(
    --yam3x-split-pane-drag-handle-color,
    var(--_yam3x-split-pane-system-color-outline)
  );
  --_yam3x-split-pane-handle-hover-color: var(
    --yam3x-split-pane-drag-handle-hover-color,
    var(--_yam3x-split-pane-system-color-on-surface)
  );
  --_yam3x-split-pane-handle-focus-color: var(
    --yam3x-split-pane-drag-handle-focus-color,
    var(--_yam3x-split-pane-system-color-on-surface)
  );
  --_yam3x-split-pane-handle-pressed-color: var(
    --yam3x-split-pane-drag-handle-pressed-color,
    var(--_yam3x-split-pane-system-color-on-surface)
  );
  --_yam3x-split-pane-handle-hover-opacity: var(
    --yam3x-split-pane-drag-handle-hover-opacity,
    var(--_yam3x-split-pane-system-state-hover-opacity)
  );
  --_yam3x-split-pane-handle-focus-opacity: var(
    --yam3x-split-pane-drag-handle-focus-opacity,
    var(--_yam3x-split-pane-system-state-focus-opacity)
  );
  --_yam3x-split-pane-handle-width: var(--yam3x-split-pane-drag-handle-width, 4px);
  --_yam3x-split-pane-handle-height: var(--yam3x-split-pane-drag-handle-height, 48px);
  --_yam3x-split-pane-handle-shape: var(
    --yam3x-split-pane-drag-handle-shape,
    var(--md-sys-shape-corner-full, 999px)
  );
  --_yam3x-split-pane-handle-pressed-width: var(--yam3x-split-pane-drag-handle-pressed-width, 12px);
  --_yam3x-split-pane-handle-pressed-height: var(
    --yam3x-split-pane-drag-handle-pressed-height,
    52px
  );
  --_yam3x-split-pane-handle-pressed-shape: var(
    --yam3x-split-pane-drag-handle-pressed-shape,
    var(--_yam3x-split-pane-system-shape-corner-medium)
  );
  display: grid;
  grid-template-columns:
    minmax(0, var(--_yam3x-split-pane-start-size, 50%)) var(--_yam3x-split-pane-handle-track)
    minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  inline-size: 100%;
  block-size: 100%;
  min-inline-size: 0;
  min-block-size: 0;
  overflow: hidden;
  contain: layout style;
}
.yam3x-split-pane--vertical {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows:
    minmax(0, var(--_yam3x-split-pane-start-size, 50%)) var(--_yam3x-split-pane-handle-track)
    minmax(0, 1fr);
}
.yam3x-split-pane__start,
.yam3x-split-pane__end {
  box-sizing: border-box;
  min-inline-size: 0;
  min-block-size: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.yam3x-split-pane--content-height {
  block-size: auto;
  grid-template-rows: auto;
  overflow: visible;
}
.yam3x-split-pane--content-height > .yam3x-split-pane__start,
.yam3x-split-pane--content-height > .yam3x-split-pane__end {
  overflow: visible;
}
.yam3x-split-pane--content-height > .yam3x-split-pane__start[inert],
.yam3x-split-pane--content-height > .yam3x-split-pane__end[inert] {
  contain: size;
  overflow: clip;
}
.yam3x-split-pane--settling {
  transition:
    grid-template-columns var(--_yam3x-split-pane-system-motion-default-spatial),
    grid-template-rows var(--_yam3x-split-pane-system-motion-default-spatial);
}
.yam3x-split-pane__pane--empty {
  display: none;
}
.yam3x-split-pane--single .yam3x-split-pane__start,
.yam3x-split-pane--single .yam3x-split-pane__end {
  grid-column: 1 / -1;
  grid-row: 1 / -1;
}
.yam3x-split-pane__separator {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  inline-size: 100%;
  block-size: 100%;
  min-inline-size: 0;
  min-block-size: 0;
  outline: none;
  touch-action: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  color: var(--_yam3x-split-pane-system-color-on-surface);
  cursor: grab;
}
.yam3x-split-pane__separator[aria-disabled='true'] {
  cursor: default;
}
.yam3x-split-pane__hit {
  position: absolute;
  touch-action: none;
}
.yam3x-split-pane--horizontal .yam3x-split-pane__hit {
  inset-block-start: 50%;
  inset-inline: -12px;
  block-size: max(100%, 48px);
  transform: translateY(-50%);
}
.yam3x-split-pane--vertical .yam3x-split-pane__hit {
  inset-block: -12px;
  inset-inline-start: 50%;
  inline-size: max(100%, 48px);
  transform: translateX(-50%);
}
.yam3x-split-pane--horizontal[data-edge='start'] .yam3x-split-pane__hit {
  inset-inline-end: -24px;
}
.yam3x-split-pane--horizontal[data-edge='end'] .yam3x-split-pane__hit {
  inset-inline-start: -24px;
}
.yam3x-split-pane--vertical[data-edge='start'] .yam3x-split-pane__hit {
  inset-block-end: -24px;
}
.yam3x-split-pane--vertical[data-edge='end'] .yam3x-split-pane__hit {
  inset-block-start: -24px;
}
.yam3x-split-pane__handle {
  position: relative;
  z-index: 1;
  display: block;
  flex: none;
  inline-size: var(--_yam3x-split-pane-handle-width);
  block-size: var(--_yam3x-split-pane-handle-height);
  border-radius: var(--_yam3x-split-pane-handle-shape);
  background: var(--_yam3x-split-pane-handle-color);
  pointer-events: none;
  transition:
    background-color var(--_yam3x-split-pane-system-motion-fast-effects),
    border-radius var(--_yam3x-split-pane-system-motion-fast-effects),
    inline-size var(--_yam3x-split-pane-system-motion-fast-effects),
    block-size var(--_yam3x-split-pane-system-motion-fast-effects);
}
.yam3x-split-pane__handle::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--_yam3x-split-pane-handle-hover-color);
  content: '';
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--_yam3x-split-pane-system-motion-fast-effects);
}
.yam3x-split-pane__separator:hover:not([aria-disabled='true']) .yam3x-split-pane__handle::after {
  opacity: var(--_yam3x-split-pane-handle-hover-opacity);
}
.yam3x-split-pane__separator:focus-visible:not([data-pointer-focus]):not([aria-disabled='true'])
  .yam3x-split-pane__handle {
  outline: 3px solid var(--_yam3x-split-pane-system-color-secondary);
  outline-offset: 4px;
}
.yam3x-split-pane__separator:focus-visible:not([data-pointer-focus]):not([aria-disabled='true'])
  .yam3x-split-pane__handle::after {
  background: var(--_yam3x-split-pane-handle-focus-color);
  opacity: var(--_yam3x-split-pane-handle-focus-opacity);
}
.yam3x-split-pane__separator[aria-disabled='true'] .yam3x-split-pane__handle {
  opacity: 0.38;
}
.yam3x-split-pane--dragging .yam3x-split-pane__separator {
  cursor: grabbing;
}
.yam3x-split-pane--dragging .yam3x-split-pane__separator .yam3x-split-pane__handle::after {
  opacity: 0;
}
.yam3x-split-pane--dragging .yam3x-split-pane__handle {
  inline-size: var(--_yam3x-split-pane-handle-pressed-width);
  block-size: var(--_yam3x-split-pane-handle-pressed-height);
  border-radius: var(--_yam3x-split-pane-handle-pressed-shape);
  background: var(--_yam3x-split-pane-handle-pressed-color);
}
.yam3x-split-pane--vertical .yam3x-split-pane__handle {
  inline-size: var(--_yam3x-split-pane-handle-height);
  block-size: var(--_yam3x-split-pane-handle-width);
}
.yam3x-split-pane--vertical.yam3x-split-pane--dragging .yam3x-split-pane__handle {
  inline-size: var(--_yam3x-split-pane-handle-pressed-height);
  block-size: var(--_yam3x-split-pane-handle-pressed-width);
}
.yam3x-split-pane--single .yam3x-split-pane__start,
.yam3x-split-pane--single .yam3x-split-pane__end {
  flex: 1 1 auto;
}
.yam3x-split-pane--content-height .yam3x-split-pane__separator {
  align-items: flex-start;
}
.yam3x-split-pane--content-height .yam3x-split-pane__handle {
  position: sticky;
  inset-block-start: calc(50% - var(--_yam3x-split-pane-handle-height) * 0.5);
}
.yam3x-split-pane--content-height .yam3x-split-pane__separator::before {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 50%;
  inline-size: 1px;
  background: var(--_yam3x-split-pane-system-color-outline-variant);
  content: '';
  pointer-events: none;
  transform: translateX(-50%);
  transition:
    inline-size var(--_yam3x-split-pane-system-motion-fast-effects),
    background-color var(--_yam3x-split-pane-system-motion-fast-effects);
}
.yam3x-split-pane--content-height
  .yam3x-split-pane__separator:hover:not([aria-disabled='true'])::before {
  inline-size: 2px;
  background: var(--_yam3x-split-pane-handle-color);
}
.yam3x-split-pane--content-height.yam3x-split-pane--dragging .yam3x-split-pane__separator::before {
  inline-size: 3px;
  background: var(--_yam3x-split-pane-handle-pressed-color);
}
.yam3x-split-pane--content-height .yam3x-split-pane__separator[aria-disabled='true']::before {
  opacity: 0.38;
}
@media (prefers-reduced-motion: reduce) {
  .yam3x-split-pane--settling,
  .yam3x-split-pane__handle,
  .yam3x-split-pane__handle::after,
  .yam3x-split-pane__separator::before {
    transition: none;
  }
}
@media (forced-colors: active) {
  .yam3x-split-pane__handle {
    background: ButtonText;
  }
  .yam3x-split-pane--content-height .yam3x-split-pane__separator::before {
    background: ButtonText;
  }
  .yam3x-split-pane__separator:focus-visible:not([data-pointer-focus]):not([aria-disabled='true'])
    .yam3x-split-pane__handle {
    outline-color: Highlight;
  }
}
</style>
