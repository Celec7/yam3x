<script setup lang="ts">
import { computed, inject, ref, useId, useSlots, watch } from 'vue'
import type { CSSProperties } from 'vue'
import { vRipple } from '../_shared/ripple'
import Icon from '../icon/icon.vue'
import Menu from '../menu/menu.vue'
import type { MenuItem } from '../menu/menu.types'
import type { NavigationSidebarContext } from './navigation-sidebar.context'
import { navigationSidebarContextKey } from './navigation-sidebar.context'
import type {
  NavigationSidebarBranch,
  NavigationSidebarDestination,
  NavigationSidebarItem,
  NavigationSidebarMode,
} from './navigation-sidebar.types'
import {
  abbreviateNavigationSidebarBadge,
  isNavigationSidebarBranch,
  isNavigationSidebarDestination,
  isNavigationSidebarDivider,
  isNavigationSidebarSection,
  navigationSidebarMenuItems,
} from './navigation-sidebar.utils'

defineOptions({ name: 'NavigationSidebarNode' })
const props = defineProps<{
  item: NavigationSidebarItem
  depth: number
  presentation: Exclude<NavigationSidebarMode, 'auto'>
  parentDisabled: boolean
}>()
defineSlots<{
  icon?(props: { item: NavigationSidebarItem; selected: boolean; depth: number }): unknown
  'selected-icon'?(props: { item: NavigationSidebarItem; depth: number }): unknown
  badge?(props: { item: NavigationSidebarItem; selected: boolean; text: string }): unknown
}>()
const slots = useSlots()
const injected = inject(navigationSidebarContextKey)
if (!injected) throw new Error('NavigationSidebarNode must be used inside NavigationSidebar.')
const ctx: NavigationSidebarContext = injected

const nodeId = `yam3x-navigation-sidebar-node-${useId()}`
const controlId = `${nodeId}-control`
const childrenId = `${nodeId}-children`
const badgeId = `${nodeId}-badge`
const ownControl = ref<HTMLElement | null>(null)
const childrenMotion = ref<HTMLElement | null>(null)

const section = computed(() => (isNavigationSidebarSection(props.item) ? props.item : null))
const divider = computed(() => (isNavigationSidebarDivider(props.item) ? props.item : null))
const branch = computed(() => (isNavigationSidebarBranch(props.item) ? props.item : null))
const leaf = computed(() => (isNavigationSidebarDestination(props.item) ? props.item : null))
const payload = computed<NavigationSidebarDestination | NavigationSidebarBranch | null>(
  () => leaf.value ?? branch.value,
)
const isCollapsedRail = computed(() => props.presentation === 'collapsed')
const blocked = computed(
  () =>
    props.parentDisabled || Boolean(payload.value?.disabled || payload.value?.disabledInteractive),
)
const interactiveDisabled = computed(
  () => !props.parentDisabled && Boolean(payload.value?.disabledInteractive),
)
const current = computed(() => Boolean(leaf.value && ctx.currentValue.value === props.item.value))
const indicator = computed(
  () => Boolean(leaf.value || branch.value) && ctx.indicatorValue.value === props.item.value,
)
const currentPath = computed(
  () => Boolean(branch.value) && ctx.currentPath.value.has(props.item.value) && !indicator.value,
)
const expanded = computed(() => Boolean(branch.value && ctx.isExpanded(props.item.value)))
const showIcon = computed(
  () => Boolean(slots.icon) || (indicator.value && Boolean(slots['selected-icon'])),
)
const hasBadge = computed(() => payload.value?.badge !== undefined || Boolean(slots.badge))
const badgeText = computed(() => {
  const value = payload.value?.badge
  return value === undefined ? '' : abbreviateNavigationSidebarBadge(value)
})
const badgeDescription = computed(() => {
  if (payload.value?.badgeLabel) return payload.value.badgeLabel
  return hasBadge.value && badgeText.value ? badgeText.value : undefined
})
const labelText = computed(() => payload.value?.label ?? '')
const depthStyle = computed(
  () => ({ '--_yam3x-navigation-sidebar-depth': String(props.depth) }) as CSSProperties,
)
const menuItems = computed<MenuItem[]>(() =>
  branch.value
    ? navigationSidebarMenuItems(branch.value.children, blocked.value, ctx.currentValue.value)
    : [],
)
const controlTabindex = computed<number | undefined>(() => {
  if (branch.value) {
    if (blocked.value && !interactiveDisabled.value) return undefined
    if (interactiveDisabled.value) return 0
    return undefined
  }
  if (leaf.value) {
    if (!blocked.value) return undefined
    return interactiveDisabled.value ? 0 : -1
  }
  return undefined
})
const controlDisabled = computed(() =>
  branch.value && blocked.value && !interactiveDisabled.value ? true : undefined,
)
const controlRole = computed(() => (leaf.value && blocked.value ? 'link' : undefined))
const hrefAttr = computed(() => (leaf.value && !blocked.value ? leaf.value.href : undefined))
const targetAttr = computed(() => (leaf.value && !blocked.value ? leaf.value.target : undefined))
const relAttr = computed(() => (leaf.value && !blocked.value ? leaf.value.rel : undefined))
const downloadAttr = computed(() =>
  leaf.value && !blocked.value && leaf.value.download !== false ? leaf.value.download : undefined,
)

function isHandler<T extends Event>(value: unknown): value is (event: T) => void {
  return typeof value === 'function'
}
function collapsedBranchTriggerProps(triggerProps: Record<string, unknown>) {
  const originalClick = triggerProps.onClick
  const originalKeydown = triggerProps.onKeydown
  return {
    ...triggerProps,
    'aria-label': branch.value?.ariaLabel ?? branch.value?.label,
    onClick: (event: MouseEvent) => {
      if (blocked.value) {
        event.preventDefault()
        return
      }
      if (isHandler<MouseEvent>(originalClick)) originalClick(event)
    },
    onKeydown: (event: KeyboardEvent) => {
      if (blocked.value) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') event.preventDefault()
        return
      }
      if (isHandler<KeyboardEvent>(originalKeydown)) originalKeydown(event)
    },
  }
}
function onMenuSelect(
  item: MenuItem,
  event: CustomEvent<{ item: MenuItem; sourceEvent: MouseEvent }>,
) {
  ctx.activateMenuLeaf(item, event)
}
function onControlClick(event: MouseEvent) {
  if (branch.value) {
    event.preventDefault()
    if (blocked.value) return
    ctx.toggleBranch(branch.value)
    return
  }
  if (!leaf.value) return
  if (blocked.value) {
    event.preventDefault()
    event.stopPropagation()
    return
  }
  const target = event.currentTarget
  if (target instanceof HTMLElement) ctx.activateLeaf(leaf.value, event, target)
}
function onControlKeydown(event: KeyboardEvent) {
  const target = event.currentTarget
  if (!(target instanceof HTMLElement) || blocked.value) return
  const rtl = getComputedStyle(target).direction === 'rtl'
  const expandKey = rtl ? 'ArrowLeft' : 'ArrowRight'
  const collapseKey = rtl ? 'ArrowRight' : 'ArrowLeft'
  if (branch.value && !isCollapsedRail.value) {
    if (event.key === expandKey && !expanded.value) {
      event.preventDefault()
      event.stopPropagation()
      ctx.toggleBranch(branch.value)
      return
    }
    if (event.key === collapseKey && expanded.value) {
      event.preventDefault()
      event.stopPropagation()
      ctx.toggleBranch(branch.value)
      return
    }
  }
  if (event.key !== collapseKey) return
  const ownItem = target.closest<HTMLElement>('.yam3x-navigation-sidebar__item')
  const parentItem = ownItem?.parentElement?.closest<HTMLElement>('.yam3x-navigation-sidebar__item')
  const parentControl = parentItem?.querySelector<HTMLElement>(
    ':scope > .yam3x-navigation-sidebar__control, :scope > .yam3x-navigation-sidebar__branch-menu .yam3x-navigation-sidebar__control',
  )
  if (!parentControl) return
  event.preventDefault()
  event.stopPropagation()
  parentControl.focus({ preventScroll: true })
}
watch(expanded, (value) => {
  if (value || isCollapsedRail.value) return
  if (childrenMotion.value?.contains(document.activeElement)) {
    ownControl.value?.focus({ preventScroll: true })
  }
})
</script>

<template>
  <li
    v-if="divider"
    class="yam3x-navigation-sidebar__divider"
    role="presentation"
  >
    <hr aria-hidden="true" />
  </li>
  <li
    v-else-if="section"
    class="yam3x-navigation-sidebar__section"
    role="group"
    :aria-labelledby="`${nodeId}-section-label`"
  >
    <span
      :id="`${nodeId}-section-label`"
      class="yam3x-navigation-sidebar__section-label"
      >{{ section.label }}</span
    >
    <ul class="yam3x-navigation-sidebar__list yam3x-navigation-sidebar__section-list">
      <NavigationSidebarNode
        v-for="child in section.items"
        :key="child.value"
        :item="child"
        :depth="depth"
        :presentation="presentation"
        :parent-disabled="parentDisabled"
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
  </li>
  <li
    v-else
    class="yam3x-navigation-sidebar__item"
    :class="{
      'yam3x-navigation-sidebar__item--indicator': indicator,
      'yam3x-navigation-sidebar__item--current-path': currentPath,
      'yam3x-navigation-sidebar__item--expanded': Boolean(branch && expanded),
      'yam3x-navigation-sidebar__item--disabled': blocked,
    }"
    :data-depth="depth"
    :data-value="item.value"
    :style="depthStyle"
  >
    <Menu
      v-if="branch && isCollapsedRail"
      class="yam3x-navigation-sidebar__branch-menu"
      :items="menuItems"
      :label="branch.label"
      @select="onMenuSelect"
    >
      <template #trigger="{ triggerProps }">
        <button
          ref="ownControl"
          v-ripple
          v-bind="collapsedBranchTriggerProps(triggerProps)"
          class="yam3x-navigation-sidebar__control yam3x-navigation-sidebar__control--branch"
          data-yam3x-navigation-sidebar-control
          data-yam3x-ripple
          data-yam3x-ripple-target=".yam3x-navigation-sidebar__indicator"
          data-yam3x-ripple-container-target=".yam3x-navigation-sidebar__indicator"
          :data-label="branch.label"
          :data-value="branch.value"
          :aria-disabled="blocked || undefined"
          :aria-describedby="badgeDescription ? badgeId : undefined"
          :disabled="controlDisabled"
        >
          <span
            class="yam3x-navigation-sidebar__indicator"
            aria-hidden="true"
          />
          <span
            v-if="showIcon || hasBadge"
            class="yam3x-navigation-sidebar__icon"
            aria-hidden="true"
          >
            <slot
              v-if="indicator && $slots['selected-icon']"
              name="selected-icon"
              :item="item"
              :depth="depth"
            />
            <slot
              v-else-if="$slots.icon"
              name="icon"
              :item="item"
              :selected="indicator"
              :depth="depth"
            />
            <span
              v-if="hasBadge"
              class="yam3x-navigation-sidebar__badge"
              ><slot
                name="badge"
                :item="item"
                :selected="indicator"
                :text="badgeText"
                >{{ badgeText }}</slot
              ></span
            >
          </span>
          <span class="yam3x-navigation-sidebar__label">{{ labelText }}</span>
        </button>
      </template>
    </Menu>
    <component
      :is="leaf ? 'a' : 'button'"
      v-else
      :id="controlId"
      ref="ownControl"
      v-ripple
      class="yam3x-navigation-sidebar__control"
      :class="{ 'yam3x-navigation-sidebar__control--branch': Boolean(branch) }"
      data-yam3x-navigation-sidebar-control
      data-yam3x-ripple
      data-yam3x-ripple-target=".yam3x-navigation-sidebar__indicator"
      data-yam3x-ripple-container-target=".yam3x-navigation-sidebar__indicator"
      :data-label="labelText"
      :data-value="item.value"
      :type="branch ? 'button' : undefined"
      :href="hrefAttr"
      :target="targetAttr"
      :rel="relAttr"
      :download="downloadAttr"
      :role="controlRole"
      :aria-current="current ? 'page' : undefined"
      :aria-disabled="blocked || undefined"
      :aria-expanded="branch && !isCollapsedRail ? expanded : undefined"
      :aria-controls="branch && !isCollapsedRail ? childrenId : undefined"
      :aria-label="leaf ? leaf.ariaLabel : branch?.ariaLabel"
      :aria-describedby="badgeDescription ? badgeId : undefined"
      :disabled="controlDisabled"
      :tabindex="controlTabindex"
      @click="onControlClick"
      @keydown="onControlKeydown"
    >
      <span
        class="yam3x-navigation-sidebar__indicator"
        aria-hidden="true"
      />
      <span
        v-if="showIcon || (isCollapsedRail && hasBadge)"
        class="yam3x-navigation-sidebar__icon"
        aria-hidden="true"
      >
        <slot
          v-if="indicator && $slots['selected-icon']"
          name="selected-icon"
          :item="item"
          :depth="depth"
        />
        <slot
          v-else-if="$slots.icon"
          name="icon"
          :item="item"
          :selected="indicator"
          :depth="depth"
        />
        <span
          v-if="isCollapsedRail && hasBadge"
          class="yam3x-navigation-sidebar__badge"
          ><slot
            name="badge"
            :item="item"
            :selected="indicator"
            :text="badgeText"
            >{{ badgeText }}</slot
          ></span
        >
      </span>
      <span class="yam3x-navigation-sidebar__label">{{ labelText }}</span>
      <span
        v-if="!isCollapsedRail && hasBadge"
        class="yam3x-navigation-sidebar__badge"
        aria-hidden="true"
        ><slot
          name="badge"
          :item="item"
          :selected="indicator"
          :text="badgeText"
          >{{ badgeText }}</slot
        ></span
      >
      <span
        v-if="branch && !isCollapsedRail"
        class="yam3x-navigation-sidebar__chevron"
        aria-hidden="true"
        ><Icon name="expand_more"
      /></span>
    </component>
    <div
      v-if="branch && !isCollapsedRail"
      :id="childrenId"
      ref="childrenMotion"
      class="yam3x-navigation-sidebar__children-motion"
      :class="{ 'yam3x-navigation-sidebar__children-motion--open': expanded }"
      :aria-hidden="!expanded || undefined"
      :inert="!expanded || undefined"
    >
      <ul class="yam3x-navigation-sidebar__list yam3x-navigation-sidebar__children">
        <NavigationSidebarNode
          v-for="child in branch.children"
          :key="child.value"
          :item="child"
          :depth="depth + 1"
          :presentation="presentation"
          :parent-disabled="blocked"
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
    </div>
    <span
      v-if="badgeDescription"
      :id="badgeId"
      class="yam3x-navigation-sidebar__sr-only"
      >{{ badgeDescription }}</span
    >
  </li>
</template>
