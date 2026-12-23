export type NavigationSidebarMode = 'auto' | 'expanded' | 'collapsed' | 'overlay'

export interface NavigationSidebarDestination {
  type?: 'item'
  value: string
  label: string
  href: string
  children?: never
  items?: never
  ariaLabel?: string
  disabled?: boolean
  disabledInteractive?: boolean
  badge?: string | number
  badgeLabel?: string
  target?: string
  rel?: string
  download?: boolean | string
}

export interface NavigationSidebarBranch {
  type?: 'branch'
  value: string
  label: string
  href?: never
  children: NavigationSidebarItem[]
  items?: never
  ariaLabel?: string
  disabled?: boolean
  disabledInteractive?: boolean
  badge?: string | number
  badgeLabel?: string
}

export interface NavigationSidebarSection {
  type: 'section'
  value: string
  label: string
  href?: never
  children?: never
  items: NavigationSidebarItem[]
}

export interface NavigationSidebarDivider {
  type: 'divider'
  value: string
  label?: never
  href?: never
  children?: never
  items?: never
}

export type NavigationSidebarItem =
  | NavigationSidebarDestination
  | NavigationSidebarBranch
  | NavigationSidebarSection
  | NavigationSidebarDivider
