import { defineComponent, nextTick, ref } from 'vue'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  NavigationSidebar,
  type NavigationSidebarItem,
} from '@registry/components/navigation-sidebar'
import { navigationSidebarMenuItems } from '@registry/components/navigation-sidebar/navigation-sidebar.utils'

enableAutoUnmount(afterEach)

let resizeCallbacks: Array<() => void> = []
let mockWidth = 900
class MockResizeObserver {
  constructor(callback: () => void) {
    resizeCallbacks.push(callback)
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

function triggerResize() {
  for (const callback of resizeCallbacks) callback()
}

function rect(width: number): DOMRect {
  return {
    width,
    height: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  }
}

function createItems(): NavigationSidebarItem[] {
  return [
    {
      type: 'section',
      value: 'workspace',
      label: 'Workspace',
      items: [
        { value: 'overview', label: 'Overview', href: '#overview' },
        {
          value: 'reports',
          label: 'Reports',
          children: [
            { value: 'traffic', label: 'Traffic', href: '#traffic' },
            {
              value: 'retention',
              label: 'Retention',
              href: '#retention',
              badge: 12345,
              badgeLabel: '12,345 visits',
            },
          ],
        },
      ],
    },
    { type: 'divider', value: 'divider' },
    {
      type: 'section',
      value: 'operations',
      label: 'Operations',
      items: [
        { value: 'approvals', label: 'Approvals', href: '#approvals', disabled: true },
        {
          value: 'audit',
          label: 'Audit log',
          href: '#audit',
          disabledInteractive: true,
        },
      ],
    },
  ]
}

function mountSidebar(overrides: Record<string, unknown> = {}, hostWidth = 900) {
  const host = document.createElement('div')
  document.body.append(host)
  mockWidth = hostWidth
  const wrapper = mount(NavigationSidebar, {
    attachTo: host,
    props: {
      label: 'Admin navigation',
      items: createItems(),
      mode: 'expanded',
      ...overrides,
    },
  })
  return {
    wrapper,
    host,
    setWidth(next: number) {
      mockWidth = next
      triggerResize()
    },
  }
}

function branchButton(wrapper: VueWrapper, name: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text().startsWith(name))
  if (!button) throw new Error(`Missing branch button ${name}`)
  return button
}

function linkByText(wrapper: VueWrapper, name: string) {
  const link = wrapper.findAll('a').find((candidate) => candidate.text().startsWith(name))
  if (!link) throw new Error(`Missing link ${name}`)
  return link
}

beforeEach(() => {
  resizeCallbacks = []
  mockWidth = 900
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect(mockWidth))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  document.body.style.overflow = ''
  document.documentElement.style.overflow = ''
  document.body.style.paddingRight = ''
  document.documentElement.style.paddingRight = ''
})

describe('NavigationSidebar', () => {
  it('marks the current leaf, auto-expands ancestors, and renders groups, dividers, and badges', async () => {
    // navigation-sidebar.geometry.expanded
    // navigation-sidebar.state.indicator
    const { wrapper } = mountSidebar({ modelValue: 'traffic' })
    await nextTick()

    expect(wrapper.get('nav').attributes('aria-label')).toBe('Admin navigation')
    const reports = branchButton(wrapper, 'Reports')
    expect(reports.attributes('aria-expanded')).toBe('true')
    const traffic = linkByText(wrapper, 'Traffic')
    expect(traffic.attributes('aria-current')).toBe('page')
    expect(traffic.element.closest('li')?.className).toContain(
      'yam3x-navigation-sidebar__item--indicator',
    )
    expect(reports.element.closest('li')?.className).toContain(
      'yam3x-navigation-sidebar__item--current-path',
    )
    expect(reports.element.closest('li')?.className).not.toContain(
      'yam3x-navigation-sidebar__item--indicator',
    )

    const groups = wrapper.findAll('[role="group"]')
    expect(groups).toHaveLength(2)
    expect(wrapper.get(`#${groups[0]!.attributes('aria-labelledby')}`).text()).toBe('Workspace')
    expect(wrapper.find('[role="presentation"] hr').exists()).toBe(true)
    const retention = linkByText(wrapper, 'Retention')
    const describedBy = retention.attributes('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(wrapper.get(`#${describedBy}`).text()).toBe('12,345 visits')
    expect(retention.get('.yam3x-navigation-sidebar__badge').text()).toBe('999+')
  })

  it('moves the selection indicator to the branch when collapsed and recovers nested focus', async () => {
    // navigation-sidebar.state.indicator
    // navigation-sidebar.focus.recovery
    const { wrapper } = mountSidebar({ modelValue: 'traffic' })
    await nextTick()
    const reports = branchButton(wrapper, 'Reports')
    const traffic = linkByText(wrapper, 'Traffic')
    const trafficElement = traffic.element as HTMLElement
    trafficElement.focus()
    expect(document.activeElement).toBe(trafficElement)

    await reports.trigger('click')
    await nextTick()

    expect(reports.attributes('aria-expanded')).toBe('false')
    const childrenMotion = wrapper.get('.yam3x-navigation-sidebar__children-motion')
    expect(childrenMotion.attributes('aria-hidden')).toBe('true')
    expect(childrenMotion.attributes('inert')).toBe('')
    expect(reports.element.closest('li')?.className).toContain(
      'yam3x-navigation-sidebar__item--indicator',
    )
    expect(traffic.element.closest('li')?.className).not.toContain(
      'yam3x-navigation-sidebar__item--indicator',
    )
    expect(document.activeElement).toBe(reports.element)
    expect(wrapper.emitted('toggle')?.[0]?.[1]).toBe(false)

    await reports.trigger('click')
    await nextTick()
    expect(reports.attributes('aria-expanded')).toBe('true')
    expect(childrenMotion.attributes('aria-hidden')).toBeUndefined()
    expect(childrenMotion.attributes('inert')).toBeUndefined()
    expect(traffic.element.closest('li')?.className).toContain(
      'yam3x-navigation-sidebar__item--indicator',
    )
  })

  it('emits the selection sequence and honors cancellable beforeinput and modifier clicks', async () => {
    // navigation-sidebar.selection.events
    const { wrapper } = mountSidebar({ modelValue: 'overview' })
    await nextTick()
    const traffic = linkByText(wrapper, 'Traffic')

    await traffic.trigger('click', { button: 0 })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['traffic'])
    expect(wrapper.emitted('beforeinput')).toHaveLength(1)
    expect(wrapper.emitted('input')).toHaveLength(1)
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('navigate')).toHaveLength(1)
    await nextTick()
    expect(traffic.attributes('aria-current')).toBe('page')

    const { wrapper: cancelled } = mountSidebar({ modelValue: 'overview' })
    await nextTick()
    const retention = linkByText(cancelled, 'Retention')
    const trafficAgain = linkByText(cancelled, 'Traffic')
    trafficAgain.element.addEventListener('beforeinput', (event) => event.preventDefault())
    await trafficAgain.trigger('click', { button: 0 })
    expect(cancelled.emitted('update:modelValue')).toBeUndefined()
    expect(cancelled.emitted('navigate')).toBeUndefined()
    expect(linkByText(cancelled, 'Overview').attributes('aria-current')).toBe('page')
    expect(retention).toBeTruthy()

    const { wrapper: modified } = mountSidebar({ modelValue: 'overview' })
    await nextTick()
    await linkByText(modified, 'Traffic').trigger('click', {
      button: 0,
      metaKey: true,
    })
    expect(modified.emitted('update:modelValue')).toBeUndefined()
    expect(modified.emitted('navigate')).toBeUndefined()
  })

  it('blocks disabled destinations and keeps interactive-disabled destinations discoverable', async () => {
    // navigation-sidebar.selection.events
    const { wrapper } = mountSidebar({ modelValue: 'overview' })
    await nextTick()
    const approvals = linkByText(wrapper, 'Approvals')
    expect(approvals.attributes('aria-disabled')).toBe('true')
    expect(approvals.attributes('href')).toBeUndefined()
    expect(approvals.attributes('role')).toBe('link')
    expect(approvals.attributes('tabindex')).toBe('-1')

    const audit = linkByText(wrapper, 'Audit log')
    expect(audit.attributes('aria-disabled')).toBe('true')
    expect(audit.attributes('href')).toBeUndefined()
    expect(audit.attributes('role')).toBe('link')
    expect(audit.attributes('tabindex')).toBe('0')

    ;(audit.element as HTMLElement).focus()
    await audit.trigger('click', { button: 0 })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('navigate')).toBeUndefined()

    const overview = linkByText(wrapper, 'Overview')
    const reports = branchButton(wrapper, 'Reports')
    ;(overview.element as HTMLElement).focus()
    await overview.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(reports.element)
    await reports.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(audit.element)
    await audit.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(reports.element)
    await reports.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(audit.element)
    await audit.trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(overview.element)
    await overview.trigger('keydown', { key: 'r' })
    expect(document.activeElement).toBe(reports.element)
  })

  it('supports disclosure keyboard arrows, typeahead, and Space link activation', async () => {
    // navigation-sidebar.keyboard.navigation
    const { wrapper } = mountSidebar({ modelValue: 'overview' })
    await nextTick()
    const reports = branchButton(wrapper, 'Reports')
    ;(reports.element as HTMLElement).focus()
    await reports.trigger('keydown', { key: 'ArrowRight' })
    expect(reports.attributes('aria-expanded')).toBe('true')
    await reports.trigger('keydown', { key: 'ArrowLeft' })
    expect(reports.attributes('aria-expanded')).toBe('false')

    const overview = linkByText(wrapper, 'Overview')
    ;(overview.element as HTMLElement).focus()
    const event = new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true,
    })
    overview.element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.emitted('navigate')).toHaveLength(1)

    await reports.trigger('keydown', { key: 'ArrowRight' })
    await linkByText(wrapper, 'Traffic').trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(reports.element)
  })

  it('keeps controlled expansion and auto-expansion mutually exclusive', async () => {
    // navigation-sidebar.expansion.control
    const { wrapper } = mountSidebar({ modelValue: 'traffic', expandedKeys: [] })
    await nextTick()
    const reports = branchButton(wrapper, 'Reports')
    expect(reports.attributes('aria-expanded')).toBe('false')
    expect(wrapper.emitted('update:expandedKeys')).toBeUndefined()
    expect(reports.element.closest('li')?.className).toContain(
      'yam3x-navigation-sidebar__item--indicator',
    )

    await reports.trigger('click')
    expect(wrapper.emitted('update:expandedKeys')?.[0]).toEqual([['reports']])
    await wrapper.setProps({ expandedKeys: ['reports'] })
    await nextTick()
    expect(reports.attributes('aria-expanded')).toBe('true')
    expect(linkByText(wrapper, 'Traffic').attributes('aria-current')).toBe('page')
    expect(linkByText(wrapper, 'Traffic').element.closest('li')?.className).toContain(
      'yam3x-navigation-sidebar__item--indicator',
    )
  })

  it('resolves auto breakpoints from the containing block and preserves manual desktop state', async () => {
    // navigation-sidebar.adaptive.auto
    // navigation-sidebar.adaptive.state
    const { wrapper, setWidth } = mountSidebar({ mode: 'auto' }, 900)
    await nextTick()
    expect(wrapper.classes()).not.toContain('yam3x-navigation-sidebar--collapsed')
    expect(wrapper.classes()).not.toContain('yam3x-navigation-sidebar--overlay')

    setWidth(720)
    await nextTick()
    expect(wrapper.classes()).toContain('yam3x-navigation-sidebar--collapsed')
    await wrapper.get('button[aria-label="Expand navigation"]').trigger('click')
    await nextTick()
    expect(wrapper.classes()).not.toContain('yam3x-navigation-sidebar--collapsed')
    expect(wrapper.emitted('update:collapsed')?.[0]).toEqual([false])

    setWidth(900)
    await nextTick()
    expect(wrapper.classes()).not.toContain('yam3x-navigation-sidebar--collapsed')

    setWidth(520)
    await nextTick()
    expect(wrapper.classes()).toContain('yam3x-navigation-sidebar--overlay')
    expect(wrapper.classes()).not.toContain('yam3x-navigation-sidebar--overlay-open')
    expect(wrapper.get('.yam3x-navigation-sidebar__surface').attributes('inert')).toBe('')
    expect(wrapper.emitted('update:collapsed')?.[0]).toEqual([false])
  })

  it('shows the collapsed rail with accessible labels and custom control labels', async () => {
    // navigation-sidebar.geometry.collapsed
    const { wrapper } = mountSidebar({
      modelValue: 'traffic',
      mode: 'collapsed',
      collapseLabel: 'Hide menu',
      expandLabel: 'Show menu',
      closeLabel: 'Dismiss menu',
    })
    await nextTick()
    const collapse = wrapper.findAll('.yam3x-navigation-sidebar__section-label')
    expect(collapse.length).toBe(2)
    expect(wrapper.classes()).toContain('yam3x-navigation-sidebar--collapsed')
    expect(branchButton(wrapper, 'Reports').attributes('aria-expanded')).toBe('false')
    const indicatorItem = wrapper.get('.yam3x-navigation-sidebar__item--indicator')
    expect(indicatorItem.text()).toBe('Reports')
    const toggle = wrapper.get('button[aria-label="Show menu"]')
    await toggle.trigger('click')
    await nextTick()
    expect(wrapper.get('button[aria-label="Hide menu"]').attributes('aria-expanded')).toBe('true')
  })

  it('opens a modal overlay, traps focus, locks scrolling, and restores the invoking trigger', async () => {
    // navigation-sidebar.overlay.modal
    const open = ref(false)
    const current = ref('overview')
    const Harness = defineComponent({
      components: { NavigationSidebar },
      setup() {
        return { open, current, items: createItems() }
      },
      template: `
        <button type="button" data-testid="trigger" @click="open = true">Open navigation</button>
        <NavigationSidebar
          v-model="current"
          v-model:open="open"
          label="Admin navigation"
          :items="items"
          mode="overlay"
          @navigate="(_item, event) => event.preventDefault()"
        />
      `,
    })
    const wrapper = mount(Harness, { attachTo: document.body })
    const trigger = wrapper.get('[data-testid="trigger"]')
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await nextTick()
    await nextTick()
    await nextTick()

    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(dialog.attributes('aria-label')).toBe('Admin navigation')
    expect(document.activeElement).toBe(wrapper.get('a[href="#overview"]').element)
    expect(document.body.style.overflow).toBe('hidden')

    await dialog.trigger('keydown', { key: 'Escape' })
    await nextTick()
    await nextTick()
    expect(open.value).toBe(false)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(trigger.element)

    await trigger.trigger('click')
    await nextTick()
    await nextTick()
    await wrapper.get('.yam3x-navigation-sidebar__scrim').trigger('click')
    await nextTick()
    await nextTick()
    expect(open.value).toBe(false)
    expect(document.activeElement).toBe(trigger.element)

    await trigger.trigger('click')
    await nextTick()
    await nextTick()
    await wrapper.get('[role="dialog"]').get('button[aria-expanded="false"]').trigger('click')
    await wrapper.get('a[href="#traffic"]').trigger('click', { button: 0 })
    await nextTick()
    await nextTick()
    expect(current.value).toBe('traffic')
    expect(open.value).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('moves focus to the nearest visible top-level branch when collapsing the sidebar', async () => {
    // navigation-sidebar.focus.recovery
    const { wrapper } = mountSidebar({ modelValue: 'traffic' }, 900)
    await nextTick()
    const traffic = linkByText(wrapper, 'Traffic')
    ;(traffic.element as HTMLElement).focus()
    expect(document.activeElement).toBe(traffic.element)
    await wrapper.get('button[aria-label="Collapse navigation"]').trigger('click')
    await nextTick()
    expect(wrapper.classes()).toContain('yam3x-navigation-sidebar--collapsed')
    const reports = branchButton(wrapper, 'Reports')
    expect(document.activeElement).toBe(reports.element)
    expect(reports.attributes('aria-expanded')).toBe('false')
  })

  it('renders header, footer, icon, selected-icon, and badge slot scopes', async () => {
    const wrapper = mount(NavigationSidebar, {
      attachTo: document.body,
      props: {
        label: 'Admin navigation',
        items: createItems(),
        mode: 'expanded',
        modelValue: 'traffic',
      },
      slots: {
        header: ({ expanded }: { expanded: boolean }) => `Header ${expanded}`,
        footer: ({ overlay }: { overlay: boolean }) => `Footer ${overlay}`,
        icon: () => 'Icon',
        'selected-icon': () => 'Selected icon',
        badge: ({ text }: { text: string }) => `[${text}]`,
      },
    })
    await nextTick()
    expect(wrapper.get('.yam3x-navigation-sidebar__header').text()).toContain('Header true')
    expect(wrapper.get('.yam3x-navigation-sidebar__footer').text()).toBe('Footer false')
    expect(wrapper.get('a[href="#traffic"]').element.closest('li')?.textContent).toContain(
      'Selected icon',
    )
    expect(wrapper.get('a[href="#retention"] .yam3x-navigation-sidebar__badge').text()).toBe(
      '[999+]',
    )
  })

  it('recovers focus on the same top-level branch across desktop presentation changes', async () => {
    // navigation-sidebar.focus.recovery
    const { wrapper, setWidth } = mountSidebar({ modelValue: 'overview', mode: 'auto' }, 900)
    await nextTick()
    let reports = branchButton(wrapper, 'Reports')
    ;(reports.element as HTMLElement).focus()
    setWidth(720)
    await nextTick()
    await nextTick()
    expect(wrapper.classes()).toContain('yam3x-navigation-sidebar--collapsed')
    reports = branchButton(wrapper, 'Reports')
    expect(document.activeElement).toBe(reports.element)
    setWidth(900)
    await nextTick()
    await nextTick()
    expect(wrapper.classes()).not.toContain('yam3x-navigation-sidebar--collapsed')
    reports = branchButton(wrapper, 'Reports')
    expect(document.activeElement).toBe(reports.element)
  })

  it('uses abbreviated badge text as the accessible description when badgeLabel is absent', async () => {
    const { wrapper } = mountSidebar({
      items: [{ value: 'approvals', label: 'Approvals', href: '#approvals', badge: 12345 }],
    })
    await nextTick()
    const link = wrapper.get('a[href="#approvals"]')
    const describedBy = link.attributes('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(link.get('.yam3x-navigation-sidebar__badge').attributes('aria-hidden')).toBe('true')
    expect(wrapper.get(`#${describedBy}`).text()).toBe('999+')
    expect(wrapper.get(`#${describedBy}`).element.closest('a')).toBeNull()
  })

  it('preserves current page, aria label, and badge description when building collapsed Menu items', () => {
    const items = navigationSidebarMenuItems(
      [
        {
          value: 'traffic',
          label: 'Traffic',
          href: '#traffic',
          ariaLabel: 'Traffic overview',
          badge: 2,
          badgeLabel: '2 live alerts',
        },
        {
          value: 'retention',
          label: 'Retention',
          href: '#retention',
          badge: 12345,
        },
      ],
      false,
      'traffic',
    )
    expect(items[0]).toMatchObject({
      ariaLabel: 'Traffic overview',
      ariaCurrent: 'page',
      badge: '2',
      badgeLabel: '2 live alerts',
    })
    expect(items[1]).toMatchObject({ badge: '999+', badgeLabel: '999+' })
    expect(items[1]).not.toHaveProperty('ariaCurrent')
  })

  it('binds the requested width custom property into root style before mount measurement', () => {
    const wrapper = mount(NavigationSidebar, {
      props: {
        label: 'Admin navigation',
        items: createItems(),
        width: '320px',
      },
    })
    expect(wrapper.attributes('style')).toContain('--_yam3x-navigation-sidebar-prop-width: 320px')
  })
})
