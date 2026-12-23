import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { OptionPanel } from '../../../../registry/components/option'

enableAutoUnmount(afterEach)
it('retains default listbox semantics and omits listbox-only state in dialog mode', async () => {
  const wrapper = mount(OptionPanel, { props: { label: 'Choose records', multiple: true } })
  expect(wrapper.get('.yam3x-option-panel').attributes('role')).toBe('listbox')
  expect(wrapper.get('.yam3x-option-panel').attributes('aria-multiselectable')).toBe('true')
  await wrapper.setProps({ role: 'dialog' })
  expect(wrapper.get('.yam3x-option-panel').attributes('role')).toBe('dialog')
  expect(wrapper.get('.yam3x-option-panel').attributes('aria-label')).toBe('Choose records')
  expect(wrapper.get('.yam3x-option-panel').attributes('aria-multiselectable')).toBeUndefined()
  expect(wrapper.get('.yam3x-option-panel').attributes('aria-modal')).toBeUndefined()
})

it('initializes an initially open panel and ignores internal hide-scroll events', async () => {
  const anchor = document.createElement('button')
  document.body.append(anchor)
  const wrapper = mount(OptionPanel, {
    props: { open: true, anchor, scrollStrategy: 'hide', label: 'Records' },
    slots: { default: '<button type="button">Record</button>' },
    attachTo: document.body,
  })
  await flushPromises()
  const panel = wrapper.get('.yam3x-option-panel')
  expect(panel.attributes('style')).toContain('visibility: visible')
  expect(wrapper.emitted('update:open')).toBeUndefined()

  panel.element.dispatchEvent(new Event('scroll', { bubbles: true }))
  await flushPromises()
  expect(wrapper.emitted('update:open')).toBeUndefined()

  anchor.remove()
  wrapper.unmount()
})
