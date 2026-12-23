<script setup lang="ts">
import { useComponentLocale } from '../localization/context'
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useId,
  watch,
  type CSSProperties,
} from 'vue'
import { trapTabKey } from '../_shared/focus-trap'
import { acquirePageScrollLock } from '../_shared/page-scroll-lock'
import { acquireOverlayLayer, type OverlayLayer } from '../_shared/overlay-layer'
import Icon from '../icon/icon.vue'
import type { MenuItem } from '../menu/menu.types'
import NavigationSidebarNode from './navigation-sidebar-node.vue'
import { navigationSidebarContextKey } from './navigation-sidebar.context'
import type {
  NavigationSidebarBranch,
  NavigationSidebarDestination,
  NavigationSidebarItem,
  NavigationSidebarMode,
} from './navigation-sidebar.types'
import {
  collectNavigationSidebarLeaves,
  findNavigationSidebarLeaf,
  validateNavigationSidebarItems,
} from './navigation-sidebar.utils'
import './navigation-sidebar.css'

defineOptions({ name: 'NavigationSidebar' })
const props = withDefaults(
  defineProps<{
    label: string
    items: NavigationSidebarItem[]
    mode?: NavigationSidebarMode
    width?: string
    divider?: boolean
    showToggle?: boolean
    showClose?: boolean
    expandLabel?: string
    collapseLabel?: string
    closeLabel?: string
    locale?: string
  }>(),
  {
    mode: 'auto',
    width: '280px',
    divider: false,
    showToggle: true,
    showClose: true,
    expandLabel: undefined,
    collapseLabel: undefined,
    closeLabel: undefined,
    locale: undefined,
  },
)
const currentModel = defineModel<string>({ default: '' })
const collapsedModel = defineModel<boolean | undefined>('collapsed', {
  default: undefined,
})
const openModel = defineModel<boolean | undefined>('open', { default: undefined })
const expandedKeysModel = defineModel<string[] | undefined>('expandedKeys', {
  default: undefined,
})
const emit = defineEmits<{
  navigate: [item: NavigationSidebarDestination, event: MouseEvent]
  beforeinput: [item: NavigationSidebarDestination, event: Event]
  input: [item: NavigationSidebarDestination, event: Event]
  change: [item: NavigationSidebarDestination, event: Event]
  toggle: [item: NavigationSidebarBranch, expanded: boolean]
}>()
defineSlots<{
  header?(props: { expanded: boolean; collapsed: boolean; overlay: boolean }): unknown
  footer?(props: { expanded: boolean; collapsed: boolean; overlay: boolean }): unknown
  icon?(props: { item: NavigationSidebarItem; selected: boolean; depth: number }): unknown
  'selected-icon'?(props: { item: NavigationSidebarItem; depth: number }): unknown
  badge?(props: { item: NavigationSidebarItem; selected: boolean; text: string }): unknown
}>()
const { messages: actionMessages } = useComponentLocale(
  'actions',
  () => props.locale,
  () => ({
    expandNavigation: props.expandLabel,
    collapseNavigation: props.collapseLabel,
    closeNavigation: props.closeLabel,
  }),
)

watch(
  () => props.items,
  (items) => validateNavigationSidebarItems(items),
  { immediate: true },
)

const root = ref<HTMLElement | null>(null)
interface OverlayBounds {
  top: number
  left: number
  width: number
  height: number
}
const surface = ref<HTMLElement | null>(null)
const navRoot = ref<HTMLElement | null>(null)
const toggleButton = ref<HTMLButtonElement | null>(null)
const measured = ref(false)
const ready = ref(false)
const availableWidth = ref(0)
const overlayBounds = ref<OverlayBounds | null>(null)
const layerZ = ref<number>()
const id = `yam3x-navigation-sidebar-${useId()}`
const navId = `${id}-navigation`
const leafByValue = computed(() => collectNavigationSidebarLeaves(props.items))
const currentPathInfo = computed(() => findNavigationSidebarLeaf(props.items, currentModel.value))
const currentValue = computed(() => currentModel.value)
const currentPath = computed<ReadonlySet<string>>(
  () => new Set(currentPathInfo.value?.ancestors.map((item) => item.value) ?? []),
)
const expandedValues = computed<string[]>(() => expandedKeysModel.value ?? [])
function isExpanded(value: string): boolean {
  return expandedValues.value.includes(value)
}
const resolvedPresentation = computed<'expanded' | 'collapsed' | 'overlay'>(() => {
  if (props.mode === 'overlay') return 'overlay'
  let base: 'expanded' | 'collapsed' | 'overlay'
  if (props.mode === 'expanded') base = 'expanded'
  else if (props.mode === 'collapsed') base = 'collapsed'
  else if (!measured.value || availableWidth.value < 600) base = 'overlay'
  else if (availableWidth.value < 840) base = 'collapsed'
  else base = 'expanded'
  if (base === 'overlay') return 'overlay'
  if (collapsedModel.value !== undefined) return collapsedModel.value ? 'collapsed' : 'expanded'
  return base
})
const isExpandedPresentation = computed(() => resolvedPresentation.value === 'expanded')
const isCollapsedPresentation = computed(() => resolvedPresentation.value === 'collapsed')
const isOverlayPresentation = computed(() => resolvedPresentation.value === 'overlay')
const overlayOpen = computed(
  () => isOverlayPresentation.value && measured.value && Boolean(openModel.value),
)
const instantWidth = ref(false)
let instantFrame = 0
watch(isOverlayPresentation, (value, previous) => {
  if (previous === undefined || value === previous) return
  instantWidth.value = true
  cancelAnimationFrame(instantFrame)
  instantFrame = requestAnimationFrame(() => {
    instantFrame = requestAnimationFrame(() => {
      instantFrame = 0
      instantWidth.value = false
    })
  })
})
const rootStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    '--_yam3x-navigation-sidebar-prop-width': props.width,
  }
  if (availableWidth.value > 0) {
    style['--_yam3x-navigation-sidebar-available-width'] = `${availableWidth.value}px`
  }
  if (layerZ.value !== undefined) {
    style['--_yam3x-navigation-sidebar-layer-z'] = String(layerZ.value)
  }
  if (isOverlayPresentation.value && overlayBounds.value) {
    style['--_yam3x-navigation-sidebar-overlay-top'] = `${overlayBounds.value.top}px`
    style['--_yam3x-navigation-sidebar-overlay-left'] = `${overlayBounds.value.left}px`
    style['--_yam3x-navigation-sidebar-overlay-width'] = `${overlayBounds.value.width}px`
    style['--_yam3x-navigation-sidebar-overlay-height'] = `${overlayBounds.value.height}px`
  }
  return style as CSSProperties
})
const indicatorValue = computed<string | undefined>(() => {
  const info = currentPathInfo.value
  if (!info) return undefined
  const { leaf, ancestors } = info
  if (isCollapsedPresentation.value) {
    return ancestors.length ? ancestors[0]?.value : leaf.value
  }
  if (!ancestors.length) return leaf.value
  let candidate: string | undefined
  for (const ancestor of ancestors) {
    candidate = ancestor.value
    if (!expandedValues.value.includes(ancestor.value)) return candidate
  }
  return leaf.value
})
const showHeaderControl = computed(() =>
  isOverlayPresentation.value ? props.showClose : props.showToggle,
)
const headerControlLabel = computed(() => {
  if (isOverlayPresentation.value) return actionMessages.value.closeNavigation
  return isCollapsedPresentation.value
    ? actionMessages.value.expandNavigation
    : actionMessages.value.collapseNavigation
})

function isModelBound(name: string): boolean {
  const vnodeProps = getCurrentInstance()?.vnode.props
  if (!vnodeProps) return false
  const dashed = name.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)
  return Object.keys(vnodeProps).some(
    (key) =>
      key === name || key === dashed || key === `onUpdate:${name}` || key === `onUpdate:${dashed}`,
  )
}
watch(
  currentPathInfo,
  (info) => {
    if (!info || isModelBound('expandedKeys')) return
    const ancestors = info.ancestors.map((ancestor) => ancestor.value)
    const missing = ancestors.filter((value) => !expandedValues.value.includes(value))
    if (missing.length) expandedKeysModel.value = [...expandedValues.value, ...missing]
  },
  { immediate: true },
)
function toggleBranch(item: NavigationSidebarBranch): void {
  const next = expandedValues.value.includes(item.value)
    ? expandedValues.value.filter((value) => value !== item.value)
    : [...expandedValues.value, item.value]
  expandedKeysModel.value = next
  emit('toggle', item, next.includes(item.value))
}
function selectionEvent(
  type: 'input' | 'change',
  item: NavigationSidebarDestination,
  target: EventTarget,
): void {
  const event = new Event(type, { bubbles: true })
  target.dispatchEvent(event)
  if (type === 'input') emit('input', item, event)
  else emit('change', item, event)
}
function activateLeaf(
  item: NavigationSidebarDestination,
  event: MouseEvent,
  target: HTMLElement,
): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  const before = new Event('beforeinput', { bubbles: true, cancelable: true })
  target.dispatchEvent(before)
  emit('beforeinput', item, before)
  if (before.defaultPrevented) {
    event.preventDefault()
    return
  }
  currentModel.value = item.value
  selectionEvent('input', item, target)
  selectionEvent('change', item, target)
  emit('navigate', item, event)
  if (overlayOpen.value) closeOverlay()
}
function activateMenuLeaf(
  item: MenuItem,
  event: CustomEvent<{ item: MenuItem; sourceEvent: MouseEvent }>,
): void {
  const leaf = leafByValue.value.get(item.value)
  if (!leaf) return
  const sourceEvent = event.detail.sourceEvent
  const target =
    sourceEvent.currentTarget instanceof HTMLElement
      ? sourceEvent.currentTarget
      : sourceEvent.target instanceof HTMLElement
        ? sourceEvent.target
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : undefined
  if (target) activateLeaf(leaf, sourceEvent, target)
}

let typeahead = ''
let typeaheadTimer = 0
function visibleControls(): HTMLElement[] {
  return Array.from(
    navRoot.value?.querySelectorAll<HTMLElement>('[data-yam3x-navigation-sidebar-control]') ?? [],
  ).filter((element) => {
    if (element.matches(':disabled')) return false
    if (element.getAttribute('tabindex') === '-1') return false
    if (element.closest('[inert],[aria-hidden="true"]')) return false
    return true
  })
}
function onNavKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return
  const target =
    event.target instanceof HTMLElement
      ? event.target.closest<HTMLElement>('[data-yam3x-navigation-sidebar-control]')
      : null
  if (!target || !navRoot.value?.contains(target)) return
  const controls = visibleControls()
  const index = controls.indexOf(target)
  if (index < 0 || !controls.length) return
  let next: HTMLElement | undefined
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    next =
      controls[(index + (event.key === 'ArrowDown' ? 1 : -1) + controls.length) % controls.length]
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    next = event.key === 'Home' ? controls[0] : controls[controls.length - 1]
  } else if (event.key === ' ' && target instanceof HTMLAnchorElement) {
    event.preventDefault()
    if (target.getAttribute('aria-disabled') !== 'true') target.click()
    return
  } else if (
    event.key.length === 1 &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    event.key !== ' '
  ) {
    typeahead += event.key.toLocaleLowerCase()
    window.clearTimeout(typeaheadTimer)
    typeaheadTimer = window.setTimeout(() => {
      typeahead = ''
    }, 700)
    const ordered = [...controls.slice(index + 1), ...controls.slice(0, index + 1)]
    next = ordered.find((element) =>
      (element.dataset.label || element.textContent || '')
        .trim()
        .toLocaleLowerCase()
        .startsWith(typeahead),
    )
    if (next) event.preventDefault()
  }
  if (!next) return
  next.focus({ preventScroll: true })
  next.scrollIntoView({ block: 'nearest' })
}

let opener: HTMLElement | null = null
let layer: OverlayLayer | undefined
let releaseScrollLock: (() => void) | undefined
function closeOverlay(): void {
  openModel.value = false
}
function restoreOverlayFocus(): void {
  const target = opener
  opener = null
  if (target?.isConnected && !target.closest('[hidden],[inert],[aria-hidden="true"]')) {
    target.focus({ preventScroll: true })
  }
}
function focusOverlay(): void {
  const controls = visibleControls()
  const current = controls.find((element) => element.getAttribute('aria-current') === 'page')
  const firstLink = controls.find((element) => element.matches('a[href]'))
  const target = current ?? firstLink ?? controls[0] ?? toggleButton.value ?? surface.value
  target?.focus({ preventScroll: true })
}
function onRootKeydown(event: KeyboardEvent): void {
  if (!overlayOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeOverlay()
    return
  }
  if (event.key === 'Tab' && surface.value) trapTabKey(event, surface.value)
}
function onHeaderControl(): void {
  if (isOverlayPresentation.value) {
    closeOverlay()
    return
  }
  collapsedModel.value = !isCollapsedPresentation.value
}

watch(
  overlayOpen,
  async (value, previous) => {
    if (value === previous || previous === undefined) return
    if (value) {
      measure()
      if (
        !opener &&
        document.activeElement instanceof HTMLElement &&
        document.activeElement !== document.body &&
        !root.value?.contains(document.activeElement)
      )
        opener = document.activeElement
      layer = acquireOverlayLayer('dialog', closeOverlay)
      layerZ.value = layer.zIndex
      releaseScrollLock ??= acquirePageScrollLock()
      await nextTick()
      focusOverlay()
    } else {
      layer?.release()
      layer = undefined
      layerZ.value = undefined
      releaseScrollLock?.()
      releaseScrollLock = undefined
      await nextTick()
      restoreOverlayFocus()
    }
  },
  { immediate: true },
)

function focusedPresentationValue(): string | undefined {
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || !root.value?.contains(active)) return undefined
  const item = (
    active.closest<HTMLElement>('[data-yam3x-navigation-sidebar-control]') ?? active
  ).closest<HTMLElement>('.yam3x-navigation-sidebar__item')
  if (!item) return undefined
  let top = item
  let parent = top.parentElement?.closest<HTMLElement>('.yam3x-navigation-sidebar__item')
  while (parent) {
    top = parent
    parent = top.parentElement?.closest<HTMLElement>('.yam3x-navigation-sidebar__item')
  }
  return top.dataset.value
}
watch(resolvedPresentation, async (next, previous) => {
  if (previous === undefined || next === previous) return
  if (next === 'overlay' || previous === 'overlay') return
  const topValue = focusedPresentationValue()
  if (topValue === undefined) return
  await nextTick()
  const topControl = Array.from(
    root.value?.querySelectorAll<HTMLElement>('.yam3x-navigation-sidebar__item[data-depth="0"]') ??
      [],
  )
    .find((item) => item.dataset.value === topValue)
    ?.querySelector<HTMLElement>(
      ':scope > .yam3x-navigation-sidebar__control, :scope > .yam3x-navigation-sidebar__branch-menu .yam3x-navigation-sidebar__control',
    )
  const target =
    topControl && !topControl.closest('[inert],[aria-hidden="true"]')
      ? topControl
      : (toggleButton.value ?? surface.value)
  target?.focus({ preventScroll: true })
})

let observer: ResizeObserver | undefined
let observedParent: HTMLElement | null = null
let resizeFallback = false
let readyFrame = 0
let measureFrame = 0
function measure(): void {
  const parent = root.value?.parentElement
  if (!parent) return
  const rect = parent.getBoundingClientRect()
  availableWidth.value = parent.clientWidth || rect.width
  overlayBounds.value = {
    top: rect.top + parent.clientTop,
    left: rect.left + parent.clientLeft,
    width: parent.clientWidth || rect.width,
    height: parent.clientHeight || rect.height,
  }
}
function scheduleMeasure(): void {
  if (measureFrame) return
  measureFrame = requestAnimationFrame(() => {
    measureFrame = 0
    measure()
  })
}
function onOverlayViewportChange(event?: Event): void {
  if (!isOverlayPresentation.value) return
  if (
    event?.type === 'scroll' &&
    event.target instanceof Node &&
    root.value?.contains(event.target)
  ) {
    return
  }
  scheduleMeasure()
}
function onResizeWindow(): void {
  measure()
}
onMounted(() => {
  measure()
  observedParent = root.value?.parentElement ?? null
  if (observedParent) {
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(observedParent)
    } else {
      resizeFallback = true
      window.addEventListener('resize', onResizeWindow)
    }
  }
  window.addEventListener('scroll', onOverlayViewportChange, true)
  window.addEventListener('resize', onOverlayViewportChange)
  measured.value = true
  readyFrame = requestAnimationFrame(() => {
    ready.value = true
  })
})
onBeforeUnmount(() => {
  observer?.disconnect()
  if (resizeFallback) window.removeEventListener('resize', onResizeWindow)
  window.removeEventListener('scroll', onOverlayViewportChange, true)
  window.removeEventListener('resize', onOverlayViewportChange)
  window.clearTimeout(typeaheadTimer)
  cancelAnimationFrame(readyFrame)
  cancelAnimationFrame(measureFrame)
  cancelAnimationFrame(instantFrame)
  layer?.release()
  layer = undefined
  releaseScrollLock?.()
  releaseScrollLock = undefined
})

provide(navigationSidebarContextKey, {
  currentValue,
  currentPath,
  indicatorValue,
  collapsed: isCollapsedPresentation,
  isExpanded,
  toggleBranch,
  activateLeaf,
  activateMenuLeaf,
})
</script>

<template>
  <div
    ref="root"
    class="yam3x-navigation-sidebar"
    :style="rootStyle"
    :class="{
      'yam3x-navigation-sidebar--collapsed': isCollapsedPresentation,
      'yam3x-navigation-sidebar--overlay': isOverlayPresentation,
      'yam3x-navigation-sidebar--overlay-open': overlayOpen,
      'yam3x-navigation-sidebar--instant': instantWidth,
      'yam3x-navigation-sidebar--ready': ready,
      'yam3x-navigation-sidebar--divider': divider,
    }"
    @keydown="onRootKeydown"
  >
    <div
      v-if="isOverlayPresentation"
      class="yam3x-navigation-sidebar__scrim"
      aria-hidden="true"
      @click="closeOverlay"
    />
    <div
      ref="surface"
      class="yam3x-navigation-sidebar__surface"
      :role="overlayOpen ? 'dialog' : undefined"
      :aria-modal="overlayOpen ? 'true' : undefined"
      :aria-label="overlayOpen ? label : undefined"
      :inert="isOverlayPresentation && !overlayOpen ? true : undefined"
      :aria-hidden="isOverlayPresentation && !overlayOpen ? 'true' : undefined"
      tabindex="-1"
    >
      <header
        v-if="$slots.header || showHeaderControl"
        class="yam3x-navigation-sidebar__header"
      >
        <div
          v-if="$slots.header"
          class="yam3x-navigation-sidebar__header-content"
        >
          <slot
            name="header"
            :expanded="isExpandedPresentation"
            :collapsed="isCollapsedPresentation"
            :overlay="isOverlayPresentation"
          />
        </div>
        <button
          v-if="showHeaderControl"
          ref="toggleButton"
          type="button"
          class="yam3x-navigation-sidebar__toggle"
          :class="{
            'yam3x-navigation-sidebar__toggle--collapse': isExpandedPresentation,
          }"
          :aria-label="headerControlLabel"
          :title="headerControlLabel"
          :aria-expanded="isOverlayPresentation ? undefined : isExpandedPresentation"
          :aria-controls="isOverlayPresentation ? undefined : navId"
          @click="onHeaderControl"
        >
          <Icon
            v-if="isOverlayPresentation"
            name="close"
          />
          <Icon
            v-else-if="isCollapsedPresentation"
            name="menu"
          />
          <Icon
            v-else
            name="menu_open"
          />
        </button>
      </header>
      <nav
        :id="navId"
        ref="navRoot"
        class="yam3x-navigation-sidebar__nav"
        :aria-label="label"
        @keydown="onNavKeydown"
      >
        <ul class="yam3x-navigation-sidebar__list">
          <NavigationSidebarNode
            v-for="item in items"
            :key="item.value"
            :item="item"
            :depth="0"
            :presentation="resolvedPresentation"
            :parent-disabled="false"
          >
            <template
              v-if="$slots.icon"
              #icon="scope"
              ><slot
                name="icon"
                v-bind="scope"
            /></template>
            <template
              v-if="$slots['selected-icon']"
              #selected-icon="scope"
              ><slot
                name="selected-icon"
                v-bind="scope"
            /></template>
            <template
              v-if="$slots.badge"
              #badge="scope"
              ><slot
                name="badge"
                v-bind="scope"
            /></template>
          </NavigationSidebarNode>
        </ul>
      </nav>
      <footer
        v-if="$slots.footer"
        class="yam3x-navigation-sidebar__footer"
      >
        <slot
          name="footer"
          :expanded="isExpandedPresentation"
          :collapsed="isCollapsedPresentation"
          :overlay="isOverlayPresentation"
        />
      </footer>
    </div>
  </div>
</template>
