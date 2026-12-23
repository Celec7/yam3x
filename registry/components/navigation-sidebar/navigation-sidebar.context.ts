import type { ComputedRef, InjectionKey } from 'vue'
import type { MenuItem } from '../menu/menu.types'
import type {
  NavigationSidebarBranch,
  NavigationSidebarDestination,
} from './navigation-sidebar.types'

export interface NavigationSidebarContext {
  currentValue: ComputedRef<string>
  currentPath: ComputedRef<ReadonlySet<string>>
  indicatorValue: ComputedRef<string | undefined>
  collapsed: ComputedRef<boolean>
  isExpanded: (value: string) => boolean
  toggleBranch: (item: NavigationSidebarBranch) => void
  activateLeaf: (item: NavigationSidebarDestination, event: MouseEvent, target: HTMLElement) => void
  activateMenuLeaf: (
    item: MenuItem,
    event: CustomEvent<{ item: MenuItem; sourceEvent: MouseEvent }>,
  ) => void
}

export const navigationSidebarContextKey: InjectionKey<NavigationSidebarContext> = Symbol(
  'yam3x-navigation-sidebar-context',
)
