import type { MenuItem } from '../menu/menu.types'
import type {
  NavigationSidebarBranch,
  NavigationSidebarDestination,
  NavigationSidebarDivider,
  NavigationSidebarItem,
  NavigationSidebarSection,
} from './navigation-sidebar.types'

export interface NavigationSidebarLeafPath {
  leaf: NavigationSidebarDestination
  ancestors: NavigationSidebarBranch[]
}

export function isNavigationSidebarSection(
  item: NavigationSidebarItem,
): item is NavigationSidebarSection {
  return item.type === 'section'
}

export function isNavigationSidebarDivider(
  item: NavigationSidebarItem,
): item is NavigationSidebarDivider {
  return item.type === 'divider'
}

export function isNavigationSidebarBranch(
  item: NavigationSidebarItem,
): item is NavigationSidebarBranch {
  if (isNavigationSidebarSection(item) || isNavigationSidebarDivider(item)) return false
  return 'children' in item && Array.isArray(item.children)
}

export function isNavigationSidebarDestination(
  item: NavigationSidebarItem,
): item is NavigationSidebarDestination {
  return (
    !isNavigationSidebarSection(item) &&
    !isNavigationSidebarDivider(item) &&
    !isNavigationSidebarBranch(item)
  )
}

export function validateNavigationSidebarItems(
  items: NavigationSidebarItem[],
  values = new Set<string>(),
): void {
  for (const item of items) {
    if (!item.value) throw new Error('NavigationSidebar items require a unique value.')
    if (values.has(item.value)) {
      throw new Error(`NavigationSidebar value "${item.value}" is duplicated.`)
    }
    values.add(item.value)
    if (isNavigationSidebarDivider(item)) continue
    if (isNavigationSidebarSection(item)) {
      validateNavigationSidebarItems(item.items, values)
      continue
    }
    if (isNavigationSidebarBranch(item)) {
      if (item.href !== undefined)
        throw new Error('NavigationSidebar branches cannot have an href.')
      if (!item.children.length)
        throw new Error('NavigationSidebar branches require at least one child.')
      validateNavigationSidebarItems(item.children, values)
      continue
    }
    if (typeof item.href !== 'string' || !item.href)
      throw new Error('NavigationSidebar destinations require an href.')
  }
}

export function findNavigationSidebarLeaf(
  items: NavigationSidebarItem[],
  value: string,
  ancestors: NavigationSidebarBranch[] = [],
): NavigationSidebarLeafPath | undefined {
  for (const item of items) {
    if (isNavigationSidebarDivider(item)) continue
    if (isNavigationSidebarSection(item)) {
      const found = findNavigationSidebarLeaf(item.items, value, ancestors)
      if (found) return found
      continue
    }
    if (isNavigationSidebarBranch(item)) {
      const found = findNavigationSidebarLeaf(item.children, value, [...ancestors, item])
      if (found) return found
      continue
    }
    if (item.value === value) return { leaf: item, ancestors }
  }
  return undefined
}

export function collectNavigationSidebarLeaves(
  items: NavigationSidebarItem[],
  leaves = new Map<string, NavigationSidebarDestination>(),
): Map<string, NavigationSidebarDestination> {
  for (const item of items) {
    if (isNavigationSidebarDivider(item)) continue
    if (isNavigationSidebarSection(item)) {
      collectNavigationSidebarLeaves(item.items, leaves)
      continue
    }
    if (isNavigationSidebarBranch(item)) {
      collectNavigationSidebarLeaves(item.children, leaves)
      continue
    }
    leaves.set(item.value, item)
  }
  return leaves
}

export function abbreviateNavigationSidebarBadge(value: string | number): string {
  const text = String(value)
  if (text.length <= 4) return text
  return /^\d+$/.test(text) ? '999+' : `${text.slice(0, 3)}+`
}

export function navigationSidebarBadgeLabel(item: {
  badge?: string | number
  badgeLabel?: string
}): string | undefined {
  if (item.badgeLabel) return item.badgeLabel
  return item.badge === undefined ? undefined : abbreviateNavigationSidebarBadge(item.badge)
}

export function navigationSidebarMenuItems(
  items: NavigationSidebarItem[],
  parentDisabled = false,
  currentValue?: string,
): MenuItem[] {
  const result: MenuItem[] = []
  for (const item of items) {
    if (isNavigationSidebarDivider(item)) {
      result.push({ type: 'divider', value: item.value })
      continue
    }
    if (isNavigationSidebarSection(item)) {
      result.push({ type: 'label', value: `${item.value}-label`, label: item.label })
      result.push(...navigationSidebarMenuItems(item.items, parentDisabled, currentValue))
      continue
    }
    const disabled = parentDisabled || Boolean(item.disabled || item.disabledInteractive)
    const badgeLabel = navigationSidebarBadgeLabel(item)
    if (isNavigationSidebarBranch(item)) {
      result.push({
        type: 'submenu',
        value: item.value,
        label: item.label,
        items: navigationSidebarMenuItems(item.children, disabled, currentValue),
        disabled,
        ariaLabel: item.ariaLabel,
        ...(item.badge !== undefined
          ? { badge: abbreviateNavigationSidebarBadge(item.badge) }
          : {}),
        ...(badgeLabel ? { badgeLabel } : {}),
      })
      continue
    }
    result.push({
      type: 'item',
      value: item.value,
      label: item.label,
      href: item.href,
      target: item.target,
      rel: item.rel,
      download: item.download,
      disabled,
      ariaLabel: item.ariaLabel,
      ...(item.value === currentValue ? { ariaCurrent: 'page' as const } : {}),
      ...(item.badge !== undefined ? { badge: abbreviateNavigationSidebarBadge(item.badge) } : {}),
      ...(badgeLabel ? { badgeLabel } : {}),
    })
  }
  return result
}
