<script setup lang="ts">
import { autoUpdate, computePosition, flip, offset, shift, size } from '@floating-ui/dom'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import { acquireOverlayLayer, type OverlayLayer } from '../_shared/overlay-layer'
import { useComponentLocale } from '../localization/context'
import ColorPickerPanel from './color-picker-panel.vue'
import type { ColorPickerLayout } from './color-picker.types'
import { normalizeHex, rgbaCss } from './color-picker.utils'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    id?: string
    label?: string
    layout?: ColorPickerLayout
    alpha?: boolean
    disabled?: boolean
    name?: string
    form?: string
    locale?: string
  }>(),
  {
    id: undefined,
    label: undefined,
    layout: 'popover',
    alpha: false,
    disabled: false,
    name: undefined,
    form: undefined,
    locale: undefined,
  },
)

const model = defineModel<string>({ default: '#000000' })
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  change: [value: string]
  open: []
  close: []
}>()
defineSlots<{ footer?(): unknown }>()

const attrs = useAttrs()
const uid = useId().replace(/:/g, '')
const controlId = computed(() => props.id || `yam3x-color-picker-${uid}`)
const panelId = computed(() => `${controlId.value}-panel`)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const popover = ref<HTMLElement | null>(null)
const dialog = ref<HTMLDialogElement | null>(null)
const floatingStyle = ref<Record<string, string>>({})
const inheritedStyle = ref<Record<string, string>>({})
const { messages } = useComponentLocale(
  'colorPicker',
  () => props.locale,
  () => undefined,
)

const resolvedLabel = computed(() => props.label || messages.value.title)
const currentValue = computed(
  () => normalizeHex(model.value, props.alpha) ?? (props.alpha ? '#000000ff' : '#000000'),
)
const triggerLabel = computed(() => `${resolvedLabel.value}: ${currentValue.value}`)
const previewStyle = computed(() => ({
  backgroundColor: rgbaCss(currentValue.value, props.alpha),
}))

const initialModel = model.value
let formElement: HTMLFormElement | null = null
let stopAutoUpdate: (() => void) | undefined
let layer: OverlayLayer | undefined
let removeOutside: (() => void) | undefined
let removeKeydown: (() => void) | undefined

function setOpen(value: boolean) {
  if (props.disabled && value) return
  if (open.value === value) return
  open.value = value
}

function onTriggerClick() {
  if (props.disabled) return
  setOpen(!open.value)
}

function onPanelUpdate(value: string) {
  model.value = value
}

function onPanelChange(value: string) {
  emit('change', value)
}

function onPanelClose() {
  setOpen(false)
  trigger.value?.focus({ preventScroll: true })
}

function closeDialog(restoreFocus: boolean) {
  const element = dialog.value
  if (element) {
    if (typeof element.close === 'function' && element.open) element.close()
    else element.removeAttribute('open')
  }
  setOpen(false)
  if (restoreFocus) trigger.value?.focus({ preventScroll: true })
}

function onDialogClosed() {
  if (open.value) setOpen(false)
}

function onDialogClick(event: MouseEvent) {
  const element = dialog.value
  if (!element || event.target !== element) return
  const rect = element.getBoundingClientRect()
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  ) {
    closeDialog(false)
  }
}

function releasePopover() {
  removeOutside?.()
  removeOutside = undefined
  removeKeydown?.()
  removeKeydown = undefined
  stopAutoUpdate?.()
  stopAutoUpdate = undefined
  layer?.release()
  layer = undefined
  floatingStyle.value = {}
  inheritedStyle.value = {}
}

function captureInherited(anchor: HTMLElement) {
  const computedStyle = getComputedStyle(anchor)
  const next: Record<string, string> = { direction: computedStyle.direction }
  for (let index = 0; index < computedStyle.length; index += 1) {
    const property = computedStyle.item(index)
    if (!property.startsWith('--')) continue
    const value = computedStyle.getPropertyValue(property).trim()
    if (value) next[property] = value
  }
  inheritedStyle.value = next
}

async function updatePosition() {
  const anchor = trigger.value
  const panel = popover.value
  if (!anchor || !panel || !open.value || props.layout !== 'popover') return
  const { x, y } = await computePosition(anchor, panel, {
    strategy: 'fixed',
    placement: 'bottom-start',
    middleware: [
      offset(4),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      size({
        padding: 8,
        apply({ availableWidth, availableHeight, elements }) {
          elements.floating.style.maxInlineSize = `${Math.max(0, Math.min(312, availableWidth))}px`
          elements.floating.style.maxBlockSize = `${Math.max(0, availableHeight)}px`
        },
      }),
    ],
  })
  if (!open.value || props.layout !== 'popover') return
  floatingStyle.value = {
    ...floatingStyle.value,
    left: `${x}px`,
    top: `${y}px`,
    visibility: 'visible',
  }
}

async function setupPopover() {
  await nextTick()
  if (!open.value || props.layout !== 'popover') return
  const anchor = trigger.value
  const panel = popover.value
  if (!anchor || !panel) return
  captureInherited(anchor)
  layer = acquireOverlayLayer('popup', () => setOpen(false))
  floatingStyle.value = { zIndex: String(layer.zIndex), visibility: 'hidden' }
  const onOutside = (event: PointerEvent) => {
    const target = event.target
    if (!(target instanceof Node)) return
    if (panel.contains(target) || anchor.contains(target)) return
    setOpen(false)
  }
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !open.value) return
    event.preventDefault()
    event.stopPropagation()
    setOpen(false)
    anchor.focus({ preventScroll: true })
  }
  document.addEventListener('pointerdown', onOutside, true)
  document.addEventListener('keydown', onKeydown, true)
  removeOutside = () => document.removeEventListener('pointerdown', onOutside, true)
  removeKeydown = () => document.removeEventListener('keydown', onKeydown, true)
  stopAutoUpdate = autoUpdate(anchor, panel, () => {
    void updatePosition()
  })
  await updatePosition()
  if (!open.value || props.layout !== 'popover' || !panel.isConnected) return
  panel.focus({ preventScroll: true })
}

async function syncDialog(isOpen: boolean) {
  await nextTick()
  if (props.layout !== 'dialog') return
  const element = dialog.value
  if (!element) return
  if (isOpen) {
    if (element.open) return
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
    const input = element.querySelector<HTMLInputElement>('.yam3x-color-picker-panel__input')
    if (input && !input.disabled) input.focus({ preventScroll: true })
    else element.focus({ preventScroll: true })
  } else if (element.open || element.hasAttribute('open')) {
    if (typeof element.close === 'function' && element.open) element.close()
    else element.removeAttribute('open')
  }
}

function bindForm() {
  formElement?.removeEventListener('reset', onFormReset)
  const candidate = props.form ? document.getElementById(props.form) : root.value?.closest('form')
  formElement = candidate instanceof HTMLFormElement ? candidate : null
  formElement?.addEventListener('reset', onFormReset)
}

function onFormReset() {
  model.value = initialModel
}

watch(open, (value, previous) => {
  if (props.layout === 'inline' || previous === undefined || value === previous) return
  if (value) emit('open')
  else emit('close')
})

watch(
  [open, () => props.layout],
  ([isOpen, layout]) => {
    if (layout !== 'popover' || !isOpen) {
      releasePopover()
      return
    }
    void setupPopover()
  },
  { immediate: true },
)

watch(
  [open, () => props.layout],
  ([isOpen, layout]) => {
    if (layout !== 'dialog') return
    void syncDialog(isOpen)
  },
  { immediate: true },
)

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) setOpen(false)
  },
)

watch(
  () => props.form,
  () => {
    void nextTick(bindForm)
  },
)

onMounted(bindForm)

onBeforeUnmount(() => {
  releasePopover()
  formElement?.removeEventListener('reset', onFormReset)
  formElement = null
})
</script>

<template>
  <div
    v-bind="attrs"
    :id="layout === 'inline' ? controlId : undefined"
    ref="root"
    class="yam3x-color-picker"
    :class="[
      `yam3x-color-picker--${layout}`,
      {
        'yam3x-color-picker--disabled': disabled,
        'yam3x-color-picker--open': layout !== 'inline' && open,
      },
    ]"
  >
    <template v-if="layout === 'inline'">
      <div
        class="yam3x-color-picker__inline"
        role="group"
        :aria-label="resolvedLabel"
      >
        <ColorPickerPanel
          :model-value="currentValue"
          :label="resolvedLabel"
          :alpha="alpha"
          :disabled="disabled"
          :locale="locale"
          :show-close="false"
          @update:model-value="onPanelUpdate"
          @change="onPanelChange"
        >
          <template
            v-if="$slots.footer"
            #footer
            ><slot name="footer"
          /></template>
        </ColorPickerPanel>
      </div>
    </template>
    <template v-else>
      <button
        :id="controlId"
        ref="trigger"
        type="button"
        class="yam3x-color-picker__trigger"
        :aria-label="triggerLabel"
        aria-haspopup="dialog"
        :aria-expanded="open"
        :aria-controls="layout === 'popover' && open ? panelId : undefined"
        :disabled="disabled"
        @click="onTriggerClick"
      >
        <span
          class="yam3x-color-picker__swatch"
          aria-hidden="true"
        >
          <span
            class="yam3x-color-picker__swatch-color"
            :style="previewStyle"
          />
        </span>
        <span
          class="yam3x-color-picker__value"
          aria-hidden="true"
          >{{ currentValue }}</span
        >
      </button>
      <Teleport
        v-if="layout === 'popover'"
        to="body"
      >
        <div
          v-if="open"
          :id="panelId"
          ref="popover"
          class="yam3x-color-picker__popover"
          role="dialog"
          :aria-label="resolvedLabel"
          tabindex="-1"
          :style="[inheritedStyle, floatingStyle]"
        >
          <ColorPickerPanel
            :model-value="currentValue"
            :label="resolvedLabel"
            :alpha="alpha"
            :disabled="disabled"
            :locale="locale"
            :show-close="true"
            @update:model-value="onPanelUpdate"
            @change="onPanelChange"
            @close="onPanelClose"
          >
            <template
              v-if="$slots.footer"
              #footer
              ><slot name="footer"
            /></template>
          </ColorPickerPanel>
        </div>
      </Teleport>
      <dialog
        v-if="layout === 'dialog'"
        ref="dialog"
        class="yam3x-color-picker__dialog"
        :aria-label="resolvedLabel"
        @close="onDialogClosed"
        @click="onDialogClick"
      >
        <ColorPickerPanel
          :model-value="currentValue"
          :label="resolvedLabel"
          :alpha="alpha"
          :disabled="disabled"
          :locale="locale"
          :show-close="true"
          @update:model-value="onPanelUpdate"
          @change="onPanelChange"
          @close="closeDialog(true)"
        >
          <template
            v-if="$slots.footer"
            #footer
            ><slot name="footer"
          /></template>
        </ColorPickerPanel>
      </dialog>
    </template>
    <input
      v-if="name"
      type="hidden"
      :name="name"
      :form="form"
      :value="currentValue"
      :disabled="disabled"
    />
  </div>
</template>

<style scoped>
.yam3x-color-picker {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  min-inline-size: 0;
  max-inline-size: 100%;
  color: var(--md-sys-color-on-surface);
  font-family: var(--md-sys-typescale-body-medium-font-family);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}
.yam3x-color-picker--inline {
  display: block;
  inline-size: 100%;
  max-inline-size: 312px;
}
.yam3x-color-picker__trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  max-inline-size: 100%;
  min-block-size: 48px;
  padding: 0 12px;
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-small);
  color: var(--md-sys-color-on-surface);
  background: transparent;
  font: inherit;
  cursor: pointer;
}
.yam3x-color-picker__trigger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.yam3x-color-picker__trigger:focus-visible {
  outline: 3px solid var(--md-sys-color-secondary);
  outline-offset: 2px;
}
.yam3x-color-picker__trigger:disabled {
  opacity: 0.38;
  cursor: default;
}
.yam3x-color-picker__swatch {
  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  inline-size: 24px;
  block-size: 24px;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-extra-small);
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
.yam3x-color-picker__swatch-color {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
.yam3x-color-picker__value {
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.yam3x-color-picker__inline,
.yam3x-color-picker__popover {
  box-sizing: border-box;
  padding: 16px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-large);
  color: var(--md-sys-color-on-surface);
  background: var(--md-sys-color-surface-container-low);
}
.yam3x-color-picker__inline {
  inline-size: 100%;
}
.yam3x-color-picker__popover {
  position: fixed;
  z-index: 1000;
  box-sizing: border-box;
  inline-size: min(312px, calc(100vw - 16px));
  max-block-size: calc(100dvh - 16px);
  overflow: auto;
  box-shadow: var(--md-sys-elevation-level2);
  outline: none;
}
.yam3x-color-picker__popover:focus-visible {
  outline: 2px solid var(--md-sys-color-secondary);
  outline-offset: -2px;
}
.yam3x-color-picker__dialog {
  box-sizing: border-box;
  inline-size: min(344px, calc(100vw - 32px));
  max-block-size: calc(100dvh - 32px);
  margin: auto;
  padding: 16px;
  overflow: auto;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-extra-large);
  color: var(--md-sys-color-on-surface);
  background: var(--md-sys-color-surface-container-high);
  box-shadow: var(--md-sys-elevation-level3);
}
.yam3x-color-picker__dialog::backdrop {
  background: color-mix(
    in srgb,
    var(--md-sys-color-scrim) var(--_yam3x-overlay-scrim-opacity, 32%),
    transparent
  );
  overscroll-behavior: contain;
}
.yam3x-color-picker__dialog:modal {
  overscroll-behavior: contain;
}
@media (forced-colors: active) {
  .yam3x-color-picker__swatch {
    forced-color-adjust: none;
  }
  .yam3x-color-picker__popover,
  .yam3x-color-picker__dialog {
    border-color: CanvasText;
  }
}
</style>
