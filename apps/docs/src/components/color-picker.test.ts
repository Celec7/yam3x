import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ColorPicker from '../../../../registry/components/color-picker/color-picker.vue'
import {
  alphaByteFromPercent,
  alphaPercent,
  hexToAlphaByte,
  hexToHsv,
  hsvFromHex,
  hsvToHex,
  normalizeHex,
  parseChannel,
} from '../../../../registry/components/color-picker/color-picker.utils'

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Color picker color conversion', () => {
  it('normalizes hex input for opaque and alpha models', () => {
    // color-picker.model.alpha
    expect(normalizeHex('#AbC', false)).toBe('#aabbcc')
    expect(normalizeHex('#abcd', true)).toBe('#aabbccdd')
    expect(normalizeHex('6750A4', false)).toBe('#6750a4')
    expect(normalizeHex('#6750a480', false)).toBe('#6750a4')
    expect(normalizeHex('#6750a480', true)).toBe('#6750a480')
    expect(normalizeHex('blue', false)).toBeNull()
  })

  it('round-trips colors through HSV and keeps alpha bytes', () => {
    const samples = ['#6750a4', '#b3261e', '#006a6a', '#eaddff', '#040404']
    for (const sample of samples) {
      const hsv = hexToHsv(sample)
      expect(hsvToHex(hsv)).toBe(sample)
    }
    expect(hsvToHex(hexToHsv('#6750a4'), 128, true)).toBe('#6750a480')
    expect(hexToAlphaByte('#6750a480')).toBe(128)
    expect(alphaPercent(128)).toBe(50)
    expect(alphaByteFromPercent(50)).toBe(128)
    expect(parseChannel(' 300 ', 0, 255)).toBe(255)
    expect(parseChannel('x', 0, 255)).toBeNull()
  })

  it('retains hue and saturation through achromatic values', () => {
    // color-picker.value.achromatic
    const previous = { h: 215, s: 64, v: 70 }
    expect(hsvFromHex('#000000', previous)).toEqual({ h: 215, s: 64, v: 0 })
    const gray = hsvFromHex('#808080', previous)
    expect(gray.h).toBe(215)
    expect(gray.s).toBe(0)
  })
})

describe('Color picker panel behavior', () => {
  it('commits normalized hex input and reverts invalid text', async () => {
    // color-picker.model.alpha
    const wrapper = mount(ColorPicker, {
      props: { layout: 'inline', modelValue: '#6750a4', label: 'Accent' },
    })
    const hex = wrapper.get<HTMLInputElement>('input[aria-label="Hex"]')
    expect(hex.element.value).toBe('#6750a4')
    await hex.setValue('#F00')
    await hex.trigger('change')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['#ff0000'])
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['#ff0000'])
    expect(hex.element.value).toBe('#ff0000')

    await hex.setValue('not a color')
    await hex.trigger('change')
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(hex.element.value).toBe('#ff0000')
    wrapper.unmount()
  })

  it('switches RGB and HSV fields while preserving alpha', async () => {
    // color-picker.value.alpha
    const wrapper = mount(ColorPicker, {
      props: { layout: 'inline', alpha: true, modelValue: '#6750a480', label: 'Overlay' },
    })
    const hex = wrapper.get<HTMLInputElement>('input[aria-label="Hex"]')
    expect(hex.element.value).toBe('#6750a480')
    const rgb = wrapper.findAll('[role="radio"]').find((radio) => radio.text() === 'RGB')
    await rgb!.trigger('click')
    await nextTick()
    expect(rgb!.attributes('aria-checked')).toBe('true')
    const red = wrapper.get<HTMLInputElement>('input[aria-label="Red"]')
    await red.setValue('255')
    await red.trigger('change')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['#ff50a480'])
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['#ff50a480'])

    const hsv = wrapper.findAll('[role="radio"]').find((radio) => radio.text() === 'HSV')
    await hsv!.trigger('click')
    const hue = wrapper.get<HTMLInputElement>('input[aria-label="Hue"]')
    await hue.setValue('360')
    await hue.trigger('change')
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatch(/^#[0-9a-f]{6}80$/)
    wrapper.unmount()
  })

  it('submits a hidden input and restores the initial value on form reset', async () => {
    const wrapper = mount(
      defineComponent({
        components: { ColorPicker },
        template:
          '<form><ColorPicker layout="inline" model-value="#6750a4" label="Accent" name="accent" /></form>',
      }),
      { attachTo: document.body },
    )
    const form = wrapper.element as HTMLFormElement
    expect(new FormData(form).get('accent')).toBe('#6750a4')
    const hex = wrapper.get<HTMLInputElement>('input[aria-label="Hex"]')
    await hex.setValue('#00ff00')
    await hex.trigger('change')
    await nextTick()
    expect(new FormData(form).get('accent')).toBe('#00ff00')
    form.reset()
    await flushPromises()
    await nextTick()
    expect(new FormData(form).get('accent')).toBe('#6750a4')
    wrapper.unmount()
  })

  it('disables fields, sliders, and the trigger', () => {
    const wrapper = mount(ColorPicker, {
      props: {
        alpha: true,
        disabled: true,
        layout: 'inline',
        modelValue: '#6750a4ff',
        label: 'Accent',
      },
    })
    expect(wrapper.get('input[aria-label="Hex"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('input[aria-label="Hue"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('input[aria-label="Alpha"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[role="radio"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })
})

describe('Color picker layouts and focus', () => {
  it('opens a popover, focuses it, closes with Escape, and returns focus to the trigger', async () => {
    // color-picker.layout.popover
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 100,
      y: 100,
      width: 200,
      height: 200,
      top: 100,
      left: 100,
      right: 300,
      bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)
    const wrapper = mount(ColorPicker, {
      props: { modelValue: '#6750a4', label: 'Accent' },
      attachTo: document.body,
    })
    const trigger = wrapper.get<HTMLButtonElement>('button')
    await trigger.trigger('click')
    await flushPromises()
    await nextTick()
    const panel = document.querySelector<HTMLElement>('.yam3x-color-picker__popover')
    expect(panel).not.toBeNull()
    expect(panel!.getAttribute('role')).toBe('dialog')
    expect(panel!.getAttribute('aria-label')).toBe('Accent')
    expect(document.activeElement).toBe(panel)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    await nextTick()
    expect(document.querySelector('.yam3x-color-picker__popover')).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
    wrapper.unmount()
  })

  it('closes a popover on outside pointer down without stealing focus', async () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      top: 0,
      left: 0,
      right: 100,
      bottom: 100,
      toJSON: () => ({}),
    } as DOMRect)
    const outside = document.createElement('button')
    document.body.append(outside)
    const wrapper = mount(ColorPicker, {
      props: { modelValue: '#6750a4', label: 'Accent' },
      attachTo: document.body,
    })
    await wrapper.get('button').trigger('click')
    await nextTick()
    await nextTick()
    expect(document.querySelector('.yam3x-color-picker__popover')).not.toBeNull()
    outside.focus()
    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await nextTick()
    await nextTick()
    expect(document.querySelector('.yam3x-color-picker__popover')).toBeNull()
    expect(document.activeElement).toBe(outside)
    wrapper.unmount()
    outside.remove()
  })

  it('renders a dialog layout and closes with its close action', async () => {
    // color-picker.layout.dialog
    const wrapper = mount(ColorPicker, {
      props: { layout: 'dialog', modelValue: '#6750a4', label: 'Accent' },
      attachTo: document.body,
    })
    const trigger = wrapper.get<HTMLButtonElement>('button')
    await trigger.trigger('click')
    await nextTick()
    await nextTick()
    const dialog = wrapper.get<HTMLDialogElement>('dialog')
    expect(dialog.attributes('open')).toBeDefined()
    const close = dialog.get('button[aria-label="Close"]')
    await close.trigger('click')
    await nextTick()
    expect(dialog.attributes('open')).toBeUndefined()
    expect(document.activeElement).toBe(trigger.element)
    wrapper.unmount()
  })
})
